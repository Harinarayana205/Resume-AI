import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  Sparkles,
  CheckCircle2,
  ShieldAlert,
  HelpCircle,
  Eye,
  Filter,
  Building2,
  Award,
  AlertCircle,
  CheckSquare,
  Square,
  FileText,
  Upload,
  Briefcase,
  RefreshCw,
} from 'lucide-react';
import { CandidateMatchResult, ParsedJD, RecruiterUser, CandidateUser, RecruiterJobRecord } from '../types';
import { CandidateProfileModal } from './CandidateProfileModal';
import { extractTextFromUploadedFile } from '../utils/documentParser';

interface RecruiterDashboardProps {
  recruiter: RecruiterUser;
}

export const RecruiterDashboard: React.FC<RecruiterDashboardProps> = ({ recruiter }) => {
  // Job Description state — strictly empty by default, never pre-populated with sample/demo text
  const [jobTitle, setJobTitle] = useState('');
  const [jdText, setJdText] = useState('');
  const [parsedJD, setParsedJD] = useState<ParsedJD | null>(null);
  const [jobValidated, setJobValidated] = useState(false);
  const [savedJobs, setSavedJobs] = useState<RecruiterJobRecord[]>([]);

  // Real submitted resumes from candidates
  const [submittedResumes, setSubmittedResumes] = useState<CandidateUser[]>([]);
  const [selectedCandidateIds, setSelectedCandidateIds] = useState<string[]>([]);
  const [loadingResumes, setLoadingResumes] = useState(false);

  // Analysis results state
  const [matches, setMatches] = useState<CandidateMatchResult[]>([]);
  const [hasAnalyzed, setHasAnalyzed] = useState(false);
  const [savingJob, setSavingJob] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Filtering on analyzed results
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [minScoreFilter, setMinScoreFilter] = useState(0);
  const [searchSkill, setSearchSkill] = useState('');

  // Candidate Full Profile Modal
  const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(null);
  const jdFileInputRef = useRef<HTMLInputElement>(null);

  const fetchSubmittedResumes = async () => {
    setLoadingResumes(true);
    try {
      const res = await fetch('/api/recruiter/submitted-resumes');
      const data = await res.json();
      if (res.ok && Array.isArray(data.candidates)) {
        setSubmittedResumes(data.candidates);
        setSelectedCandidateIds(prev => {
          if (prev.length === 0) {
            return data.candidates.map((c: CandidateUser) => c.id);
          }
          return prev.filter(id => data.candidates.some((c: CandidateUser) => c.id === id));
        });
      }
    } catch (err) {
      console.error('Failed to fetch submitted resumes:', err);
    } finally {
      setLoadingResumes(false);
    }
  };

  const fetchSavedJobs = async () => {
    if (!recruiter?.id) return;
    try {
      const res = await fetch(`/api/recruiter/jobs/${recruiter.id}`);
      const data = await res.json();
      if (res.ok && Array.isArray(data.jobs)) {
        setSavedJobs(data.jobs);
      }
    } catch (err) {
      console.error('Failed to fetch recruiter jobs:', err);
    }
  };

  useEffect(() => {
    fetchSubmittedResumes();
    fetchSavedJobs();
  }, [recruiter.id]);

  const handleJDFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');

    try {
      const extracted = await extractTextFromUploadedFile(file);
      if (extracted.text && extracted.text.trim()) {
        setJdText(extracted.text.trim());
        setJobValidated(false);
      } else {
        setError('Could not extract readable text from the uploaded file. Please paste the job description text directly.');
      }
    } catch (err: any) {
      setError(err.message || 'Could not extract readable text from the uploaded file.');
    }
  };

  // Step 1: Submit / Save & Validate Job Description
  const handleSaveAndValidateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!jdText || !jdText.trim()) {
      setError('Please enter a job description before starting the analysis.');
      return;
    }

    if (!jobTitle || !jobTitle.trim()) {
      setError('Please enter a Job Title for this position.');
      return;
    }

    setSavingJob(true);
    try {
      const res = await fetch('/api/recruiter/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recruiterId: recruiter.id,
          jobTitle: jobTitle.trim(),
          jdText: jdText.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to validate job description');
      }

      setParsedJD(data.parsedJD);
      setJobValidated(true);
      setSuccessMsg('Job description saved and validated. You can now select submitted resumes and run AI analysis.');
      fetchSavedJobs();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSavingJob(false);
    }
  };

  // Step 2: Analyze Selected Real Resumes Against Validated Job Description
  const handleAnalyzeResumes = async () => {
    setError('');
    setSuccessMsg('');

    if (!jdText || !jdText.trim()) {
      setError('Please enter a job description before starting the analysis.');
      return;
    }

    if (submittedResumes.length === 0) {
      setError('No candidate resumes have been uploaded or submitted yet.');
      return;
    }

    if (selectedCandidateIds.length === 0) {
      setError('Please select at least one submitted candidate resume to analyze.');
      return;
    }

    setAnalyzing(true);
    try {
      const res = await fetch('/api/recruiter/match-candidates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recruiterId: recruiter.id,
          jobTitle: jobTitle.trim() || undefined,
          jdText: jdText.trim(),
          candidateIds: selectedCandidateIds,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to analyze resumes');
      }

      setParsedJD(data.parsedJD);
      setJobValidated(true);
      setMatches(data.candidates || []);
      setHasAnalyzed(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setAnalyzing(false);
    }
  };

  const toggleCandidateSelection = (id: string) => {
    setSelectedCandidateIds(prev =>
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAllResumes = () => {
    if (selectedCandidateIds.length === submittedResumes.length) {
      setSelectedCandidateIds([]);
    } else {
      setSelectedCandidateIds(submittedResumes.map(c => c.id));
    }
  };

  const filteredMatches = matches.filter(m => {
    if (m.jobSuitabilityScore < minScoreFilter) return false;
    if (verifiedOnly && m.verifiedSkills.length === 0) return false;
    if (searchSkill.trim()) {
      const q = searchSkill.toLowerCase();
      const hasSkill =
        m.verifiedSkills.some(s => s.toLowerCase().includes(q)) ||
        m.claimedSkills.some(s => s.toLowerCase().includes(q)) ||
        m.candidateName.toLowerCase().includes(q) ||
        m.branch.toLowerCase().includes(q);
      if (!hasSkill) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Recruiter Registered Profile Info Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              Registered Recruiter Account
            </div>
            <div className="text-base font-bold text-slate-900 mt-0.5">
              {recruiter.name} — <span className="text-emerald-700">{recruiter.company}</span>
            </div>
            <div className="text-xs text-slate-500">{recruiter.email}</div>
          </div>
        </div>

        <button
          type="button"
          onClick={fetchSubmittedResumes}
          className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loadingResumes ? 'animate-spin' : ''}`} />
          Refresh Submitted Resumes ({submittedResumes.length})
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Create Job & Select Resumes */}
        <div className="lg:col-span-5 space-y-6">
          {/* Step 1: Create / Enter Job Description */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="bg-slate-900 px-6 py-4 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Briefcase className="w-5 h-5 text-emerald-400" />
                <div>
                  <h2 className="text-base font-bold">1. Create / Enter Job Description</h2>
                  <p className="text-xs text-slate-400">
                    Enter your job title and job description to validate requirements
                  </p>
                </div>
              </div>
            </div>

            <form onSubmit={handleSaveAndValidateJob} className="p-5 space-y-4">
              {savedJobs.length > 0 && (
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Your Previously Saved Jobs
                  </label>
                  <select
                    defaultValue=""
                    onChange={e => {
                      const found = savedJobs.find(j => j.id === e.target.value);
                      if (found) {
                        setJobTitle(found.jobTitle);
                        setJdText(found.jdText);
                        setParsedJD(found.parsedJD || null);
                        setJobValidated(true);
                        setError('');
                      }
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="" disabled>
                      -- Select a saved job posting (optional) --
                    </option>
                    {savedJobs.map(job => (
                      <option key={job.id} value={job.id}>
                        {job.jobTitle} ({new Date(job.createdAt).toLocaleDateString()})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Job Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={jobTitle}
                  onChange={e => {
                    setJobTitle(e.target.value);
                    setJobValidated(false);
                  }}
                  placeholder="e.g. Senior Mechanical Design Engineer, Full Stack Developer"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-xs text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold text-slate-700">
                    Job Description <span className="text-red-500">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => jdFileInputRef.current?.click()}
                    className="text-[11px] font-semibold text-emerald-700 hover:text-emerald-600 flex items-center gap-1 cursor-pointer"
                  >
                    <Upload className="w-3 h-3" />
                    Upload JD File (.txt/.md)
                  </button>
                  <input
                    ref={jdFileInputRef}
                    type="file"
                    accept=".txt,.md"
                    onChange={handleJDFileUpload}
                    className="hidden"
                  />
                </div>
                <textarea
                  rows={8}
                  value={jdText}
                  onChange={e => {
                    setJdText(e.target.value);
                    setJobValidated(false);
                  }}
                  placeholder="Enter the complete Job Description including required skills, preferred skills, minimum experience, and education requirements..."
                  className="w-full p-3.5 rounded-xl bg-white border border-slate-300 text-xs font-mono text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 leading-relaxed"
                />
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2 text-red-700 text-xs">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {successMsg && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-2 text-emerald-800 text-xs">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{successMsg}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={savingJob}
                className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs shadow-sm flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                {savingJob ? 'Validating Job Description...' : 'Save & Validate Job Description'}
              </button>
            </form>

            {/* Parsed JD Summary (Only shown AFTER recruiter enters and validates a real JD) */}
            {jobValidated && parsedJD && (
              <div className="px-5 pb-5 pt-3 border-t border-slate-200 bg-slate-50/60 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                    Validated Job Requirements
                  </span>
                  <span className="text-xs font-bold text-slate-900">{parsedJD.jobRole}</span>
                </div>

                <div>
                  <div className="text-[11px] font-semibold text-slate-500 mb-1">
                    Detected Required Skills:
                  </div>
                  {parsedJD.requiredSkills.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {parsedJD.requiredSkills.map(s => (
                        <span
                          key={s}
                          className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 italic">
                      General evaluation against full job description text
                    </p>
                  )}
                </div>

                {parsedJD.preferredSkills.length > 0 && (
                  <div>
                    <div className="text-[11px] font-semibold text-slate-500 mb-1">
                      Preferred / Bonus Skills:
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {parsedJD.preferredSkills.map(s => (
                        <span
                          key={s}
                          className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-white text-slate-700 border border-slate-200"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Step 2: Select Submitted Candidate Resumes for Analysis */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="bg-slate-900 px-6 py-4 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <FileText className="w-5 h-5 text-indigo-400" />
                <div>
                  <h2 className="text-base font-bold">2. Submitted Candidate Resumes</h2>
                  <p className="text-xs text-slate-400">
                    Select real candidate resumes to analyze against your job description
                  </p>
                </div>
              </div>
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-slate-800 text-slate-300">
                {submittedResumes.length} Submitted
              </span>
            </div>

            <div className="p-5 space-y-4">
              {submittedResumes.length === 0 ? (
                <div className="py-6 text-center bg-slate-50 rounded-xl border border-slate-200/80 px-4">
                  <FileText className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                  <div className="text-xs font-bold text-slate-700">
                    No candidate resumes submitted yet
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    When candidates register and upload their resumes in the Candidate Portal, their resumes will appear here for selection and analysis.
                  </p>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                    <button
                      type="button"
                      onClick={toggleSelectAllResumes}
                      className="text-xs font-semibold text-indigo-600 hover:text-indigo-500 flex items-center gap-1.5 cursor-pointer"
                    >
                      {selectedCandidateIds.length === submittedResumes.length ? (
                        <CheckSquare className="w-4 h-4" />
                      ) : (
                        <Square className="w-4 h-4" />
                      )}
                      {selectedCandidateIds.length === submittedResumes.length
                        ? 'Deselect All Resumes'
                        : 'Select All Submitted Resumes'}
                    </button>
                    <span className="text-[11px] text-slate-500">
                      {selectedCandidateIds.length} of {submittedResumes.length} selected
                    </span>
                  </div>

                  <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                    {submittedResumes.map(cand => {
                      const isSelected = selectedCandidateIds.includes(cand.id);
                      return (
                        <div
                          key={cand.id}
                          onClick={() => toggleCandidateSelection(cand.id)}
                          className={`p-3 rounded-xl border flex items-center justify-between gap-3 cursor-pointer transition-all ${
                            isSelected
                              ? 'bg-emerald-50/50 border-emerald-300'
                              : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {isSelected ? (
                              <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0" />
                            ) : (
                              <Square className="w-4 h-4 text-slate-400 shrink-0" />
                            )}
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-slate-900 truncate">
                                {cand.name}
                              </div>
                              <div className="text-[11px] text-slate-500 truncate">
                                {cand.resumeFileName || 'Submitted Resume'} • {cand.claimedSkills.length} Claimed / {cand.verifiedSkills.length} Verified
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={e => {
                              e.stopPropagation();
                              setSelectedCandidateId(cand.id);
                            }}
                            className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-500 px-2 py-1 rounded bg-white border border-slate-200 shrink-0"
                          >
                            View Resume
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}

              <button
                type="button"
                onClick={handleAnalyzeResumes}
                disabled={analyzing}
                className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow-md shadow-emerald-600/20 flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4" />
                {analyzing ? 'Analyzing Resumes Against Job Description...' : 'Start AI Resume Analysis'}
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Resume Analysis Results */}
        <div className="lg:col-span-7 space-y-4">
          {/* Filter Bar */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3 flex-1 min-w-[200px]">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
                <input
                  type="text"
                  value={searchSkill}
                  onChange={e => setSearchSkill(e.target.value)}
                  placeholder="Filter analyzed candidates by skill, branch, or name..."
                  className="w-full pl-9 pr-4 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setVerifiedOnly(!verifiedOnly)}
                className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition-all cursor-pointer ${
                  verifiedOnly
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {verifiedOnly ? (
                  <CheckSquare className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Square className="w-3.5 h-3.5 text-slate-400" />
                )}
                Verified Skills Only
              </button>

              <div className="flex items-center gap-2 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200">
                <Filter className="w-3.5 h-3.5 text-slate-400" />
                <span className="text-xs text-slate-600 font-medium">Min Score:</span>
                <select
                  value={minScoreFilter}
                  onChange={e => setMinScoreFilter(Number(e.target.value))}
                  className="bg-transparent text-xs font-bold text-gray-900 focus:outline-none"
                >
                  <option value={0}>All (0%+)</option>
                  <option value={40}>40%+</option>
                  <option value={60}>60%+</option>
                  <option value={75}>75%+</option>
                </select>
              </div>
            </div>
          </div>

          {/* Candidate Analysis Cards */}
          {!hasAnalyzed || matches.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-sm">
              <FileText className="w-10 h-10 text-slate-400 mx-auto mb-3" />
              <p className="text-base font-bold text-slate-800">
                No resumes have been analyzed yet.
              </p>
              <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                Enter and save your Job Description on the left, select from the real submitted candidate resumes, and click &ldquo;Start AI Resume Analysis&rdquo;.
              </p>
            </div>
          ) : filteredMatches.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-sm">
              <p className="text-sm font-semibold text-slate-600">
                No analyzed resumes match the current filter criteria.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredMatches.map((cand, index) => {
                const scoreColor =
                  cand.jobSuitabilityScore >= 75
                    ? 'text-emerald-600 bg-emerald-50 border-emerald-200'
                    : cand.jobSuitabilityScore >= 50
                    ? 'text-indigo-600 bg-indigo-50 border-indigo-200'
                    : 'text-amber-600 bg-amber-50 border-amber-200';

                return (
                  <div
                    key={cand.candidateId}
                    className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:border-indigo-300 transition-all"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-100">
                      <div className="flex items-start gap-3.5">
                        <div className="w-10 h-10 rounded-xl bg-slate-900 text-white font-bold text-sm flex items-center justify-center shrink-0">
                          #{index + 1}
                        </div>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-base font-bold text-slate-900">
                              {cand.candidateName}
                            </h3>
                            {cand.branch && (
                              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                                {cand.branch}
                              </span>
                            )}
                          </div>
                          {cand.degree && (
                            <p className="text-xs text-slate-500 mt-0.5">{cand.degree}</p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className={`px-3.5 py-2 rounded-xl border text-right ${scoreColor}`}>
                          <div className="text-[10px] font-bold uppercase tracking-wider opacity-75">
                            Job Suitability
                          </div>
                          <div className="text-xl font-black">{cand.jobSuitabilityScore}%</div>
                        </div>

                        <button
                          onClick={() => setSelectedCandidateId(cand.candidateId)}
                          className="px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Full Profile
                        </button>
                      </div>
                    </div>

                    {/* Three-Tier Skill Distinction */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-4">
                      {/* 1. Verified Skills */}
                      <div className="p-3 rounded-xl bg-emerald-50/50 border border-emerald-200/80">
                        <div className="text-[11px] font-bold text-emerald-800 mb-2 flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          Verified Skills ({cand.verifiedSkills.length})
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {cand.verifiedSkills.length > 0 ? (
                            cand.verifiedSkills.map(s => {
                              const isJDMatch = cand.matchingBreakdown.verifiedMatches.some(
                                vm => vm.skill.toLowerCase() === s.toLowerCase()
                              );
                              const matchObj = cand.matchingBreakdown.verifiedMatches.find(
                                vm => vm.skill.toLowerCase() === s.toLowerCase()
                              );
                              return (
                                <span
                                  key={s}
                                  className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                                    isJDMatch
                                      ? 'bg-emerald-600 text-white shadow-xs'
                                      : 'bg-emerald-100 text-emerald-800'
                                  }`}
                                >
                                  {s} {matchObj?.score ? `(${matchObj.score}%)` : ''}
                                </span>
                              );
                            })
                          ) : (
                            <span className="text-[11px] text-slate-400 italic">None verified yet</span>
                          )}
                        </div>
                      </div>

                      {/* 2. Claimed Only (Not Verified) */}
                      <div className="p-3 rounded-xl bg-amber-50/50 border border-amber-200/80">
                        <div className="text-[11px] font-bold text-amber-800 mb-2 flex items-center gap-1.5">
                          <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
                          Claimed Only ({cand.notTestedSkills.length})
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {cand.notTestedSkills.length > 0 ? (
                            cand.notTestedSkills.map(s => (
                              <span
                                key={s}
                                className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-amber-100/80 text-amber-900 border border-amber-200"
                              >
                                {s}
                              </span>
                            ))
                          ) : (
                            <span className="text-[11px] text-slate-400 italic">All claimed skills verified!</span>
                          )}
                        </div>
                      </div>

                      {/* 3. Missing Required JD Skills */}
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                        <div className="text-[11px] font-bold text-slate-700 mb-2 flex items-center gap-1.5">
                          <HelpCircle className="w-3.5 h-3.5 text-slate-400" />
                          Missing from JD ({cand.matchingBreakdown.missingSkills.length})
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {cand.matchingBreakdown.missingSkills.length > 0 ? (
                            cand.matchingBreakdown.missingSkills.map(s => (
                              <span
                                key={s}
                                className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-slate-200/70 text-slate-600"
                              >
                                {s}
                              </span>
                            ))
                          ) : (
                            <span className="text-[11px] text-emerald-600 font-semibold">
                              Covers all JD required skills!
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Scoring Rationale */}
                    <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                      <div className="flex items-center gap-1.5">
                        <Award className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                        <span>{cand.matchingBreakdown.scoringRationale.join(' • ')}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Candidate Full Profile Inspection Modal */}
      {selectedCandidateId && (
        <CandidateProfileModal
          candidateId={selectedCandidateId}
          onClose={() => setSelectedCandidateId(null)}
        />
      )}
    </div>
  );
};
