import React, { useEffect, useState } from 'react';
import { X, CheckCircle2, FileText, Briefcase, GraduationCap, Layers } from 'lucide-react';
import { CandidateUser } from '../types';

interface CandidateProfileModalProps {
  candidateId?: string;
  candidate?: CandidateUser | null;
  isOpen?: boolean;
  onClose: () => void;
}

export const CandidateProfileModal: React.FC<CandidateProfileModalProps> = ({
  candidateId,
  candidate: propCandidate,
  isOpen = true,
  onClose,
}) => {
  const [candidate, setCandidate] = useState<CandidateUser | null>(propCandidate || null);
  const [loading, setLoading] = useState<boolean>(Boolean(candidateId && !propCandidate));
  const [error, setError] = useState<string>('');

  useEffect(() => {
    if (propCandidate) {
      setCandidate(propCandidate);
      setLoading(false);
      return;
    }
    if (!candidateId) return;

    setLoading(true);
    setError('');
    fetch(`/api/recruiter/candidate/${candidateId}`)
      .then(async res => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to load candidate profile');
        setCandidate(data);
      })
      .catch(err => {
        setError(err.message || 'Could not load candidate profile');
      })
      .finally(() => {
        setLoading(false);
      });
  }, [candidateId, propCandidate]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="relative bg-white rounded-3xl shadow-2xl max-w-2xl w-full overflow-hidden border border-slate-100 animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] flex flex-col">
        {loading ? (
          <div className="p-12 text-center text-sm text-slate-600">
            Loading candidate profile...
          </div>
        ) : error || !candidate ? (
          <div className="p-8 text-center space-y-4">
            <p className="text-sm text-red-600 font-semibold">{error || 'Candidate not found'}</p>
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold"
            >
              Close
            </button>
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="px-6 py-5 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-xl font-extrabold text-slate-900">{candidate.name}</h2>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                    Submitted Candidate Profile
                  </span>
                </div>
                <p className="text-xs text-slate-500 font-mono mt-0.5">
                  {candidate.branch || 'Engineering / Technical'} • {candidate.email}
                </p>
              </div>
              <button
                onClick={onClose}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Content */}
            <div className="p-6 overflow-y-auto space-y-6 text-xs text-slate-700">
              {/* Verified Skills Section */}
              <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200 space-y-2">
                <span className="font-extrabold text-emerald-900 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Verified Technical Skills (Proctored Test Passed):
                </span>
                {candidate.verifiedSkills && candidate.verifiedSkills.length > 0 ? (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {candidate.verifiedSkills.map(v => {
                      const scoreObj = candidate.skillScores?.[v];
                      return (
                        <span
                          key={v}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-emerald-300 text-emerald-800 font-bold shadow-xs text-xs"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>{v}</span>
                          {scoreObj && (
                            <span className="text-[10px] font-mono bg-emerald-100 text-emerald-900 px-1.5 py-0.2 rounded">
                              {scoreObj.overallScore}%
                            </span>
                          )}
                        </span>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-slate-500 italic">No skills currently verified.</p>
                )}
              </div>

              {/* Claimed Skills Section */}
              <div>
                <span className="font-bold text-slate-800 uppercase tracking-wider text-[11px] block mb-2">
                  All Claimed Resume Skills:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {candidate.claimedSkills?.map(skill => {
                    const isVerified = candidate.verifiedSkills?.includes(skill);
                    const scoreRecord = candidate.skillScores?.[skill];

                    return (
                      <span
                        key={skill}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border font-semibold ${
                          isVerified
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                            : scoreRecord
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                      >
                        <span>{skill}</span>
                        <span className="text-[9px] uppercase font-bold opacity-75">
                          {isVerified ? 'VERIFIED' : scoreRecord ? 'UNVERIFIED' : 'NOT TESTED'}
                        </span>
                      </span>
                    );
                  })}
                </div>
              </div>

              {/* Education */}
              {candidate.education && candidate.education.length > 0 && (
                <div className="space-y-2">
                  <span className="font-bold text-slate-800 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                    <GraduationCap className="w-4 h-4 text-indigo-600" />
                    Education
                  </span>
                  <div className="space-y-2">
                    {candidate.education.map((edu, idx) => (
                      <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                        <div className="font-bold text-slate-900">{edu.degree}</div>
                        {edu.institution && (
                          <div className="text-slate-600 mt-0.5">
                            {edu.institution} {edu.year ? `(${edu.year})` : ''}
                          </div>
                        )}
                        {edu.gpa && <div className="text-slate-500 text-[10px] mt-0.5">GPA: {edu.gpa}</div>}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Experience */}
              {candidate.experience && candidate.experience.length > 0 && (
                <div className="space-y-2">
                  <span className="font-bold text-slate-800 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                    <Briefcase className="w-4 h-4 text-indigo-600" />
                    Experience
                  </span>
                  <div className="space-y-2">
                    {candidate.experience.map((exp, idx) => (
                      <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                        <div className="font-bold text-slate-900">
                          {exp.title} {exp.company ? `— ${exp.company}` : ''}
                        </div>
                        {exp.duration && (
                          <div className="text-slate-500 font-mono text-[10px] mt-0.5">{exp.duration}</div>
                        )}
                        <p className="text-slate-600 mt-1 leading-relaxed">{exp.details}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Projects */}
              {candidate.projects && candidate.projects.length > 0 && (
                <div className="space-y-2">
                  <span className="font-bold text-slate-800 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-indigo-600" />
                    Technical Projects
                  </span>
                  <div className="space-y-2">
                    {candidate.projects.map((proj, idx) => (
                      <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                        <div className="font-bold text-slate-900">{proj.name}</div>
                        <p className="text-slate-600 mt-0.5">{proj.description}</p>
                        {proj.tech && proj.tech.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-1.5">
                            {proj.tech.map(t => (
                              <span
                                key={t}
                                className="text-[10px] bg-white px-2 py-0.5 rounded border border-slate-200 font-mono text-slate-600"
                              >
                                {t}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Uploaded Resume Content */}
              {candidate.resumeText && (
                <div className="space-y-2">
                  <span className="font-bold text-slate-800 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-indigo-600" />
                    Submitted Resume Text ({candidate.resumeFileName || 'Resume'})
                  </span>
                  <pre className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-mono text-[11px] text-slate-700 whitespace-pre-wrap max-h-56 overflow-y-auto">
                    {candidate.resumeText}
                  </pre>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
