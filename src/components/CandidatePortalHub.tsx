import React, { useState } from 'react';
import {
  FileText,
  Award,
  Code2,
  UserCheck,
  CheckCircle2,
  ShieldAlert,
  Play,
  Sparkles,
  LogIn,
} from 'lucide-react';
import { CandidateUser } from '../types';
import { ResumeUpload } from './ResumeUpload';
import { CandidateDashboard } from './CandidateDashboard';

interface CandidatePortalHubProps {
  candidate: CandidateUser | null;
  onOpenAuth: () => void;
  onResumeUpdated: (updated: CandidateUser) => void;
  onOpenSkillSelect: () => void;
  onSelectSpecificSkill: (skillName: string) => void;
  onToggleVisibility: (visible: boolean) => void;
}

export const CandidatePortalHub: React.FC<CandidatePortalHubProps> = ({
  candidate,
  onOpenAuth,
  onResumeUpdated,
  onOpenSkillSelect,
  onSelectSpecificSkill,
  onToggleVisibility,
}) => {
  const [subTab, setSubTab] = useState<'UPLOAD' | 'VERIFY' | 'DASHBOARD'>('UPLOAD');

  return (
    <div className="min-h-screen bg-slate-100 pb-16">
      {/* Sub-Navigation Header */}
      <div className="bg-slate-900 border-b border-slate-800 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold">Candidate Verification Workspace</h1>
                {candidate && (
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    {candidate.name} {candidate.branch ? `(${candidate.branch})` : ''}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400">
                Upload your resume, extract claimed skills, and pass randomized verification assessments (&ge; 70%)
              </p>
            </div>
          </div>

          {/* Sub-Tabs */}
          <div className="flex items-center gap-1.5 bg-slate-800 p-1 rounded-xl border border-slate-700">
            <button
              onClick={() => setSubTab('UPLOAD')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                subTab === 'UPLOAD'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              1. Resume & Extraction
            </button>

            <button
              onClick={() => setSubTab('VERIFY')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                subTab === 'VERIFY'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Code2 className="w-3.5 h-3.5" />
              2. Skill Assessment Center
            </button>

            <button
              onClick={() => setSubTab('DASHBOARD')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                subTab === 'DASHBOARD'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              3. Scores & Test History
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        {/* Prompt if not signed in */}
        {!candidate && (
          <div className="mb-6 bg-white border border-slate-200 rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4 shadow-sm">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-600">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Candidate Sign In Required
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Sign in with your registered candidate account or create a new account to upload your resume and take skill verification assessments.
                </p>
              </div>
            </div>
            <button
              onClick={onOpenAuth}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer flex items-center gap-2"
            >
              <LogIn className="w-4 h-4" />
              Candidate Sign In / Register
            </button>
          </div>
        )}

        {subTab === 'UPLOAD' && (
          <ResumeUpload
            candidate={candidate}
            onResumeUpdated={updated => {
              onResumeUpdated(updated);
            }}
            onOpenSkillSelect={onOpenSkillSelect}
            onRequireAuth={onOpenAuth}
          />
        )}

        {subTab === 'VERIFY' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-200">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                  Randomized Non-Repeating Skill Verification
                </span>
                <h2 className="text-xl font-bold text-slate-900 mt-1">
                  Select a Claimed Skill to Verify
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Each test selects a fresh randomized subset of 5 questions from our question bank. Attempt all questions and score &ge; 70% to earn Verified status.
                </p>
              </div>

              {candidate && candidate.claimedSkills.length > 0 && (
                <button
                  onClick={onOpenSkillSelect}
                  className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-2 shadow-sm cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  Open Skill Selector Modal
                </button>
              )}
            </div>

            {!candidate ? (
              <div className="py-12 text-center">
                <p className="text-sm font-semibold text-slate-700 mb-3">
                  Please sign in to your Candidate account to view and verify your claimed skills.
                </p>
                <button
                  onClick={onOpenAuth}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer"
                >
                  Sign In / Create Account
                </button>
              </div>
            ) : candidate.claimedSkills.length === 0 ? (
              <div className="py-12 text-center">
                <p className="text-sm font-semibold text-slate-700 mb-1">
                  No assessment is currently available.
                </p>
                <p className="text-xs text-slate-500 mb-4">
                  Upload and submit your resume first so your claimed skills can be extracted for verification.
                </p>
                <button
                  onClick={() => setSubTab('UPLOAD')}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer"
                >
                  Go to Resume Upload
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-6">
                {candidate.claimedSkills.map(skill => {
                  const isVerified = candidate.verifiedSkills.includes(skill);
                  const score = candidate.skillScores?.[skill];
                  return (
                    <div
                      key={skill}
                      className={`p-5 rounded-2xl border flex flex-col justify-between transition-all ${
                        isVerified
                          ? 'bg-emerald-50/40 border-emerald-200'
                          : 'bg-slate-50/70 border-slate-200 hover:border-indigo-300'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-base text-slate-900">{skill}</span>
                          {isVerified ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              VERIFIED
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300">
                              <ShieldAlert className="w-3 h-3 text-amber-600" />
                              CLAIMED
                            </span>
                          )}
                        </div>

                        {score ? (
                          <div className="mt-3 pt-3 border-t border-slate-200/80 text-xs space-y-1 text-slate-600">
                            <div className="flex justify-between">
                              <span>Final Score:</span>
                              <strong className={isVerified ? 'text-emerald-700' : 'text-red-600'}>
                                {score.overallScore}%
                              </strong>
                            </div>
                            <div className="flex justify-between text-[11px] text-slate-500">
                              <span>Easy: {score.easyScore}%</span>
                              <span>Med: {score.mediumScore}%</span>
                              <span>Hard: {score.hardScore}%</span>
                            </div>
                          </div>
                        ) : (
                          <p className="text-xs text-slate-500 mt-2">
                            Not yet tested. Randomized 5-question assessment (Easy, Medium, Hard).
                          </p>
                        )}
                      </div>

                      <button
                        disabled={candidate.testStatus === 'BLOCKED'}
                        onClick={() => onSelectSpecificSkill(skill)}
                        className={`mt-4 w-full py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-50 ${
                          isVerified
                            ? 'bg-white border border-emerald-300 text-emerald-700 hover:bg-emerald-50'
                            : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm'
                        }`}
                      >
                        <Play className="w-3.5 h-3.5" />
                        {isVerified ? 'Retake with New Questions' : 'Start Verification Test'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {subTab === 'DASHBOARD' && (
          <div>
            {candidate ? (
              <CandidateDashboard
                candidate={candidate}
                onSelectSkillForVerification={onSelectSpecificSkill}
                onNavigateToUpload={() => setSubTab('UPLOAD')}
                onToggleVisibility={onToggleVisibility}
              />
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
                <Award className="w-12 h-12 text-indigo-500 mx-auto mb-3" />
                <h3 className="text-lg font-bold text-slate-900">Sign In to View Your Verification Dashboard</h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto mt-1 mb-5">
                  Sign in with your registered Candidate account to view your verified vs. claimed skills, section-wise scores, and test history.
                </p>
                <button
                  onClick={onOpenAuth}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer"
                >
                  Candidate Sign In / Register
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
