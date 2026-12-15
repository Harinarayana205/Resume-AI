import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  Lock,
  Mail,
  KeyRound,
  User,
  Plus,
  Trash2,
  Database,
  Settings,
  LogOut,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Users,
  Building2,
  Award,
  Search,
  LayoutDashboard,
  FileText,
  Briefcase,
  BarChart3,
  Eye,
  Unlock,
  RefreshCw,
  X,
} from 'lucide-react';
import { Role, AdminUser } from '../types';

export type AdminRouteMode = 'LOGIN' | 'PORTAL';

export type AdminSection =
  | 'DASHBOARD'
  | 'CANDIDATES'
  | 'RECRUITERS'
  | 'RESUMES'
  | 'JOBS'
  | 'ANALYTICS'
  | 'SECURITY';

interface PrivateAdminPortalProps {
  routeMode: AdminRouteMode;
  currentUserRole: Role | null;
  adminUser: AdminUser | null;
  authToken: string;
  onAdminAuthenticated: (user: AdminUser, token: string) => void;
  onNavigateAdminPath: (path: '/secure-admin-login' | '/admin') => void;
  onAdminLogout: () => void;
  onReturnToPublicSite: () => void;
}

export const PrivateAdminPortal: React.FC<PrivateAdminPortalProps> = ({
  routeMode,
  currentUserRole,
  adminUser,
  authToken,
  onAdminAuthenticated,
  onNavigateAdminPath,
  onAdminLogout,
  onReturnToPublicSite,
}) => {
  const [checkingAccess, setCheckingAccess] = useState(true);
  const [accessDenied, setAccessDenied] = useState(false);
  const [accessDeniedReason, setAccessDeniedReason] = useState(
    'Access Denied: Only an authenticated user whose role is ADMIN can access the Admin Portal.'
  );
  const [adminInitialized, setAdminInitialized] = useState(true);
  const [isSetupMode, setIsSetupMode] = useState(false);

  // Login / Setup Form State (Strictly empty, never pre-filled)
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  // Active Navigation Section in /admin
  const [activeSection, setActiveSection] = useState<AdminSection>('DASHBOARD');

  // Overview Data State from /api/admin/overview
  const [overviewLoading, setOverviewLoading] = useState(false);
  const [stats, setStats] = useState<any>({
    totalCandidates: 0,
    totalRecruiters: 0,
    totalResumes: 0,
    totalJobs: 0,
    totalQuestions: 0,
    passedTests: 0,
    failedTests: 0,
    blockedTests: 0,
    averageAssessmentScore: 0,
  });
  const [candidates, setCandidates] = useState<any[]>([]);
  const [recruiters, setRecruiters] = useState<any[]>([]);
  const [resumes, setResumes] = useState<any[]>([]);
  const [jobs, setJobs] = useState<any[]>([]);
  const [questions, setQuestions] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState<any>({
    branchDistribution: {},
    skillAnalytics: [],
    passedTests: 0,
    failedTests: 0,
    blockedTests: 0,
    averageAssessmentScore: 0,
  });
  const [securityInfo, setSecurityInfo] = useState<any>({
    admins: [],
    activeSessions: [],
    blockedCandidatesCount: 0,
  });
  const [config, setConfig] = useState<{
    verificationThreshold: number;
    testDurationMinutes: number;
    maxTabWarnings: number;
    incompletePenaltyEnabled: boolean;
  }>({
    verificationThreshold: 70,
    testDurationMinutes: 30,
    maxTabWarnings: 2,
    incompletePenaltyEnabled: true,
  });

  // Search & Filter states
  const [candidateSearch, setCandidateSearch] = useState('');
  const [recruiterSearch, setRecruiterSearch] = useState('');
  const [resumeSearch, setResumeSearch] = useState('');
  const [jobSearch, setJobSearch] = useState('');
  const [filterSkill, setFilterSkill] = useState('');
  const [jobSubTab, setJobSubTab] = useState<'RECRUITER_JOBS' | 'QUESTION_BANK'>('RECRUITER_JOBS');

  // Inspect Resume Modal state
  const [inspectCandidate, setInspectCandidate] = useState<any | null>(null);

  // New Question Form State
  const [newQSkill, setNewQSkill] = useState('Python');
  const [newQType, setNewQType] = useState<'programming' | 'technical'>('programming');
  const [newQDiff, setNewQDiff] = useState<'easy' | 'medium' | 'hard'>('easy');
  const [newQTitle, setNewQTitle] = useState('');
  const [newQDesc, setNewQDesc] = useState('');
  const [newQSampleIn, setNewQSampleIn] = useState('');
  const [newQSampleOut, setNewQSampleOut] = useState('');
  const [newQOptions, setNewQOptions] = useState('');
  const [qSuccessMsg, setQSuccessMsg] = useState('');

  // Security & Password Update State
  const [configSavedMsg, setConfigSavedMsg] = useState('');
  const [currentAdminPassword, setCurrentAdminPassword] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [confirmNewAdminPassword, setConfirmNewAdminPassword] = useState('');
  const [pwdMsg, setPwdMsg] = useState('');
  const [pwdError, setPwdError] = useState('');

  const loadAdminOverview = async (tokenToUse: string) => {
    if (!tokenToUse) return;
    setOverviewLoading(true);
    try {
      const headers = { Authorization: `Bearer ${tokenToUse}` };
      const res = await fetch('/api/admin/overview', { headers });
      if (res.status === 401 || res.status === 403) {
        setAccessDenied(true);
        return;
      }
      if (res.ok) {
        const data = await res.json();
        setStats(data.stats || {});
        setCandidates(data.candidates || []);
        setRecruiters(data.recruiters || []);
        setResumes(data.resumes || []);
        setJobs(data.jobs || []);
        setQuestions(data.questions || []);
        if (data.config) setConfig(data.config);
        if (data.analytics) setAnalytics(data.analytics);
        if (data.security) setSecurityInfo(data.security);
      }
    } catch (err) {
      console.error('Failed to load Admin Portal overview:', err);
    } finally {
      setOverviewLoading(false);
    }
  };

  // Verify access with backend on mount or role/token/route change
  useEffect(() => {
    // Requirement 7 & 8: If a Candidate or Recruiter tries to access /admin directly, return Access Denied
    if (routeMode === 'PORTAL' && (currentUserRole === 'CANDIDATE' || currentUserRole === 'RECRUITER')) {
      setAccessDenied(true);
      setAccessDeniedReason(
        `Access Denied: You are currently signed in with role "${currentUserRole}". Only users with role === "ADMIN" can access /admin.`
      );
      setCheckingAccess(false);
      return;
    }

    const verifyBackendAccess = async () => {
      setCheckingAccess(true);
      setAccessDenied(false);
      try {
        const headers: Record<string, string> = {};
        if (authToken) {
          headers['Authorization'] = `Bearer ${authToken}`;
        }
        const modeParam = routeMode === 'PORTAL' ? 'portal' : 'login';
        const res = await fetch(`/api/auth/admin-access-check?mode=${modeParam}`, { headers });
        const data = await res.json();

        setAdminInitialized(Boolean(data.adminInitialized));
        setIsSetupMode(!data.adminInitialized);

        if (res.status === 403 || data.accessDenied) {
          setAccessDenied(true);
          setAccessDeniedReason(
            data.error || 'Access Denied: Only users with role === "ADMIN" can access the Admin Portal.'
          );
          setCheckingAccess(false);
          return;
        }

        if (data.authenticated && data.role === 'ADMIN' && data.user) {
          onAdminAuthenticated(data.user, authToken);
          // If authenticated Admin visits /secure-admin-login, redirect them to /admin
          if (routeMode === 'LOGIN') {
            onNavigateAdminPath('/admin');
          }
          await loadAdminOverview(authToken);
        } else if (routeMode === 'PORTAL') {
          // Unauthenticated user trying to access /admin directly -> Access Denied
          setAccessDenied(true);
          setAccessDeniedReason(
            'Access Denied: You must authenticate as an ADMIN at /secure-admin-login to access /admin.'
          );
        }
      } catch (err) {
        console.error('Admin access verification failed:', err);
      } finally {
        setCheckingAccess(false);
      }
    };

    verifyBackendAccess();
  }, [currentUserRole, authToken, routeMode]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');

    if (!email.trim() || !password) {
      setAuthError('Please enter both Admin Email and Admin Password.');
      return;
    }

    setAuthLoading(true);
    try {
      const res = await fetch('/api/auth/admin-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });
      const data = await res.json();

      if (res.status === 403 || data.accessDenied) {
        setAccessDenied(true);
        setAccessDeniedReason(
          data.error || 'Access Denied: Only an authenticated user whose role is ADMIN can access the Admin Portal.'
        );
        return;
      }

      if (!res.ok) {
        throw new Error(data.error || 'Invalid Admin credentials.');
      }

      if (data.role !== 'ADMIN') {
        setAccessDenied(true);
        return;
      }

      setPassword('');
      onAdminAuthenticated(data.user, data.token);
      // Requirement 4: After successful authentication when session.role === "ADMIN", redirect to /admin
      onNavigateAdminPath('/admin');
      await loadAdminOverview(data.token);
    } catch (err: any) {
      setAuthError(err.message || 'Authentication failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleAdminInitialSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');

    if (!name.trim() || !email.trim() || !password) {
      setAuthError('All fields are required.');
      return;
    }
    if (password.length < 8) {
      setAuthError('Admin password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setAuthError('Password and Confirm Password do not match.');
      return;
    }

    setAuthLoading(true);
    try {
      const res = await fetch('/api/auth/admin-setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          password,
          confirmPassword,
        }),
      });
      const data = await res.json();

      if (res.status === 403 && data.accessDenied) {
        setAccessDenied(true);
        setAccessDeniedReason(data.error || 'Access Denied.');
        return;
      }

      if (!res.ok) {
        throw new Error(data.error || 'Admin setup failed.');
      }

      setAdminInitialized(true);
      setIsSetupMode(false);
      setPassword('');
      setConfirmPassword('');
      onAdminAuthenticated(data.user, data.token);
      onNavigateAdminPath('/admin');
      await loadAdminOverview(data.token);
    } catch (err: any) {
      setAuthError(err.message || 'Setup failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  // Candidate Actions
  const handleUnblockCandidate = async (candidateId: string) => {
    try {
      const res = await fetch(`/api/admin/candidates/${candidateId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ unblock: true }),
      });
      if (res.ok) {
        await loadAdminOverview(authToken);
      }
    } catch (err) {
      console.error('Failed to unblock candidate:', err);
    }
  };

  const handleToggleCandidateVisibility = async (candidateId: string, visible: boolean) => {
    try {
      const res = await fetch(`/api/admin/candidates/${candidateId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ visibleToRecruiters: visible }),
      });
      if (res.ok) {
        await loadAdminOverview(authToken);
      }
    } catch (err) {
      console.error('Failed to update candidate visibility:', err);
    }
  };

  const handleDeleteCandidate = async (candidateId: string) => {
    try {
      const res = await fetch(`/api/admin/candidates/${candidateId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.ok) {
        await loadAdminOverview(authToken);
      }
    } catch (err) {
      console.error('Failed to delete candidate:', err);
    }
  };

  const handleClearCandidateResume = async (candidateId: string) => {
    try {
      const res = await fetch(`/api/admin/candidates/${candidateId}/resume`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.ok) {
        if (inspectCandidate?.id === candidateId) {
          setInspectCandidate(null);
        }
        await loadAdminOverview(authToken);
      }
    } catch (err) {
      console.error('Failed to clear candidate resume:', err);
    }
  };

  // Recruiter Actions
  const handleDeleteRecruiter = async (recruiterId: string) => {
    try {
      const res = await fetch(`/api/admin/recruiters/${recruiterId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.ok) {
        await loadAdminOverview(authToken);
      }
    } catch (err) {
      console.error('Failed to delete recruiter:', err);
    }
  };

  // Job & Question Actions
  const handleDeleteJob = async (jobId: string) => {
    try {
      const res = await fetch(`/api/admin/jobs/${jobId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.ok) {
        await loadAdminOverview(authToken);
      }
    } catch (err) {
      console.error('Failed to delete job:', err);
    }
  };

  const handleCreateQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQTitle.trim() || !newQDesc.trim()) return;
    setQSuccessMsg('');

    const parsedOptions = newQOptions
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);

    try {
      const res = await fetch('/api/admin/questions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          skillName: newQSkill.trim(),
          category: newQSkill.trim(),
          skillType: newQType,
          difficulty: newQDiff,
          title: newQTitle.trim(),
          questionText: `${newQTitle.trim()}: ${newQDesc.trim()}`,
          description: newQDesc.trim(),
          options: parsedOptions,
          correctAnswer: newQSampleOut.trim(),
          sampleInput: newQSampleIn.trim(),
          sampleOutput: newQSampleOut.trim(),
          hiddenTestCases: [
            {
              input: newQSampleIn.trim(),
              expectedOutput: newQSampleOut.trim(),
            },
          ],
          active: true,
        }),
      });

      if (res.ok) {
        setNewQTitle('');
        setNewQDesc('');
        setNewQSampleIn('');
        setNewQSampleOut('');
        setNewQOptions('');
        setQSuccessMsg('Question added to the assessment bank.');
        await loadAdminOverview(authToken);
      }
    } catch (err) {
      console.error('Failed to create question:', err);
    }
  };

  const handleDeleteQuestion = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/questions/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.ok) {
        setQuestions(prev => prev.filter(q => q.id !== id));
      }
    } catch (err) {
      console.error('Failed to delete question:', err);
    }
  };

  // Security & Config Actions
  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setConfigSavedMsg('');
    try {
      const res = await fetch('/api/admin/config', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(config),
      });
      if (res.ok) {
        setConfigSavedMsg('Security and verification settings saved.');
        setTimeout(() => setConfigSavedMsg(''), 3500);
      }
    } catch (err) {
      console.error('Failed to save config:', err);
    }
  };

  const handleChangeAdminPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdMsg('');
    setPwdError('');
    try {
      const res = await fetch('/api/admin/security/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          currentPassword: currentAdminPassword,
          newPassword: newAdminPassword,
          confirmNewPassword: confirmNewAdminPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update password');
      }
      setCurrentAdminPassword('');
      setNewAdminPassword('');
      setConfirmNewAdminPassword('');
      setPwdMsg(data.message || 'Admin password updated securely.');
    } catch (err: any) {
      setPwdError(err.message || 'Failed to update password');
    }
  };

  if (checkingAccess) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <div className="w-10 h-10 rounded-2xl bg-indigo-500/20 border border-indigo-500/40 flex items-center justify-center mx-auto text-indigo-400 animate-pulse">
            <Lock className="w-5 h-5" />
          </div>
          <p className="text-sm font-semibold text-slate-300">Verifying Admin Authorization...</p>
        </div>
      </div>
    );
  }

  // Requirement 7 & 8: If Candidate or Recruiter (or unauthenticated user) tries to access /admin directly, return "Access Denied"
  if (
    accessDenied ||
    (routeMode === 'PORTAL' && (currentUserRole === 'CANDIDATE' || currentUserRole === 'RECRUITER'))
  ) {
    const isNonAdminUser = currentUserRole === 'CANDIDATE' || currentUserRole === 'RECRUITER';
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-slate-900 border border-red-500/40 rounded-2xl p-8 text-center shadow-2xl space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-red-500/15 border border-red-500/30 flex items-center justify-center mx-auto text-red-400">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <div className="text-xs font-bold uppercase tracking-widest text-red-400">
              HTTP 403 • Role Authorization Failure
            </div>
            <h1 className="text-2xl font-bold text-white">Access Denied</h1>
            <p className="text-xs text-slate-300 leading-relaxed">{accessDeniedReason}</p>
          </div>
          <div className="pt-2 flex flex-col gap-2.5">
            {!isNonAdminUser && (
              <button
                type="button"
                onClick={() => {
                  setAccessDenied(false);
                  onNavigateAdminPath('/secure-admin-login');
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Lock className="w-4 h-4" />
                Go to Admin Login (/secure-admin-login)
              </button>
            )}
            <button
              type="button"
              onClick={onReturnToPublicSite}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Return to Public Portal
            </button>
            {isNonAdminUser && (
              <button
                type="button"
                onClick={onAdminLogout}
                className="w-full py-2.5 px-4 rounded-xl bg-red-600/20 hover:bg-red-600/30 border border-red-500/30 text-red-300 text-xs font-semibold transition-colors cursor-pointer"
              >
                Sign Out of Current {currentUserRole} Session
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Requirement 1 & 3: When visiting /secure-admin-login (or if not yet authenticated as ADMIN), show the Admin Login page
  if (routeMode === 'LOGIN' || !adminUser || currentUserRole !== 'ADMIN') {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
          <div className="px-6 py-5 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-base font-bold text-white">Private Admin Authentication</h1>
                <p className="text-xs text-slate-400">
                  Restricted Maintainer Route • /secure-admin-login
                </p>
              </div>
            </div>
          </div>

          <div className="p-6 space-y-5">
            {authError && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 flex items-start gap-2.5 text-red-300 text-xs">
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <span>{authError}</span>
              </div>
            )}

            {!adminInitialized || isSetupMode ? (
              <form onSubmit={handleAdminInitialSetup} className="space-y-4">
                <div className="p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-200 text-xs leading-relaxed">
                  <strong>One-Time Maintainer Setup:</strong> No Admin credentials are hardcoded or pre-populated. Register the maintainer Admin account below (passwords are hashed with scrypt on the backend). After login, you will be redirected to <code>/admin</code>.
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Maintainer Full Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={e => setName(e.target.value)}
                      placeholder="Enter maintainer name"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-slate-300 text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Admin Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder="Enter admin email"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-slate-300 text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Admin Password (min 8 characters)
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      placeholder="Create strong admin password"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-slate-300 text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Confirm Admin Password
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={confirmPassword}
                      onChange={e => setConfirmPassword(e.target.value)}
                      placeholder="Confirm admin password"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-slate-300 text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm shadow-lg shadow-indigo-600/25 transition-all cursor-pointer disabled:opacity-50"
                >
                  {authLoading ? 'Configuring Admin Account...' : 'Create Admin & Continue to /admin'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleAdminLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Admin Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder="Enter registered admin email"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-slate-300 text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Admin Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      placeholder="Enter admin password"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-slate-300 text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm shadow-lg shadow-indigo-600/25 transition-all cursor-pointer disabled:opacity-50"
                >
                  {authLoading ? 'Authenticating...' : 'Sign In to Admin Portal (/admin)'}
                </button>
              </form>
            )}

            <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
              <span>Role-Based Access Control (ADMIN)</span>
              <button
                type="button"
                onClick={onReturnToPublicSite}
                className="text-slate-300 hover:text-white underline cursor-pointer"
              >
                Exit to Public Site
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Filtered lists
  const filteredCandidates = candidates.filter(c => {
    if (!candidateSearch.trim()) return true;
    const q = candidateSearch.toLowerCase();
    return (
      c.name?.toLowerCase().includes(q) ||
      c.email?.toLowerCase().includes(q) ||
      c.branch?.toLowerCase().includes(q) ||
      (c.claimedSkills || []).some((s: string) => s.toLowerCase().includes(q))
    );
  });

  const filteredRecruiters = recruiters.filter(r => {
    if (!recruiterSearch.trim()) return true;
    const q = recruiterSearch.toLowerCase();
    return (
      r.name?.toLowerCase().includes(q) ||
      r.email?.toLowerCase().includes(q) ||
      r.company?.toLowerCase().includes(q)
    );
  });

  const filteredResumes = resumes.filter(r => {
    if (!resumeSearch.trim()) return true;
    const q = resumeSearch.toLowerCase();
    return (
      r.name?.toLowerCase().includes(q) ||
      r.email?.toLowerCase().includes(q) ||
      r.branch?.toLowerCase().includes(q) ||
      r.resumeFileName?.toLowerCase().includes(q) ||
      (r.claimedSkills || []).some((s: string) => s.toLowerCase().includes(q))
    );
  });

  const filteredJobs = jobs.filter(j => {
    if (!jobSearch.trim()) return true;
    const q = jobSearch.toLowerCase();
    return (
      j.jobTitle?.toLowerCase().includes(q) ||
      j.recruiterName?.toLowerCase().includes(q) ||
      j.recruiterCompany?.toLowerCase().includes(q) ||
      j.jdText?.toLowerCase().includes(q)
    );
  });

  const filteredQuestions = questions.filter(q =>
    filterSkill
      ? q.skillName?.toLowerCase().includes(filterSkill.toLowerCase()) ||
        q.title?.toLowerCase().includes(filterSkill.toLowerCase())
      : true
  );

  const navItems: { id: AdminSection; label: string; icon: React.ReactNode; count?: number }[] = [
    {
      id: 'DASHBOARD',
      label: 'Admin Dashboard',
      icon: <LayoutDashboard className="w-4 h-4" />,
    },
    {
      id: 'CANDIDATES',
      label: 'Candidate Management',
      icon: <Users className="w-4 h-4" />,
      count: candidates.length,
    },
    {
      id: 'RECRUITERS',
      label: 'Recruiter Management',
      icon: <Building2 className="w-4 h-4" />,
      count: recruiters.length,
    },
    {
      id: 'RESUMES',
      label: 'Resume/Application Management',
      icon: <FileText className="w-4 h-4" />,
      count: resumes.length,
    },
    {
      id: 'JOBS',
      label: 'Job Management',
      icon: <Briefcase className="w-4 h-4" />,
      count: jobs.length,
    },
    {
      id: 'ANALYTICS',
      label: 'Reports/Analytics',
      icon: <BarChart3 className="w-4 h-4" />,
    },
    {
      id: 'SECURITY',
      label: 'Security',
      icon: <Settings className="w-4 h-4" />,
    },
  ];

  // Requirement 5 & 6: Full Admin Portal at /admin
  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 flex flex-col lg:flex-row">
      {/* Left Sidebar Navigation */}
      <aside className="w-full lg:w-72 bg-slate-900 text-white shrink-0 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-slate-800">
        <div>
          {/* Brand Header */}
          <div className="p-5 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-indigo-500/20 border border-indigo-500/40 flex items-center justify-center text-indigo-400">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-white">Admin Portal</div>
                <div className="text-[11px] text-slate-400 font-mono">/admin • ROLE: ADMIN</div>
              </div>
            </div>
          </div>

          {/* Authenticated Admin Profile Summary */}
          <div className="px-5 py-3.5 bg-slate-950/50 border-b border-slate-800">
            <div className="text-[11px] text-slate-400">Authenticated Maintainer</div>
            <div className="text-xs font-bold text-white truncate mt-0.5">{adminUser.name}</div>
            <div className="text-[11px] text-indigo-400 truncate">{adminUser.email}</div>
          </div>

          {/* Navigation Menu */}
          <nav className="p-3 space-y-1">
            {navItems.map(item => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveSection(item.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/25'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    {item.icon}
                    <span>{item.label}</span>
                  </span>
                  {typeof item.count === 'number' && (
                    <span
                      className={`text-[11px] font-mono px-2 py-0.5 rounded-md ${
                        isActive ? 'bg-indigo-700 text-white' : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Actions: Public Site & Logout */}
        <div className="p-4 border-t border-slate-800 space-y-2">
          <button
            type="button"
            onClick={onReturnToPublicSite}
            className="w-full py-2 px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            View Public Site
          </button>
          <button
            type="button"
            onClick={onAdminLogout}
            className="w-full py-2.5 px-3.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="bg-white border-b border-slate-200 px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-lg font-bold text-slate-900">
              {navItems.find(n => n.id === activeSection)?.label || 'Admin Portal'}
            </h1>
            <p className="text-xs text-slate-500">
              Real-time platform administration, user management, resume audit, and security controls
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => loadAdminOverview(authToken)}
              disabled={overviewLoading}
              className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${overviewLoading ? 'animate-spin' : ''}`} />
              Refresh Data
            </button>
            <button
              type="button"
              onClick={onAdminLogout}
              className="px-3.5 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Logout
            </button>
          </div>
        </header>

        {/* Content Body */}
        <main className="flex-1 p-6 overflow-y-auto space-y-6 max-w-7xl w-full mx-auto">
          {/* 1. ADMIN DASHBOARD */}
          {activeSection === 'DASHBOARD' && (
            <div className="space-y-6">
              {/* Primary KPI Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                  <div className="text-xs text-slate-500 font-semibold">Registered Candidates</div>
                  <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                    {stats.totalCandidates || 0}
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveSection('CANDIDATES')}
                    className="text-xs text-indigo-600 hover:underline mt-2 inline-block cursor-pointer"
                  >
                    Manage Candidates &rarr;
                  </button>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                  <div className="text-xs text-slate-500 font-semibold">Registered Recruiters</div>
                  <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                    {stats.totalRecruiters || 0}
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveSection('RECRUITERS')}
                    className="text-xs text-indigo-600 hover:underline mt-2 inline-block cursor-pointer"
                  >
                    Manage Recruiters &rarr;
                  </button>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                  <div className="text-xs text-slate-500 font-semibold">Submitted Resumes</div>
                  <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                    {stats.totalResumes || 0}
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveSection('RESUMES')}
                    className="text-xs text-indigo-600 hover:underline mt-2 inline-block cursor-pointer"
                  >
                    Inspect Resumes &rarr;
                  </button>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                  <div className="text-xs text-slate-500 font-semibold">Recruiter Job Postings</div>
                  <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                    {stats.totalJobs || 0}
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveSection('JOBS')}
                    className="text-xs text-indigo-600 hover:underline mt-2 inline-block cursor-pointer"
                  >
                    Manage Jobs &rarr;
                  </button>
                </div>
              </div>

              {/* Secondary KPI Row */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                  <div className="text-xs font-semibold text-slate-500">Question Bank Pool</div>
                  <div className="text-xl font-bold text-slate-900 mt-1 tabular-nums">
                    {stats.totalQuestions || 0} Active Questions
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Randomized 5-question non-repeating sets per candidate test
                  </p>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                  <div className="text-xs font-semibold text-slate-500">Verification Pass Rate</div>
                  <div className="text-xl font-bold text-emerald-700 mt-1 tabular-nums">
                    {stats.passedTests || 0} Passed / {(stats.passedTests || 0) + (stats.failedTests || 0)} Total
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Average Assessment Score: {stats.averageAssessmentScore || 0}%
                  </p>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                  <div className="text-xs font-semibold text-slate-500">Proctoring Security Status</div>
                  <div className="text-xl font-bold text-slate-900 mt-1 tabular-nums">
                    {stats.blockedTests || 0} Blocked Accounts
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Threshold: {config.verificationThreshold}% • Max Tab Warnings: {config.maxTabWarnings}
                  </p>
                </div>
              </div>

              {/* Recent Candidates & Recent Jobs Preview */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-sm font-bold text-slate-900">Recent Registered Candidates</h2>
                    <button
                      type="button"
                      onClick={() => setActiveSection('CANDIDATES')}
                      className="text-xs text-indigo-600 font-semibold hover:underline cursor-pointer"
                    >
                      View All
                    </button>
                  </div>
                  {candidates.length === 0 ? (
                    <p className="text-xs text-slate-500 py-6 text-center">
                      No candidates have registered yet.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100 text-xs">
                      {candidates.slice(0, 5).map(c => (
                        <div key={c.id} className="py-3 flex items-center justify-between gap-4">
                          <div>
                            <div className="font-bold text-slate-900">{c.name}</div>
                            <div className="text-slate-500">
                              {c.email} · {c.branch || 'No branch yet'}
                            </div>
                          </div>
                          <div className="text-right text-slate-600 tabular-nums">
                            <div>{c.verifiedSkills?.length || 0} Verified</div>
                            <div className="text-[11px] text-slate-400">
                              {c.claimedSkills?.length || 0} Claimed
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-sm font-bold text-slate-900">Recent Recruiter Job Descriptions</h2>
                    <button
                      type="button"
                      onClick={() => setActiveSection('JOBS')}
                      className="text-xs text-indigo-600 font-semibold hover:underline cursor-pointer"
                    >
                      View All
                    </button>
                  </div>
                  {jobs.length === 0 ? (
                    <p className="text-xs text-slate-500 py-6 text-center">
                      No job descriptions have been created by recruiters yet.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100 text-xs">
                      {jobs.slice(0, 5).map(j => (
                        <div key={j.id} className="py-3 flex items-center justify-between gap-4">
                          <div>
                            <div className="font-bold text-slate-900">{j.jobTitle}</div>
                            <div className="text-slate-500">
                              {j.recruiterName} · {j.recruiterCompany}
                            </div>
                          </div>
                          <div className="text-right text-slate-500">
                            {j.parsedJD?.requiredSkills?.length || 0} required skills
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 2. CANDIDATE MANAGEMENT */}
          {activeSection === 'CANDIDATES' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Candidate Management ({filteredCandidates.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    View registered candidates, inspect skills and test status, unblock accounts, or remove records
                  </p>
                </div>
                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={candidateSearch}
                    onChange={e => setCandidateSearch(e.target.value)}
                    placeholder="Search name, email, skill..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-slate-300 text-xs text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              {filteredCandidates.length === 0 ? (
                <div className="text-center py-12 text-xs text-slate-500">
                  No candidate records match your filter.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="py-3 px-3 font-semibold">Candidate</th>
                        <th className="py-3 px-3 font-semibold">Branch / Degree</th>
                        <th className="py-3 px-3 font-semibold">Skills (Verified / Claimed)</th>
                        <th className="py-3 px-3 font-semibold">Test Status</th>
                        <th className="py-3 px-3 font-semibold">Visibility</th>
                        <th className="py-3 px-3 font-semibold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredCandidates.map(c => (
                        <tr key={c.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-3">
                            <div className="font-bold text-slate-900">{c.name}</div>
                            <div className="text-slate-500">{c.email}</div>
                          </td>
                          <td className="py-3 px-3 text-slate-700">
                            <div>{c.branch || 'Not Specified'}</div>
                            {c.degree && <div className="text-slate-400 text-[11px]">{c.degree}</div>}
                          </td>
                          <td className="py-3 px-3 tabular-nums">
                            <span className="font-bold text-emerald-700">
                              {c.verifiedSkills?.length || 0} verified
                            </span>
                            <span className="text-slate-400"> · </span>
                            <span className="text-slate-700">
                              {c.claimedSkills?.length || 0} claimed
                            </span>
                          </td>
                          <td className="py-3 px-3">
                            <span
                              className={`font-semibold ${
                                c.testStatus === 'BLOCKED'
                                  ? 'text-red-600'
                                  : c.testStatus === 'COMPLETED'
                                  ? 'text-emerald-700'
                                  : 'text-slate-600'
                              }`}
                            >
                              {c.testStatus}
                            </span>
                            <div className="text-[11px] text-slate-400 tabular-nums">
                              Warnings: {c.warningCount || 0}
                            </div>
                          </td>
                          <td className="py-3 px-3">
                            <button
                              type="button"
                              onClick={() =>
                                handleToggleCandidateVisibility(c.id, !c.visibleToRecruiters)
                              }
                              className="text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
                            >
                              {c.visibleToRecruiters ? 'Public to Recruiters' : 'Private'}
                            </button>
                          </td>
                          <td className="py-3 px-3 text-right">
                            <div className="inline-flex items-center gap-2">
                              {c.resumeText && (
                                <button
                                  type="button"
                                  onClick={() => setInspectCandidate(c)}
                                  className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold cursor-pointer inline-flex items-center gap-1"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  Resume
                                </button>
                              )}
                              {(c.testStatus === 'BLOCKED' || (c.warningCount || 0) > 0) && (
                                <button
                                  type="button"
                                  onClick={() => handleUnblockCandidate(c.id)}
                                  className="px-2.5 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 font-semibold cursor-pointer inline-flex items-center gap-1"
                                >
                                  <Unlock className="w-3.5 h-3.5" />
                                  Unblock
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleDeleteCandidate(c.id)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                                title="Delete candidate"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* 3. RECRUITER MANAGEMENT */}
          {activeSection === 'RECRUITERS' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Recruiter Management ({filteredRecruiters.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Manage registered recruiter accounts and their associated company profiles
                  </p>
                </div>
                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={recruiterSearch}
                    onChange={e => setRecruiterSearch(e.target.value)}
                    placeholder="Search recruiter or company..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-slate-300 text-xs text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              {filteredRecruiters.length === 0 ? (
                <div className="text-center py-12 text-xs text-slate-500">
                  No registered recruiters found.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="py-3 px-3 font-semibold">Recruiter Name</th>
                        <th className="py-3 px-3 font-semibold">Email Address</th>
                        <th className="py-3 px-3 font-semibold">Company Name</th>
                        <th className="py-3 px-3 font-semibold">Posted Jobs</th>
                        <th className="py-3 px-3 font-semibold">Registered Date</th>
                        <th className="py-3 px-3 font-semibold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredRecruiters.map(r => (
                        <tr key={r.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-3 font-bold text-slate-900">{r.name}</td>
                          <td className="py-3 px-3 text-slate-600">{r.email}</td>
                          <td className="py-3 px-3 font-semibold text-emerald-700">{r.company}</td>
                          <td className="py-3 px-3 tabular-nums text-slate-700">
                            {r.jobsCount || 0} jobs
                          </td>
                          <td className="py-3 px-3 text-slate-500 tabular-nums">
                            {r.createdAt ? new Date(r.createdAt).toLocaleDateString() : '—'}
                          </td>
                          <td className="py-3 px-3 text-right">
                            <button
                              type="button"
                              onClick={() => handleDeleteRecruiter(r.id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                              title="Delete recruiter account"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* 4. RESUME / APPLICATION MANAGEMENT */}
          {activeSection === 'RESUMES' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Resume / Application Management ({filteredResumes.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Review all real uploaded candidate resumes, extracted skills, and verification status
                  </p>
                </div>
                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={resumeSearch}
                    onChange={e => setResumeSearch(e.target.value)}
                    placeholder="Search by candidate, file, skill..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-slate-300 text-xs text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              {filteredResumes.length === 0 ? (
                <div className="text-center py-12 text-xs text-slate-500">
                  No resumes have been submitted yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredResumes.map(c => (
                    <div
                      key={c.id}
                      className="p-4 rounded-xl border border-slate-200 hover:border-slate-300 bg-slate-50/50 flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-bold text-slate-900 text-sm">{c.name}</span>
                          <span className="text-slate-400">·</span>
                          <span className="text-slate-600">{c.email}</span>
                          <span className="text-slate-400">·</span>
                          <span className="font-mono text-indigo-600">
                            {c.resumeFileName || 'Uploaded_Resume.txt'}
                          </span>
                        </div>
                        <div className="text-xs text-slate-500">
                          {c.branch || 'Engineering'} {c.degree ? `— ${c.degree}` : ''}
                        </div>
                        <div className="text-xs text-slate-600 pt-1">
                          <span className="font-semibold text-emerald-700">
                            Verified ({c.verifiedSkills?.length || 0}):
                          </span>{' '}
                          {c.verifiedSkills?.length > 0 ? c.verifiedSkills.join(', ') : 'None yet'}
                          <span className="mx-2 text-slate-300">|</span>
                          <span className="font-semibold text-slate-700">
                            Claimed ({c.claimedSkills?.length || 0}):
                          </span>{' '}
                          {c.claimedSkills?.length > 0 ? c.claimedSkills.join(', ') : 'None'}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setInspectCandidate(c)}
                          className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          View Full Resume
                        </button>
                        <button
                          type="button"
                          onClick={() => handleClearCandidateResume(c.id)}
                          className="px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Clear Resume
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 5. JOB MANAGEMENT (& ASSESSMENT QUESTION BANK) */}
          {activeSection === 'JOBS' && (
            <div className="space-y-6">
              {/* Sub-navigation between Recruiter Jobs and Assessment Question Bank */}
              <div className="flex items-center gap-2 bg-white p-1.5 rounded-xl border border-slate-200 w-fit">
                <button
                  type="button"
                  onClick={() => setJobSubTab('RECRUITER_JOBS')}
                  className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    jobSubTab === 'RECRUITER_JOBS'
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Recruiter Job Postings ({jobs.length})
                </button>
                <button
                  type="button"
                  onClick={() => setJobSubTab('QUESTION_BANK')}
                  className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    jobSubTab === 'QUESTION_BANK'
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Assessment Question Bank ({questions.length})
                </button>
              </div>

              {jobSubTab === 'RECRUITER_JOBS' ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h2 className="text-base font-bold text-slate-900">
                        Recruiter Job Descriptions ({filteredJobs.length})
                      </h2>
                      <p className="text-xs text-slate-500">
                        All real job descriptions entered and validated by registered recruiters
                      </p>
                    </div>
                    <div className="relative w-full sm:w-72">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={jobSearch}
                        onChange={e => setJobSearch(e.target.value)}
                        placeholder="Search job title, company..."
                        className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-slate-300 text-xs text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                  </div>

                  {filteredJobs.length === 0 ? (
                    <div className="text-center py-12 text-xs text-slate-500">
                      No job descriptions have been created yet.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {filteredJobs.map(job => (
                        <div
                          key={job.id}
                          className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2"
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div>
                              <h3 className="text-sm font-bold text-slate-900">{job.jobTitle}</h3>
                              <div className="text-xs text-slate-500">
                                Posted by <strong>{job.recruiterName}</strong> ({job.recruiterCompany}) ·{' '}
                                {new Date(job.createdAt).toLocaleString()}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDeleteJob(job.id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                              title="Delete job description"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                          <p className="text-xs text-slate-700 whitespace-pre-wrap line-clamp-3 bg-white p-3 rounded-lg border border-slate-200/80">
                            {job.jdText}
                          </p>
                          {job.parsedJD && (
                            <div className="text-xs text-slate-600 flex flex-wrap gap-4 pt-1">
                              <div>
                                <span className="font-semibold text-slate-800">Required Skills:</span>{' '}
                                {job.parsedJD.requiredSkills?.length > 0
                                  ? job.parsedJD.requiredSkills.join(', ')
                                  : 'None specified'}
                              </div>
                              {job.parsedJD.preferredSkills?.length > 0 && (
                                <div>
                                  <span className="font-semibold text-slate-800">Preferred Skills:</span>{' '}
                                  {job.parsedJD.preferredSkills.join(', ')}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs h-fit">
                    <h2 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
                      <Plus className="w-4 h-4 text-indigo-600" />
                      Add Assessment Question
                    </h2>

                    {qSuccessMsg && (
                      <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>{qSuccessMsg}</span>
                      </div>
                    )}

                    <form onSubmit={handleCreateQuestion} className="space-y-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Skill Name
                        </label>
                        <input
                          type="text"
                          required
                          value={newQSkill}
                          onChange={e => setNewQSkill(e.target.value)}
                          placeholder="e.g. Python, Java, SQL, AutoCAD"
                          className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-xs text-gray-900"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Skill Type
                          </label>
                          <select
                            value={newQType}
                            onChange={e => setNewQType(e.target.value as any)}
                            className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-xs text-gray-900"
                          >
                            <option value="programming">Programming</option>
                            <option value="technical">Technical / Core</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Difficulty
                          </label>
                          <select
                            value={newQDiff}
                            onChange={e => setNewQDiff(e.target.value as any)}
                            className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-xs text-gray-900"
                          >
                            <option value="easy">Easy</option>
                            <option value="medium">Medium</option>
                            <option value="hard">Hard</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Question Title
                        </label>
                        <input
                          type="text"
                          required
                          value={newQTitle}
                          onChange={e => setNewQTitle(e.target.value)}
                          placeholder="Short descriptive title"
                          className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-xs text-gray-900"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Problem Statement
                        </label>
                        <textarea
                          rows={3}
                          required
                          value={newQDesc}
                          onChange={e => setNewQDesc(e.target.value)}
                          placeholder="Full problem description..."
                          className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-xs text-gray-900"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Answer Options (Comma-separated)
                        </label>
                        <input
                          type="text"
                          value={newQOptions}
                          onChange={e => setNewQOptions(e.target.value)}
                          placeholder="Option A, Option B, Option C, Option D"
                          className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-xs text-gray-900"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Sample Input
                          </label>
                          <input
                            type="text"
                            value={newQSampleIn}
                            onChange={e => setNewQSampleIn(e.target.value)}
                            className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-xs text-gray-900 font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Correct Answer / Output
                          </label>
                          <input
                            type="text"
                            required
                            value={newQSampleOut}
                            onChange={e => setNewQSampleOut(e.target.value)}
                            className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-xs text-gray-900 font-mono"
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer"
                      >
                        Add Question to Pool
                      </button>
                    </form>
                  </div>

                  <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                      <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                        <Database className="w-4 h-4 text-indigo-600" />
                        Active Question Pool ({filteredQuestions.length})
                      </h2>
                      <input
                        type="text"
                        value={filterSkill}
                        onChange={e => setFilterSkill(e.target.value)}
                        placeholder="Filter by skill or title..."
                        className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs text-gray-900"
                      />
                    </div>

                    <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
                      {filteredQuestions.map(q => (
                        <div
                          key={q.id}
                          className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-3"
                        >
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="font-mono text-slate-400">{q.id}</span>
                              <span className="font-semibold text-indigo-700">{q.skillName}</span>
                              <span className="text-slate-400">·</span>
                              <span className="uppercase text-[11px] font-semibold text-slate-600">
                                {q.difficulty}
                              </span>
                            </div>
                            <h3 className="text-xs font-bold text-slate-900">{q.title}</h3>
                            <p className="text-xs text-slate-600 line-clamp-2">{q.description}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteQuestion(q.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 6. REPORTS / ANALYTICS */}
          {activeSection === 'ANALYTICS' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                  <div className="text-xs text-slate-500 font-semibold">Tests Passed (Verified)</div>
                  <div className="text-2xl font-bold text-emerald-700 mt-1 tabular-nums">
                    {analytics.passedTests || 0}
                  </div>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                  <div className="text-xs text-slate-500 font-semibold">Tests Below Threshold</div>
                  <div className="text-2xl font-bold text-amber-700 mt-1 tabular-nums">
                    {analytics.failedTests || 0}
                  </div>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                  <div className="text-xs text-slate-500 font-semibold">Proctoring Violations</div>
                  <div className="text-2xl font-bold text-red-600 mt-1 tabular-nums">
                    {analytics.blockedTests || 0}
                  </div>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                  <div className="text-xs text-slate-500 font-semibold">Average Test Score</div>
                  <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                    {analytics.averageAssessmentScore || 0}%
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Engineering Branch Distribution */}
                <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
                  <h2 className="text-sm font-bold text-slate-900 mb-4">
                    Candidate Engineering Branch Distribution
                  </h2>
                  {Object.keys(analytics.branchDistribution || {}).length === 0 ? (
                    <p className="text-xs text-slate-500 py-6 text-center">
                      No candidate branch data available yet.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {Object.entries(analytics.branchDistribution || {}).map(
                        ([branch, count]: [string, any]) => {
                          const pct =
                            candidates.length > 0
                              ? Math.round((count / candidates.length) * 100)
                              : 0;
                          return (
                            <div key={branch} className="space-y-1 text-xs">
                              <div className="flex justify-between font-semibold text-slate-700">
                                <span>{branch}</span>
                                <span className="tabular-nums">
                                  {count} ({pct}%)
                                </span>
                              </div>
                              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-indigo-600 rounded-full"
                                  style={{ width: `${Math.max(6, pct)}%` }}
                                />
                              </div>
                            </div>
                          );
                        }
                      )}
                    </div>
                  )}
                </div>

                {/* Skill Claimed vs Verified Breakdown */}
                <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
                  <h2 className="text-sm font-bold text-slate-900 mb-4">
                    Skill Verification Conversion Report
                  </h2>
                  {(!analytics.skillAnalytics || analytics.skillAnalytics.length === 0) ? (
                    <p className="text-xs text-slate-500 py-6 text-center">
                      No skills have been extracted from candidate resumes yet.
                    </p>
                  ) : (
                    <div className="overflow-x-auto max-h-80">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                          <tr>
                            <th className="py-2.5 px-3 font-semibold">Skill</th>
                            <th className="py-2.5 px-3 font-semibold">Claimed</th>
                            <th className="py-2.5 px-3 font-semibold">Verified</th>
                            <th className="py-2.5 px-3 font-semibold text-right">Conversion Rate</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 tabular-nums">
                          {analytics.skillAnalytics.map((item: any) => (
                            <tr key={item.skill}>
                              <td className="py-2.5 px-3 font-bold text-slate-900">{item.skill}</td>
                              <td className="py-2.5 px-3 text-slate-600">{item.claimed}</td>
                              <td className="py-2.5 px-3 text-emerald-700 font-semibold">
                                {item.verified}
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono">
                                {item.verificationRate}%
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 7. SECURITY */}
          {activeSection === 'SECURITY' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Proctoring & Assessment Security Rules */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
                <h2 className="text-base font-bold text-slate-900 mb-1">
                  Verification & Proctoring Security Policy
                </h2>
                <p className="text-xs text-slate-500 mb-5">
                  Configure passing thresholds, anti-cheating tab switch limits, and test timers
                </p>

                {configSavedMsg && (
                  <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>{configSavedMsg}</span>
                  </div>
                )}

                <form onSubmit={handleSaveConfig} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Minimum Passing Score for VERIFIED Badge (%)
                    </label>
                    <input
                      type="number"
                      min={50}
                      max={100}
                      value={config.verificationThreshold}
                      onChange={e =>
                        setConfig({ ...config, verificationThreshold: Number(e.target.value) })
                      }
                      className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-sm text-gray-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Assessment Duration (Minutes)
                    </label>
                    <input
                      type="number"
                      min={5}
                      max={120}
                      value={config.testDurationMinutes}
                      onChange={e =>
                        setConfig({ ...config, testDurationMinutes: Number(e.target.value) })
                      }
                      className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-sm text-gray-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Maximum Tab Switch Warnings Before Automatic Block
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={5}
                      value={config.maxTabWarnings}
                      onChange={e =>
                        setConfig({ ...config, maxTabWarnings: Number(e.target.value) })
                      }
                      className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-sm text-gray-900"
                    />
                  </div>

                  <div className="flex items-center gap-2.5 pt-1">
                    <input
                      type="checkbox"
                      id="penaltyToggle"
                      checked={config.incompletePenaltyEnabled}
                      onChange={e =>
                        setConfig({ ...config, incompletePenaltyEnabled: e.target.checked })
                      }
                      className="w-4 h-4 rounded text-indigo-600"
                    />
                    <label htmlFor="penaltyToggle" className="text-xs text-slate-700">
                      Enforce incomplete test submission penalty
                    </label>
                  </div>

                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer"
                  >
                    Save Security Policy
                  </button>
                </form>
              </div>

              {/* Admin Password & Session Security */}
              <div className="space-y-6">
                <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
                  <h2 className="text-base font-bold text-slate-900 mb-1">
                    Update Admin Password
                  </h2>
                  <p className="text-xs text-slate-500 mb-4">
                    Passwords are hashed on the backend using scrypt and constant-time verification
                  </p>

                  {pwdMsg && (
                    <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>{pwdMsg}</span>
                    </div>
                  )}
                  {pwdError && (
                    <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-red-600" />
                      <span>{pwdError}</span>
                    </div>
                  )}

                  <form onSubmit={handleChangeAdminPassword} className="space-y-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Current Admin Password
                      </label>
                      <input
                        type="password"
                        required
                        value={currentAdminPassword}
                        onChange={e => setCurrentAdminPassword(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-xs text-gray-900"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        New Admin Password (min 8 characters)
                      </label>
                      <input
                        type="password"
                        required
                        minLength={8}
                        value={newAdminPassword}
                        onChange={e => setNewAdminPassword(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-xs text-gray-900"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Confirm New Admin Password
                      </label>
                      <input
                        type="password"
                        required
                        minLength={8}
                        value={confirmNewAdminPassword}
                        onChange={e => setConfirmNewAdminPassword(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-xs text-gray-900"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                    >
                      Update Admin Password
                    </button>
                  </form>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-3">
                  <h2 className="text-sm font-bold text-slate-900">
                    Active Authenticated Sessions ({securityInfo.activeSessions?.length || 0})
                  </h2>
                  <div className="divide-y divide-slate-100 text-xs max-h-48 overflow-y-auto">
                    {(securityInfo.activeSessions || []).map((s: any, idx: number) => (
                      <div key={idx} className="py-2 flex items-center justify-between">
                        <div>
                          <span className="font-semibold text-slate-800">{s.email}</span>
                          <span className="text-slate-400"> · </span>
                          <span className="font-mono text-indigo-600">{s.role}</span>
                        </div>
                        <span className="text-slate-400 tabular-nums">
                          Expires {new Date(s.expiresAt).toLocaleTimeString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Modal to Inspect Full Uploaded Resume */}
      {inspectCandidate && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {inspectCandidate.name} — {inspectCandidate.resumeFileName || 'Resume'}
                </h3>
                <p className="text-xs text-slate-500">
                  {inspectCandidate.email} · {inspectCandidate.branch || 'Engineering'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectCandidate(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-4 text-xs">
              <div>
                <div className="font-semibold text-slate-700 mb-1">Claimed Skills:</div>
                <div className="text-slate-600">
                  {inspectCandidate.claimedSkills?.length > 0
                    ? inspectCandidate.claimedSkills.join(', ')
                    : 'None'}
                </div>
              </div>
              <div>
                <div className="font-semibold text-slate-700 mb-1">Extracted Resume Text:</div>
                <pre className="p-4 rounded-xl bg-slate-50 border border-slate-200 font-mono text-[11px] text-slate-800 whitespace-pre-wrap leading-relaxed max-h-96 overflow-y-auto">
                  {inspectCandidate.resumeText || 'No resume text available.'}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
