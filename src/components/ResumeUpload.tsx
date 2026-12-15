import React, { useState, useRef } from 'react';
import {
  Upload,
  FileText,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  BookOpen,
  Briefcase,
  Cpu,
  ArrowRight,
  FolderGit2,
  Loader2,
} from 'lucide-react';
import { CandidateUser } from '../types';
import {
  extractTextFromUploadedFile,
  isGarbledBinaryString,
  cleanReadableText,
} from '../utils/documentParser';

interface ResumeUploadProps {
  candidate: CandidateUser | null;
  onResumeUpdated: (updatedCandidate: CandidateUser, analysis: any) => void;
  onOpenSkillSelect: () => void;
  onRequireAuth?: () => void;
}

export const ResumeUpload: React.FC<ResumeUploadProps> = ({
  candidate,
  onResumeUpdated,
  onOpenSkillSelect,
  onRequireAuth,
}) => {
  const [resumeText, setResumeText] = useState(() => {
    const initial = candidate?.resumeText || '';
    return isGarbledBinaryString(initial) ? '' : cleanReadableText(initial);
  });
  const [fileName, setFileName] = useState(candidate?.resumeFileName || '');
  const [fileBase64, setFileBase64] = useState<string | undefined>(undefined);
  const [fileMimeType, setFileMimeType] = useState<string | undefined>(undefined);
  const [extractingFile, setExtractingFile] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [lastAnalysis, setLastAnalysis] = useState<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    const raw = candidate?.resumeText || '';
    setResumeText(isGarbledBinaryString(raw) ? '' : cleanReadableText(raw));
    setFileName(candidate?.resumeFileName || '');
  }, [candidate?.id, candidate?.resumeText, candidate?.resumeFileName]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setError('');
    setExtractingFile(true);

    try {
      const extracted = await extractTextFromUploadedFile(file);
      setResumeText(extracted.text);
      setFileBase64(extracted.base64Data);
      setFileMimeType(extracted.mimeType);
    } catch (err: any) {
      setResumeText('');
      setError(
        err.message ||
          'Could not extract readable text from this file. Please paste your resume text directly below.'
      );
    } finally {
      setExtractingFile(false);
    }
  };

  const handleAnalyze = async () => {
    if (!candidate) {
      if (onRequireAuth) {
        onRequireAuth();
      } else {
        setError('Please sign in or create a candidate account before uploading your resume.');
      }
      return;
    }

    if (isGarbledBinaryString(resumeText)) {
      setResumeText('');
      setError(
        'The text box contained unreadable binary symbols. Please re-upload your resume or paste plain text.'
      );
      return;
    }

    const cleaned = cleanReadableText(resumeText);
    if ((!cleaned || cleaned.length < 20) && !fileBase64) {
      setError('Please upload a valid resume file or paste your complete resume text before analyzing.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/candidate/upload-resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          candidateId: candidate.id,
          resumeText: cleaned,
          fileName: fileName || 'Candidate_Resume.txt',
          fileBase64,
          mimeType: fileMimeType,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Resume analysis failed');
      }

      if (data.candidate?.resumeText) {
        setResumeText(cleanReadableText(data.candidate.resumeText));
      }
      setLastAnalysis(data.analysis);
      onResumeUpdated(data.candidate, data.analysis);
    } catch (err: any) {
      setError(err.message || 'Resume analysis failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Upload & Input Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="bg-slate-900 px-6 py-4 text-white flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">Resume Upload & Skill Extraction</h2>
              <p className="text-xs text-slate-400">
                Upload your resume file (.pdf, .docx, .txt) or paste your resume content to extract claimed skills
              </p>
            </div>
          </div>

          {candidate?.branch && candidate.branch !== 'Not Specified' && (
            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
              Detected Branch: {candidate.branch}
            </span>
          )}
        </div>

        <div className="p-6 space-y-5">
          {!candidate && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-3 text-amber-900 text-xs">
              <span>Please sign in or register your Candidate account to save and verify your resume.</span>
              {onRequireAuth && (
                <button
                  type="button"
                  onClick={onRequireAuth}
                  className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold shrink-0 cursor-pointer"
                >
                  Sign In / Register
                </button>
              )}
            </div>
          )}

          {/* File Dropzone */}
          <div
            onClick={() => !extractingFile && fileInputRef.current?.click()}
            className="border-2 border-dashed border-slate-300 hover:border-indigo-500 rounded-xl p-5 text-center cursor-pointer bg-slate-50/50 hover:bg-indigo-50/20 transition-all"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,.txt,.md,.json,.csv"
              onChange={handleFileChange}
              className="hidden"
            />
            {extractingFile ? (
              <div className="flex flex-col items-center justify-center py-2">
                <Loader2 className="w-7 h-7 text-indigo-600 animate-spin mb-2" />
                <div className="text-sm font-semibold text-indigo-700">
                  Extracting readable text from {fileName}...
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Converting document to clean plain text for AI analysis
                </p>
              </div>
            ) : (
              <>
                <Upload className="w-7 h-7 text-indigo-500 mx-auto mb-2" />
                <div className="text-sm font-semibold text-slate-800">
                  {fileName
                    ? `Selected File: ${fileName}`
                    : 'Click to upload your resume (.pdf, .docx, .txt, .md)'}
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Or paste your full resume text directly in the editor below
                </p>
              </>
            )}
          </div>

          {/* Resume Text Editor */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-700">
                Resume Content (Readable Plain Text)
              </label>
              <span className="text-[11px] text-slate-400">{resumeText.length} characters</span>
            </div>
            <textarea
              rows={10}
              value={resumeText}
              onChange={e => {
                const val = e.target.value;
                if (isGarbledBinaryString(val)) {
                  setResumeText('');
                  setError(
                    'Raw PDF/binary data was detected. Please click the upload box above to select your .pdf or .docx file so we can extract its readable text.'
                  );
                } else {
                  setError('');
                  setResumeText(val);
                }
              }}
              placeholder="Paste your complete resume including Education, Experience, Projects, and Technical Skills..."
              className="w-full p-4 rounded-xl bg-white border border-slate-300 text-xs font-mono text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 leading-relaxed"
            />
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 flex items-center gap-2 text-red-700 text-xs">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <div className="text-xs text-slate-500">
              Extracted skills are marked as <strong className="text-amber-600">CLAIMED</strong> until verified via assessment (&ge; 70%).
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleAnalyze}
                disabled={loading || extractingFile}
                className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs shadow-md shadow-indigo-600/20 flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4" />
                {loading ? 'Analyzing Resume...' : 'Submit & Extract Skills'}
              </button>

              {candidate && candidate.claimedSkills.length > 0 && (
                <button
                  type="button"
                  onClick={onOpenSkillSelect}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow-md shadow-emerald-600/20 flex items-center gap-2 transition-all cursor-pointer"
                >
                  Verify Claimed Skills
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Extracted Profile Breakdown */}
      {candidate && candidate.resumeText && !isGarbledBinaryString(candidate.resumeText) && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
                Extracted Candidate Profile
              </span>
              <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                {candidate.name} {candidate.degree ? `— ${candidate.degree}` : ''}
              </h3>
            </div>
            <div className="flex items-center gap-2">
              {candidate.branch && (
                <span className="text-xs font-semibold px-3 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-300">
                  {candidate.branch}
                </span>
              )}
              <span className="text-xs font-semibold px-3 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                {candidate.claimedSkills.length} Claimed Skills
              </span>
              <span className="text-xs font-semibold px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                {candidate.verifiedSkills.length} Verified Skills
              </span>
            </div>
          </div>

          {/* Categorized Skills */}
          {lastAnalysis && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-5">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-xs font-bold text-slate-700 mb-2 flex items-center gap-1.5">
                  <Cpu className="w-3.5 h-3.5 text-indigo-600" />
                  Programming Languages
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {lastAnalysis.programmingLanguages?.length > 0 ? (
                    lastAnalysis.programmingLanguages.map((s: string) => (
                      <span
                        key={s}
                        className="text-[11px] font-medium px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700"
                      >
                        {s}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-slate-400 italic">None listed in resume</span>
                  )}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-xs font-bold text-slate-700 mb-2 flex items-center gap-1.5">
                  <Briefcase className="w-3.5 h-3.5 text-amber-600" />
                  Engineering Tools & Software
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {lastAnalysis.toolsAndSoftware?.length > 0 ? (
                    lastAnalysis.toolsAndSoftware.map((s: string) => (
                      <span
                        key={s}
                        className="text-[11px] font-medium px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700"
                      >
                        {s}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-slate-400 italic">None listed in resume</span>
                  )}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-xs font-bold text-slate-700 mb-2 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-emerald-600" />
                  Domain & Technical Concepts
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {lastAnalysis.technicalSkills?.length > 0 ? (
                    lastAnalysis.technicalSkills.map((s: string) => (
                      <span
                        key={s}
                        className="text-[11px] font-medium px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700"
                      >
                        {s}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-slate-400 italic">None listed in resume</span>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* All Claimed Skills with Verification Badges */}
          <div className="mt-5">
            <div className="text-xs font-bold text-slate-700 mb-2.5">
              All Extracted Skills (Click &ldquo;Verify Claimed Skills&rdquo; to take a proctored test):
            </div>
            {candidate.claimedSkills.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {candidate.claimedSkills.map(skill => {
                  const isVerified = candidate.verifiedSkills.includes(skill);
                  const score = candidate.skillScores?.[skill];
                  return (
                    <div
                      key={skill}
                      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                        isVerified
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                          : 'bg-amber-50/70 border-amber-200 text-amber-900'
                      }`}
                    >
                      {isVerified ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <span className="w-2 h-2 rounded-full bg-amber-500" />
                      )}
                      <span>{skill}</span>
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded font-bold uppercase ${
                          isVerified ? 'bg-emerald-200/70 text-emerald-900' : 'bg-amber-200/60 text-amber-900'
                        }`}
                      >
                        {isVerified ? `VERIFIED ${score ? `(${score.overallScore}%)` : ''}` : 'CLAIMED'}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-slate-500 italic">
                No specific skills detected yet. Ensure your resume lists your programming languages, tools, or engineering skills.
              </p>
            )}
          </div>

          {/* Extracted Education, Experience & Projects */}
          {(candidate.education?.length > 0 || candidate.experience?.length > 0 || candidate.projects?.length > 0) && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6 pt-5 border-t border-slate-100">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-indigo-500" /> Education
                </h4>
                {candidate.education?.length > 0 ? (
                  <div className="space-y-2">
                    {candidate.education.map((edu, i) => (
                      <div key={i} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/80 text-xs">
                        <div className="font-bold text-slate-800">{edu.degree}</div>
                        {edu.institution && <div className="text-slate-600">{edu.institution}</div>}
                        <div className="text-slate-400 text-[11px] mt-0.5">
                          {edu.year} {edu.gpa ? `• GPA: ${edu.gpa}` : ''}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 italic">Not specified in resume</p>
                )}
              </div>

              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5 flex items-center gap-1.5">
                  <Briefcase className="w-3.5 h-3.5 text-emerald-500" /> Experience
                </h4>
                {candidate.experience?.length > 0 ? (
                  <div className="space-y-2">
                    {candidate.experience.map((exp, i) => (
                      <div key={i} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/80 text-xs">
                        <div className="font-bold text-slate-800">{exp.title}</div>
                        <div className="text-slate-600">
                          {exp.company} {exp.duration ? `• ${exp.duration}` : ''}
                        </div>
                        <div className="text-slate-500 text-[11px] mt-0.5 line-clamp-2">{exp.details}</div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 italic">Not specified in resume</p>
                )}
              </div>

              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5 flex items-center gap-1.5">
                  <FolderGit2 className="w-3.5 h-3.5 text-amber-500" /> Key Projects
                </h4>
                {candidate.projects?.length > 0 ? (
                  <div className="space-y-2">
                    {candidate.projects.map((proj, i) => (
                      <div key={i} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/80 text-xs">
                        <div className="font-bold text-slate-800">{proj.name}</div>
                        <div className="text-slate-500 text-[11px] mt-0.5 line-clamp-2">{proj.description}</div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 italic">Not specified in resume</p>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
