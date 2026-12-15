import { GoogleGenAI, Type } from '@google/genai';
import zlib from 'zlib';
import mammoth from 'mammoth';
import { CandidateUser } from './db.js';

let aiClient: GoogleGenAI | null = null;
if (process.env.GEMINI_API_KEY) {
  aiClient = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const GEMINI_MODELS = ['gemini-flash-latest', 'gemini-3.8-flash'];

async function generateWithFallback(params: {
  contents: any;
  config?: any;
}) {
  if (!aiClient) throw new Error('Gemini client not initialized');
  let lastError: any = null;
  for (const model of GEMINI_MODELS) {
    try {
      return await aiClient.models.generateContent({
        model,
        contents: params.contents,
        config: params.config,
      });
    } catch (err: any) {
      lastError = err;
    }
  }
  throw lastError;
}

export interface ParsedResume {
  name: string;
  email: string;
  branch: string;
  degree: string;
  cleanedResumeText?: string;
  education: { degree: string; institution: string; year: string; gpa?: string }[];
  experience: { title: string; company: string; duration: string; details: string }[];
  projects: { name: string; description: string; tech: string[] }[];
  certifications: string[];
  programmingLanguages: string[];
  technicalSkills: string[];
  toolsAndSoftware: string[];
  allClaimedSkills: string[];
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
  resumeFileName?: string;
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

/**
 * Check if a string contains binary PDF/DOCX garbage or replacement characters ()
 */
export function isBinaryOrGarbledText(text: string): boolean {
  if (!text) return false;
  const trimmed = text.trimStart();
  if (
    trimmed.startsWith('%PDF-') ||
    trimmed.startsWith('PK\x03\x04') ||
    /(\d+\s+0\s+obj[\s\S]*?endobj|stream[\s\S]*?endstream|\/FlateDecode)/i.test(
      trimmed.slice(0, 1500)
    )
  ) {
    return true;
  }
  const sample = text.slice(0, 2500);
  let badChars = 0;
  let highByteChars = 0;
  for (let i = 0; i < sample.length; i++) {
    const code = sample.charCodeAt(i);
    if (
      code === 0xfffd ||
      (code < 32 && code !== 9 && code !== 10 && code !== 13) ||
      (code >= 0x7f && code <= 0x9f)
    ) {
      badChars++;
    } else if (code > 126) {
      highByteChars++;
    }
  }
  if (sample.length > 0 && badChars / sample.length > 0.015) return true;
  if (sample.length > 40 && highByteChars / sample.length > 0.25) return true;
  return false;
}

/**
 * Strip binary control characters and replacement symbols () from text
 */
export function sanitizeReadableText(text: string): string {
  if (!text) return '';
  return text
    .replace(/\uFFFD/g, '')
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x9F]/g, ' ')
    .replace(/[ \t]{3,}/g, '  ')
    .replace(/\n{4,}/g, '\n\n\n')
    .trim();
}

/**
 * Fallback PDF buffer parser using Node zlib to decompress FlateDecode streams
 * and extract printable ASCII PDF text operators (Tj / TJ).
 */
function extractTextFromPdfBufferFallback(buffer: Buffer): string {
  const chunks: string[] = [];
  const rawLatin1 = buffer.toString('latin1');

  const isPrintableChunk = (s: string): boolean => {
    if (!s || s.length === 0) return false;
    let printable = 0;
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      if ((c >= 32 && c <= 126) || c === 9 || c === 10 || c === 13) {
        printable++;
      }
    }
    return printable / s.length >= 0.85;
  };

  const extractStringsFromContentStream = (streamStr: string) => {
    const tjArrayRegex = /\[((?:[^\]]|\n)*?)\]\s*TJ/g;
    let match: RegExpExecArray | null;
    while ((match = tjArrayRegex.exec(streamStr)) !== null) {
      const inner = match[1];
      const strLiterals = inner.match(/\((?:\\.|[^\\)])*\)/g);
      if (strLiterals) {
        const line = strLiterals
          .map(s =>
            s
              .slice(1, -1)
              .replace(/\\n/g, '\n')
              .replace(/\\r/g, ' ')
              .replace(/\\t/g, ' ')
              .replace(/\\\(/g, '(')
              .replace(/\\\)/g, ')')
              .replace(/\\\\/g, '\\')
          )
          .join('');
        if (line.trim() && isPrintableChunk(line)) chunks.push(line);
      }
    }

    const tjSimpleRegex = /\(((?:\\.|[^\\)])*)\)\s*Tj/g;
    while ((match = tjSimpleRegex.exec(streamStr)) !== null) {
      const decoded = match[1]
        .replace(/\\n/g, '\n')
        .replace(/\\r/g, ' ')
        .replace(/\\t/g, ' ')
        .replace(/\\\(/g, '(')
        .replace(/\\\)/g, ')')
        .replace(/\\\\/g, '\\');
      if (decoded.trim() && isPrintableChunk(decoded)) chunks.push(decoded);
    }
  };

  let pos = 0;
  while (pos < rawLatin1.length) {
    const streamIdx = rawLatin1.indexOf('stream', pos);
    if (streamIdx === -1) break;
    const endStreamIdx = rawLatin1.indexOf('endstream', streamIdx + 6);
    if (endStreamIdx === -1) break;

    let startOffset = streamIdx + 6;
    if (rawLatin1[startOffset] === '\r' && rawLatin1[startOffset + 1] === '\n') {
      startOffset += 2;
    } else if (rawLatin1[startOffset] === '\n' || rawLatin1[startOffset] === '\r') {
      startOffset += 1;
    }

    const streamBuf = buffer.subarray(startOffset, endStreamIdx);
    try {
      const inflated = zlib.inflateSync(streamBuf).toString('latin1');
      extractStringsFromContentStream(inflated);
    } catch {
      extractStringsFromContentStream(streamBuf.toString('latin1'));
    }

    pos = endStreamIdx + 9;
  }

  return sanitizeReadableText(chunks.join(' '));
}

/**
 * Extract clean, human-readable text from PDF, DOCX, or plain text file buffers.
 */
export async function extractDocumentTextFromBuffer(
  base64Data: string,
  fileName: string,
  mimeType?: string
): Promise<string> {
  const cleanBase64 = base64Data.includes(',')
    ? base64Data.split(',')[1]
    : base64Data;
  const buffer = Buffer.from(cleanBase64, 'base64');
  const lowerName = (fileName || '').toLowerCase();
  const isPdf =
    lowerName.endsWith('.pdf') ||
    mimeType === 'application/pdf' ||
    buffer.subarray(0, 5).toString('ascii') === '%PDF-';
  const isDocx =
    lowerName.endsWith('.docx') ||
    mimeType ===
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

  // 1. DOCX Extraction via Mammoth
  if (isDocx) {
    try {
      const result = await mammoth.extractRawText({ buffer });
      if (result.value && result.value.trim().length > 10) {
        return sanitizeReadableText(result.value);
      }
    } catch (err: any) {
      console.warn('Mammoth DOCX extraction warning:', err.message);
    }
  }

  // 2. PDF Extraction via pdfjs-dist + Gemini multimodal fallback + zlib stream fallback
  if (isPdf) {
    let extractedPdfText = '';
    try {
      const pathMod = await import('path');
      const pdfjsLib: any = await import('pdfjs-dist/legacy/build/pdf.mjs');
      const uint8Array = new Uint8Array(buffer);
      const cMapUrl = pathMod.default.resolve(process.cwd(), 'node_modules/pdfjs-dist/cmaps') + '/';
      const standardFontDataUrl =
        pathMod.default.resolve(process.cwd(), 'node_modules/pdfjs-dist/standard_fonts') + '/';

      const loadingTask = pdfjsLib.getDocument({
        data: uint8Array,
        useSystemFonts: true,
        disableFontFace: true,
        cMapUrl,
        cMapPacked: true,
        standardFontDataUrl,
      });
      const pdfDoc = await loadingTask.promise;
      const pageTexts: string[] = [];

      for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
        const page = await pdfDoc.getPage(pageNum);
        const textContent = await page.getTextContent();
        let lastY: number | null = null;
        let lastXEnd: number | null = null;
        const pageLines: string[] = [];
        let currentLine = '';

        for (const item of textContent.items as any[]) {
          const str = item.str ?? '';
          if (!str) continue;
          const x = item.transform ? item.transform[4] : null;
          const y = item.transform ? Math.round(item.transform[5]) : null;
          const width = typeof item.width === 'number' ? item.width : str.length * 4;

          if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) {
            if (currentLine.trim()) pageLines.push(currentLine.trim());
            currentLine = str;
          } else {
            if (!currentLine) {
              currentLine = str;
            } else if (
              currentLine.endsWith(' ') ||
              str.startsWith(' ') ||
              currentLine.endsWith('-')
            ) {
              currentLine += str;
            } else if (x !== null && lastXEnd !== null) {
              const gap = x - lastXEnd;
              currentLine += (gap > 1.8 ? ' ' : '') + str;
            } else {
              currentLine += ' ' + str;
            }
          }
          if (y !== null) lastY = y;
          if (x !== null) lastXEnd = x + width;
          if (item.hasEOL) {
            if (currentLine.trim()) pageLines.push(currentLine.trim());
            currentLine = '';
            lastY = null;
            lastXEnd = null;
          }
        }
        if (currentLine.trim()) pageLines.push(currentLine.trim());
        pageTexts.push(pageLines.join('\n'));
      }

      extractedPdfText = sanitizeReadableText(pageTexts.join('\n\n'));
    } catch (err: any) {
      console.warn('pdfjs-dist extraction warning, trying stream/AI fallback:', err.message);
    }

    if (
      !extractedPdfText ||
      extractedPdfText.length < 30 ||
      isBinaryOrGarbledText(extractedPdfText)
    ) {
      const fallback = extractTextFromPdfBufferFallback(buffer);
      if (fallback && !isBinaryOrGarbledText(fallback)) {
        extractedPdfText = fallback;
      }
    }

    // If Gemini API is available and text is still short or scanned PDF, extract via Gemini multimodal
    if (aiClient && (!extractedPdfText || extractedPdfText.length < 50)) {
      try {
        const response = await generateWithFallback({
          contents: [
            {
              inlineData: {
                mimeType: 'application/pdf',
                data: cleanBase64,
              },
            },
            'Extract all text from this resume document verbatim in clean plain text format. Preserve sections like Education, Skills, Experience, and Projects. Do not add commentary.',
          ],
        });
        if (response.text && response.text.trim().length > 20) {
          return sanitizeReadableText(response.text);
        }
      } catch (err: any) {
        console.warn('Gemini PDF OCR fallback failed:', err.message);
      }
    }

    return isBinaryOrGarbledText(extractedPdfText) ? '' : extractedPdfText;
  }

  // 3. Plain text / Markdown / CSV
  const utf8Text = buffer.toString('utf-8');
  if (!isBinaryOrGarbledText(utf8Text)) {
    return sanitizeReadableText(utf8Text);
  }

  return '';
}

/**
 * Deterministic resume extractor based strictly on actual resume text content
 * Never fabricates institutions, companies, projects, or skills not present in resumeText.
 */
export function extractResumeFromTextOnly(rawResumeText: string): ParsedResume {
  const resumeText = sanitizeReadableText(rawResumeText);
  const textLower = resumeText.toLowerCase();

  // Branch detection from actual text
  let branch = 'Not Specified';
  if (
    textLower.includes('mechanical') ||
    textLower.includes('cad/cam') ||
    textLower.includes('solidworks') ||
    textLower.includes('ansys') ||
    textLower.includes('thermodynamics')
  ) {
    branch = 'Mechanical Engineering';
  } else if (
    textLower.includes('electronics and communication') ||
    textLower.includes('electronics & communication') ||
    /\bece\b/i.test(resumeText) ||
    textLower.includes('vlsi') ||
    textLower.includes('verilog') ||
    textLower.includes('embedded c')
  ) {
    branch = 'Electronics & Communication (ECE)';
  } else if (
    textLower.includes('electrical and electronics') ||
    textLower.includes('electrical & electronics') ||
    /\beee\b/i.test(resumeText) ||
    textLower.includes('power systems') ||
    textLower.includes('plc') ||
    textLower.includes('electrical engineering')
  ) {
    branch = 'Electrical & Electronics (EEE)';
  } else if (
    textLower.includes('computer science') ||
    /\bcse\b/i.test(resumeText) ||
    textLower.includes('software') ||
    textLower.includes('information technology') ||
    textLower.includes('full stack') ||
    textLower.includes('web development')
  ) {
    branch = 'Computer Science & Engineering';
  } else if (
    textLower.includes('data science') ||
    textLower.includes('machine learning') ||
    textLower.includes('artificial intelligence')
  ) {
    branch = 'Data Science & AI';
  } else if (textLower.includes('civil')) {
    branch = 'Civil Engineering';
  }

  // Email extraction from actual text
  const emailMatch = resumeText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const email = emailMatch ? emailMatch[0] : '';

  // Name extraction from first non-empty line if reasonable
  const lines = resumeText
    .split('\n')
    .map(l => l.trim())
    .filter(l => l.length > 0);
  const firstLine = lines[0] || '';
  const name =
    firstLine.length > 0 &&
    firstLine.length < 60 &&
    !firstLine.includes('@') &&
    !firstLine.includes(':')
      ? firstLine
      : '';

  // Degree detection from actual text
  let degree = '';
  const degreeLineIdx = lines.findIndex(l =>
    /\b(b\.?\s*tech|b\.?\s*e\b|m\.?\s*tech|m\.?\s*s\b|b\.?\s*sc|m\.?\s*sc|bca|mca|mba|bachelor|master|phd|diploma)\b/i.test(
      l
    )
  );
  if (degreeLineIdx !== -1) {
    degree = lines[degreeLineIdx].slice(0, 100);
  }

  // Comprehensive skill keywords matched strictly against actual resume text
  const knownProgramming = [
    'Python',
    'Java',
    'C++',
    'C',
    'JavaScript',
    'TypeScript',
    'SQL',
    'Embedded C',
    'C#',
    'Go',
    'Rust',
    'PHP',
    'Ruby',
    'HTML',
    'CSS',
    'R',
    'Kotlin',
    'Swift',
    'Bash',
  ];
  const knownTools = [
    'SolidWorks',
    'AutoCAD',
    'ANSYS',
    'CATIA',
    'MATLAB',
    'Simulink',
    'Git',
    'GitHub',
    'Docker',
    'Kubernetes',
    'Linux',
    'AWS',
    'Azure',
    'GCP',
    'React',
    'Node.js',
    'Express',
    'Django',
    'Flask',
    'Spring Boot',
    'Angular',
    'Vue.js',
    'Next.js',
    'Tailwind CSS',
    'Bootstrap',
    'MySQL',
    'PostgreSQL',
    'MongoDB',
    'Firebase',
    'Power BI',
    'Tableau',
    'Excel',
    'TensorFlow',
    'PyTorch',
    'Pandas',
    'NumPy',
    'Scikit-Learn',
    'Altium Designer',
    'KiCAD',
    'LabVIEW',
    'PLC',
    'SCADA',
    'Jira',
    'Postman',
  ];
  const knownCoreTechnical = [
    'Machine Design',
    'Thermodynamics',
    'Heat Transfer',
    'Finite Element Analysis',
    'CAD/CAM',
    'CNC',
    'Fluid Mechanics',
    'GD&T',
    'VLSI',
    'Verilog',
    'VHDL',
    'PCB Design',
    'Microcontrollers',
    'Embedded Systems',
    'Arduino',
    'Raspberry Pi',
    'RTOS',
    'Digital Signal Processing',
    'Power Systems',
    'Electrical Machines',
    'Power Electronics',
    'Control Systems',
    'Switchgear',
    'High Voltage Engineering',
    'Machine Learning',
    'Deep Learning',
    'Data Science',
    'Artificial Intelligence',
    'Natural Language Processing',
    'Computer Vision',
    'Data Structures',
    'Algorithms',
    'Data Structures & Algorithms',
    'Object-Oriented Programming',
    'System Design',
    'DBMS',
    'Operating Systems',
    'Computer Networks',
    'REST API',
    'Cybersecurity',
    'Cloud Computing',
    'DevOps',
  ];

  const detectedProgramming: string[] = [];
  const detectedTools: string[] = [];
  const detectedTechnical: string[] = [];

  const matchesKeyword = (kw: string, text: string): boolean => {
    const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (kw === 'C' || kw === 'R') {
      return /(?:^|[\s,;:/(|•-])(C|R)(?=$|[\s,;:/)|•-])/i.test(text);
    }
    if (kw === 'C++' || kw === 'C#') {
      return new RegExp(`(?:^|[\\s,;:/(|•-])${escaped}(?=$|[\\s,;:/)|•-])`, 'i').test(text);
    }
    const regex = new RegExp(`\\b${escaped}\\b`, 'i');
    return regex.test(text);
  };

  for (const prog of knownProgramming) {
    if (matchesKeyword(prog, resumeText)) {
      detectedProgramming.push(prog);
    }
  }

  for (const tool of knownTools) {
    if (matchesKeyword(tool, resumeText)) {
      detectedTools.push(tool);
    }
  }

  for (const tech of knownCoreTechnical) {
    if (matchesKeyword(tech, resumeText)) {
      detectedTechnical.push(tech);
    }
  }

  const allClaimedSkills = Array.from(
    new Set([...detectedProgramming, ...detectedTools, ...detectedTechnical])
  );

  // Extract education items from actual resume lines
  const education: { degree: string; institution: string; year: string; gpa?: string }[] = [];
  if (degreeLineIdx !== -1) {
    const degreeLine = lines[degreeLineIdx];
    const nearbyLines = lines.slice(Math.max(0, degreeLineIdx - 1), degreeLineIdx + 3).join(' ');
    const instLine = lines
      .slice(Math.max(0, degreeLineIdx - 1), degreeLineIdx + 3)
      .find(
        l =>
          l !== degreeLine &&
          /\b(university|institute|college|school|iit|nit|iiit|bits|academy|vidyalaya)\b/i.test(l)
      );
    const yearMatch = nearbyLines.match(/\b(20\d{2}\s*[-–]\s*(?:20\d{2}|present)|20\d{2})\b/i);
    const gpaMatch = nearbyLines.match(
      /\b(?:cgpa|gpa|percentage)\s*[:=-]?\s*([0-9.]+(?:\s*\/\s*[0-9.]+|%)?)/i
    );
    education.push({
      degree: degreeLine,
      institution: instLine ? instLine.slice(0, 100) : '',
      year: yearMatch ? yearMatch[0] : '',
      gpa: gpaMatch ? gpaMatch[1] : undefined,
    });
  }

  // Extract projects if a Projects heading exists
  const projects: { name: string; description: string; tech: string[] }[] = [];
  const projHeaderIdx = lines.findIndex(l =>
    /^(?:academic\s+|technical\s+|key\s+|personal\s+)?projects?\s*:?$/i.test(l)
  );
  if (projHeaderIdx !== -1) {
    for (let i = projHeaderIdx + 1; i < Math.min(lines.length, projHeaderIdx + 10); i++) {
      const line = lines[i];
      if (/^(?:experience|education|skills|certifications|achievements|declare|declaration)\b/i.test(line)) {
        break;
      }
      if (line.length > 6 && projects.length < 4) {
        const nextLine = lines[i + 1] && !/^(?:experience|education|skills|certifications)\b/i.test(lines[i + 1])
          ? lines[i + 1]
          : '';
        projects.push({
          name: line.replace(/^[•\-*0-9.)\s]+/, '').slice(0, 80),
          description: nextLine ? nextLine.slice(0, 160) : line.slice(0, 160),
          tech: allClaimedSkills.filter(s =>
            `${line} ${nextLine}`.toLowerCase().includes(s.toLowerCase())
          ),
        });
        if (nextLine) i++;
      }
    }
  }

  // Extract experience if an Experience / Internship heading exists
  const experience: { title: string; company: string; duration: string; details: string }[] = [];
  const expHeaderIdx = lines.findIndex(l =>
    /^(?:work\s+|professional\s+)?(?:experience|internships?|employment)\s*:?$/i.test(l)
  );
  if (expHeaderIdx !== -1) {
    for (let i = expHeaderIdx + 1; i < Math.min(lines.length, expHeaderIdx + 8); i++) {
      const line = lines[i];
      if (/^(?:projects?|education|skills|certifications|achievements)\b/i.test(line)) {
        break;
      }
      if (line.length > 5 && experience.length < 3) {
        const nextLine = lines[i + 1] && !/^(?:projects?|education|skills|certifications)\b/i.test(lines[i + 1])
          ? lines[i + 1]
          : '';
        experience.push({
          title: line.replace(/^[•\-*0-9.)\s]+/, '').slice(0, 80),
          company: '',
          duration: '',
          details: nextLine ? nextLine.slice(0, 160) : line.slice(0, 160),
        });
        if (nextLine) i++;
      }
    }
  }

  return {
    name,
    email,
    branch,
    degree,
    cleanedResumeText: resumeText,
    education,
    experience,
    projects,
    certifications: [],
    programmingLanguages: detectedProgramming,
    toolsAndSoftware: detectedTools,
    technicalSkills: detectedTechnical,
    allClaimedSkills,
  };
}

/**
 * Analyze candidate resume with Gemini AI (supporting multimodal PDF if provided) or strict text-only extractor
 */
export async function analyzeResumeWithAI(
  resumeTextInput: string,
  fileBase64?: string,
  mimeType?: string,
  fileName?: string
): Promise<ParsedResume> {
  let cleanText = resumeTextInput || '';

  // Only re-extract from fileBase64 if cleanText is missing, too short, or garbled
  if (fileBase64 && (!cleanText || cleanText.trim().length < 25 || isBinaryOrGarbledText(cleanText))) {
    const extracted = await extractDocumentTextFromBuffer(
      fileBase64,
      fileName || 'resume.pdf',
      mimeType
    );
    if (extracted && extracted.trim().length > 15) {
      cleanText = extracted;
    }
  } else if (isBinaryOrGarbledText(cleanText)) {
    const buffer = Buffer.from(cleanText, 'latin1');
    cleanText = extractTextFromPdfBufferFallback(buffer);
  }

  cleanText = sanitizeReadableText(cleanText);
  const deterministicResult = extractResumeFromTextOnly(cleanText);

  if (aiClient) {
    try {
      const prompt = `
You are a senior technical hiring auditor. Analyze this candidate's resume and extract their ACTUAL claimed profile.
CRITICAL RULES:
1. Extract ONLY information explicitly stated in the resume. Do NOT invent or fabricate names, emails, institutions, companies, projects, or skills.
2. Identify branch/degree from the resume.
3. Extract ALL programming languages, software/tools, and technical skills explicitly mentioned in the resume.
4. Return JSON matching the exact schema.

Resume content:
${cleanText.slice(0, 12000)}
`;

      const contents: any[] = [];
      if (
        fileBase64 &&
        (mimeType === 'application/pdf' || (fileName || '').toLowerCase().endsWith('.pdf'))
      ) {
        const rawBase64 = fileBase64.includes(',') ? fileBase64.split(',')[1] : fileBase64;
        contents.push({
          inlineData: {
            mimeType: 'application/pdf',
            data: rawBase64,
          },
        });
      }
      contents.push(prompt);

      const response = await generateWithFallback({
        contents,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              email: { type: Type.STRING },
              branch: { type: Type.STRING },
              degree: { type: Type.STRING },
              programmingLanguages: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              toolsAndSoftware: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              technicalSkills: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              education: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    degree: { type: Type.STRING },
                    institution: { type: Type.STRING },
                    year: { type: Type.STRING },
                    gpa: { type: Type.STRING },
                  },
                },
              },
              experience: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    company: { type: Type.STRING },
                    duration: { type: Type.STRING },
                    details: { type: Type.STRING },
                  },
                },
              },
              projects: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    description: { type: Type.STRING },
                    tech: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                  },
                },
              },
              certifications: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: ['branch', 'degree'],
          },
        },
      });

      if (response.text) {
        const parsed = JSON.parse(response.text);
        const progs = Array.from(
          new Set([
            ...(parsed.programmingLanguages || []),
            ...deterministicResult.programmingLanguages,
          ])
        );
        const tools = Array.from(
          new Set([
            ...(parsed.toolsAndSoftware || []),
            ...deterministicResult.toolsAndSoftware,
          ])
        );
        const techs = Array.from(
          new Set([
            ...(parsed.technicalSkills || []),
            ...deterministicResult.technicalSkills,
          ])
        );
        const allClaimedSkills = Array.from(new Set([...progs, ...tools, ...techs]));

        return {
          name: parsed.name || deterministicResult.name || '',
          email: parsed.email || deterministicResult.email || '',
          branch:
            parsed.branch && parsed.branch !== 'Not Specified'
              ? parsed.branch
              : deterministicResult.branch,
          degree: parsed.degree || deterministicResult.degree || '',
          cleanedResumeText: cleanText,
          education:
            parsed.education?.length > 0 ? parsed.education : deterministicResult.education,
          experience:
            parsed.experience?.length > 0 ? parsed.experience : deterministicResult.experience,
          projects:
            parsed.projects?.length > 0 ? parsed.projects : deterministicResult.projects,
          certifications: parsed.certifications || [],
          programmingLanguages: progs,
          toolsAndSoftware: tools,
          technicalSkills: techs,
          allClaimedSkills,
        };
      }
    } catch (err: any) {
      console.warn(
        'Gemini resume analysis fallback to deterministic text extractor:',
        err.message
      );
    }
  }

  return deterministicResult;
}

/**
 * Extract Job Description requirements with Gemini AI or strict text parser
 */
export async function analyzeJD(jdText: string, jobTitleInput?: string): Promise<ParsedJD> {
  const cleanJd = sanitizeReadableText(jdText);
  if (aiClient) {
    try {
      const prompt = `
Extract key hiring requirements strictly from this Job Description (JD).
Do NOT invent skills that are not mentioned in the job description or title.
Identify:
1. Job Role title (use "${jobTitleInput || ''}" if provided)
2. Required skills (must-have skills mentioned in the JD)
3. Preferred skills (nice-to-have skills mentioned in the JD)
4. Minimum experience in years (integer, 0 if not specified)
5. Education qualification requirement

Job Title: ${jobTitleInput || ''}
JD content:
${cleanJd.slice(0, 6000)}
`;

      const response = await generateWithFallback({
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              jobRole: { type: Type.STRING },
              requiredSkills: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              preferredSkills: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              minExperienceYears: { type: Type.NUMBER },
              educationRequirement: { type: Type.STRING },
            },
            required: ['jobRole', 'requiredSkills'],
          },
        },
      });

      if (response.text) {
        const parsed = JSON.parse(response.text);
        return {
          jobRole: jobTitleInput?.trim() || parsed.jobRole || 'Specified Role',
          requiredSkills: Array.isArray(parsed.requiredSkills) ? parsed.requiredSkills : [],
          preferredSkills: Array.isArray(parsed.preferredSkills) ? parsed.preferredSkills : [],
          minExperienceYears:
            typeof parsed.minExperienceYears === 'number' ? parsed.minExperienceYears : 0,
          educationRequirement:
            parsed.educationRequirement || 'As specified in Job Description',
        };
      }
    } catch (err: any) {
      console.warn('Gemini JD analysis failed, using strict text parser:', err.message);
    }
  }

  // Strict text-based JD parser without inventing default skills
  const combinedText = `${jobTitleInput || ''}\n${cleanJd}`;
  const textLower = combinedText.toLowerCase();
  const required: string[] = [];
  const preferred: string[] = [];

  const techKeywords = [
    'Python',
    'Java',
    'C++',
    'C',
    'JavaScript',
    'TypeScript',
    'SQL',
    'HTML',
    'CSS',
    'React',
    'Node.js',
    'Django',
    'Flask',
    'Spring Boot',
    'MySQL',
    'PostgreSQL',
    'MongoDB',
    'AWS',
    'Azure',
    'Docker',
    'Kubernetes',
    'Git',
    'Linux',
    'Embedded C',
    'SolidWorks',
    'AutoCAD',
    'ANSYS',
    'CATIA',
    'PLC',
    'SCADA',
    'Power Systems',
    'VLSI',
    'Verilog',
    'VHDL',
    'MATLAB',
    'Machine Design',
    'PCB Design',
    'Machine Learning',
    'Deep Learning',
    'Data Science',
    'Control Systems',
    'Electrical Machines',
    'Arduino',
    'Microcontrollers',
    'RTOS',
    'Data Structures',
    'Algorithms',
    'GD&T',
  ];

  for (const kw of techKeywords) {
    const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex =
      kw === 'C'
        ? /(?:^|[\s,;:/(|•-])C(?=$|[\s,;:/)|•-])/i
        : new RegExp(`\\b${escaped}\\b`, 'i');
    if (regex.test(combinedText)) {
      if (
        textLower.includes('preferred') &&
        textLower.indexOf('preferred') < textLower.indexOf(kw.toLowerCase())
      ) {
        preferred.push(kw);
      } else {
        required.push(kw);
      }
    }
  }

  return {
    jobRole:
      jobTitleInput?.trim() ||
      cleanJd.split('\n')[0]?.trim().slice(0, 60) ||
      'Open Position',
    requiredSkills: required,
    preferredSkills: preferred,
    minExperienceYears: 0,
    educationRequirement: 'As specified in Job Description',
  };
}

/**
 * Calculate dynamic Job Suitability Score strictly from real candidate resume & real JD
 */
export function calculateJobSuitability(
  candidate: CandidateUser,
  jd: ParsedJD,
  rawJdText?: string
): CandidateMatchResult {
  const verifiedList = candidate.verifiedSkills || [];
  const claimedList = candidate.claimedSkills || [];
  const resumeTextLower = (candidate.resumeText || '').toLowerCase();

  const verifiedMatches: { skill: string; score?: number }[] = [];
  const claimedMatches: string[] = [];
  const missingSkills: string[] = [];
  const preferredMatches: string[] = [];
  const scoringRationale: string[] = [];

  const totalRequired = jd.requiredSkills.length;
  let requiredPoints = 0;
  const maxRequiredPoints = totalRequired * 100;

  for (const req of jd.requiredSkills) {
    const isVerified = verifiedList.some(v => v.toLowerCase() === req.toLowerCase());
    const isClaimed =
      claimedList.some(c => c.toLowerCase() === req.toLowerCase()) ||
      resumeTextLower.includes(req.toLowerCase());

    if (isVerified) {
      const skillScoreObj =
        candidate.skillScores?.[req] ||
        Object.entries(candidate.skillScores || {}).find(
          ([k]) => k.toLowerCase() === req.toLowerCase()
        )?.[1];
      const actualScore = skillScoreObj?.overallScore || 100;
      verifiedMatches.push({ skill: req, score: actualScore });
      const points = Math.max(70, actualScore);
      requiredPoints += points;
      scoringRationale.push(
        `[+${points} pts] ${req}: VERIFIED (Tested score: ${actualScore}%)`
      );
    } else if (isClaimed) {
      claimedMatches.push(req);
      requiredPoints += 40;
      scoringRationale.push(
        `[+40 pts] ${req}: CLAIMED in uploaded resume (Not yet verified via proctored test)`
      );
    } else {
      missingSkills.push(req);
      scoringRationale.push(`[+0 pts] ${req}: NOT FOUND in candidate's uploaded resume`);
    }
  }

  let rawScore = 0;
  if (maxRequiredPoints > 0) {
    rawScore = (requiredPoints / maxRequiredPoints) * 85;
  } else if (rawJdText && candidate.resumeText) {
    const jdWords = Array.from(
      new Set(
        rawJdText
          .toLowerCase()
          .split(/[^a-z0-9+#]+/)
          .filter(w => w.length > 3)
      )
    );
    const matchedWords = jdWords.filter(w => resumeTextLower.includes(w));
    rawScore =
      jdWords.length > 0 ? Math.round((matchedWords.length / jdWords.length) * 80) : 0;
    scoringRationale.push(
      `Evaluated direct resume-to-job-description content alignment (${matchedWords.length}/${jdWords.length} key terms matched).`
    );
  }

  if (jd.preferredSkills.length > 0) {
    let prefCount = 0;
    for (const pref of jd.preferredSkills) {
      if (
        verifiedList.some(v => v.toLowerCase() === pref.toLowerCase()) ||
        claimedList.some(c => c.toLowerCase() === pref.toLowerCase()) ||
        resumeTextLower.includes(pref.toLowerCase())
      ) {
        prefCount++;
        preferredMatches.push(pref);
      }
    }
    const prefBonus = Math.round((prefCount / jd.preferredSkills.length) * 10);
    rawScore += prefBonus;
    if (prefBonus > 0) {
      scoringRationale.push(
        `[+${prefBonus} pts bonus] Preferred skills matched: ${preferredMatches.join(', ')}`
      );
    }
  }

  const experienceMatch = (candidate.experience?.length || 0) > 0;
  const educationMatch = Boolean(
    candidate.degree && candidate.degree !== 'Not Specified'
  );
  if (experienceMatch || educationMatch) {
    rawScore += 5;
    scoringRationale.push(`[+5 pts] Uploaded resume education/experience details present`);
  }

  const finalSuitabilityScore = Math.min(100, Math.max(0, Math.round(rawScore)));

  const notTestedSkills = claimedList.filter(
    c => !verifiedList.some(v => v.toLowerCase() === c.toLowerCase())
  );

  return {
    candidateId: candidate.id,
    candidateName: candidate.name,
    branch: candidate.branch,
    degree: candidate.degree,
    resumeFileName: candidate.resumeFileName,
    jobSuitabilityScore: finalSuitabilityScore,
    verifiedSkills: verifiedList,
    claimedSkills: claimedList,
    notTestedSkills,
    matchingBreakdown: {
      verifiedMatches,
      claimedMatches,
      missingSkills,
      preferredMatches,
      experienceMatch,
      educationMatch,
      scoringRationale,
    },
    visibleToRecruiters: candidate.visibleToRecruiters,
  };
}
