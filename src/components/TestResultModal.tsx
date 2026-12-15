import React from 'react';
import { CheckCircle2, AlertCircle, Award, ArrowRight, ShieldCheck, Layers, FileCode } from 'lucide-react';
import { TestSubmissionResponse } from '../types';

interface TestResultModalProps {
  isOpen: boolean;
  result: TestSubmissionResponse | null;
  onClose: () => void;
  onReturnToDashboard?: () => void;
}

export const TestResultModal: React.FC<TestResultModalProps> = ({
  isOpen,
  result,
  onClose,
  onReturnToDashboard,
}) => {
  if (!isOpen || !result) return null;

  const isVerified = result.verificationStatus === 'VERIFIED';
  const isIncomplete = result.attemptedQuestionsCount < result.totalQuestions;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="relative bg-white rounded-3xl shadow-2xl max-w-xl w-full overflow-hidden border border-slate-100 animate-in fade-in zoom-in-95 duration-200">
        {/* Banner based on verification */}
        <div
          className={`p-6 text-center text-white relative ${
            isVerified
              ? 'bg-gradient-to-br from-emerald-600 to-teal-700'
              : 'bg-gradient-to-br from-rose-600 to-slate-800'
          }`}
        >
          <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center mx-auto mb-3">
            {isVerified ? (
              <CheckCircle2 className="w-8 h-8 text-white stroke-[2.5]" />
            ) : (
              <AlertCircle className="w-8 h-8 text-white stroke-[2.5]" />
            )}
          </div>
          <span className="text-[11px] font-extrabold uppercase tracking-widest px-3 py-1 rounded-full bg-black/20 text-white/90">
            {result.skillName} Verification Result
          </span>
          <h2 className="text-2xl font-black mt-2">
            Status: {result.verificationStatus}
          </h2>
          <p className="text-xs text-white/80 max-w-md mx-auto mt-1">
            {result.message}
          </p>
        </div>

        {/* Breakdown Card */}
        <div className="p-6 space-y-5">
          {/* Main calculated score & Incomplete penalty details */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
            <div className="flex justify-between items-baseline mb-3">
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400">Final Calculated Skill Score</span>
                <div className="text-3xl font-black text-slate-900">{result.finalScore}%</div>
              </div>
              <div className="text-right">
                <span className="text-[10px] font-bold uppercase text-slate-400">Attempted</span>
                <div className="text-sm font-bold text-slate-800 font-mono">
                  {result.attemptedQuestionsCount} / {result.totalQuestions} ({result.completionRate}%)
                </div>
              </div>
            </div>

            {/* Incomplete Test Penalty Logic Box */}
            {isIncomplete ? (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
                <div className="font-bold flex items-center gap-1.5 text-amber-800">
                  <AlertCircle className="w-3.5 h-3.5" />
                  Incomplete Test Submission Applied:
                </div>
                <div className="font-mono text-[11px] bg-white/80 p-2 rounded border border-amber-200 space-y-0.5">
                  <div>Attempted: {result.attemptedQuestionsCount} / {result.totalQuestions} ({result.completionRate}%)</div>
                  <div>Performance on Attempted: {result.performanceScore}%</div>
                  <div className="font-bold text-amber-900 pt-1 border-t border-amber-200">
                    Final Score: {result.performanceScore}% × {result.completionRate}% = {result.finalScore}%
                  </div>
                </div>
                <p className="text-[10px] text-amber-700 mt-1">
                  Candidate did not attempt all assigned problems. As per protocol, skill remains <strong>NOT VERIFIED</strong>.
                </p>
              </div>
            ) : (
              <div className="text-[11px] text-slate-600 bg-white p-2.5 rounded-xl border border-slate-200 flex justify-between">
                <span>All problems attempted ({result.totalQuestions}/{result.totalQuestions})</span>
                <span className="font-bold text-emerald-700">Full Scoring Applied</span>
              </div>
            )}
          </div>

          {/* Section-by-section breakdown (Easy / Medium / Hard) */}
          <div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              <Layers className="w-3.5 h-3.5 text-indigo-600" />
              Three-Level Section Scores (Independently Evaluated):
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-center">
                <span className="text-[10px] font-bold text-slate-400 block uppercase">Easy Section</span>
                <span className="text-lg font-black text-slate-900">{result.sectionBreakdown?.easy?.percentage || 0}%</span>
                <span className="text-[10px] text-slate-500 block font-mono">
                  {result.sectionBreakdown?.easy?.passed || 0}/{result.sectionBreakdown?.easy?.total || 0}
                </span>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-center">
                <span className="text-[10px] font-bold text-slate-400 block uppercase">Medium Section</span>
                <span className="text-lg font-black text-slate-900">{result.sectionBreakdown?.medium?.percentage || 0}%</span>
                <span className="text-[10px] text-slate-500 block font-mono">
                  {result.sectionBreakdown?.medium?.passed || 0}/{result.sectionBreakdown?.medium?.total || 0}
                </span>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-center">
                <span className="text-[10px] font-bold text-slate-400 block uppercase">Hard Section</span>
                <span className="text-lg font-black text-slate-900">{result.sectionBreakdown?.hard?.percentage || 0}%</span>
                <span className="text-[10px] text-slate-500 block font-mono">
                  {result.sectionBreakdown?.hard?.passed || 0}/{result.sectionBreakdown?.hard?.total || 0}
                </span>
              </div>
            </div>
          </div>

          {/* Individual Question Test Case Details */}
          <div>
            <span className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-2">
              Hidden Test Cases Evaluation:
            </span>
            <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
              {result.questionResults?.map((qr, i) => (
                <div
                  key={qr.questionId}
                  className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs flex items-center justify-between"
                >
                  <div>
                    <span className="font-bold text-slate-800">
                      Problem {i + 1}: {qr.title}
                    </span>
                    <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 ml-2 rounded bg-slate-200 text-slate-700">
                      {qr.difficulty}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs">
                      {qr.testCasesPassed} / {qr.totalTestCases} passed
                    </span>
                    {qr.percentage >= 70 ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-rose-500" />
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Action buttons */}
          <div className="pt-2">
            <button
              onClick={() => {
                onClose();
                onReturnToDashboard?.();
              }}
              className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md shadow-indigo-100"
            >
              <span>Return to Candidate Dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
