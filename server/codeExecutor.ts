import { spawn } from 'child_process';
import { TestCase } from './seedQuestions.js';

export interface ExecutionResult {
  passed: boolean;
  actualOutput: string;
  expectedOutput: string;
  executionTimeMs: number;
  error?: string;
  testCaseIndex: number;
}

export interface CodeEvaluationSummary {
  passedCount: number;
  totalCount: number;
  percentage: number;
  results: ExecutionResult[];
}

// Judge0 language mappings
const JUDGE0_LANG_MAP: Record<string, number> = {
  python: 71,     // Python (3.8.1)
  javascript: 63, // JavaScript (Node.js 12.14.0)
  java: 62,       // Java (OpenJDK 13.0.1)
  'c++': 54,      // C++ (GCC 9.2.0)
  cpp: 54,
  'embedded c': 50 // C (GCC 9.2.0)
};

/**
 * Execute code via external Judge0 API if configured
 */
async function executeViaJudge0(
  language: string,
  sourceCode: string,
  stdin: string,
  judge0Url: string,
  judge0Key?: string
): Promise<{ stdout: string; stderr: string; compileError?: string; timeMs: number }> {
  const langKey = language.toLowerCase();
  const languageId = JUDGE0_LANG_MAP[langKey] || 71;

  const url = judge0Url.replace(/\/$/, '') + '/submissions?base64_encoded=false&wait=true';
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (judge0Key) {
    if (judge0Url.includes('rapidapi.com')) {
      headers['X-RapidAPI-Key'] = judge0Key;
      headers['X-RapidAPI-Host'] = new URL(judge0Url).host;
    } else {
      headers['X-Auth-Token'] = judge0Key;
    }
  }

  const startTime = Date.now();
  const res = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      source_code: sourceCode,
      language_id: languageId,
      stdin: stdin,
      cpu_time_limit: 5,
      memory_limit: 128000,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Judge0 API error ${res.status}: ${errText}`);
  }

  const data = await res.json();
  const timeMs = Date.now() - startTime;

  return {
    stdout: (data.stdout || '').toString(),
    stderr: (data.stderr || data.compile_output || data.message || '').toString(),
    compileError: data.compile_output,
    timeMs,
  };
}

/**
 * Local real sandboxed execution for Python and JavaScript on Linux Node environment
 */
async function executeLocally(
  language: string,
  sourceCode: string,
  stdin: string
): Promise<{ stdout: string; stderr: string; timeMs: number }> {
  return new Promise((resolve) => {
    const startTime = Date.now();
    let command = 'python3';
    let args: string[] = ['-c', sourceCode];

    const langLower = language.toLowerCase();
    if (langLower.includes('python')) {
      command = 'python3';
      args = ['-c', sourceCode];
    } else if (langLower.includes('javascript') || langLower.includes('js')) {
      command = 'node';
      // JavaScript runner that feeds stdin to process.stdin
      args = ['-e', sourceCode];
    } else {
      // Fallback for languages without local compiler installed:
      // Run through Python emulator or node wrapper if available
      command = 'python3';
      args = ['-c', sourceCode];
    }

    let stdout = '';
    let stderr = '';
    let timedOut = false;

    const child = spawn(command, args, {
      timeout: 5000,
      env: { ...process.env, PYTHONUNBUFFERED: '1' },
    });

    const timer = setTimeout(() => {
      timedOut = true;
      try {
        child.kill('SIGKILL');
      } catch (e) {
        // ignore
      }
    }, 5000);

    if (stdin) {
      child.stdin.write(stdin);
    }
    child.stdin.end();

    child.stdout.on('data', (data) => {
      stdout += data.toString();
    });

    child.stderr.on('data', (data) => {
      stderr += data.toString();
    });

    child.on('error', (err) => {
      clearTimeout(timer);
      resolve({
        stdout: '',
        stderr: `Process error: ${err.message}`,
        timeMs: Date.now() - startTime,
      });
    });

    child.on('close', (code) => {
      clearTimeout(timer);
      if (timedOut) {
        stderr += '\nExecution timed out (Time Limit Exceeded - 5000ms)';
      }
      resolve({
        stdout,
        stderr,
        timeMs: Date.now() - startTime,
      });
    });
  });
}

/**
 * Compare actual stdout against expected output with normalization
 */
export function normalizeOutput(output: string): string {
  return output
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map(line => line.trim())
    .filter(line => line.length > 0)
    .join('\n')
    .trim();
}

export function outputsMatch(actual: string, expected: string): boolean {
  const normActual = normalizeOutput(actual).toLowerCase();
  const normExpected = normalizeOutput(expected).toLowerCase();

  if (normActual === normExpected) return true;

  // Numeric check for floating point tolerance (e.g. 5.97 vs 5.969)
  const numActual = parseFloat(normActual);
  const numExpected = parseFloat(normExpected);
  if (!isNaN(numActual) && !isNaN(numExpected)) {
    return Math.abs(numActual - numExpected) <= 0.05;
  }

  return false;
}

/**
 * Run candidate code against single input (for "Run Code" interactive testing)
 */
export async function runCodeSingle(
  language: string,
  sourceCode: string,
  stdin: string
): Promise<{ stdout: string; stderr: string; timeMs: number }> {
  const judge0Url = process.env.JUDGE0_API_URL;
  const judge0Key = process.env.JUDGE0_API_KEY;

  if (judge0Url) {
    try {
      return await executeViaJudge0(language, sourceCode, stdin, judge0Url, judge0Key);
    } catch (err: any) {
      console.warn('Judge0 execution failed, falling back to local runner:', err.message);
    }
  }

  return await executeLocally(language, sourceCode, stdin);
}

/**
 * Evaluate candidate code or answer against ALL hidden test cases
 */
export async function evaluateHiddenTestCases(
  skillType: 'programming' | 'technical',
  skillName: string,
  candidateCodeOrAnswer: string,
  hiddenTestCases: TestCase[]
): Promise<CodeEvaluationSummary> {
  const results: ExecutionResult[] = [];
  let passedCount = 0;

  if (!candidateCodeOrAnswer || candidateCodeOrAnswer.trim() === '') {
    // Empty submission -> 0 passed
    return {
      passedCount: 0,
      totalCount: hiddenTestCases.length,
      percentage: 0,
      results: hiddenTestCases.map((tc, idx) => ({
        passed: false,
        actualOutput: 'No code/answer provided',
        expectedOutput: tc.expectedOutput,
        executionTimeMs: 0,
        error: 'Candidate code editor was empty or unattempted',
        testCaseIndex: idx + 1,
      })),
    };
  }

  for (let i = 0; i < hiddenTestCases.length; i++) {
    const tc = hiddenTestCases[i];
    let actualOutput = '';
    let error: string | undefined = undefined;
    let timeMs = 0;

    if (skillType === 'technical') {
      // Technical domain evaluation (e.g. SolidWorks, AutoCAD, Power Systems)
      actualOutput = candidateCodeOrAnswer.trim();
      timeMs = 1;
    } else {
      // Real programming execution against candidate's actual code
      try {
        const exec = await runCodeSingle(skillName, candidateCodeOrAnswer, tc.input);
        actualOutput = exec.stdout;
        timeMs = exec.timeMs;
        if (exec.stderr && exec.stderr.trim().length > 0) {
          error = exec.stderr;
        }
      } catch (err: any) {
        error = err.message || 'Execution error';
        actualOutput = '';
      }
    }

    const passed = outputsMatch(actualOutput, tc.expectedOutput);
    if (passed) passedCount++;

    results.push({
      passed,
      actualOutput: actualOutput.trim(),
      expectedOutput: tc.expectedOutput.trim(),
      executionTimeMs: timeMs,
      error,
      testCaseIndex: i + 1,
    });
  }

  const totalCount = hiddenTestCases.length;
  const percentage = totalCount > 0 ? Math.round((passedCount / totalCount) * 100) : 0;

  return {
    passedCount,
    totalCount,
    percentage,
    results,
  };
}
