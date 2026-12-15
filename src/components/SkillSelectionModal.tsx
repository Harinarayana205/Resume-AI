import React, { useState } from 'react';
import { X, CheckCircle2, ArrowRight, ShieldCheck, AlertCircle, Code2, Wrench, Sparkles, Layers } from 'lucide-react';
import { CandidateUser } from '../types';

interface SkillSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  candidate: CandidateUser;
  onStartTest: (skillName: string, difficulty?: string) => void;
  initialSkill?: string | null;
}

export const SkillSelectionModal: React.FC<SkillSelectionModalProps> = ({
  isOpen,
  onClose,
  candidate,
  onStartTest,
  initialSkill,
}) => {
  const [selectedSkill, setSelectedSkill] = useState<string>(
    initialSkill || candidate.claimedSkills[0] || ''
  );
  const [selectedDifficulty, setSelectedDifficulty] = useState<'all' | 'easy' | 'medium' | 'hard'>('all');

  React.useEffect(() => {
    if (initialSkill) {
      setSelectedSkill(initialSkill);
    } else if (candidate.claimedSkills.length > 0 && !candidate.claimedSkills.includes(selectedSkill)) {
      setSelectedSkill(candidate.claimedSkills[0]);
    }
  }, [initialSkill, candidate.claimedSkills]);

  if (!isOpen) return null;

  if (!candidate.claimedSkills || candidate.claimedSkills.length === 0) {
    return (
      <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
        <div className="relative bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-100 p-6 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600 mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-slate-900 text-base">No assessment is currently available.</h3>
          <p className="text-xs text-slate-500">
            Please upload and submit your resume first so your claimed skills can be extracted for verification.
          </p>
          <button
            onClick={onClose}
            className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    );
  }

  const isProgramming = ['python', 'java', 'c++', 'javascript', 'typescript', 'embedded c', 'sql'].some(
    p => p === selectedSkill.toLowerCase()
  );

  const handleStart = () => {
    onStartTest(selectedSkill, selectedDifficulty === 'all' ? undefined : selectedDifficulty);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="relative bg-white rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-100 animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 pt-6 pb-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-xs">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-900 text-base">Select Skill for Verification</h3>
              <p className="text-[11px] text-slate-500 font-medium">
                Choose ONE skill to begin proctored assessment
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Skill Selector */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Detected Claimed Skills (from Your Resume):
            </label>
            <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto p-1">
              {candidate.claimedSkills.map((skill) => {
                const isSelected = selectedSkill === skill;
                const isVerified = candidate.verifiedSkills?.includes(skill);

                return (
                  <button
                    key={skill}
                    type="button"
                    onClick={() => setSelectedSkill(skill)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                      isSelected
                        ? 'border-indigo-600 bg-indigo-50/50 ring-2 ring-indigo-500/20 shadow-xs'
                        : 'border-slate-200 hover:border-indigo-200 bg-white'
                    }`}
                  >
                    <div className="font-bold text-xs text-slate-900 line-clamp-1">{skill}</div>
                    <div className="mt-1 flex items-center gap-1">
                      {isVerified ? (
                        <span className="text-[9px] font-bold uppercase text-emerald-700 bg-emerald-50 px-1 py-0.5 rounded">
                          VERIFIED
                        </span>
                      ) : (
                        <span className="text-[9px] font-bold uppercase text-amber-700 bg-amber-50 px-1 py-0.5 rounded">
                          CLAIMED
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3 Difficulty Sections Representation & Selector */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-indigo-600" />
                {selectedSkill} — Test Scope & Difficulty
              </span>
              <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">
                Section Scoring
              </span>
            </div>

            {/* Difficulty Level Buttons */}
            <div className="grid grid-cols-4 gap-1.5">
              {(['all', 'easy', 'medium', 'hard'] as const).map(diff => {
                const isDiffSelected = selectedDifficulty === diff;
                return (
                  <button
                    key={diff}
                    type="button"
                    onClick={() => setSelectedDifficulty(diff)}
                    className={`py-2 px-1 rounded-xl text-center transition-all cursor-pointer border text-[11px] font-bold uppercase ${
                      isDiffSelected
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                        : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200'
                    }`}
                  >
                    {diff === 'all' ? 'All (3 Levels)' : diff}
                  </button>
                );
              })}
            </div>

            <div className="space-y-1.5 text-xs text-slate-600">
              <div className={`flex items-center justify-between p-2 rounded-lg border transition-colors ${
                selectedDifficulty === 'easy' || selectedDifficulty === 'all' ? 'bg-white border-emerald-300' : 'bg-slate-100/50 border-transparent opacity-50'
              }`}>
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span className="font-semibold text-slate-800">Easy Section</span>
                </div>
                <span className="text-[11px] text-slate-500 font-mono">Foundations & Core Logic</span>
              </div>

              <div className={`flex items-center justify-between p-2 rounded-lg border transition-colors ${
                selectedDifficulty === 'medium' || selectedDifficulty === 'all' ? 'bg-white border-amber-300' : 'bg-slate-100/50 border-transparent opacity-50'
              }`}>
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  <span className="font-semibold text-slate-800">Medium Section</span>
                </div>
                <span className="text-[11px] text-slate-500 font-mono">Algorithms & Problem Solving</span>
              </div>

              <div className={`flex items-center justify-between p-2 rounded-lg border transition-colors ${
                selectedDifficulty === 'hard' || selectedDifficulty === 'all' ? 'bg-white border-rose-300' : 'bg-slate-100/50 border-transparent opacity-50'
              }`}>
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-rose-500" />
                  <span className="font-semibold text-slate-800">Hard Section</span>
                </div>
                <span className="text-[11px] text-slate-500 font-mono">Complex Optimization / Edge Cases</span>
              </div>
            </div>
          </div>

          {/* Test Protocol & Security Notice */}
          <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/80 text-[11px] text-amber-900 space-y-1">
            <div className="font-bold flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 text-amber-700" />
              Proctoring Requirements:
            </div>
            <ul className="list-disc pl-4 space-y-0.5 text-amber-800">
              <li>Webcam must remain enabled throughout the test.</li>
              <li>Window / tab switching is monitored. 2 switches = <strong>permanent block</strong>.</li>
              <li>Editor starts <strong>completely empty</strong>. Candidate must type code manually.</li>
              <li>Attempting only some questions applies an incomplete penalty to final score.</li>
            </ul>
          </div>

          {/* Start Test Button */}
          <button
            onClick={handleStart}
            className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-md shadow-indigo-100 flex items-center justify-center gap-2 cursor-pointer transition-all"
          >
            <span>Start {selectedSkill} Verification Test</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
