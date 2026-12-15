import React, { useState } from 'react';
import {
  ShieldCheck,
  CheckCircle2,
  Code2,
  Cpu,
  Wrench,
  FileText,
  Lock,
  ArrowRight,
  Layers,
  Award,
  AlertTriangle,
  Sparkles,
  Building2,
  UserCheck,
  Mail,
  User,
  AlertCircle,
  KeyRound,
  ArrowLeft,
} from 'lucide-react';
import { Role } from '../types';
import { NavView } from './Navbar';

interface LandingPageProps {
  onOpenAuth: (role: Role) => void;
  onNavigate: (view: NavView) => void;
  onAuthSuccess: (data: { user?: any; role: Role; token?: string }) => void;
}

type InlineAuthMode = 'LOGIN' | 'REGISTER' | 'FORGOT_VERIFY' | 'FORGOT_RESET';

export const LandingPage: React.FC<LandingPageProps> = ({
  onOpenAuth,
  onNavigate,
  onAuthSuccess,
}) => {
  const [authRole, setAuthRole] = useState<'CANDIDATE' | 'RECRUITER'>('CANDIDATE');
  const [viewMode, setViewMode] = useState<InlineAuthMode>('LOGIN');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const switchRole = (newRole: 'CANDIDATE' | 'RECRUITER') => {
    setAuthRole(newRole);
    setError('');
    setSuccessMessage('');
    if (viewMode === 'FORGOT_RESET') {
      setViewMode('FORGOT_VERIFY');
      setResetToken('');
    }
  };

  const switchMode = (mode: InlineAuthMode) => {
    setViewMode(mode);
    setError('');
    setSuccessMessage('');
    setPassword('');
    setConfirmPassword('');
    setNewPassword('');
    setConfirmNewPassword('');
  };

  const handleInlineAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    if (viewMode === 'REGISTER') {
      if (!name.trim()) {
        setError('Please enter your Full Name.');
        return;
      }
      if (authRole === 'RECRUITER' && !company.trim()) {
        setError('Please enter your Company Name.');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Password and Confirm Password do not match.');
        return;
      }
    }

    setLoading(true);
    try {
      let endpoint = '/api/auth/login';
      let payload: Record<string, any> = {
        email: email.trim(),
        password,
        role: authRole,
      };

      if (viewMode === 'REGISTER') {
        if (authRole === 'CANDIDATE') {
          endpoint = '/api/auth/candidate-register';
          payload = {
            name: name.trim(),
            email: email.trim(),
            password,
            confirmPassword,
          };
        } else {
          endpoint = '/api/auth/recruiter-register';
          payload = {
            name: name.trim(),
            email: email.trim(),
            company: company.trim(),
            password,
            confirmPassword,
          };
        }
      }

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Authentication failed');
      onAuthSuccess({ user: data.user, role: data.role, token: data.token });
    } catch (err: any) {
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyForgotEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    if (!email.trim()) {
      setError('Please enter your registered email address.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/forgot-password/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), role: authRole }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Account verification failed.');

      setResetToken(data.resetToken);
      setSuccessMessage(data.message || 'Account verified. Please enter your new password.');
      setViewMode('FORGOT_RESET');
    } catch (err: any) {
      setError(err.message || 'Verification failed');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    if (!newPassword || newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setError('New password and Confirm password do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/forgot-password/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          role: authRole,
          resetToken,
          newPassword,
          confirmPassword: confirmNewPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Password reset failed.');

      setResetToken('');
      setNewPassword('');
      setConfirmNewPassword('');
      setPassword('');
      setViewMode('LOGIN');
      setSuccessMessage(data.message || 'Password reset successfully. Please sign in with your new password.');
    } catch (err: any) {
      setError(err.message || 'Password reset failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-20 lg:pt-16 lg:pb-24 border-b border-slate-800/80">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-900/30 via-slate-950 to-slate-950 pointer-events-none" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left Column: Value Proposition */}
            <div className="lg:col-span-7 text-left">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 text-xs font-semibold mb-6">
                <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                <span>Multi-Disciplinary Engineering & Technical Skill Verification</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[1.12]">
                Verify Skills.{' '}
                <span className="bg-gradient-to-r from-indigo-400 via-violet-400 to-emerald-400 bg-clip-text text-transparent">
                  Build Trust.
                </span>{' '}
                Hire Better.
              </h1>

              <p className="mt-6 text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
                Stop relying on unverified resume keywords. Resume AI extracts claimed skills from real resumes,
                verifies candidates through randomized assessments with anti-cheat proctoring, and matches verified
                talent to real recruiter job descriptions.
              </p>

              {/* Direct Portal Navigation Buttons */}
              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <button
                  onClick={() => onNavigate('CANDIDATE_PORTAL')}
                  className="px-6 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm shadow-lg shadow-indigo-600/25 flex items-center gap-2 transition-all cursor-pointer"
                >
                  <UserCheck className="w-4 h-4" />
                  Candidate Portal
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  onClick={() => onNavigate('RECRUITER_PORTAL')}
                  className="px-6 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm shadow-lg shadow-emerald-600/25 flex items-center gap-2 transition-all cursor-pointer"
                >
                  <Building2 className="w-4 h-4" />
                  Recruiter Portal
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              {/* Key Highlights */}
              <div className="mt-10 grid grid-cols-2 sm:grid-cols-4 gap-3 pt-8 border-t border-slate-800/80">
                <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-3.5">
                  <div className="text-xl font-bold text-white">Real Data</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">Actual Resumes & JDs Only</div>
                </div>
                <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-3.5">
                  <div className="text-xl font-bold text-emerald-400">&ge; 70%</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">Strict Verification Threshold</div>
                </div>
                <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-3.5">
                  <div className="text-xl font-bold text-indigo-400">Dynamic Pool</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">Non-Repeating Question Bank</div>
                </div>
                <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-3.5">
                  <div className="text-xl font-bold text-amber-400">Proctored</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">Anti-Tab-Switch Enforcement</div>
                </div>
              </div>
            </div>

            {/* Right Column: Candidate & Recruiter Sign In / Registration Card */}
            <div className="lg:col-span-5">
              <div className="bg-white text-slate-900 rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
                <div className="bg-slate-900 px-6 py-4 text-white flex items-center justify-between border-b border-slate-800">
                  <div>
                    <h2 className="text-base font-bold">
                      {viewMode === 'LOGIN' && (authRole === 'CANDIDATE' ? 'Candidate Sign In' : 'Recruiter Sign In')}
                      {viewMode === 'REGISTER' &&
                        (authRole === 'CANDIDATE' ? 'Create Candidate Account' : 'Create Recruiter Account')}
                      {(viewMode === 'FORGOT_VERIFY' || viewMode === 'FORGOT_RESET') &&
                        (authRole === 'CANDIDATE' ? 'Candidate Password Reset' : 'Recruiter Password Reset')}
                    </h2>
                    <p className="text-xs text-slate-400">
                      {viewMode === 'LOGIN' && 'Sign in with your registered credentials'}
                      {viewMode === 'REGISTER' && 'Register with your real profile information'}
                      {viewMode === 'FORGOT_VERIFY' && 'Enter your registered email to reset your password'}
                      {viewMode === 'FORGOT_RESET' && 'Set your new password'}
                    </p>
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                    {authRole}
                  </span>
                </div>

                {/* Role Switcher — ONLY Candidate and Recruiter */}
                <div className="grid grid-cols-2 bg-slate-100 p-1.5 gap-1.5 border-b border-slate-200">
                  <button
                    type="button"
                    onClick={() => switchRole('CANDIDATE')}
                    className={`flex items-center justify-center gap-1.5 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                      authRole === 'CANDIDATE'
                        ? 'bg-white text-indigo-600 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    Candidate
                  </button>
                  <button
                    type="button"
                    onClick={() => switchRole('RECRUITER')}
                    className={`flex items-center justify-center gap-1.5 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                      authRole === 'RECRUITER'
                        ? 'bg-white text-emerald-600 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Building2 className="w-3.5 h-3.5" />
                    Recruiter
                  </button>
                </div>

                <div className="p-6">
                  {error && (
                    <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2 text-red-700 text-xs">
                      <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                      <span>{error}</span>
                    </div>
                  )}

                  {successMessage && (
                    <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-2 text-emerald-800 text-xs">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{successMessage}</span>
                    </div>
                  )}

                  {viewMode === 'FORGOT_VERIFY' && (
                    <form onSubmit={handleVerifyForgotEmail} className="space-y-3.5">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Registered Email Address
                        </label>
                        <div className="relative">
                          <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
                          <input
                            type="email"
                            required
                            value={email}
                            onChange={e => setEmail(e.target.value)}
                            placeholder="Enter your registered email"
                            className="w-full pl-10 pr-4 py-2 bg-white border border-slate-300 rounded-xl text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={loading}
                        className={`w-full py-2.5 px-4 rounded-xl font-bold text-sm text-white shadow-md transition-all cursor-pointer disabled:opacity-50 ${
                          authRole === 'RECRUITER'
                            ? 'bg-emerald-600 hover:bg-emerald-500'
                            : 'bg-indigo-600 hover:bg-indigo-500'
                        }`}
                      >
                        {loading ? 'Verifying...' : 'Verify Account'}
                      </button>

                      <div className="text-center pt-1">
                        <button
                          type="button"
                          onClick={() => switchMode('LOGIN')}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" />
                          Back to Sign In
                        </button>
                      </div>
                    </form>
                  )}

                  {viewMode === 'FORGOT_RESET' && (
                    <form onSubmit={handleResetPassword} className="space-y-3.5">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Verified Email
                        </label>
                        <input
                          type="email"
                          disabled
                          value={email}
                          className="w-full px-3.5 py-2 bg-slate-100 border border-slate-200 rounded-xl text-sm text-gray-700"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Create New Password
                        </label>
                        <div className="relative">
                          <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
                          <input
                            type="password"
                            required
                            minLength={6}
                            value={newPassword}
                            onChange={e => setNewPassword(e.target.value)}
                            placeholder="New password (min 6 characters)"
                            className="w-full pl-10 pr-4 py-2 bg-white border border-slate-300 rounded-xl text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Confirm New Password
                        </label>
                        <div className="relative">
                          <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
                          <input
                            type="password"
                            required
                            minLength={6}
                            value={confirmNewPassword}
                            onChange={e => setConfirmNewPassword(e.target.value)}
                            placeholder="Confirm new password"
                            className="w-full pl-10 pr-4 py-2 bg-white border border-slate-300 rounded-xl text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={loading}
                        className={`w-full py-2.5 px-4 rounded-xl font-bold text-sm text-white shadow-md transition-all cursor-pointer disabled:opacity-50 ${
                          authRole === 'RECRUITER'
                            ? 'bg-emerald-600 hover:bg-emerald-500'
                            : 'bg-indigo-600 hover:bg-indigo-500'
                        }`}
                      >
                        {loading ? 'Resetting Password...' : 'Reset Password'}
                      </button>

                      <div className="text-center pt-1">
                        <button
                          type="button"
                          onClick={() => switchMode('LOGIN')}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" />
                          Back to Sign In
                        </button>
                      </div>
                    </form>
                  )}

                  {(viewMode === 'LOGIN' || viewMode === 'REGISTER') && (
                    <form onSubmit={handleInlineAuth} className="space-y-3.5">
                      {viewMode === 'REGISTER' && (
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Full Name</label>
                          <div className="relative">
                            <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
                            <input
                              type="text"
                              required
                              value={name}
                              onChange={e => setName(e.target.value)}
                              placeholder="Enter your full name"
                              className="w-full pl-10 pr-4 py-2 bg-white border border-slate-300 rounded-xl text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            />
                          </div>
                        </div>
                      )}

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Email Address</label>
                        <div className="relative">
                          <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
                          <input
                            type="email"
                            required
                            value={email}
                            onChange={e => setEmail(e.target.value)}
                            placeholder="Enter your email address"
                            className="w-full pl-10 pr-4 py-2 bg-white border border-slate-300 rounded-xl text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                          />
                        </div>
                      </div>

                      {viewMode === 'REGISTER' && authRole === 'RECRUITER' && (
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Company Name</label>
                          <div className="relative">
                            <Building2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
                            <input
                              type="text"
                              required
                              value={company}
                              onChange={e => setCompany(e.target.value)}
                              placeholder="Enter your company name"
                              className="w-full pl-10 pr-4 py-2 bg-white border border-slate-300 rounded-xl text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            />
                          </div>
                        </div>
                      )}

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="block text-xs font-bold text-slate-700">Password</label>
                          {viewMode === 'LOGIN' && (
                            <button
                              type="button"
                              onClick={() => switchMode('FORGOT_VERIFY')}
                              className="text-xs font-semibold text-indigo-600 hover:text-indigo-500"
                            >
                              Forgot Password?
                            </button>
                          )}
                        </div>
                        <div className="relative">
                          <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
                          <input
                            type="password"
                            required
                            value={password}
                            onChange={e => setPassword(e.target.value)}
                            placeholder={viewMode === 'REGISTER' ? 'Create password (min 6 chars)' : 'Enter your password'}
                            className="w-full pl-10 pr-4 py-2 bg-white border border-slate-300 rounded-xl text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                          />
                        </div>
                      </div>

                      {viewMode === 'REGISTER' && (
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Confirm Password</label>
                          <div className="relative">
                            <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
                            <input
                              type="password"
                              required
                              value={confirmPassword}
                              onChange={e => setConfirmPassword(e.target.value)}
                              placeholder="Confirm your password"
                              className="w-full pl-10 pr-4 py-2 bg-white border border-slate-300 rounded-xl text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            />
                          </div>
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={loading}
                        className={`w-full py-2.5 px-4 rounded-xl font-bold text-sm text-white shadow-md transition-all cursor-pointer disabled:opacity-50 ${
                          authRole === 'RECRUITER'
                            ? 'bg-emerald-600 hover:bg-emerald-500'
                            : 'bg-indigo-600 hover:bg-indigo-500'
                        }`}
                      >
                        {loading
                          ? 'Authenticating...'
                          : viewMode === 'REGISTER'
                          ? `Create ${authRole === 'CANDIDATE' ? 'Candidate' : 'Recruiter'} Account`
                          : `Sign In as ${authRole === 'CANDIDATE' ? 'Candidate' : 'Recruiter'}`}
                      </button>

                      <div className="text-center pt-2 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => switchMode(viewMode === 'REGISTER' ? 'LOGIN' : 'REGISTER')}
                          className="text-xs font-semibold text-indigo-600 hover:text-indigo-500"
                        >
                          {viewMode === 'REGISTER'
                            ? 'Already have an account? Sign In'
                            : 'Need an account? Create Account / Register'}
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Supported Engineering Disciplines */}
      <section className="py-16 bg-slate-900/50 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-white">
              Built for All Engineering & Technical Branches
            </h2>
            <p className="mt-3 text-sm text-slate-400">
              Whether a candidate writes Python & SQL or designs with SolidWorks, ANSYS, Verilog, and PLC Systems,
              Resume AI adapts its verification engine to their actual uploaded resume.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 hover:border-indigo-500/40 transition-colors">
              <div className="w-11 h-11 rounded-xl bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400 mb-4">
                <Code2 className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white">CSE / IT / Data Science</h3>
              <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                Live code execution against hidden test cases with stdout, stderr, and runtime metrics.
              </p>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {['Python', 'Java', 'C++', 'JavaScript', 'SQL', 'DSA', 'Machine Learning'].map(s => (
                  <span
                    key={s}
                    className="text-[11px] px-2.5 py-1 rounded-md bg-slate-800 text-slate-300 border border-slate-700"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 hover:border-amber-500/40 transition-colors">
              <div className="w-11 h-11 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 mb-4">
                <Wrench className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white">Mechanical Engineering</h3>
              <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                Practical engineering problem solving, numerical calculations, FEA boundary validation, and G-code/CAD
                verification.
              </p>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {['SolidWorks', 'AutoCAD', 'ANSYS', 'Thermodynamics', 'Machine Design', 'CAD/CAM'].map(s => (
                  <span
                    key={s}
                    className="text-[11px] px-2.5 py-1 rounded-md bg-slate-800 text-slate-300 border border-slate-700"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 hover:border-emerald-500/40 transition-colors">
              <div className="w-11 h-11 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mb-4">
                <Cpu className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white">ECE & Electrical (EEE)</h3>
              <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                Hardware logic verification, Embedded C register programming, Verilog RTL, and power systems analysis.
              </p>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {['Embedded C', 'VLSI', 'Verilog', 'PLC', 'Power Systems', 'Control Systems', 'PCB Design'].map(s => (
                  <span
                    key={s}
                    className="text-[11px] px-2.5 py-1 rounded-md bg-slate-800 text-slate-300 border border-slate-700"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Verification Architecture */}
      <section className="py-16 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-white">
              End-to-End Verification & Recruiter Matching Workflow
            </h2>
            <p className="mt-3 text-sm text-slate-400">
              Every step is driven by real candidate submissions and real recruiter job descriptions.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6">
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-400">
                  1. Real Resume Extraction
                </span>
                <FileText className="w-5 h-5 text-indigo-400" />
              </div>
              <h3 className="text-base font-bold text-white">Actual Resume Parsing</h3>
              <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                Candidates upload their real resume. AI extracts their claimed skills, education, and experience
                without inventing or fabricating profile details.
              </p>
            </div>

            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6">
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
                  2. Non-Repeating Question Pool
                </span>
                <Layers className="w-5 h-5 text-amber-400" />
              </div>
              <h3 className="text-base font-bold text-white">Randomized Assessments</h3>
              <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                Each test draws a fresh randomized subset from a 50+ question bank, tracks recently used questions per
                candidate, and shuffles answer options on every attempt.
              </p>
            </div>

            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6">
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                  3. Real JD vs Resume Analysis
                </span>
                <Award className="w-5 h-5 text-emerald-400" />
              </div>
              <h3 className="text-base font-bold text-white">Verified Recruiter Matching</h3>
              <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                Recruiters enter their job title and job description to analyze real submitted resumes, comparing
                verified skills, claimed skills, and suitability scores.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Role Portal Cards — Candidate & Recruiter Only */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Candidate Portal Card */}
            <div className="bg-gradient-to-b from-slate-900 to-slate-900/60 border border-slate-800 rounded-2xl p-8 flex flex-col justify-between">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                  For Candidates
                </span>
                <h3 className="text-xl font-bold text-white mt-4">Candidate Verification Portal</h3>
                <ul className="mt-4 space-y-2.5 text-xs text-slate-300">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-indigo-400 shrink-0" />
                    Register your account and upload your real resume
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-indigo-400 shrink-0" />
                    Select claimed skills to take randomized verification assessments
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-indigo-400 shrink-0" />
                    Track Easy, Medium & Hard section scores and control recruiter visibility
                  </li>
                </ul>
              </div>
              <div className="mt-6 flex gap-2">
                <button
                  onClick={() => onNavigate('CANDIDATE_PORTAL')}
                  className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  Open Candidate Portal
                </button>
                <button
                  onClick={() => onOpenAuth('CANDIDATE')}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition-colors cursor-pointer"
                >
                  Sign In
                </button>
              </div>
            </div>

            {/* Recruiter Portal Card */}
            <div className="bg-gradient-to-b from-slate-900 to-slate-900/60 border border-slate-800 rounded-2xl p-8 flex flex-col justify-between">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  For Recruiters
                </span>
                <h3 className="text-xl font-bold text-white mt-4">Recruiter Talent Matching Portal</h3>
                <ul className="mt-4 space-y-2.5 text-xs text-slate-300">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    Register with your full name, email, and company name
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    Create job postings and enter real job descriptions for AI analysis
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    Analyze real candidate-submitted resumes and inspect verified skill scores
                  </li>
                </ul>
              </div>
              <div className="mt-6 flex gap-2">
                <button
                  onClick={() => onNavigate('RECRUITER_PORTAL')}
                  className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  Open Recruiter Portal
                </button>
                <button
                  onClick={() => onOpenAuth('RECRUITER')}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition-colors cursor-pointer"
                >
                  Sign In
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
