export type Role = 'CANDIDATE' | 'RECRUITER' | 'ADMIN';

export interface EducationItem {
  degree: string;
  institution: string;
  year: string;
  gpa?: string;
}

export interface ExperienceItem {
  title: string;
  company: string;
  duration: string;
  details: string;
}

export interface ProjectItem {
  name: string;
  description: string;
  tech: string[];
}

export interface SkillScoreRecord {
  overallScore: number;
  status: 'VERIFIED' | 'NOT_VERIFIED';
  easyScore: number;
  mediumScore: number;
  hardScore: number;
  attemptedCount: number;
  totalCount: number;
  completionRate: number;
  performanceScore: number;
  testedAt: string;
}

export interface TestHistoryItem {
  testId: string;
  skillName: string;
  startedAt: string;
  completedAt?: string;
  status: 'IN_PROGRESS' | 'COMPLETED' | 'BLOCKED';
  warningCount: number;
  overallScore: number;
  verificationStatus: 'VERIFIED' | 'NOT_VERIFIED' | 'BLOCKED';
  sectionBreakdown: {
    easy: { passed: number; total: number; percentage: number };
    medium: { passed: number; total: number; percentage: number };
    hard: { passed: number; total: number; percentage: number };
  };
  attemptedCount: number;
  totalCount: number;
  completionRate: number;
  performanceScore: number;
  finalScore: number;
}

export interface CandidateUser {
  id: string;
  role: 'CANDIDATE';
  name: string;
  email: string;
  branch: string;
  degree: string;
  resumeFileName?: string;
  resumeText: string;
  education: EducationItem[];
  experience: ExperienceItem[];
  projects: ProjectItem[];
  certifications: string[];
  claimedSkills: string[];
  verifiedSkills: string[];
  skillScores: Record<string, SkillScoreRecord>;
  attemptedQuestionIds: string[];
  testHistory: TestHistoryItem[];
  warningCount: number;
  testStatus: 'NOT_ATTEMPTED' | 'IN_PROGRESS' | 'COMPLETED' | 'BLOCKED';
  visibleToRecruiters: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface RecruiterUser {
  id: string;
  role: 'RECRUITER';
  name: string;
  email: string;
  company: string;
  createdAt: string;
}

export interface AdminUser {
  id: string;
  role: 'ADMIN';
  name: string;
  email: string;
  createdAt: string;
}

export interface QuestionSummary {
  id: string;
  skillName: string;
  category?: string;
  skillType: 'programming' | 'technical';
  difficulty: 'easy' | 'medium' | 'hard';
  title: string;
  questionText?: string;
  description: string;
  options?: string[];
  inputFormat?: string;
  outputFormat?: string;
  sampleInput?: string;
  sampleOutput?: string;
  explanation?: string;
}

export interface RecruiterJobRecord {
  id: string;
  recruiterId: string;
  jobTitle: string;
  jdText: string;
  parsedJD?: ParsedJD;
  createdAt: string;
  updatedAt: string;
}

export interface TestCaseResult {
  testCase: number;
  passed: boolean;
  executionTimeMs: number;
  error?: string;
}

export interface QuestionSubmissionResult {
  questionId: string;
  title: string;
  difficulty: 'easy' | 'medium' | 'hard';
  attempted: boolean;
  testCasesPassed: number;
  totalTestCases: number;
  percentage: number;
  testCaseResults: TestCaseResult[];
}

export interface TestSubmissionResponse {
  skillName: string;
  verificationStatus: 'VERIFIED' | 'NOT_VERIFIED';
  finalScore: number;
  performanceScore: number;
  completionRate: number;
  attemptedQuestionsCount: number;
  totalQuestions: number;
  sectionBreakdown: {
    easy: { passed: number; total: number; percentage: number };
    medium: { passed: number; total: number; percentage: number };
    hard: { passed: number; total: number; percentage: number };
  };
  questionResults: QuestionSubmissionResult[];
  message: string;
}

export interface ParsedJD {
  jobRole: string;
  requiredSkills: string[];
  preferredSkills: string[];
  minExperienceYears: number;
  educationRequirement: string;
}

export interface CandidateMatchResult {
  candidateId: string;
  candidateName: string;
  branch: string;
  degree: string;
  jobSuitabilityScore: number;
  verifiedSkills: string[];
  claimedSkills: string[];
  notTestedSkills: string[];
  matchingBreakdown: {
    verifiedMatches: { skill: string; score?: number }[];
    claimedMatches: string[];
    missingSkills: string[];
    preferredMatches: string[];
    experienceMatch: boolean;
    educationMatch: boolean;
    scoringRationale: string[];
  };
  visibleToRecruiters: boolean;
}
