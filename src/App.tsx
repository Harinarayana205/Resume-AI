import React, { useState, useEffect } from 'react';
import { Navbar, NavView } from './components/Navbar';
import { LandingPage } from './components/LandingPage';
import { CandidatePortalHub } from './components/CandidatePortalHub';
import { RecruiterPortalHub } from './components/RecruiterPortalHub';
import { AuthModal } from './components/AuthModal';
import { SkillSelectionModal } from './components/SkillSelectionModal';
import { TestEnvironment } from './components/TestEnvironment';
import { TestResultModal } from './components/TestResultModal';
import { PrivateAdminPortal } from './components/PrivateAdminPortal';
import {
  Role,
  CandidateUser,
  RecruiterUser,
  AdminUser,
  QuestionSummary,
  TestSubmissionResponse,
} from './types';

interface ActiveTestState {
  testId: string;
  skillName: string;
  skillType: 'programming' | 'technical';
  questions: QuestionSummary[];
  expiresAt: string;
  warningCount: number;
  blocked: boolean;
}

function getNormalizedAdminRoute(pathname: string, hash: string): '/secure-admin-login' | '/admin' | null {
  const normPath = pathname.replace(/\/+$/, '').toLowerCase();
  const normHash = hash.replace(/^#\/?/, '/').replace(/\/+$/, '').toLowerCase();

  if (normPath === '/secure-admin-login' || normHash === '/secure-admin-login') {
    return '/secure-admin-login';
  }
  if (
    normPath === '/admin' ||
    normPath === '/admin-console' ||
    normHash === '/admin' ||
    normHash === '/admin-console'
  ) {
    return '/admin';
  }
  return null;
}

export function App() {
  const [currentPath, setCurrentPath] = useState<string>(() => window.location.pathname);
  const [currentHash, setCurrentHash] = useState<string>(() => window.location.hash);
  const [currentView, setCurrentView] = useState<NavView>('LANDING');
  const [role, setRole] = useState<Role | null>(null);
  const [authToken, setAuthToken] = useState<string>(() => localStorage.getItem('resume_ai_auth_token') || '');
  const [candidate, setCandidate] = useState<CandidateUser | null>(null);
  const [recruiter, setRecruiter] = useState<RecruiterUser | null>(null);
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);

  // Auth Modal state
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(() => {
    return window.location.pathname.replace(/\/+$/, '').toLowerCase() === '/login';
  });
  const [authInitialRole, setAuthInitialRole] = useState<Role>('CANDIDATE');

  // Skill Selection Modal state
  const [skillModalOpen, setSkillModalOpen] = useState(false);
  const [preselectedSkill, setPreselectedSkill] = useState<string | null>(null);

  // Active Proctored Test state
  const [activeTest, setActiveTest] = useState<ActiveTestState | null>(null);

  // Post-Test Result Modal state
  const [testResult, setTestResult] = useState<TestSubmissionResponse | null>(null);

  // Global notification banner
  const [bannerError, setBannerError] = useState<string | null>(null);

  // Sync browser URL path and hash changes (popstate + hashchange + keyboard shortcut Ctrl+Shift+A for iframe preview)
  useEffect(() => {
    const handleLocationChange = () => {
      const newPath = window.location.pathname;
      const newHash = window.location.hash;
      setCurrentPath(newPath);
      setCurrentHash(newHash);
      if (newPath.replace(/\/+$/, '').toLowerCase() === '/login') {
        setAuthModalOpen(true);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.altKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        window.history.pushState({}, '', '/secure-admin-login');
        setCurrentPath('/secure-admin-login');
        setCurrentHash('');
      }
    };
    window.addEventListener('popstate', handleLocationChange);
    window.addEventListener('hashchange', handleLocationChange);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('popstate', handleLocationChange);
      window.removeEventListener('hashchange', handleLocationChange);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Restore saved session on mount (validates against backend DB)
  useEffect(() => {
    const savedToken = localStorage.getItem('resume_ai_auth_token') || '';
    const savedRole = localStorage.getItem('resume_ai_role') as Role | null;
    const savedCandidateId = localStorage.getItem('resume_ai_candidate_id');
    const savedRecruiterId = localStorage.getItem('resume_ai_recruiter_id');

    const headers: Record<string, string> = {};
    if (savedToken) {
      headers['Authorization'] = `Bearer ${savedToken}`;
    }

    if (savedToken) {
      fetch('/api/auth/me', { headers })
        .then(r => r.json())
        .then(data => {
          if (data.user && data.role) {
            setRole(data.role);
            if (data.role === 'CANDIDATE') setCandidate(data.user);
            if (data.role === 'RECRUITER') setRecruiter(data.user);
            if (data.role === 'ADMIN') setAdminUser(data.user);
          } else {
            localStorage.removeItem('resume_ai_auth_token');
            localStorage.removeItem('resume_ai_role');
            localStorage.removeItem('resume_ai_candidate_id');
            localStorage.removeItem('resume_ai_recruiter_id');
            setAuthToken('');
          }
        })
        .catch(() => {});
    } else if (savedRole === 'CANDIDATE' && savedCandidateId) {
      fetch(`/api/auth/me?candidateId=${savedCandidateId}`)
        .then(r => r.json())
        .then(data => {
          if (data.user) {
            setCandidate(data.user);
            setRole('CANDIDATE');
          }
        })
        .catch(() => {});
    } else if (savedRole === 'RECRUITER' && savedRecruiterId) {
      fetch(`/api/auth/me?recruiterId=${savedRecruiterId}`)
        .then(r => r.json())
        .then(data => {
          if (data.user) {
            setRecruiter(data.user);
            setRole('RECRUITER');
          }
        })
        .catch(() => {});
    }
  }, []);

  const handleOpenAuth = (targetRole: Role) => {
    setAuthInitialRole(targetRole === 'RECRUITER' ? 'RECRUITER' : 'CANDIDATE');
    setAuthModalOpen(true);
  };

  const handleAuthSuccess = (data: { user?: any; role: Role; token?: string }) => {
    setRole(data.role);
    localStorage.setItem('resume_ai_role', data.role);
    if (data.token) {
      setAuthToken(data.token);
      localStorage.setItem('resume_ai_auth_token', data.token);
    }

    if (window.location.pathname.replace(/\/+$/, '').toLowerCase() === '/login') {
      window.history.pushState({}, '', '/');
      setCurrentPath('/');
    }

    if (data.role === 'CANDIDATE' && data.user) {
      setCandidate(data.user);
      setRecruiter(null);
      setAdminUser(null);
      localStorage.setItem('resume_ai_candidate_id', data.user.id);
      setCurrentView('CANDIDATE_PORTAL');
    } else if (data.role === 'RECRUITER' && data.user) {
      setRecruiter(data.user);
      setCandidate(null);
      setAdminUser(null);
      localStorage.setItem('resume_ai_recruiter_id', data.user.id);
      setCurrentView('RECRUITER_PORTAL');
    }
  };

  const handleLogout = async () => {
    if (authToken) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${authToken}` },
        });
      } catch {
        // ignore
      }
    }
    setRole(null);
    setAuthToken('');
    setCandidate(null);
    setRecruiter(null);
    setAdminUser(null);
    setActiveTest(null);
    localStorage.removeItem('resume_ai_auth_token');
    localStorage.removeItem('resume_ai_role');
    localStorage.removeItem('resume_ai_candidate_id');
    localStorage.removeItem('resume_ai_recruiter_id');
    if (getNormalizedAdminRoute(window.location.pathname, window.location.hash)) {
      window.history.pushState({}, '', '/secure-admin-login');
      setCurrentPath('/secure-admin-login');
      setCurrentHash('');
    }
    setCurrentView('LANDING');
  };

  // Start a randomized skill verification test
  const handleStartTest = async (skillName: string, difficultyLevel?: string) => {
    if (!candidate) {
      handleOpenAuth('CANDIDATE');
      return;
    }

    setBannerError(null);
    setSkillModalOpen(false);

    try {
      const res = await fetch('/api/test/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          candidateId: candidate.id,
          skillName,
          difficultyLevel,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        if (data.blocked) {
          setCandidate({ ...candidate, testStatus: 'BLOCKED' });
        }
        setBannerError(data.error || 'No assessment is currently available.');
        return;
      }

      setActiveTest({
        testId: data.testId,
        skillName: data.skillName,
        skillType: data.skillType,
        questions: data.questions,
        expiresAt: data.expiresAt,
        warningCount: data.warningCount || 0,
        blocked: false,
      });
    } catch (err: any) {
      setBannerError(err.message || 'Network error starting test');
    }
  };

  // Submit test answers for real evaluation
  const handleSubmitTest = async (answers: Record<string, string>): Promise<TestSubmissionResponse> => {
    if (!candidate || !activeTest) {
      throw new Error('No active test session');
    }

    const res = await fetch('/api/test/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        candidateId: candidate.id,
        answers,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to submit test');
    }

    const meRes = await fetch(`/api/auth/me?candidateId=${candidate.id}`);
    const meData = await meRes.json();
    if (meData.user) {
      setCandidate(meData.user);
    }

    setActiveTest(null);
    setTestResult(data);
    return data;
  };

  // Toggle candidate profile visibility for recruiters
  const handleToggleVisibility = async (visible: boolean) => {
    if (!candidate) return;
    try {
      const res = await fetch('/api/candidate/visibility', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          candidateId: candidate.id,
          visibleToRecruiters: visible,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setCandidate({ ...candidate, visibleToRecruiters: data.visibleToRecruiters });
      }
    } catch (err) {
      console.error('Failed to update visibility:', err);
    }
  };

  // 1. PRIVATE ADMIN ROUTES (/secure-admin-login and /admin)
  // Completely unlinked from public UI; enforces role === 'ADMIN' and returns "Access Denied" to Candidate/Recruiter
  const adminRoute = getNormalizedAdminRoute(currentPath, currentHash);
  if (adminRoute) {
    return (
      <PrivateAdminPortal
        routeMode={adminRoute === '/admin' ? 'PORTAL' : 'LOGIN'}
        currentUserRole={role}
        adminUser={adminUser}
        authToken={authToken}
        onAdminAuthenticated={(user, token) => {
          setAdminUser(user);
          setRole('ADMIN');
          setCandidate(null);
          setRecruiter(null);
          if (token) {
            setAuthToken(token);
            localStorage.setItem('resume_ai_auth_token', token);
          }
          localStorage.setItem('resume_ai_role', 'ADMIN');
        }}
        onNavigateAdminPath={targetPath => {
          window.history.pushState({}, '', targetPath);
          setCurrentPath(targetPath);
          setCurrentHash('');
        }}
        onAdminLogout={handleLogout}
        onReturnToPublicSite={() => {
          window.history.pushState({}, '', '/');
          setCurrentPath('/');
          setCurrentHash('');
          if (role === 'CANDIDATE') {
            setCurrentView('CANDIDATE_PORTAL');
          } else if (role === 'RECRUITER') {
            setCurrentView('RECRUITER_PORTAL');
          } else {
            setCurrentView('LANDING');
          }
        }}
      />
    );
  }

  // 2. If currently inside an active proctored test, render full-screen TestEnvironment
  if (activeTest && candidate) {
    return (
      <TestEnvironment
        candidate={candidate}
        testId={activeTest.testId}
        skillName={activeTest.skillName}
        skillType={activeTest.skillType}
        questions={activeTest.questions}
        expiresAt={activeTest.expiresAt}
        initialWarnings={activeTest.warningCount}
        initialBlocked={activeTest.blocked}
        onSubmitTest={handleSubmitTest}
        onTestBlocked={() => {
          setCandidate({ ...candidate, testStatus: 'BLOCKED' });
        }}
        onExit={() => setActiveTest(null)}
      />
    );
  }

  const currentUserName =
    role === 'CANDIDATE'
      ? candidate?.name
      : role === 'RECRUITER'
      ? `${recruiter?.name} (${recruiter?.company})`
      : role === 'ADMIN'
      ? adminUser?.name
      : undefined;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Global Navigation Bar — Public UI shows ONLY Candidate & Recruiter */}
      <Navbar
        currentView={currentView}
        role={role === 'ADMIN' ? null : role}
        userName={role === 'ADMIN' ? undefined : currentUserName}
        onNavigate={view => {
          setBannerError(null);
          setCurrentView(view);
        }}
        onOpenAuth={handleOpenAuth}
        onLogout={handleLogout}
      />

      {/* Global Error Banner */}
      {bannerError && (
        <div className="bg-red-600 text-white px-4 py-2.5 text-xs font-semibold flex items-center justify-between max-w-7xl mx-auto w-full mt-2 rounded-xl shadow-md">
          <span>{bannerError}</span>
          <button
            onClick={() => setBannerError(null)}
            className="text-white/80 hover:text-white underline ml-4"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main View Router */}
      <main className="flex-1">
        {currentView === 'LANDING' && (
          <LandingPage
            onOpenAuth={handleOpenAuth}
            onNavigate={view => setCurrentView(view)}
            onAuthSuccess={handleAuthSuccess}
          />
        )}

        {currentView === 'CANDIDATE_PORTAL' && (
          <CandidatePortalHub
            candidate={candidate}
            onOpenAuth={() => handleOpenAuth('CANDIDATE')}
            onResumeUpdated={updated => setCandidate(updated)}
            onOpenSkillSelect={() => {
              if (!candidate) {
                handleOpenAuth('CANDIDATE');
                return;
              }
              setPreselectedSkill(null);
              setSkillModalOpen(true);
            }}
            onSelectSpecificSkill={skill => {
              if (!candidate) {
                handleOpenAuth('CANDIDATE');
                return;
              }
              setPreselectedSkill(skill);
              setSkillModalOpen(true);
            }}
            onToggleVisibility={handleToggleVisibility}
          />
        )}

        {currentView === 'RECRUITER_PORTAL' && (
          <RecruiterPortalHub
            recruiter={recruiter}
            onOpenAuth={() => handleOpenAuth('RECRUITER')}
          />
        )}
      </main>

      {/* Authentication Modal (Candidate | Recruiter Only) */}
      <AuthModal
        isOpen={authModalOpen}
        initialRole={authInitialRole}
        onClose={() => {
          setAuthModalOpen(false);
          if (window.location.pathname.replace(/\/+$/, '').toLowerCase() === '/login') {
            window.history.pushState({}, '', '/');
            setCurrentPath('/');
          }
        }}
        onSuccess={handleAuthSuccess}
      />

      {/* Skill Selection Modal for Verification Test */}
      {candidate && (
        <SkillSelectionModal
          isOpen={skillModalOpen}
          onClose={() => setSkillModalOpen(false)}
          candidate={candidate}
          initialSkill={preselectedSkill}
          onStartTest={handleStartTest}
        />
      )}

      {/* Post-Test Results Modal */}
      {testResult && (
        <TestResultModal
          isOpen={true}
          result={testResult}
          onClose={() => setTestResult(null)}
        />
      )}
    </div>
  );
}

export default App;
