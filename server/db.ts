import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { INITIAL_QUESTIONS, Question } from './seedQuestions.js';

/**
 * Securely hash a password using Node.js scrypt with a random 16-byte salt.
 */
export function hashPassword(plainPassword: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = crypto.scryptSync(plainPassword, salt, 64).toString('hex');
  return `scrypt$${salt}$${derivedKey}`;
}

/**
 * Verify a plain password against a stored scrypt hash using constant-time comparison.
 * Also supports upgrading legacy plaintext passwords if any exist in storage.
 */
export function verifyPassword(plainPassword: string, storedPassword: string): boolean {
  if (!plainPassword || !storedPassword) return false;
  if (storedPassword.startsWith('scrypt$')) {
    const parts = storedPassword.split('$');
    if (parts.length !== 3) return false;
    const [, salt, originalHashHex] = parts;
    const derivedKey = crypto.scryptSync(plainPassword, salt, 64);
    const originalBuffer = Buffer.from(originalHashHex, 'hex');
    if (derivedKey.length !== originalBuffer.length) return false;
    return crypto.timingSafeEqual(derivedKey, originalBuffer);
  }
  // Legacy fallback comparison for pre-existing records before hashing upgrade
  const a = Buffer.from(plainPassword, 'utf-8');
  const b = Buffer.from(storedPassword, 'utf-8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export interface EducationItem {
  degree: string;
  institution: string;
  year: string;
  gpa?: string;
}

export interface ExperienceItem {
  title: string;
  company: string;
  duration: string;
  details: string;
}

export interface ProjectItem {
  name: string;
  description: string;
  tech: string[];
}

export interface SkillScoreRecord {
  overallScore: number;
  status: 'VERIFIED' | 'NOT_VERIFIED';
  easyScore: number;
  mediumScore: number;
  hardScore: number;
  attemptedCount: number;
  totalCount: number;
  completionRate: number;
  performanceScore: number;
  testedAt: string;
}

export interface TestHistoryItem {
  testId: string;
  skillName: string;
  questionIds?: string[];
  startedAt: string;
  completedAt?: string;
  status: 'IN_PROGRESS' | 'COMPLETED' | 'BLOCKED';
  warningCount: number;
  overallScore: number;
  verificationStatus: 'VERIFIED' | 'NOT_VERIFIED' | 'BLOCKED';
  sectionBreakdown: {
    easy: { passed: number; total: number; percentage: number };
    medium: { passed: number; total: number; percentage: number };
    hard: { passed: number; total: number; percentage: number };
  };
  attemptedCount: number;
  totalCount: number;
  completionRate: number;
  performanceScore: number;
  finalScore: number;
}

export interface CandidateUser {
  id: string;
  role: 'CANDIDATE';
  name: string;
  email: string;
  password: string;
  branch: string;
  degree: string;
  resumeFileName?: string;
  resumeText: string;
  education: EducationItem[];
  experience: ExperienceItem[];
  projects: ProjectItem[];
  certifications: string[];
  claimedSkills: string[];
  verifiedSkills: string[];
  skillScores: Record<string, SkillScoreRecord>;
  attemptedQuestionIds: string[];
  testHistory: TestHistoryItem[];
  warningCount: number;
  testStatus: 'NOT_ATTEMPTED' | 'IN_PROGRESS' | 'COMPLETED' | 'BLOCKED';
  visibleToRecruiters: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface RecruiterUser {
  id: string;
  role: 'RECRUITER';
  name: string;
  email: string;
  password: string;
  company: string;
  createdAt: string;
}

export interface AdminUser {
  id: string;
  role: 'ADMIN';
  name: string;
  email: string;
  passwordHash: string;
  createdAt: string;
}

export interface AuthSessionToken {
  token: string;
  userId: string;
  email: string;
  role: 'CANDIDATE' | 'RECRUITER' | 'ADMIN';
  expiresAt: string;
}

export interface RecruiterJobRecord {
  id: string;
  recruiterId: string;
  jobTitle: string;
  jdText: string;
  parsedJD?: any;
  createdAt: string;
  updatedAt: string;
}

export interface PasswordResetToken {
  token: string;
  email: string;
  role: 'CANDIDATE' | 'RECRUITER';
  expiresAt: string;
}

export interface ActiveSession {
  testId: string;
  candidateId: string;
  skillName: string;
  skillType: 'programming' | 'technical';
  questionIds: string[];
  questionsSnapshot?: any[];
  startedAt: string;
  expiresAt: string;
  status: 'IN_PROGRESS' | 'COMPLETED' | 'BLOCKED';
  warningCount: number;
  answers: Record<string, string>;
}

export interface AdminConfig {
  verificationThreshold: number;
  testDurationMinutes: number;
  maxTabWarnings: number;
  incompletePenaltyEnabled: boolean;
}

export interface DatabaseSchema {
  candidates: CandidateUser[];
  recruiters: RecruiterUser[];
  admins: AdminUser[];
  authSessions: AuthSessionToken[];
  recruiterJobs: RecruiterJobRecord[];
  passwordResetTokens: PasswordResetToken[];
  questions: Question[];
  activeSessions: Record<string, ActiveSession>;
  config: AdminConfig;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'database.json');

const DEFAULT_CONFIG: AdminConfig = {
  verificationThreshold: 70,
  testDurationMinutes: 30,
  maxTabWarnings: 2,
  incompletePenaltyEnabled: true,
};

const DEMO_CANDIDATE_IDS = new Set([
  'cand_mech_rahul',
  'cand_cs_priya',
  'cand_ece_ananya',
  'cand_private_vikram',
  'cand_eee_vikram',
]);

const DEMO_RECRUITER_IDS = new Set([
  'rec_sarah_apex',
]);

class Database {
  private data: DatabaseSchema;

  constructor() {
    this.ensureDataDir();
    this.data = this.load();
    this.syncEnvAdminIfConfigured();
  }

  private ensureDataDir() {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
  }

  /**
   * If ADMIN_EMAIL and ADMIN_PASSWORD are provided via server environment variables,
   * store the hashed admin credentials securely. Never creates a demo admin account.
   */
  private syncEnvAdminIfConfigured() {
    const envEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const envPassword = process.env.ADMIN_PASSWORD;
    if (envEmail && envPassword && envPassword.length >= 6) {
      const existing = this.findAdminByEmail(envEmail);
      if (!existing) {
        this.createAdmin({
          id: 'admin_' + crypto.randomBytes(6).toString('hex'),
          role: 'ADMIN',
          name: 'Website Maintainer',
          email: envEmail,
          passwordHash: hashPassword(envPassword),
          createdAt: new Date().toISOString(),
        });
      }
    }
  }

  private load(): DatabaseSchema {
    try {
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        const parsed = JSON.parse(raw);

        // Remove any legacy demo/seeded candidates and recruiters, and ensure passwords are hashed
        const candidates: CandidateUser[] = Array.isArray(parsed.candidates)
          ? parsed.candidates
              .filter(
                (c: CandidateUser) =>
                  !DEMO_CANDIDATE_IDS.has(c.id) &&
                  !c.email?.endsWith('@demo.resumeai.io')
              )
              .map((c: CandidateUser) => ({
                ...c,
                password: c.password?.startsWith('scrypt$') ? c.password : hashPassword(c.password || ''),
              }))
          : [];

        const recruiters: RecruiterUser[] = Array.isArray(parsed.recruiters)
          ? parsed.recruiters
              .filter((r: RecruiterUser) => !DEMO_RECRUITER_IDS.has(r.id))
              .map((r: RecruiterUser) => ({
                ...r,
                password: r.password?.startsWith('scrypt$') ? r.password : hashPassword(r.password || ''),
              }))
          : [];

        const admins: AdminUser[] = Array.isArray(parsed.admins)
          ? parsed.admins.map((a: AdminUser) => ({
              ...a,
              role: 'ADMIN',
              passwordHash: a.passwordHash?.startsWith('scrypt$')
                ? a.passwordHash
                : hashPassword(a.passwordHash || ''),
            }))
          : [];

        // Ensure question bank has the full set of questions with options, correctAnswer, category, questionText
        const existingQuestions: Question[] = Array.isArray(parsed.questions) ? parsed.questions : [];
        const questionMap = new Map<string, Question>();
        for (const q of INITIAL_QUESTIONS) {
          questionMap.set(q.id, q);
        }
        for (const eq of existingQuestions) {
          if (eq.id && eq.id.startsWith('q_')) {
            questionMap.set(eq.id, {
              ...eq,
              category: eq.category || eq.skillName,
              questionText: eq.questionText || `${eq.title}: ${eq.description}`,
              options: eq.options || [],
              correctAnswer: eq.correctAnswer || (eq.sampleOutput || ''),
            });
          }
        }

        const cleanData: DatabaseSchema = {
          candidates,
          recruiters,
          admins,
          authSessions: Array.isArray(parsed.authSessions) ? parsed.authSessions : [],
          recruiterJobs: Array.isArray(parsed.recruiterJobs) ? parsed.recruiterJobs : [],
          passwordResetTokens: Array.isArray(parsed.passwordResetTokens) ? parsed.passwordResetTokens : [],
          questions: Array.from(questionMap.values()),
          activeSessions: parsed.activeSessions || {},
          config: parsed.config || DEFAULT_CONFIG,
        };

        this.save(cleanData);
        return cleanData;
      }
    } catch (err) {
      console.error('Failed to load database from disk, initializing fresh:', err);
    }

    const fresh: DatabaseSchema = {
      candidates: [],
      recruiters: [],
      admins: [],
      authSessions: [],
      recruiterJobs: [],
      passwordResetTokens: [],
      questions: INITIAL_QUESTIONS,
      activeSessions: {},
      config: DEFAULT_CONFIG,
    };
    this.save(fresh);
    return fresh;
  }

  public save(newData?: DatabaseSchema) {
    if (newData) {
      this.data = newData;
    }
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(this.data, null, 2), 'utf-8');
    } catch (err) {
      console.error('Failed to write database to disk:', err);
    }
  }

  // Candidate Operations
  public getCandidates(): CandidateUser[] {
    return this.data.candidates;
  }

  public findCandidateById(id: string): CandidateUser | undefined {
    return this.data.candidates.find(c => c.id === id);
  }

  public findCandidateByEmail(email: string): CandidateUser | undefined {
    return this.data.candidates.find(c => c.email.toLowerCase() === email.toLowerCase());
  }

  public createCandidate(candidate: CandidateUser): CandidateUser {
    this.data.candidates.push(candidate);
    this.save();
    return candidate;
  }

  public updateCandidate(id: string, updates: Partial<CandidateUser>): CandidateUser | undefined {
    const idx = this.data.candidates.findIndex(c => c.id === id);
    if (idx === -1) return undefined;
    this.data.candidates[idx] = {
      ...this.data.candidates[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.save();
    return this.data.candidates[idx];
  }

  public deleteCandidate(id: string): boolean {
    const idx = this.data.candidates.findIndex(c => c.id === id);
    if (idx === -1) return false;
    this.data.candidates.splice(idx, 1);
    delete this.data.activeSessions[id];
    if (this.data.authSessions) {
      this.data.authSessions = this.data.authSessions.filter(s => s.userId !== id);
    }
    this.save();
    return true;
  }

  // Recruiter Operations
  public getRecruiters(): RecruiterUser[] {
    return this.data.recruiters;
  }

  public findRecruiterById(id: string): RecruiterUser | undefined {
    return this.data.recruiters.find(r => r.id === id);
  }

  public findRecruiterByEmail(email: string): RecruiterUser | undefined {
    return this.data.recruiters.find(r => r.email.toLowerCase() === email.toLowerCase());
  }

  public createRecruiter(recruiter: RecruiterUser): RecruiterUser {
    this.data.recruiters.push(recruiter);
    this.save();
    return recruiter;
  }

  public updateRecruiter(id: string, updates: Partial<RecruiterUser>): RecruiterUser | undefined {
    const idx = this.data.recruiters.findIndex(r => r.id === id);
    if (idx === -1) return undefined;
    this.data.recruiters[idx] = {
      ...this.data.recruiters[idx],
      ...updates,
    };
    this.save();
    return this.data.recruiters[idx];
  }

  public deleteRecruiter(id: string): boolean {
    const idx = this.data.recruiters.findIndex(r => r.id === id);
    if (idx === -1) return false;
    this.data.recruiters.splice(idx, 1);
    if (this.data.recruiterJobs) {
      this.data.recruiterJobs = this.data.recruiterJobs.filter(j => j.recruiterId !== id);
    }
    if (this.data.authSessions) {
      this.data.authSessions = this.data.authSessions.filter(s => s.userId !== id);
    }
    this.save();
    return true;
  }

  // Admin Operations
  public getAdmins(): AdminUser[] {
    return this.data.admins || [];
  }

  public findAdminById(id: string): AdminUser | undefined {
    return (this.data.admins || []).find(a => a.id === id);
  }

  public findAdminByEmail(email: string): AdminUser | undefined {
    return (this.data.admins || []).find(a => a.email.toLowerCase() === email.toLowerCase());
  }

  public createAdmin(admin: AdminUser): AdminUser {
    if (!this.data.admins) {
      this.data.admins = [];
    }
    this.data.admins.push(admin);
    this.save();
    return admin;
  }

  public updateAdmin(id: string, updates: Partial<AdminUser>): AdminUser | undefined {
    if (!this.data.admins) return undefined;
    const idx = this.data.admins.findIndex(a => a.id === id);
    if (idx === -1) return undefined;
    this.data.admins[idx] = {
      ...this.data.admins[idx],
      ...updates,
    };
    this.save();
    return this.data.admins[idx];
  }

  // Auth Session Token Operations (Backend Role-Based Authorization)
  public createAuthSession(userId: string, email: string, role: 'CANDIDATE' | 'RECRUITER' | 'ADMIN'): AuthSessionToken {
    if (!this.data.authSessions) {
      this.data.authSessions = [];
    }
    // Prune expired sessions
    const now = Date.now();
    this.data.authSessions = this.data.authSessions.filter(
      s => new Date(s.expiresAt).getTime() > now
    );

    const session: AuthSessionToken = {
      token: crypto.randomBytes(32).toString('hex'),
      userId,
      email: email.toLowerCase(),
      role,
      expiresAt: new Date(now + 24 * 60 * 60 * 1000).toISOString(),
    };

    this.data.authSessions.push(session);
    this.save();
    return session;
  }

  public findAuthSession(token: string): AuthSessionToken | undefined {
    if (!token || !this.data.authSessions) return undefined;
    const now = Date.now();
    return this.data.authSessions.find(
      s => s.token === token && new Date(s.expiresAt).getTime() > now
    );
  }

  public revokeAuthSession(token: string) {
    if (!token || !this.data.authSessions) return;
    this.data.authSessions = this.data.authSessions.filter(s => s.token !== token);
    this.save();
  }

  // Recruiter Job Operations
  public getAllRecruiterJobs(): RecruiterJobRecord[] {
    return this.data.recruiterJobs || [];
  }

  public getJobsByRecruiter(recruiterId: string): RecruiterJobRecord[] {
    return (this.data.recruiterJobs || []).filter(j => j.recruiterId === recruiterId);
  }

  public saveRecruiterJob(job: RecruiterJobRecord): RecruiterJobRecord {
    if (!this.data.recruiterJobs) {
      this.data.recruiterJobs = [];
    }
    const existingIdx = this.data.recruiterJobs.findIndex(j => j.id === job.id);
    if (existingIdx >= 0) {
      this.data.recruiterJobs[existingIdx] = job;
    } else {
      this.data.recruiterJobs.unshift(job);
    }
    this.save();
    return job;
  }

  public deleteRecruiterJob(id: string): boolean {
    if (!this.data.recruiterJobs) return false;
    const idx = this.data.recruiterJobs.findIndex(j => j.id === id);
    if (idx === -1) return false;
    this.data.recruiterJobs.splice(idx, 1);
    this.save();
    return true;
  }

  public getAuthSessions(): AuthSessionToken[] {
    const now = Date.now();
    return (this.data.authSessions || []).filter(
      s => new Date(s.expiresAt).getTime() > now
    );
  }

  // Password Reset Token Operations
  public createPasswordResetToken(tokenRecord: PasswordResetToken) {
    if (!this.data.passwordResetTokens) {
      this.data.passwordResetTokens = [];
    }
    this.data.passwordResetTokens = this.data.passwordResetTokens.filter(
      t => !(t.email.toLowerCase() === tokenRecord.email.toLowerCase() && t.role === tokenRecord.role)
    );
    this.data.passwordResetTokens.push(tokenRecord);
    this.save();
  }

  public findPasswordResetToken(token: string, email: string, role: 'CANDIDATE' | 'RECRUITER'): PasswordResetToken | undefined {
    if (!this.data.passwordResetTokens) return undefined;
    return this.data.passwordResetTokens.find(
      t =>
        t.token === token &&
        t.email.toLowerCase() === email.toLowerCase() &&
        t.role === role &&
        new Date(t.expiresAt).getTime() > Date.now()
    );
  }

  public consumePasswordResetToken(token: string) {
    if (!this.data.passwordResetTokens) return;
    this.data.passwordResetTokens = this.data.passwordResetTokens.filter(t => t.token !== token);
    this.save();
  }

  // Question Operations
  public getQuestions(): Question[] {
    return this.data.questions;
  }

  public findQuestionById(id: string): Question | undefined {
    return this.data.questions.find(q => q.id === id);
  }

  public getQuestionsBySkill(skillName: string): Question[] {
    const activeQuestions = this.data.questions.filter(q => q.active);
    const skillLower = skillName.toLowerCase();

    const directMatches = activeQuestions.filter(
      q => q.skillName.toLowerCase() === skillLower || q.category?.toLowerCase() === skillLower
    );

    const progKeywords = ['python', 'java', 'c++', 'javascript', 'typescript', 'sql', 'c#', 'go', 'rust', 'php', 'ruby', 'html', 'css', 'react', 'node', 'algorithm', 'data structure', 'embedded c'];
    const isProg = directMatches.length > 0
      ? directMatches[0].skillType === 'programming'
      : progKeywords.some(k => skillLower.includes(k));

    const targetType: 'programming' | 'technical' = isProg ? 'programming' : 'technical';

    const directIds = new Set(directMatches.map(q => q.id));
    const broaderPool = activeQuestions
      .filter(q => q.skillType === targetType && !directIds.has(q.id))
      .map(q => ({
        ...q,
        skillName: skillName,
      }));

    return [...directMatches, ...broaderPool];
  }

  public addQuestion(question: Question): Question {
    this.data.questions.push(question);
    this.save();
    return question;
  }

  public updateQuestion(id: string, updates: Partial<Question>): Question | undefined {
    const idx = this.data.questions.findIndex(q => q.id === id);
    if (idx === -1) return undefined;
    this.data.questions[idx] = { ...this.data.questions[idx], ...updates };
    this.save();
    return this.data.questions[idx];
  }

  public deleteQuestion(id: string): boolean {
    const idx = this.data.questions.findIndex(q => q.id === id);
    if (idx === -1) return false;
    this.data.questions.splice(idx, 1);
    this.save();
    return true;
  }

  // Active Test Session Operations
  public getActiveSession(candidateId: string): ActiveSession | undefined {
    return this.data.activeSessions[candidateId];
  }

  public setActiveSession(candidateId: string, session: ActiveSession) {
    this.data.activeSessions[candidateId] = session;
    this.save();
  }

  public clearActiveSession(candidateId: string) {
    delete this.data.activeSessions[candidateId];
    this.save();
  }

  // Config Operations
  public getConfig(): AdminConfig {
    return this.data.config;
  }

  public updateConfig(updates: Partial<AdminConfig>): AdminConfig {
    this.data.config = { ...this.data.config, ...updates };
    this.save();
    return this.data.config;
  }
}

export const db = new Database();
