import React from 'react';
import { Building2, LogIn, ShieldCheck } from 'lucide-react';
import { RecruiterUser } from '../types';
import { RecruiterDashboard } from './RecruiterDashboard';

interface RecruiterPortalHubProps {
  recruiter: RecruiterUser | null;
  onOpenAuth: () => void;
}

export const RecruiterPortalHub: React.FC<RecruiterPortalHubProps> = ({
  recruiter,
  onOpenAuth,
}) => {
  return (
    <div className="min-h-screen bg-slate-100 pb-16">
      {/* Sub-Navigation Header */}
      <div className="bg-slate-900 border-b border-slate-800 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-lg font-bold">Recruiter Talent Matching Workspace</h1>
                {recruiter && (
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    {recruiter.name} • {recruiter.company} ({recruiter.email})
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400">
                Create a job posting, enter your job description, select submitted candidate resumes, and run AI suitability analysis
              </p>
            </div>
          </div>

          {!recruiter && (
            <button
              onClick={onOpenAuth}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors cursor-pointer flex items-center gap-2"
            >
              <LogIn className="w-4 h-4" />
              Recruiter Sign In / Register
            </button>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        {!recruiter ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-sm max-w-2xl mx-auto mt-6">
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 mx-auto mb-4">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <h2 className="text-xl font-bold text-slate-900">
              Recruiter Sign In Required
            </h2>
            <p className="text-sm text-slate-600 mt-2 max-w-md mx-auto">
              Please sign in with your registered recruiter account or create a new recruiter account with your Full Name, Email, Password, and Company Name to create job descriptions and analyze submitted candidate resumes.
            </p>
            <button
              onClick={onOpenAuth}
              className="mt-6 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold shadow-md shadow-emerald-600/20 transition-all cursor-pointer inline-flex items-center gap-2"
            >
              <LogIn className="w-4 h-4" />
              Sign In or Create Recruiter Account
            </button>
          </div>
        ) : (
          <RecruiterDashboard recruiter={recruiter} />
        )}
      </div>
    </div>
  );
};
