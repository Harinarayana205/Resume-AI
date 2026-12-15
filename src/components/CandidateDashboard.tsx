import React from 'react';
import { 
  ShieldCheck, 
  CheckCircle2, 
  AlertCircle, 
  Clock, 
  ArrowRight, 
  Eye, 
  EyeOff, 
  Award, 
  FileText, 
  Lock, 
  Flame, 
  Sparkles,
  BookOpen,
  Briefcase,
  History,
  AlertTriangle
} from 'lucide-react';
import { CandidateUser } from '../types';

interface CandidateDashboardProps {
  candidate: CandidateUser;
  onSelectSkillForVerification: (skillName: string) => void;
  onNavigateToUpload: () => void;
  onToggleVisibility: (visible: boolean) => void;
  onResumeTest?: () => void;
}

export const CandidateDashboard: React.FC<CandidateDashboardProps> = ({
  candidate,
  onSelectSkillForVerification,
  onNavigateToUpload,
  onToggleVisibility,
  onResumeTest,
}) => {
  const verifiedCount = candidate.verifiedSkills?.length || 0;
  const claimedCount = candidate.claimedSkills?.length || 0;
  const testCount = candidate.testHistory?.length || 0;

  // Real initial metrics:
  // If no tests taken, all are 0 and NOT ATTEMPTED. No fake scores!
  const hasAttemptedTest = testCount > 0;
  const averageCodingScore = hasAttemptedTest
    ? Math.round(
        candidate.testHistory.reduce((acc, t) => acc + (t.overallScore || 0), 0) / testCount
      )
    : 0;

  const trustScore = hasAttemptedTest && claimedCount > 0
    ? Math.min(100, Math.round((verifiedCount / claimedCount) * 100))
    : 0;

  const isBlocked = candidate.testStatus === 'BLOCKED';

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Blocked Notification Banner if security violation occurred */}
      {isBlocked && (
        <div className="p-4 rounded-2xl bg-rose-50 border-2 border-rose-300 shadow-md text-rose-900 flex items-start gap-3">
          <AlertTriangle className="w-6 h-6 text-rose-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h3 className="font-bold text-sm">SECURITY VIOLATION: Test Access BLOCKED</h3>
            <p className="text-xs text-rose-700 leading-relaxed">
              Your test session was permanently blocked because multiple browser tab/window switches were detected during an active verification test. All code editors, execution engines, and submissions are disabled.
            </p>
          </div>
        </div>
      )}

      {/* Profile Header */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                {candidate.name}
              </h1>
              <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                Candidate Profile
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium">
              {candidate.email} • {candidate.branch || 'Branch Pending Analysis'}
            </p>
          </div>

          {/* Visibility and Action Controls */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => onToggleVisibility(!candidate.visibleToRecruiters)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                candidate.visibleToRecruiters
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100'
                  : 'bg-slate-100 text-slate-600 border-slate-300 hover:bg-slate-200'
              }`}
            >
              {candidate.visibleToRecruiters ? (
                <>
                  <Eye className="w-4 h-4 text-emerald-600" />
                  <span>Visible to Recruiters</span>
                </>
              ) : (
                <>
                  <EyeOff className="w-4 h-4 text-slate-500" />
                  <span>Hidden from Recruiters</span>
                </>
              )}
            </button>

            <button
              onClick={onNavigateToUpload}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white transition-all cursor-pointer flex items-center gap-1.5"
            >
              <FileText className="w-4 h-4" />
              <span>Update Resume</span>
            </button>
          </div>
        </div>

        {/* 4 Official Metrics (Starting at 0 for new candidate, no fake scores!) */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
            <div className="text-[11px] font-bold uppercase text-slate-400">Verified Skills</div>
            <div className="text-2xl font-black text-slate-900 mt-1 flex items-baseline gap-1.5">
              <span>{verifiedCount}</span>
              <span className="text-xs font-semibold text-slate-400">/ {claimedCount}</span>
            </div>
            <div className="text-[10px] text-slate-500 mt-1">
              {verifiedCount > 0 ? `${verifiedCount} tamper-proof verified` : '0 verified (Take test below)'}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
            <div className="text-[11px] font-bold uppercase text-slate-400">Coding / Test Score</div>
            <div className="text-2xl font-black text-slate-900 mt-1">
              {hasAttemptedTest ? `${averageCodingScore}%` : '0'}
            </div>
            <div className="text-[10px] text-slate-500 mt-1">
              {hasAttemptedTest ? 'Calculated from actual code test cases' : 'No tests submitted yet'}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
            <div className="text-[11px] font-bold uppercase text-slate-400">Trust Score</div>
            <div className="text-2xl font-black text-slate-900 mt-1">
              {hasAttemptedTest ? `${trustScore}%` : '0'}
            </div>
            <div className="text-[10px] text-slate-500 mt-1">
              {hasAttemptedTest ? 'Ratio of verified vs claimed' : 'Unverified claims (0%)'}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
            <div className="text-[11px] font-bold uppercase text-slate-400">Test Status</div>
            <div className="text-sm font-extrabold mt-2">
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold ${
                  candidate.testStatus === 'BLOCKED'
                    ? 'bg-rose-100 text-rose-800'
                    : candidate.testStatus === 'COMPLETED'
                    ? 'bg-emerald-100 text-emerald-800'
                    : candidate.testStatus === 'IN_PROGRESS'
                    ? 'bg-amber-100 text-amber-800 animate-pulse'
                    : 'bg-slate-200 text-slate-700'
                }`}
              >
                {candidate.testStatus === 'BLOCKED' && <AlertCircle className="w-3 h-3" />}
                {candidate.testStatus === 'COMPLETED' && <CheckCircle2 className="w-3 h-3" />}
                {candidate.testStatus === 'IN_PROGRESS' && <Clock className="w-3 h-3" />}
                {candidate.testStatus}
              </span>
            </div>
            <div className="text-[10px] text-slate-500 mt-1">
              Warnings: {candidate.warningCount || 0} / 2
            </div>
          </div>
        </div>
      </div>

      {/* Main Skills Grid */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2">
              <Award className="w-5 h-5 text-indigo-600" />
              Candidate-Specific Claimed & Verified Skills
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Select ONE skill below to begin proctored verification. Untested skills strictly show <strong className="text-slate-700">NOT TESTED</strong>.
            </p>
          </div>

          {candidate.testStatus === 'IN_PROGRESS' && onResumeTest && (
            <button
              onClick={onResumeTest}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-amber-200 transition-all cursor-pointer animate-pulse"
            >
              <Clock className="w-4 h-4" />
              <span>Resume Active Test</span>
            </button>
          )}
        </div>

        {claimedCount === 0 ? (
          <div className="text-center py-12 px-4 rounded-2xl bg-slate-50 border border-slate-200/80">
            <FileText className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-bold text-slate-700">No Resume Uploaded Yet</p>
            <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 mb-4">
              Upload your engineering resume to automatically identify your branch-specific claimed skills.
            </p>
            <button
              onClick={onNavigateToUpload}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs transition-colors cursor-pointer"
            >
              Upload Resume Now
            </button>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {candidate.claimedSkills.map((skill) => {
              const isVerified = candidate.verifiedSkills?.includes(skill);
              const scoreRecord = candidate.skillScores?.[skill];
              const isTested = Boolean(scoreRecord);

              return (
                <div
                  key={skill}
                  className={`p-5 rounded-2xl border transition-all relative overflow-hidden flex flex-col justify-between ${
                    isVerified
                      ? 'bg-emerald-50/40 border-emerald-300 shadow-xs'
                      : isTested
                      ? 'bg-rose-50/30 border-rose-200'
                      : 'bg-white border-slate-200 hover:border-indigo-300 hover:shadow-sm'
                  }`}
                >
                  <div>
                    {/* Top status tag */}
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="font-extrabold text-base text-slate-900">
                        {skill}
                      </span>

                      {isVerified ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-300 uppercase tracking-wider">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          VERIFIED
                        </span>
                      ) : isTested ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[10px] font-extrabold bg-rose-100 text-rose-800 border border-rose-300 uppercase tracking-wider">
                          <AlertCircle className="w-3 h-3 text-rose-600" />
                          NOT VERIFIED
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[10px] font-extrabold bg-amber-50 text-amber-800 border border-amber-200 uppercase tracking-wider">
                          CLAIMED
                        </span>
                      )}
                    </div>

                    {/* Section breakdowns if tested, or NOT TESTED */}
                    {isTested && scoreRecord ? (
                      <div className="space-y-2 mb-4 text-xs">
                        <div className="flex justify-between items-center text-slate-600">
                          <span>Overall Score:</span>
                          <span className="font-extrabold text-slate-900">{scoreRecord.overallScore}%</span>
                        </div>
                        <div className="grid grid-cols-3 gap-1 pt-1.5 border-t border-slate-200/60 text-[10px] font-mono text-center">
                          <div className="bg-white/80 p-1 rounded border border-slate-200">
                            <span className="text-slate-400 block">Easy</span>
                            <span className="font-bold text-slate-800">{scoreRecord.easyScore}%</span>
                          </div>
                          <div className="bg-white/80 p-1 rounded border border-slate-200">
                            <span className="text-slate-400 block">Med</span>
                            <span className="font-bold text-slate-800">{scoreRecord.mediumScore}%</span>
                          </div>
                          <div className="bg-white/80 p-1 rounded border border-slate-200">
                            <span className="text-slate-400 block">Hard</span>
                            <span className="font-bold text-slate-800">{scoreRecord.hardScore}%</span>
                          </div>
                        </div>

                        {scoreRecord.completionRate < 100 && (
                          <div className="text-[10px] text-amber-700 bg-amber-50 p-1.5 rounded border border-amber-200">
                            Incomplete: {scoreRecord.attemptedCount}/{scoreRecord.totalCount} ({scoreRecord.completionRate}%)
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="py-3 px-3 rounded-xl bg-slate-50 border border-slate-100 mb-4 text-center">
                        <span className="text-xs font-bold text-slate-400 tracking-wide uppercase">
                          NOT TESTED
                        </span>
                        <p className="text-[10px] text-slate-400 mt-0.5">
                          Never shown as 0% until tested
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Verification action button */}
                  <div>
                    <button
                      onClick={() => onSelectSkillForVerification(skill)}
                      disabled={isBlocked}
                      className={`w-full py-2.5 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        isBlocked
                          ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                          : isVerified
                          ? 'bg-white hover:bg-emerald-50 text-emerald-700 border border-emerald-300'
                          : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs'
                      }`}
                    >
                      <span>{isVerified ? 'Re-Verify Skill' : isTested ? 'Retake Verification Test' : 'Verify This Skill'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Test History */}
      {candidate.testHistory && candidate.testHistory.length > 0 && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-6 sm:p-8 space-y-4">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <History className="w-5 h-5 text-indigo-600" />
            Skill Verification Test History
          </h2>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">Skill</th>
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3">Attempted</th>
                  <th className="py-2.5 px-3">Section Breakdown</th>
                  <th className="py-2.5 px-3">Final Score</th>
                  <th className="py-2.5 px-3">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {candidate.testHistory.map((test) => (
                  <tr key={test.testId} className="hover:bg-slate-50/50">
                    <td className="py-3 px-3 font-bold text-slate-900">{test.skillName}</td>
                    <td className="py-3 px-3 text-slate-500">{new Date(test.startedAt).toLocaleDateString()}</td>
                    <td className="py-3 px-3">
                      <span className="font-mono">{test.attemptedCount}/{test.totalCount} ({test.completionRate}%)</span>
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex gap-1.5 font-mono text-[10px]">
                        <span className="px-1.5 py-0.5 rounded bg-slate-100">E: {test.sectionBreakdown?.easy?.percentage || 0}%</span>
                        <span className="px-1.5 py-0.5 rounded bg-slate-100">M: {test.sectionBreakdown?.medium?.percentage || 0}%</span>
                        <span className="px-1.5 py-0.5 rounded bg-slate-100">H: {test.sectionBreakdown?.hard?.percentage || 0}%</span>
                      </div>
                    </td>
                    <td className="py-3 px-3 font-mono font-bold text-slate-900">{test.overallScore}%</td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-block px-2 py-0.5 rounded font-extrabold text-[10px] ${
                          test.verificationStatus === 'VERIFIED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {test.verificationStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
