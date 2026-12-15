import express, { Request, Response } from 'express';
import crypto from 'crypto';
import {
  db,
  CandidateUser,
  RecruiterUser,
  AdminUser,
  ActiveSession,
  RecruiterJobRecord,
  hashPassword,
  verifyPassword,
} from './db.js';
import { runCodeSingle, evaluateHiddenTestCases } from './codeExecutor.js';
import {
  analyzeResumeWithAI,
  analyzeJD,
  calculateJobSuitability,
  extractDocumentTextFromBuffer,
  sanitizeReadableText,
} from './aiService.js';
import { Question } from './seedQuestions.js';

export const apiRouter = express.Router();

// Fisher-Yates shuffle for unbiased randomization of questions and options
function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function extractToken(req: Request): string {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  const customHeader = req.headers['x-auth-token'];
  if (typeof customHeader === 'string') {
    return customHeader.trim();
  }
  return '';
}

// Helper: Strict Backend Role-Based Authorization for Admin Portal
function verifyAdmin(req: Request, res: Response): AdminUser | null {
  const token = extractToken(req);
  if (!token) {
    res.status(401).json({
      error: 'Authentication required. Please sign in with your Admin credentials at /secure-admin-login.',
    });
    return null;
  }

  const session = db.findAuthSession(token);
  if (!session) {
    res.status(401).json({
      error: 'Admin session expired or invalid. Please sign in again at /secure-admin-login.',
    });
    return null;
  }

  if (session.role !== 'ADMIN') {
    res.status(403).json({
      accessDenied: true,
      error: 'Access Denied: Only an authenticated user whose role is ADMIN can access the Admin Portal.',
    });
    return null;
  }

  const adminUser = db.findAdminById(session.userId);
  if (!adminUser || adminUser.role !== 'ADMIN') {
    res.status(403).json({
      accessDenied: true,
      error: 'Access Denied: Valid ADMIN account required.',
    });
    return null;
  }

  return adminUser;
}

// ==========================================
// AUTHENTICATION & PASSWORD RESET ROUTES
// ==========================================

// Register Candidate (Strict User-Entered Data Only, Salted Scrypt Hash)
apiRouter.post('/auth/candidate-register', (req: Request, res: Response) => {
  const { name, email, password, confirmPassword } = req.body;

  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Full Name is required.' });
  }
  if (!email || !email.trim()) {
    return res.status(400).json({ error: 'Email Address is required.' });
  }
  if (!password || password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }
  if (confirmPassword !== undefined && password !== confirmPassword) {
    return res.status(400).json({ error: 'Passwords do not match.' });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existing = db.findCandidateByEmail(normalizedEmail);
  if (existing) {
    return res.status(400).json({ error: 'A candidate account with this email already exists. Please sign in.' });
  }

  const newCandidate: CandidateUser = {
    id: 'cand_' + crypto.randomBytes(6).toString('hex'),
    role: 'CANDIDATE',
    name: name.trim(),
    email: normalizedEmail,
    password: hashPassword(password),
    branch: '',
    degree: '',
    resumeText: '',
    education: [],
    experience: [],
    projects: [],
    certifications: [],
    claimedSkills: [],
    verifiedSkills: [],
    skillScores: {},
    attemptedQuestionIds: [],
    testHistory: [],
    warningCount: 0,
    testStatus: 'NOT_ATTEMPTED',
    visibleToRecruiters: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  db.createCandidate(newCandidate);
  const session = db.createAuthSession(newCandidate.id, normalizedEmail, 'CANDIDATE');
  const { password: _, ...safeCandidate } = newCandidate;
  return res.json({ user: safeCandidate, role: 'CANDIDATE', token: session.token });
});

// Register Recruiter (Strict User-Entered Name, Email, Password, Company Name, Salted Scrypt Hash)
apiRouter.post('/auth/recruiter-register', (req: Request, res: Response) => {
  const { name, email, password, confirmPassword, company } = req.body;

  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Full Name is required.' });
  }
  if (!email || !email.trim()) {
    return res.status(400).json({ error: 'Email Address is required.' });
  }
  if (!company || !company.trim()) {
    return res.status(400).json({ error: 'Company Name is required.' });
  }
  if (!password || password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }
  if (confirmPassword !== undefined && password !== confirmPassword) {
    return res.status(400).json({ error: 'Passwords do not match.' });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existing = db.findRecruiterByEmail(normalizedEmail);
  if (existing) {
    return res.status(400).json({ error: 'A recruiter account with this email already exists. Please sign in.' });
  }

  const newRecruiter: RecruiterUser = {
    id: 'rec_' + crypto.randomBytes(6).toString('hex'),
    role: 'RECRUITER',
    name: name.trim(),
    email: normalizedEmail,
    password: hashPassword(password),
    company: company.trim(),
    createdAt: new Date().toISOString(),
  };

  db.createRecruiter(newRecruiter);
  const session = db.createAuthSession(newRecruiter.id, normalizedEmail, 'RECRUITER');
  const { password: _, ...safeRecruiter } = newRecruiter;
  return res.json({ user: safeRecruiter, role: 'RECRUITER', token: session.token });
});

// Public Login (Strictly for Candidate and Recruiter only — Admin login is blocked here)
apiRouter.post('/auth/login', (req: Request, res: Response) => {
  const { email, password, role } = req.body;
  if (role === 'ADMIN') {
    return res.status(403).json({
      error: 'Access Denied: Admin authentication is not available on the public login endpoint.',
    });
  }
  if (!email || !email.trim()) {
    return res.status(400).json({ error: 'Email address is required.' });
  }
  if (!password) {
    return res.status(400).json({ error: 'Password is required.' });
  }

  const normalizedEmail = email.trim().toLowerCase();

  if (role === 'RECRUITER') {
    const recruiter = db.findRecruiterByEmail(normalizedEmail);
    if (!recruiter) {
      return res.status(404).json({ error: 'No recruiter account found with this email. Please create an account first.' });
    }
    if (!verifyPassword(password, recruiter.password)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    if (!recruiter.password.startsWith('scrypt$')) {
      db.updateRecruiter(recruiter.id, { password: hashPassword(password) });
    }
    const session = db.createAuthSession(recruiter.id, normalizedEmail, 'RECRUITER');
    const { password: _, ...safeRecruiter } = recruiter;
    return res.json({ user: safeRecruiter, role: 'RECRUITER', token: session.token });
  }

  // Candidate Login
  const candidate = db.findCandidateByEmail(normalizedEmail);
  if (!candidate) {
    return res.status(404).json({ error: 'No candidate account found with this email. Please create an account first.' });
  }
  if (!verifyPassword(password, candidate.password)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }
  if (!candidate.password.startsWith('scrypt$')) {
    db.updateCandidate(candidate.id, { password: hashPassword(password) });
  }

  // Clear any stale unsubmitted test session on fresh login so the next assessment generates a new question set
  if (candidate.testStatus !== 'BLOCKED') {
    db.clearActiveSession(candidate.id);
  }

  const session = db.createAuthSession(candidate.id, normalizedEmail, 'CANDIDATE');
  const { password: _, ...safeCandidate } = candidate;
  return res.json({ user: safeCandidate, role: 'CANDIDATE', token: session.token });
});

// Forgot Password Step 1: Verify Registered Account Email
apiRouter.post('/auth/forgot-password/verify', (req: Request, res: Response) => {
  const { email, role } = req.body;
  if (!email || !email.trim()) {
    return res.status(400).json({ error: 'Please enter your registered email address.' });
  }

  const targetRole: 'CANDIDATE' | 'RECRUITER' = role === 'RECRUITER' ? 'RECRUITER' : 'CANDIDATE';
  const normalizedEmail = email.trim().toLowerCase();

  const user =
    targetRole === 'RECRUITER'
      ? db.findRecruiterByEmail(normalizedEmail)
      : db.findCandidateByEmail(normalizedEmail);

  if (!user) {
    return res.status(404).json({
      error: `No registered ${targetRole.toLowerCase()} account found for "${email.trim()}".`,
    });
  }

  const resetToken = crypto.randomBytes(24).toString('hex');
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

  db.createPasswordResetToken({
    token: resetToken,
    email: normalizedEmail,
    role: targetRole,
    expiresAt,
  });

  return res.json({
    verified: true,
    resetToken,
    email: normalizedEmail,
    role: targetRole,
    message: 'Account verified. Please enter your new password below.',
  });
});

// Forgot Password Step 2: Reset Password with Secure Token & Salted Scrypt Hash
apiRouter.post('/auth/forgot-password/reset', (req: Request, res: Response) => {
  const { email, role, resetToken, newPassword, confirmPassword } = req.body;

  if (!email || !resetToken) {
    return res.status(400).json({ error: 'Invalid password reset request.' });
  }
  if (!newPassword || newPassword.length < 6) {
    return res.status(400).json({ error: 'New password must be at least 6 characters long.' });
  }
  if (newPassword !== confirmPassword) {
    return res.status(400).json({ error: 'New password and confirmation password do not match.' });
  }

  const targetRole: 'CANDIDATE' | 'RECRUITER' = role === 'RECRUITER' ? 'RECRUITER' : 'CANDIDATE';
  const normalizedEmail = email.trim().toLowerCase();

  const validToken = db.findPasswordResetToken(resetToken, normalizedEmail, targetRole);
  if (!validToken) {
    return res.status(400).json({ error: 'Password reset session has expired or is invalid. Please verify your email again.' });
  }

  const hashedNewPassword = hashPassword(newPassword);

  if (targetRole === 'RECRUITER') {
    const recruiter = db.findRecruiterByEmail(normalizedEmail);
    if (!recruiter) {
      return res.status(404).json({ error: 'Recruiter account not found.' });
    }
    db.updateRecruiter(recruiter.id, { password: hashedNewPassword });
  } else {
    const candidate = db.findCandidateByEmail(normalizedEmail);
    if (!candidate) {
      return res.status(404).json({ error: 'Candidate account not found.' });
    }
    db.updateCandidate(candidate.id, { password: hashedNewPassword });
  }

  db.consumePasswordResetToken(resetToken);

  return res.json({
    success: true,
    message: 'Your password has been reset successfully. Please sign in with your new password.',
  });
});

// ==========================================
// PRIVATE ADMIN AUTHENTICATION (/secure-admin-login)
// ==========================================

// Check Admin Route Access & Initialization Status
apiRouter.get('/auth/admin-access-check', (req: Request, res: Response) => {
  const token = extractToken(req);
  const mode = (req.query.mode as string) || '';
  const adminInitialized = db.getAdmins().length > 0;

  if (token) {
    const session = db.findAuthSession(token);
    if (session) {
      if (session.role === 'ADMIN') {
        const admin = db.findAdminById(session.userId);
        if (admin && admin.role === 'ADMIN') {
          const { passwordHash: _, ...safeAdmin } = admin;
          return res.json({
            authenticated: true,
            role: 'ADMIN',
            user: safeAdmin,
            adminInitialized,
          });
        }
      } else if (mode === 'portal') {
        // Candidate or Recruiter attempting to access /admin directly -> Access Denied
        return res.status(403).json({
          accessDenied: true,
          role: session.role,
          error: `Access Denied: You are signed in as ${session.role}. Only users with role === "ADMIN" can access /admin.`,
        });
      }
    }
  }

  return res.json({
    authenticated: false,
    adminInitialized,
  });
});

// One-Time Initial Maintainer Admin Account Creation (Only when 0 Admin accounts exist)
apiRouter.post('/auth/admin-setup', (req: Request, res: Response) => {
  // Requirement 6: Permanently disable initial setup after the first ADMIN account is created
  if (db.getAdmins().length > 0) {
    return res.status(403).json({
      error: 'Initial Admin setup is permanently disabled because an ADMIN account has already been created. Please sign in with your Admin email and password.',
    });
  }

  const { name, email, password, confirmPassword } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Maintainer Name is required.' });
  }
  if (!email || !email.trim()) {
    return res.status(400).json({ error: 'Admin Email is required.' });
  }
  if (!password || password.length < 8) {
    return res.status(400).json({ error: 'Admin Password must be at least 8 characters.' });
  }
  if (password !== confirmPassword) {
    return res.status(400).json({ error: 'Passwords do not match.' });
  }

  const normalizedEmail = email.trim().toLowerCase();

  const newAdmin: AdminUser = {
    id: 'admin_' + crypto.randomBytes(6).toString('hex'),
    role: 'ADMIN',
    name: name.trim(),
    email: normalizedEmail,
    passwordHash: hashPassword(password),
    createdAt: new Date().toISOString(),
  };

  db.createAdmin(newAdmin);
  const session = db.createAuthSession(newAdmin.id, normalizedEmail, 'ADMIN');
  const { passwordHash: _, ...safeAdmin } = newAdmin;

  return res.json({
    user: safeAdmin,
    role: 'ADMIN',
    token: session.token,
  });
});

// Private Maintainer Admin Login (Email + Password -> Verify Hash -> Check role === 'ADMIN')
apiRouter.post('/auth/admin-login', (req: Request, res: Response) => {
  const { email, password } = req.body;
  if (!email || !email.trim()) {
    return res.status(400).json({ error: 'Admin Email is required.' });
  }
  if (!password) {
    return res.status(400).json({ error: 'Admin Password is required.' });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const admin = db.findAdminByEmail(normalizedEmail);

  if (!admin) {
    // If no Admin exists with this email, check if a Candidate or Recruiter is trying to use /secure-admin-login
    if (db.findCandidateByEmail(normalizedEmail) || db.findRecruiterByEmail(normalizedEmail)) {
      return res.status(403).json({
        accessDenied: true,
        error: 'Access Denied: Candidate and Recruiter accounts cannot access the Admin Portal.',
      });
    }
    return res.status(401).json({ error: 'Invalid Admin email or password.' });
  }

  if (!verifyPassword(password, admin.passwordHash)) {
    return res.status(401).json({ error: 'Invalid Admin email or password.' });
  }

  if (admin.role !== 'ADMIN') {
    return res.status(403).json({
      accessDenied: true,
      error: 'Access Denied: User role is not ADMIN.',
    });
  }

  const session = db.createAuthSession(admin.id, normalizedEmail, 'ADMIN');
  const { passwordHash: _, ...safeAdmin } = admin;

  return res.json({
    user: safeAdmin,
    role: 'ADMIN',
    token: session.token,
  });
});

// Logout & Revoke Session Token
apiRouter.post('/auth/logout', (req: Request, res: Response) => {
  const token = extractToken(req);
  if (token) {
    db.revokeAuthSession(token);
  }
  return res.json({ success: true });
});

// Current user profile
apiRouter.get('/auth/me', (req: Request, res: Response) => {
  const token = extractToken(req);
  if (token) {
    const session = db.findAuthSession(token);
    if (session) {
      if (session.role === 'CANDIDATE') {
        const candidate = db.findCandidateById(session.userId);
        if (candidate) {
          const { password: _, ...safeCandidate } = candidate;
          return res.json({ user: safeCandidate, role: 'CANDIDATE' });
        }
      } else if (session.role === 'RECRUITER') {
        const recruiter = db.findRecruiterById(session.userId);
        if (recruiter) {
          const { password: _, ...safeRecruiter } = recruiter;
          return res.json({ user: safeRecruiter, role: 'RECRUITER' });
        }
      } else if (session.role === 'ADMIN') {
        const admin = db.findAdminById(session.userId);
        if (admin) {
          const { passwordHash: _, ...safeAdmin } = admin;
          return res.json({ user: safeAdmin, role: 'ADMIN' });
        }
      }
    }
  }

  const candidateId = req.query.candidateId as string;
  const recruiterId = req.query.recruiterId as string;

  if (candidateId) {
    const candidate = db.findCandidateById(candidateId);
    if (candidate) {
      const { password: _, ...safeCandidate } = candidate;
      return res.json({ user: safeCandidate, role: 'CANDIDATE' });
    }
  }

  if (recruiterId) {
    const recruiter = db.findRecruiterById(recruiterId);
    if (recruiter) {
      const { password: _, ...safeRecruiter } = recruiter;
      return res.json({ user: safeRecruiter, role: 'RECRUITER' });
    }
  }

  return res.status(404).json({ error: 'User not found' });
});

// ==========================================
// CANDIDATE PROFILE & RESUME ROUTES
// ==========================================

// Extract clean human-readable text from PDF, DOCX, or text files
apiRouter.post('/extract-document-text', async (req: Request, res: Response) => {
  const { fileName, mimeType, base64Data } = req.body;
  if (!base64Data) {
    return res.status(400).json({ error: 'No document data provided.' });
  }

  try {
    const extractedText = await extractDocumentTextFromBuffer(
      base64Data,
      fileName || 'document.pdf',
      mimeType
    );
    if (!extractedText || extractedText.trim().length < 10) {
      return res.status(422).json({
        error: 'Could not extract readable text from this file. Please paste your resume text directly below.',
      });
    }
    return res.json({
      success: true,
      text: extractedText,
    });
  } catch (err: any) {
    console.error('Document extraction error:', err);
    return res.status(500).json({
      error: 'Failed to extract text from file. Please paste your text directly.',
    });
  }
});

// Upload & Analyze Real Resume
apiRouter.post('/candidate/upload-resume', async (req: Request, res: Response) => {
  const { candidateId, resumeText, fileName, fileBase64, mimeType } = req.body;
  if (!candidateId || ((!resumeText || !resumeText.trim()) && !fileBase64)) {
    return res.status(400).json({ error: 'Please provide valid resume content before submitting.' });
  }

  const candidate = db.findCandidateById(candidateId);
  if (!candidate) {
    return res.status(404).json({ error: 'Candidate account not found.' });
  }

  try {
    const parsed = await analyzeResumeWithAI(
      (resumeText || '').trim(),
      fileBase64,
      mimeType,
      fileName
    );

    const finalCleanResumeText = sanitizeReadableText(
      parsed.cleanedResumeText || resumeText || ''
    );

    if (!finalCleanResumeText || finalCleanResumeText.length < 15) {
      return res.status(400).json({
        error: 'Could not read valid text from the uploaded resume. Please paste your resume text in the editor.',
      });
    }

    const updatedCandidate = db.updateCandidate(candidateId, {
      branch: parsed.branch || candidate.branch || 'Not Specified',
      degree: parsed.degree || candidate.degree || '',
      resumeFileName: fileName || 'Uploaded_Resume.txt',
      resumeText: finalCleanResumeText,
      education: parsed.education || [],
      experience: parsed.experience || [],
      projects: parsed.projects || [],
      certifications: parsed.certifications || [],
      claimedSkills: parsed.allClaimedSkills || [],
      verifiedSkills: (candidate.verifiedSkills || []).filter(v =>
        (parsed.allClaimedSkills || []).some(c => c.toLowerCase() === v.toLowerCase())
      ),
      updatedAt: new Date().toISOString(),
    });

    const { password: _, ...safeCandidate } = updatedCandidate!;
    return res.json({
      success: true,
      candidate: safeCandidate,
      analysis: parsed,
    });
  } catch (err: any) {
    console.error('Resume upload/analysis error:', err);
    return res.status(500).json({ error: 'Failed to analyze resume: ' + err.message });
  }
});

// Toggle Recruiter Visibility
apiRouter.patch('/candidate/visibility', (req: Request, res: Response) => {
  const { candidateId, visibleToRecruiters } = req.body;
  if (!candidateId || typeof visibleToRecruiters !== 'boolean') {
    return res.status(400).json({ error: 'candidateId and visibleToRecruiters boolean are required' });
  }

  const updated = db.updateCandidate(candidateId, { visibleToRecruiters });
  if (!updated) return res.status(404).json({ error: 'Candidate not found' });

  return res.json({ success: true, visibleToRecruiters: updated.visibleToRecruiters });
});

// Get Candidate's Available Skills for Verification
apiRouter.get('/candidate/skills/:candidateId', (req: Request, res: Response) => {
  const { candidateId } = req.params;
  const candidate = db.findCandidateById(candidateId);
  if (!candidate) return res.status(404).json({ error: 'Candidate not found' });

  const skillList = candidate.claimedSkills.map(skill => {
    const isVerified = candidate.verifiedSkills.includes(skill);
    const scoreRecord = candidate.skillScores[skill];
    return {
      name: skill,
      status: isVerified ? 'VERIFIED' : 'CLAIMED',
      tested: Boolean(scoreRecord),
      scoreRecord: scoreRecord || null,
    };
  });

  return res.json({
    branch: candidate.branch,
    skills: skillList,
    verifiedCount: candidate.verifiedSkills.length,
    claimedCount: candidate.claimedSkills.length,
    testStatus: candidate.testStatus,
    warningCount: candidate.warningCount,
  });
});

// ==========================================
// VERIFICATION TEST & CODE EXECUTION ROUTES
// ==========================================

// Start Verification Test for Selected Skill
// Dynamically selects a non-repeating randomized set of 5 questions from the question bank
apiRouter.post('/test/start', (req: Request, res: Response) => {
  const { candidateId, skillName, difficultyLevel } = req.body;
  if (!candidateId || !skillName) {
    return res.status(400).json({ error: 'candidateId and skillName are required' });
  }

  const candidate = db.findCandidateById(candidateId);
  if (!candidate) return res.status(404).json({ error: 'Candidate not found' });

  if (candidate.testStatus === 'BLOCKED') {
    return res.status(403).json({
      blocked: true,
      error: 'Your test access is permanently BLOCKED due to security/tab switching violations.',
    });
  }

  // Retrieve available question bank for this skill (30+ questions)
  const allSkillQuestions = db.getQuestionsBySkill(skillName);
  if (allSkillQuestions.length === 0) {
    return res.status(404).json({
      error: 'No assessment is currently available.',
    });
  }

  const skillType = allSkillQuestions[0].skillType;
  const config = db.getConfig();

  // Track recently used question IDs for this candidate
  const recentlyUsedList = Array.isArray(candidate.attemptedQuestionIds) ? candidate.attemptedQuestionIds : [];
  const recentlyUsedSet = new Set(recentlyUsedList);

  const REQUIRED_COUNT = 5;

  // Filter pool by difficulty if requested
  const basePool =
    difficultyLevel && ['easy', 'medium', 'hard'].includes(difficultyLevel.toLowerCase())
      ? allSkillQuestions.filter(q => q.difficulty === difficultyLevel.toLowerCase())
      : allSkillQuestions;

  const effectivePool = basePool.length >= REQUIRED_COUNT ? basePool : allSkillQuestions;

  // 1. Exclude recently used questions first
  const unusedQuestions = effectivePool.filter(q => !recentlyUsedSet.has(q.id));
  const usedQuestions = effectivePool.filter(q => recentlyUsedSet.has(q.id));

  let selectedRaw: Question[] = [];
  const selectedIds = new Set<string>();

  const pickBalancedFromPool = (pool: Question[], needed: number): Question[] => {
    const picked: Question[] = [];
    const shuffledPool = shuffleArray(pool);

    if (!difficultyLevel || !['easy', 'medium', 'hard'].includes(difficultyLevel.toLowerCase())) {
      // Aim for balanced difficulty mix (e.g. 2 easy, 2 medium, 1 hard) when available
      const quotas: { diff: 'easy' | 'medium' | 'hard'; count: number }[] = [
        { diff: 'easy', count: 2 },
        { diff: 'medium', count: 2 },
        { diff: 'hard', count: 1 },
      ];

      for (const { diff, count } of quotas) {
        const matching = shuffledPool.filter(q => q.difficulty === diff && !selectedIds.has(q.id));
        for (const q of matching.slice(0, count)) {
          if (picked.length < needed) {
            picked.push(q);
            selectedIds.add(q.id);
          }
        }
      }
    }

    // Fill any remaining slots up to `needed` from shuffledPool without duplicates
    for (const q of shuffledPool) {
      if (picked.length >= needed) break;
      if (!selectedIds.has(q.id)) {
        picked.push(q);
        selectedIds.add(q.id);
      }
    }

    return picked;
  };

  let updatedHistoryIds: string[] = [];

  if (unusedQuestions.length >= REQUIRED_COUNT) {
    selectedRaw = pickBalancedFromPool(unusedQuestions, REQUIRED_COUNT);
    updatedHistoryIds = [...recentlyUsedList, ...selectedRaw.map(q => q.id)];
  } else {
    // Use all available unused questions first, then fill only remaining slots from oldest used questions
    const fromUnused = pickBalancedFromPool(unusedQuestions, unusedQuestions.length);
    const remainingNeeded = REQUIRED_COUNT - fromUnused.length;
    const fromUsed = pickBalancedFromPool(usedQuestions, remainingNeeded);
    selectedRaw = [...fromUnused, ...fromUsed];
    // Reset history window to the newly selected questions so future tests cycle cleanly
    updatedHistoryIds = selectedRaw.map(q => q.id);
  }

  if (selectedRaw.length === 0) {
    return res.status(404).json({ error: 'No assessment is currently available.' });
  }

  // 2. Randomize the order of selected questions
  const randomizedQuestions = shuffleArray(selectedRaw);

  // 3. Randomize answer options for each question and create sanitized snapshot
  const sanitizedQuestions = randomizedQuestions.map(q => ({
    id: q.id,
    skillName: q.skillName,
    category: q.category || q.skillName,
    skillType: q.skillType,
    difficulty: q.difficulty,
    title: q.title,
    questionText: q.questionText || `${q.title}: ${q.description}`,
    description: q.description,
    options: q.options && q.options.length > 0 ? shuffleArray(q.options) : [],
    inputFormat: q.inputFormat,
    outputFormat: q.outputFormat,
    sampleInput: q.sampleInput,
    sampleOutput: q.sampleOutput,
    explanation: q.explanation,
  }));

  const testId = 'test_' + crypto.randomBytes(5).toString('hex');
  const now = new Date();
  const expiresAt = new Date(now.getTime() + config.testDurationMinutes * 60 * 1000).toISOString();

  const session: ActiveSession = {
    testId,
    candidateId,
    skillName,
    skillType,
    questionIds: sanitizedQuestions.map(q => q.id),
    questionsSnapshot: sanitizedQuestions,
    startedAt: now.toISOString(),
    expiresAt,
    status: 'IN_PROGRESS',
    warningCount: candidate.warningCount || 0,
    answers: {},
  };

  // Persist session and immediately record question IDs in candidate's usage history
  db.setActiveSession(candidateId, session);
  db.updateCandidate(candidateId, {
    testStatus: 'IN_PROGRESS',
    attemptedQuestionIds: updatedHistoryIds,
  });

  return res.json({
    testId,
    skillName,
    skillType,
    durationMinutes: config.testDurationMinutes,
    expiresAt,
    warningCount: session.warningCount,
    questions: sanitizedQuestions,
  });
});

// Get Active Test State
apiRouter.get('/test/active/:candidateId', (req: Request, res: Response) => {
  const { candidateId } = req.params;
  const candidate = db.findCandidateById(candidateId);
  if (!candidate) return res.status(404).json({ error: 'Candidate not found' });

  if (candidate.testStatus === 'BLOCKED') {
    return res.json({
      blocked: true,
      testStatus: 'BLOCKED',
      warningCount: candidate.warningCount,
      error: 'Test is BLOCKED due to window/tab switching.',
    });
  }

  const session = db.getActiveSession(candidateId);
  if (!session || session.status !== 'IN_PROGRESS') {
    return res.json({ active: false, testStatus: candidate.testStatus });
  }

  const questions =
    session.questionsSnapshot && session.questionsSnapshot.length > 0
      ? session.questionsSnapshot
      : session.questionIds
          .map(id => db.findQuestionById(id))
          .filter(Boolean)
          .map(q => ({
            id: q!.id,
            skillName: q!.skillName,
            category: q!.category || q!.skillName,
            skillType: q!.skillType,
            difficulty: q!.difficulty,
            title: q!.title,
            questionText: q!.questionText || `${q!.title}: ${q!.description}`,
            description: q!.description,
            options: q!.options || [],
            inputFormat: q!.inputFormat,
            outputFormat: q!.outputFormat,
            sampleInput: q!.sampleInput,
            sampleOutput: q!.sampleOutput,
            explanation: q!.explanation,
          }));

  return res.json({
    active: true,
    testId: session.testId,
    skillName: session.skillName,
    skillType: session.skillType,
    startedAt: session.startedAt,
    expiresAt: session.expiresAt,
    warningCount: candidate.warningCount,
    testStatus: session.status,
    questions,
  });
});

// Proctoring: Tab / Window Switching Detection
apiRouter.post('/test/tab-warning', (req: Request, res: Response) => {
  const { candidateId } = req.body;
  if (!candidateId) return res.status(400).json({ error: 'candidateId is required' });

  const candidate = db.findCandidateById(candidateId);
  if (!candidate) return res.status(404).json({ error: 'Candidate not found' });

  const config = db.getConfig();
  const maxWarnings = config.maxTabWarnings || 2;
  const newWarningCount = (candidate.warningCount || 0) + 1;
  const isBlocked = newWarningCount >= maxWarnings;

  db.updateCandidate(candidateId, {
    warningCount: newWarningCount,
    testStatus: isBlocked ? 'BLOCKED' : candidate.testStatus,
  });

  const session = db.getActiveSession(candidateId);
  if (session) {
    session.warningCount = newWarningCount;
    if (isBlocked) {
      session.status = 'BLOCKED';
    }
    db.setActiveSession(candidateId, session);
  }

  return res.json({
    warningCount: newWarningCount,
    blocked: isBlocked,
    message: isBlocked
      ? 'SECURITY VIOLATION: Test BLOCKED! Multiple tab/window switches detected. Code editor, execution and submission have been disabled.'
      : `WARNING (${newWarningCount}/${maxWarnings}): Tab or window switch detected. Exceeding the limit will permanently block your test submission.`,
  });
});

// Run Code (Interactive test against sample input or custom stdin)
apiRouter.post('/test/run-code', async (req: Request, res: Response) => {
  const { candidateId, questionId, sourceCode, customStdin } = req.body;
  if (!candidateId || !questionId) {
    return res.status(400).json({ error: 'candidateId and questionId are required' });
  }

  const candidate = db.findCandidateById(candidateId);
  if (!candidate) return res.status(404).json({ error: 'Candidate not found' });

  if (candidate.testStatus === 'BLOCKED') {
    return res.status(403).json({ error: 'Candidate test status is BLOCKED' });
  }

  const question = db.findQuestionById(questionId);
  if (!question) return res.status(404).json({ error: 'Question not found' });

  if (!sourceCode || sourceCode.trim() === '') {
    return res.json({
      stdout: '',
      stderr: 'Editor is empty. Please type your code before running.',
      timeMs: 0,
    });
  }

  try {
    const session = db.getActiveSession(candidateId);
    const languageToUse = session?.skillName || question.skillName;
    const stdinToUse = customStdin !== undefined ? customStdin : (question.sampleInput || '');
    const result = await runCodeSingle(languageToUse, sourceCode, stdinToUse);
    return res.json(result);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Submit Test & Evaluate Stored Questions for This Attempt
apiRouter.post('/test/submit', async (req: Request, res: Response) => {
  const { candidateId, answers } = req.body as {
    candidateId: string;
    answers: Record<string, string>;
  };

  if (!candidateId || !answers) {
    return res.status(400).json({ error: 'candidateId and answers are required' });
  }

  const candidate = db.findCandidateById(candidateId);
  if (!candidate) return res.status(404).json({ error: 'Candidate not found' });

  if (candidate.testStatus === 'BLOCKED') {
    return res.status(403).json({ error: 'Submission rejected: Test is BLOCKED due to security violations.' });
  }

  const session = db.getActiveSession(candidateId);
  if (!session) {
    return res.status(400).json({ error: 'No active test session found for candidate' });
  }

  const config = db.getConfig();
  const sessionQuestions = session.questionIds
    .map(id => db.findQuestionById(id))
    .filter(Boolean) as Question[];

  const totalQuestions = sessionQuestions.length;
  let attemptedQuestionsCount = 0;

  const sectionStats = {
    easy: { passed: 0, total: 0, percentage: 0 },
    medium: { passed: 0, total: 0, percentage: 0 },
    hard: { passed: 0, total: 0, percentage: 0 },
  };

  const questionResults: any[] = [];
  let totalPerformanceSum = 0;

  for (const q of sessionQuestions) {
    const candidateAnswer = (answers[q.id] || '').trim();
    const isAttempted = candidateAnswer.length > 0;
    if (isAttempted) attemptedQuestionsCount++;

    // If candidate selected a matching option/correctAnswer directly or wrote code, evaluate accordingly
    let evalResult = await evaluateHiddenTestCases(
      q.skillType,
      session.skillName || q.skillName,
      candidateAnswer,
      q.hiddenTestCases
    );

    if (
      evalResult.percentage === 0 &&
      isAttempted &&
      q.correctAnswer &&
      candidateAnswer.toLowerCase() === q.correctAnswer.trim().toLowerCase()
    ) {
      evalResult = {
        passedCount: q.hiddenTestCases.length || 1,
        totalCount: q.hiddenTestCases.length || 1,
        percentage: 100,
        results: (q.hiddenTestCases.length > 0 ? q.hiddenTestCases : [{ input: 'default', expectedOutput: q.correctAnswer }]).map(
          (tc, idx) => ({
            passed: true,
            actualOutput: candidateAnswer,
            expectedOutput: tc.expectedOutput,
            executionTimeMs: 1,
            testCaseIndex: idx + 1,
          })
        ),
      };
    }

    const diff = q.difficulty as 'easy' | 'medium' | 'hard';
    sectionStats[diff].total += 1;
    if (evalResult.percentage >= 70) {
      sectionStats[diff].passed += 1;
    }

    totalPerformanceSum += evalResult.percentage;

    questionResults.push({
      questionId: q.id,
      title: q.title,
      difficulty: q.difficulty,
      attempted: isAttempted,
      testCasesPassed: evalResult.passedCount,
      totalTestCases: evalResult.totalCount,
      percentage: evalResult.percentage,
      testCaseResults: evalResult.results.map((r, i) => ({
        testCase: i + 1,
        passed: r.passed,
        executionTimeMs: r.executionTimeMs,
        error: r.error,
      })),
    });
  }

  (['easy', 'medium', 'hard'] as const).forEach(diff => {
    const s = sectionStats[diff];
    s.percentage = s.total > 0 ? Math.round((s.passed / s.total) * 100) : 0;
  });

  const performanceScore = totalQuestions > 0 ? Math.round(totalPerformanceSum / totalQuestions) : 0;
  const completionRate = totalQuestions > 0 ? attemptedQuestionsCount / totalQuestions : 0;
  const completionPercentage = Math.round(completionRate * 100);

  const finalScore = Math.round(performanceScore * completionRate);

  const isAllAttempted = attemptedQuestionsCount === totalQuestions;
  const isVerified = isAllAttempted && finalScore >= config.verificationThreshold;
  const verificationStatus: 'VERIFIED' | 'NOT_VERIFIED' = isVerified ? 'VERIFIED' : 'NOT_VERIFIED';

  const verifiedSkillsSet = new Set(candidate.verifiedSkills || []);
  if (isVerified) {
    verifiedSkillsSet.add(session.skillName);
  }

  const updatedAttemptedIds = Array.from(new Set([...(candidate.attemptedQuestionIds || []), ...session.questionIds]));

  const skillScoreRecord = {
    overallScore: finalScore,
    status: verificationStatus,
    easyScore: sectionStats.easy.percentage,
    mediumScore: sectionStats.medium.percentage,
    hardScore: sectionStats.hard.percentage,
    attemptedCount: attemptedQuestionsCount,
    totalCount: totalQuestions,
    completionRate: completionPercentage,
    performanceScore,
    testedAt: new Date().toISOString(),
  };

  const newTestHistory = [
    {
      testId: session.testId,
      skillName: session.skillName,
      questionIds: session.questionIds,
      startedAt: session.startedAt,
      completedAt: new Date().toISOString(),
      status: 'COMPLETED' as const,
      warningCount: candidate.warningCount,
      overallScore: finalScore,
      verificationStatus,
      sectionBreakdown: sectionStats,
      attemptedCount: attemptedQuestionsCount,
      totalCount: totalQuestions,
      completionRate: completionPercentage,
      performanceScore,
      finalScore,
    },
    ...(candidate.testHistory || []),
  ];

  db.updateCandidate(candidateId, {
    verifiedSkills: Array.from(verifiedSkillsSet),
    attemptedQuestionIds: updatedAttemptedIds,
    skillScores: {
      ...candidate.skillScores,
      [session.skillName]: skillScoreRecord,
    },
    testHistory: newTestHistory,
    testStatus: 'COMPLETED',
  });

  db.clearActiveSession(candidateId);

  return res.json({
    skillName: session.skillName,
    verificationStatus,
    finalScore,
    performanceScore,
    completionRate: completionPercentage,
    attemptedQuestionsCount,
    totalQuestions,
    sectionBreakdown: sectionStats,
    questionResults,
    message: isVerified
      ? `Skill "${session.skillName}" has been successfully VERIFIED!`
      : isAllAttempted
      ? `Score (${finalScore}%) is below the passing threshold of ${config.verificationThreshold}%. Status: NOT VERIFIED.`
      : `Incomplete Test Submission: Attempted ${attemptedQuestionsCount}/${totalQuestions} questions (${completionPercentage}%). Incomplete penalty applied. Skill NOT VERIFIED.`,
  });
});

// ==========================================
// RECRUITER ROUTES (REAL DATA ONLY)
// ==========================================

// Get Real Submitted Candidate Resumes (Only candidates who have uploaded a real resume)
apiRouter.get('/recruiter/submitted-resumes', (_req: Request, res: Response) => {
  const allCandidates = db.getCandidates();
  const submittedCandidates = allCandidates
    .filter(c => c.visibleToRecruiters && c.resumeText && c.resumeText.trim().length > 0)
    .map(c => {
      const { password: _, ...safe } = c;
      return safe;
    });

  return res.json({
    candidates: submittedCandidates,
    totalSubmitted: submittedCandidates.length,
  });
});

// Get Recruiter's Saved Jobs
apiRouter.get('/recruiter/jobs/:recruiterId', (req: Request, res: Response) => {
  const { recruiterId } = req.params;
  const jobs = db.getJobsByRecruiter(recruiterId);
  return res.json({ jobs });
});

// Create / Save Job Description
apiRouter.post('/recruiter/jobs', async (req: Request, res: Response) => {
  const { recruiterId, jobTitle, jdText } = req.body;

  if (!jdText || !jdText.trim()) {
    return res.status(400).json({ error: 'Please enter a job description before starting the analysis.' });
  }
  if (!jobTitle || !jobTitle.trim()) {
    return res.status(400).json({ error: 'Please enter a job title.' });
  }

  try {
    const parsedJD = await analyzeJD(jdText.trim(), jobTitle.trim());
    const now = new Date().toISOString();
    const jobRecord: RecruiterJobRecord = {
      id: 'job_' + crypto.randomBytes(5).toString('hex'),
      recruiterId: recruiterId || 'recruiter',
      jobTitle: jobTitle.trim(),
      jdText: jdText.trim(),
      parsedJD,
      createdAt: now,
      updatedAt: now,
    };

    if (recruiterId) {
      db.saveRecruiterJob(jobRecord);
    }

    return res.json({
      success: true,
      job: jobRecord,
      parsedJD,
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || 'Failed to save job description.' });
  }
});

// Parse Job Description
apiRouter.post('/recruiter/analyze-jd', async (req: Request, res: Response) => {
  const { jdText, jobTitle } = req.body;
  if (!jdText || !jdText.trim()) {
    return res.status(400).json({ error: 'Please enter a job description before starting the analysis.' });
  }

  try {
    const parsed = await analyzeJD(jdText.trim(), jobTitle?.trim());
    return res.json(parsed);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Match & Analyze Real Submitted Candidate Resumes Against Recruiter's Real Job Description
apiRouter.post('/recruiter/match-candidates', async (req: Request, res: Response) => {
  const { jdText, jobTitle, candidateIds, recruiterId } = req.body;
  if (!jdText || !jdText.trim()) {
    return res.status(400).json({ error: 'Please enter a job description before starting the analysis.' });
  }

  try {
    const parsedJD = await analyzeJD(jdText.trim(), jobTitle?.trim());

    if (recruiterId && jobTitle?.trim()) {
      const now = new Date().toISOString();
      db.saveRecruiterJob({
        id: 'job_' + crypto.randomBytes(5).toString('hex'),
        recruiterId,
        jobTitle: jobTitle.trim(),
        jdText: jdText.trim(),
        parsedJD,
        createdAt: now,
        updatedAt: now,
      });
    }

    const allCandidates = db.getCandidates();

    // ONLY include candidates who have actually uploaded/submitted a real resume and are visible to recruiters
    let realResumeCandidates = allCandidates.filter(
      c => c.visibleToRecruiters === true && Boolean(c.resumeText && c.resumeText.trim().length > 0)
    );

    if (Array.isArray(candidateIds) && candidateIds.length > 0) {
      const idSet = new Set(candidateIds);
      realResumeCandidates = realResumeCandidates.filter(c => idSet.has(c.id));
    }

    const matches = realResumeCandidates.map(c => calculateJobSuitability(c, parsedJD, jdText.trim()));

    matches.sort((a, b) => b.jobSuitabilityScore - a.jobSuitabilityScore);

    return res.json({
      parsedJD,
      totalMatched: matches.length,
      candidates: matches,
    });
  } catch (err: any) {
    console.error('Candidate matching error:', err);
    return res.status(500).json({ error: err.message });
  }
});

// Recruiter views complete permitted candidate profile
apiRouter.get('/recruiter/candidate/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const candidate = db.findCandidateById(id);
  if (!candidate) return res.status(404).json({ error: 'Candidate not found' });

  if (!candidate.visibleToRecruiters) {
    return res.status(403).json({ error: 'This candidate has marked their profile as private' });
  }

  const { password: _, ...safeCandidate } = candidate;
  return res.json(safeCandidate);
});

// ==========================================
// PRIVATE MAINTAINER ADMIN ROUTES (Protected by ADMIN_SECRET)
// ==========================================

apiRouter.get('/admin/questions', (req: Request, res: Response) => {
  if (!verifyAdmin(req, res)) return;
  return res.json(db.getQuestions());
});

apiRouter.post('/admin/questions', (req: Request, res: Response) => {
  if (!verifyAdmin(req, res)) return;
  const qData = req.body as Question;
  if (!qData.skillName || !qData.title || !qData.difficulty) {
    return res.status(400).json({ error: 'skillName, title, and difficulty are required' });
  }

  const newQ: Question = {
    ...qData,
    id: qData.id || 'q_' + crypto.randomBytes(4).toString('hex'),
    category: qData.category || qData.skillName,
    questionText: qData.questionText || `${qData.title}: ${qData.description}`,
    options: qData.options || [],
    correctAnswer: qData.correctAnswer || (qData.sampleOutput || ''),
    active: qData.active ?? true,
    hiddenTestCases: qData.hiddenTestCases || [],
  };

  db.addQuestion(newQ);
  return res.json({ success: true, question: newQ });
});

apiRouter.put('/admin/questions/:id', (req: Request, res: Response) => {
  if (!verifyAdmin(req, res)) return;
  const { id } = req.params;
  const updated = db.updateQuestion(id, req.body);
  if (!updated) return res.status(404).json({ error: 'Question not found' });
  return res.json({ success: true, question: updated });
});

apiRouter.delete('/admin/questions/:id', (req: Request, res: Response) => {
  if (!verifyAdmin(req, res)) return;
  const { id } = req.params;
  const deleted = db.deleteQuestion(id);
  if (!deleted) return res.status(404).json({ error: 'Question not found' });
  return res.json({ success: true });
});

apiRouter.get('/admin/config', (req: Request, res: Response) => {
  if (!verifyAdmin(req, res)) return;
  return res.json(db.getConfig());
});

apiRouter.put('/admin/config', (req: Request, res: Response) => {
  if (!verifyAdmin(req, res)) return;
  const updated = db.updateConfig(req.body);
  return res.json({ success: true, config: updated });
});

apiRouter.get('/admin/stats', (req: Request, res: Response) => {
  if (!verifyAdmin(req, res)) return;
  const candidates = db.getCandidates();
  const recruiters = db.getRecruiters();
  const questions = db.getQuestions();
  const jobs = db.getAllRecruiterJobs();

  let totalVerifiedSkills = 0;
  let totalTestsTaken = 0;
  candidates.forEach(c => {
    totalVerifiedSkills += c.verifiedSkills.length;
    totalTestsTaken += c.testHistory?.length || 0;
  });

  return res.json({
    totalCandidates: candidates.length,
    totalRecruiters: recruiters.length,
    totalQuestions: questions.length,
    totalJobs: jobs.length,
    totalResumes: candidates.filter(c => c.resumeText && c.resumeText.trim().length > 0).length,
    totalVerifiedSkills,
    totalTestsTaken,
    config: db.getConfig(),
  });
});

// Full Admin Portal Overview Data (Protected by role === 'ADMIN')
apiRouter.get('/admin/overview', (req: Request, res: Response) => {
  const admin = verifyAdmin(req, res);
  if (!admin) return;

  const candidates = db.getCandidates().map(c => {
    const { password: _, ...safe } = c;
    return safe;
  });

  const allJobs = db.getAllRecruiterJobs();
  const recruiters = db.getRecruiters().map(r => {
    const { password: _, ...safe } = r;
    const recruiterJobsCount = allJobs.filter(j => j.recruiterId === r.id).length;
    return {
      ...safe,
      jobsCount: recruiterJobsCount,
    };
  });

  const enrichedJobs = allJobs.map(j => {
    const rec = db.findRecruiterById(j.recruiterId);
    return {
      ...j,
      recruiterName: rec?.name || 'Recruiter',
      recruiterCompany: rec?.company || 'Registered Company',
      recruiterEmail: rec?.email || '',
    };
  });

  const resumes = candidates.filter(c => c.resumeText && c.resumeText.trim().length > 0);
  const questions = db.getQuestions();
  const config = db.getConfig();
  const activeSessions = db.getAuthSessions().map(s => ({
    userId: s.userId,
    email: s.email,
    role: s.role,
    expiresAt: s.expiresAt,
  }));

  // Analytics & Reports Calculation from Real Data
  const branchDistribution: Record<string, number> = {};
  const skillClaimCounts: Record<string, { claimed: number; verified: number }> = {};
  let passedTests = 0;
  let failedTests = 0;
  let blockedTests = 0;
  let totalScoreSum = 0;
  let totalScoreCount = 0;

  candidates.forEach(c => {
    const branchKey = c.branch && c.branch.trim() ? c.branch.trim() : 'Unspecified Branch';
    branchDistribution[branchKey] = (branchDistribution[branchKey] || 0) + 1;

    (c.claimedSkills || []).forEach(sk => {
      if (!skillClaimCounts[sk]) {
        skillClaimCounts[sk] = { claimed: 0, verified: 0 };
      }
      skillClaimCounts[sk].claimed += 1;
    });

    (c.verifiedSkills || []).forEach(sk => {
      if (!skillClaimCounts[sk]) {
        skillClaimCounts[sk] = { claimed: 1, verified: 0 };
      }
      skillClaimCounts[sk].verified += 1;
    });

    (c.testHistory || []).forEach(t => {
      if (t.verificationStatus === 'VERIFIED') passedTests += 1;
      else if (t.verificationStatus === 'BLOCKED') blockedTests += 1;
      else failedTests += 1;

      if (typeof t.overallScore === 'number') {
        totalScoreSum += t.overallScore;
        totalScoreCount += 1;
      }
    });
  });

  const averageAssessmentScore =
    totalScoreCount > 0 ? Math.round(totalScoreSum / totalScoreCount) : 0;

  const skillAnalytics = Object.entries(skillClaimCounts)
    .map(([skill, counts]) => ({
      skill,
      claimed: counts.claimed,
      verified: counts.verified,
      verificationRate:
        counts.claimed > 0 ? Math.round((counts.verified / counts.claimed) * 100) : 0,
    }))
    .sort((a, b) => b.claimed - a.claimed);

  const admins = db.getAdmins().map(a => {
    const { passwordHash: _, ...safe } = a;
    return safe;
  });

  return res.json({
    stats: {
      totalCandidates: candidates.length,
      totalRecruiters: recruiters.length,
      totalResumes: resumes.length,
      totalJobs: enrichedJobs.length,
      totalQuestions: questions.length,
      passedTests,
      failedTests,
      blockedTests: candidates.filter(c => c.testStatus === 'BLOCKED').length,
      averageAssessmentScore,
    },
    candidates,
    recruiters,
    resumes,
    jobs: enrichedJobs,
    questions,
    config,
    analytics: {
      branchDistribution,
      skillAnalytics,
      passedTests,
      failedTests,
      blockedTests,
      averageAssessmentScore,
    },
    security: {
      admins,
      activeSessions,
      blockedCandidatesCount: candidates.filter(c => c.testStatus === 'BLOCKED').length,
    },
  });
});

// Admin Candidate Management: Unblock / Reset Warnings / Toggle Visibility
apiRouter.patch('/admin/candidates/:id/status', (req: Request, res: Response) => {
  if (!verifyAdmin(req, res)) return;
  const { id } = req.params;
  const { unblock, visibleToRecruiters } = req.body;

  const candidate = db.findCandidateById(id);
  if (!candidate) {
    return res.status(404).json({ error: 'Candidate not found' });
  }

  const updates: Partial<CandidateUser> = {};
  if (unblock === true) {
    updates.testStatus = candidate.testHistory?.length > 0 ? 'COMPLETED' : 'NOT_ATTEMPTED';
    updates.warningCount = 0;
    db.clearActiveSession(id);
  }
  if (typeof visibleToRecruiters === 'boolean') {
    updates.visibleToRecruiters = visibleToRecruiters;
  }

  const updated = db.updateCandidate(id, updates);
  const { password: _, ...safe } = updated!;
  return res.json({ success: true, candidate: safe });
});

// Admin Candidate Management: Delete Candidate
apiRouter.delete('/admin/candidates/:id', (req: Request, res: Response) => {
  if (!verifyAdmin(req, res)) return;
  const { id } = req.params;
  const deleted = db.deleteCandidate(id);
  if (!deleted) {
    return res.status(404).json({ error: 'Candidate not found' });
  }
  return res.json({ success: true });
});

// Admin Resume Management: Remove/Clear Candidate Uploaded Resume
apiRouter.delete('/admin/candidates/:id/resume', (req: Request, res: Response) => {
  if (!verifyAdmin(req, res)) return;
  const { id } = req.params;
  const candidate = db.findCandidateById(id);
  if (!candidate) {
    return res.status(404).json({ error: 'Candidate not found' });
  }

  const updated = db.updateCandidate(id, {
    resumeFileName: '',
    resumeText: '',
    claimedSkills: [],
    verifiedSkills: [],
    education: [],
    experience: [],
    projects: [],
  });
  const { password: _, ...safe } = updated!;
  return res.json({ success: true, candidate: safe });
});

// Admin Recruiter Management: Delete Recruiter
apiRouter.delete('/admin/recruiters/:id', (req: Request, res: Response) => {
  if (!verifyAdmin(req, res)) return;
  const { id } = req.params;
  const deleted = db.deleteRecruiter(id);
  if (!deleted) {
    return res.status(404).json({ error: 'Recruiter not found' });
  }
  return res.json({ success: true });
});

// Admin Job Management: Delete Job Record
apiRouter.delete('/admin/jobs/:id', (req: Request, res: Response) => {
  if (!verifyAdmin(req, res)) return;
  const { id } = req.params;
  const deleted = db.deleteRecruiterJob(id);
  if (!deleted) {
    return res.status(404).json({ error: 'Job record not found' });
  }
  return res.json({ success: true });
});

// Admin Security: Update Admin Password
apiRouter.post('/admin/security/change-password', (req: Request, res: Response) => {
  const admin = verifyAdmin(req, res);
  if (!admin) return;

  const { currentPassword, newPassword, confirmNewPassword } = req.body;
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Current password and new password are required.' });
  }
  if (newPassword.length < 8) {
    return res.status(400).json({ error: 'New Admin password must be at least 8 characters.' });
  }
  if (newPassword !== confirmNewPassword) {
    return res.status(400).json({ error: 'New password and confirmation do not match.' });
  }
  if (!verifyPassword(currentPassword, admin.passwordHash)) {
    return res.status(401).json({ error: 'Current Admin password is incorrect.' });
  }

  db.updateAdmin(admin.id, {
    passwordHash: hashPassword(newPassword),
  });

  return res.json({
    success: true,
    message: 'Admin password updated securely.',
  });
});
