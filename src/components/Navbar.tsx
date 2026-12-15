import React from 'react';
import { ShieldCheck, UserCheck, Building2, LogOut, Menu, X, Home } from 'lucide-react';
import { Role } from '../types';

export type NavView = 'LANDING' | 'CANDIDATE_PORTAL' | 'RECRUITER_PORTAL';

interface NavbarProps {
  currentView: NavView;
  role: Role | null;
  userName?: string;
  onNavigate: (view: NavView) => void;
  onOpenAuth: (role: Role) => void;
  onLogout: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentView,
  role,
  userName,
  onNavigate,
  onOpenAuth,
  onLogout,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  return (
    <header className="sticky top-0 z-40 bg-slate-900/95 backdrop-blur-md border-b border-slate-800 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand */}
        <div
          onClick={() => onNavigate('LANDING')}
          className="flex items-center gap-3 cursor-pointer group"
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-500/25 group-hover:scale-105 transition-transform">
            <ShieldCheck className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-lg tracking-tight text-white">Resume AI</span>
              <span className="text-[10px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                Verified Hiring
              </span>
            </div>
            <p className="text-xs text-slate-400 hidden sm:block">
              Verify Skills. Build Trust. Hire Better.
            </p>
          </div>
        </div>

        {/* Desktop Navigation Links — Candidate & Recruiter Only */}
        <nav className="hidden md:flex items-center gap-1 bg-slate-800/70 p-1 rounded-xl border border-slate-700/60">
          <button
            onClick={() => onNavigate('LANDING')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer ${
              currentView === 'LANDING'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
            }`}
          >
            <Home className="w-3.5 h-3.5" />
            Home
          </button>

          <button
            onClick={() => onNavigate('CANDIDATE_PORTAL')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer ${
              currentView === 'CANDIDATE_PORTAL'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            Candidate Portal
          </button>

          <button
            onClick={() => onNavigate('RECRUITER_PORTAL')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer ${
              currentView === 'RECRUITER_PORTAL'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            Recruiter Portal
          </button>
        </nav>

        {/* Auth Controls */}
        <div className="hidden md:flex items-center gap-3">
          {role ? (
            <div className="flex items-center gap-3">
              <div className="text-right">
                <div className="text-xs font-semibold text-white">{userName || role}</div>
                <div className="text-[10px] text-emerald-400 font-medium uppercase tracking-wider">
                  {role} ACTIVE
                </div>
              </div>
              <button
                onClick={onLogout}
                className="p-2 rounded-lg bg-slate-800 hover:bg-red-500/20 text-slate-300 hover:text-red-300 border border-slate-700 transition-colors cursor-pointer"
                title="Sign Out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={() => onOpenAuth('CANDIDATE')}
                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-slate-200 hover:text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 transition-colors cursor-pointer"
              >
                Candidate Login
              </button>
              <button
                onClick={() => onOpenAuth('RECRUITER')}
                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-600/20 transition-all cursor-pointer"
              >
                Recruiter Login
              </button>
            </div>
          )}
        </div>

        {/* Mobile menu button */}
        <div className="md:hidden">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-slate-900 border-b border-slate-800 px-4 pt-2 pb-4 space-y-2">
          <button
            onClick={() => {
              onNavigate('LANDING');
              setMobileMenuOpen(false);
            }}
            className="w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-slate-200 hover:bg-slate-800 flex items-center gap-2"
          >
            <Home className="w-4 h-4 text-indigo-400" /> Home
          </button>
          <button
            onClick={() => {
              onNavigate('CANDIDATE_PORTAL');
              setMobileMenuOpen(false);
            }}
            className="w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-slate-200 hover:bg-slate-800 flex items-center gap-2"
          >
            <UserCheck className="w-4 h-4 text-indigo-400" /> Candidate Portal
          </button>
          <button
            onClick={() => {
              onNavigate('RECRUITER_PORTAL');
              setMobileMenuOpen(false);
            }}
            className="w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-slate-200 hover:bg-slate-800 flex items-center gap-2"
          >
            <Building2 className="w-4 h-4 text-emerald-400" /> Recruiter Portal
          </button>
          <div className="pt-2 border-t border-slate-800 flex items-center justify-between">
            {role ? (
              <button
                onClick={() => {
                  onLogout();
                  setMobileMenuOpen(false);
                }}
                className="w-full py-2 rounded-lg bg-red-500/20 text-red-300 text-xs font-semibold text-center"
              >
                Sign Out ({userName || role})
              </button>
            ) : (
              <div className="flex gap-2 w-full">
                <button
                  onClick={() => {
                    onOpenAuth('CANDIDATE');
                    setMobileMenuOpen(false);
                  }}
                  className="flex-1 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold text-center"
                >
                  Candidate Login
                </button>
                <button
                  onClick={() => {
                    onOpenAuth('RECRUITER');
                    setMobileMenuOpen(false);
                  }}
                  className="flex-1 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold text-center"
                >
                  Recruiter Login
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
