import React, { useState, useEffect } from 'react';
import { X, UserCheck, Building2, Mail, Lock, User, AlertCircle, CheckCircle2, ArrowLeft, KeyRound } from 'lucide-react';
import { Role } from '../types';

interface AuthModalProps {
  isOpen: boolean;
  initialRole: Role;
  onClose: () => void;
  onSuccess: (data: { user?: any; role: Role; token?: string }) => void;
}

type AuthViewMode = 'LOGIN' | 'REGISTER' | 'FORGOT_VERIFY' | 'FORGOT_RESET';

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  initialRole,
  onClose,
  onSuccess,
}) => {
  const [role, setRole] = useState<'CANDIDATE' | 'RECRUITER'>(
    initialRole === 'RECRUITER' ? 'RECRUITER' : 'CANDIDATE'
  );
  const [viewMode, setViewMode] = useState<AuthViewMode>('LOGIN');

  // Form fields (strictly empty by default — never pre-filled or auto-generated)
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Forgot password state
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    if (isOpen) {
      setRole(initialRole === 'RECRUITER' ? 'RECRUITER' : 'CANDIDATE');
      setViewMode('LOGIN');
      setName('');
      setEmail('');
      setCompany('');
      setPassword('');
      setConfirmPassword('');
      setResetToken('');
      setNewPassword('');
      setConfirmNewPassword('');
      setError('');
      setSuccessMessage('');
    }
  }, [isOpen, initialRole]);

  if (!isOpen) return null;

  const switchRole = (newRole: 'CANDIDATE' | 'RECRUITER') => {
    setRole(newRole);
    setError('');
    setSuccessMessage('');
    if (viewMode === 'FORGOT_RESET') {
      setViewMode('FORGOT_VERIFY');
      setResetToken('');
    }
  };

  const switchViewMode = (mode: AuthViewMode) => {
    setViewMode(mode);
    setError('');
    setSuccessMessage('');
    setPassword('');
    setConfirmPassword('');
    setNewPassword('');
    setConfirmNewPassword('');
  };

  const handleLoginOrRegister = async (e: React.FormEvent) => {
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
      if (role === 'RECRUITER' && !company.trim()) {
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
        role,
      };

      if (viewMode === 'REGISTER') {
        if (role === 'CANDIDATE') {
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
      if (!res.ok) {
        throw new Error(data.error || 'Authentication failed');
      }

      onSuccess({ user: data.user, role: data.role, token: data.token });
      onClose();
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
        body: JSON.stringify({
          email: email.trim(),
          role,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not verify account.');
      }

      setResetToken(data.resetToken);
      setSuccessMessage(data.message || 'Account verified. Please create your new password.');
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
          role,
          resetToken,
          newPassword,
          confirmPassword: confirmNewPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Password reset failed.');
      }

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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="bg-slate-900 px-6 py-5 flex items-center justify-between text-white">
          <div>
            <h2 className="text-lg font-bold tracking-tight">
              {viewMode === 'LOGIN' && (role === 'CANDIDATE' ? 'Candidate Sign In' : 'Recruiter Sign In')}
              {viewMode === 'REGISTER' && (role === 'CANDIDATE' ? 'Create Candidate Account' : 'Create Recruiter Account')}
              {(viewMode === 'FORGOT_VERIFY' || viewMode === 'FORGOT_RESET') &&
                (role === 'CANDIDATE' ? 'Candidate Password Reset' : 'Recruiter Password Reset')}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {viewMode === 'LOGIN' && 'Sign in with your registered email and password'}
              {viewMode === 'REGISTER' && 'Enter your details to register a new account'}
              {viewMode === 'FORGOT_VERIFY' && 'Verify your registered email address to reset your password'}
              {viewMode === 'FORGOT_RESET' && 'Create and confirm your new account password'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Role Selector Tabs — ONLY Candidate and Recruiter */}
        <div className="grid grid-cols-2 border-b border-slate-200 bg-slate-50 p-1.5 gap-1.5">
          <button
            type="button"
            onClick={() => switchRole('CANDIDATE')}
            className={`flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold rounded-lg transition-all ${
              role === 'CANDIDATE'
                ? 'bg-white text-indigo-600 shadow-sm border border-slate-200/80'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            Candidate
          </button>
          <button
            type="button"
            onClick={() => switchRole('RECRUITER')}
            className={`flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold rounded-lg transition-all ${
              role === 'RECRUITER'
                ? 'bg-white text-emerald-600 shadow-sm border border-slate-200/80'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            Recruiter
          </button>
        </div>

        {/* Body */}
        <div className="p-6">
          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-red-700 text-xs">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {successMessage && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-2.5 text-emerald-800 text-xs">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>{successMessage}</span>
            </div>
          )}

          {/* FORGOT PASSWORD STEP 1: VERIFY REGISTERED EMAIL */}
          {viewMode === 'FORGOT_VERIFY' && (
            <form onSubmit={handleVerifyForgotEmail} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Registered Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="Enter your registered email"
                    className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className={`w-full py-2.5 px-4 rounded-xl font-semibold text-sm text-white shadow-md transition-all cursor-pointer disabled:opacity-50 ${
                  role === 'RECRUITER'
                    ? 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-600/20'
                    : 'bg-indigo-600 hover:bg-indigo-500 shadow-indigo-600/20'
                }`}
              >
                {loading ? 'Verifying Account...' : 'Verify Account'}
              </button>

              <div className="pt-2 text-center">
                <button
                  type="button"
                  onClick={() => switchViewMode('LOGIN')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back to Sign In
                </button>
              </div>
            </form>
          )}

          {/* FORGOT PASSWORD STEP 2: CREATE & CONFIRM NEW PASSWORD */}
          {viewMode === 'FORGOT_RESET' && (
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Verified Email
                </label>
                <input
                  type="email"
                  disabled
                  value={email}
                  className="w-full px-4 py-2 bg-slate-100 border border-slate-200 rounded-xl text-sm text-gray-700 cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Create New Password
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                    placeholder="Enter new password (min 6 characters)"
                    className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Confirm New Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={confirmNewPassword}
                    onChange={e => setConfirmNewPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className={`w-full py-2.5 px-4 rounded-xl font-semibold text-sm text-white shadow-md transition-all cursor-pointer disabled:opacity-50 ${
                  role === 'RECRUITER'
                    ? 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-600/20'
                    : 'bg-indigo-600 hover:bg-indigo-500 shadow-indigo-600/20'
                }`}
              >
                {loading ? 'Resetting Password...' : 'Reset Password'}
              </button>

              <div className="pt-2 text-center">
                <button
                  type="button"
                  onClick={() => switchViewMode('LOGIN')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back to Sign In
                </button>
              </div>
            </form>
          )}

          {/* LOGIN OR REGISTER FORM */}
          {(viewMode === 'LOGIN' || viewMode === 'REGISTER') && (
            <form onSubmit={handleLoginOrRegister} className="space-y-4">
              {viewMode === 'REGISTER' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={e => setName(e.target.value)}
                      placeholder="Enter your full name"
                      className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="Enter your email address"
                    className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>
              </div>

              {viewMode === 'REGISTER' && role === 'RECRUITER' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Company Name
                  </label>
                  <div className="relative">
                    <Building2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="text"
                      required
                      value={company}
                      onChange={e => setCompany(e.target.value)}
                      placeholder="Enter your company name"
                      className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                    />
                  </div>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Password
                  </label>
                  {viewMode === 'LOGIN' && (
                    <button
                      type="button"
                      onClick={() => switchViewMode('FORGOT_VERIFY')}
                      className="text-xs font-semibold text-indigo-600 hover:text-indigo-500"
                    >
                      Forgot Password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder={viewMode === 'REGISTER' ? 'Create password (min 6 characters)' : 'Enter your password'}
                    className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>
              </div>

              {viewMode === 'REGISTER' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="password"
                      required
                      value={confirmPassword}
                      onChange={e => setConfirmPassword(e.target.value)}
                      placeholder="Confirm your password"
                      className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className={`w-full py-2.5 px-4 rounded-xl font-semibold text-sm text-white shadow-md transition-all cursor-pointer disabled:opacity-50 ${
                  role === 'RECRUITER'
                    ? 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-600/20'
                    : 'bg-indigo-600 hover:bg-indigo-500 shadow-indigo-600/20'
                }`}
              >
                {loading
                  ? 'Please wait...'
                  : viewMode === 'REGISTER'
                  ? `Create ${role === 'CANDIDATE' ? 'Candidate' : 'Recruiter'} Account`
                  : `Sign In as ${role === 'CANDIDATE' ? 'Candidate' : 'Recruiter'}`}
              </button>

              <div className="text-center pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => switchViewMode(viewMode === 'REGISTER' ? 'LOGIN' : 'REGISTER')}
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-500"
                >
                  {viewMode === 'REGISTER'
                    ? 'Already have an account? Sign In'
                    : 'Don’t have an account? Create Account / Register'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
