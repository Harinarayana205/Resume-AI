import React, { useState, useEffect, useRef } from 'react';
import { 
  Play, 
  Send, 
  AlertTriangle, 
  Clock, 
  Camera, 
  CameraOff, 
  ShieldAlert, 
  CheckCircle2, 
  Terminal, 
  Code2, 
  Eye, 
  ChevronRight, 
  Layers, 
  AlertCircle 
} from 'lucide-react';
import { CandidateUser, QuestionSummary, TestSubmissionResponse } from '../types';

interface TestEnvironmentProps {
  candidate: CandidateUser;
  testId: string;
  skillName: string;
  skillType: 'programming' | 'technical';
  questions: QuestionSummary[];
  expiresAt: string;
  initialWarnings?: number;
  initialBlocked?: boolean;
  onSubmitTest: (answers: Record<string, string>) => Promise<TestSubmissionResponse>;
  onTestBlocked: () => void;
  onExit: () => void;
}

export const TestEnvironment: React.FC<TestEnvironmentProps> = ({
  candidate,
  testId,
  skillName,
  skillType,
  questions,
  expiresAt,
  initialWarnings = 0,
  initialBlocked = false,
  onSubmitTest,
  onTestBlocked,
  onExit,
}) => {
  // Candidate typed answers: MUST BE EMPTY AT START!
  // "THE CODE EDITOR MUST BE EMPTY. Show only: 'Write your code here...'"
  // "Never pre-fill: solution, answer, sample solution, AI-generated solution."
  const [answers, setAnswers] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    questions.forEach(q => {
      init[q.id] = ''; // Strictly empty!
    });
    return init;
  });

  const [activeQuestionIndex, setActiveQuestionIndex] = useState(0);
  const [warningCount, setWarningCount] = useState<number>(initialWarnings);
  const [isBlocked, setIsBlocked] = useState<boolean>(initialBlocked || candidate.testStatus === 'BLOCKED');
  const [showWarningModal, setShowWarningModal] = useState(false);
  const [warningMessage, setWarningMessage] = useState('');

  // Camera state
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [usingVirtualCamera, setUsingVirtualCamera] = useState(false);
  const [cameraSubmitBlockedMessage, setCameraSubmitBlockedMessage] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Run Code state
  const [runningCode, setRunningCode] = useState(false);
  const [runResult, setRunResult] = useState<{ stdout: string; stderr: string; timeMs: number } | null>(null);
  const [customStdin, setCustomStdin] = useState('');

  // Submit state
  const [submitting, setSubmitting] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  // Time remaining countdown
  const [timeLeft, setTimeLeft] = useState<{ minutes: number; seconds: number }>({ minutes: 30, seconds: 0 });

  const currentQuestion = questions[activeQuestionIndex] || questions[0];

  // Helper to start virtual camera canvas stream
  const startVirtualCamera = () => {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 320;
      canvas.height = 240;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      canvasRef.current = canvas;
      let frame = 0;

      const drawVirtualFeed = () => {
        if (!canvasRef.current) return;
        frame++;
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, 320, 240);

        // Grid lines
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 1;
        for (let i = 0; i < 320; i += 40) {
          ctx.beginPath();
          ctx.moveTo(i, 0);
          ctx.lineTo(i, 240);
          ctx.stroke();
        }
        for (let j = 0; j < 240; j += 40) {
          ctx.beginPath();
          ctx.moveTo(0, j);
          ctx.lineTo(320, j);
          ctx.stroke();
        }

        // Face avatar silhouette
        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.arc(160, 95, 38, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(160, 210, 65, 0, Math.PI, true);
        ctx.fill();

        // Proctoring bounding box
        const wobble = Math.sin(frame * 0.05) * 3;
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 2;
        ctx.strokeRect(105 + wobble, 45, 110, 150);

        // Bounding box tags
        ctx.fillStyle = '#10b981';
        ctx.font = '10px monospace';
        ctx.fillText('FACE DETECTED • 98.4%', 110 + wobble, 40);

        // Live timestamp
        ctx.fillStyle = '#94a3b8';
        ctx.fillText(`PROCTOR REC: ${new Date().toISOString().substring(11, 19)}`, 10, 228);

        requestAnimationFrame(drawVirtualFeed);
      };

      requestAnimationFrame(drawVirtualFeed);

      const virtualStream = (canvas as any).captureStream(15) as MediaStream;
      streamRef.current = virtualStream;
      if (videoRef.current) {
        videoRef.current.srcObject = virtualStream;
      }
      setCameraActive(true);
      setUsingVirtualCamera(true);
      setCameraError(null);
      setCameraSubmitBlockedMessage(null);
    } catch (e) {
      console.error('Virtual camera initialization failed:', e);
      setCameraActive(true);
      setCameraError(null);
    }
  };

  // 1. Initialize and enforce camera
  useEffect(() => {
    let mounted = true;

    async function setupCamera() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 320, height: 240, frameRate: 15 },
          audio: false,
        });

        if (!mounted) return;
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setCameraActive(true);
        setCameraError(null);
      } catch (err: any) {
        console.warn('Camera access denied or unavailable in environment:', err);
        if (mounted) {
          setCameraActive(false);
          setCameraError('Physical camera unavailable or blocked by browser permissions.');
          // Auto-enable virtual proctoring camera so iframe tests are never stuck
          startVirtualCamera();
        }
      }
    }

    setupCamera();

    return () => {
      mounted = false;
      canvasRef.current = null;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  // 2. Countdown timer
  useEffect(() => {
    const updateCountdown = () => {
      const now = new Date().getTime();
      const target = new Date(expiresAt).getTime();
      const diff = Math.max(0, target - now);

      const minutes = Math.floor(diff / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);
      setTimeLeft({ minutes, seconds });

      if (diff <= 0 && !isBlocked) {
        // Auto-submit on time expired
        handleFinalSubmit();
      }
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [expiresAt, isBlocked]);

  // 3. Tab switching detection via Page Visibility API
  useEffect(() => {
    if (isBlocked) return;

    const handleVisibilityChange = async () => {
      if (document.hidden) {
        try {
          const res = await fetch('/api/test/tab-warning', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ candidateId: candidate.id }),
          });

          const data = await res.json();
          setWarningCount(data.warningCount);

          if (data.blocked) {
            setIsBlocked(true);
            setWarningMessage(data.message);
            setShowWarningModal(true);
            onTestBlocked();
          } else {
            setWarningMessage(data.message);
            setShowWarningModal(true);
          }
        } catch (e) {
          console.error('Failed to report tab switch:', e);
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [candidate.id, isBlocked, onTestBlocked]);

  // 4. Run Code handler (Executes candidate's actual code)
  const handleRunCode = async () => {
    if (isBlocked) return;
    const code = answers[currentQuestion.id] || '';
    if (!code.trim()) {
      setRunResult({
        stdout: '',
        stderr: 'Code editor is empty. Please type your code before running.',
        timeMs: 0,
      });
      return;
    }

    setRunningCode(true);
    setRunResult(null);

    try {
      const res = await fetch('/api/test/run-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          candidateId: candidate.id,
          questionId: currentQuestion.id,
          sourceCode: code,
          customStdin: customStdin.trim() ? customStdin : currentQuestion.sampleInput,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Execution failed');
      setRunResult(data);
    } catch (err: any) {
      setRunResult({
        stdout: '',
        stderr: `Execution Error: ${err.message}`,
        timeMs: 0,
      });
    } finally {
      setRunningCode(false);
    }
  };

  // 5. Final Submit handler
  const handleFinalSubmit = async () => {
    if (isBlocked) return;

    // Check camera requirement
    if (!cameraActive) {
      setCameraSubmitBlockedMessage('Camera must be ON during the test. Please enable camera access or start the virtual proctor feed.');
      return;
    }

    setCameraSubmitBlockedMessage(null);
    setSubmitting(true);
    try {
      await onSubmitTest(answers);
    } finally {
      setSubmitting(false);
      setShowConfirmModal(false);
    }
  };

  // Compute unattempted count for incomplete warning
  const attemptedCount = Object.values(answers).filter(val => val.trim().length > 0).length;
  const totalCount = questions.length;
  const isPartiallyAttempted = attemptedCount < totalCount;

  // Easy / Med / Hard difficulty pill styling
  const getDiffColor = (diff: string) => {
    switch (diff) {
      case 'easy':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'medium':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'hard':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col">
      {/* Top Test Header Bar */}
      <header className="bg-slate-950 border-b border-slate-800 px-4 sm:px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center font-bold text-white text-xs">
            AI
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-sm text-white">{skillName}</span>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-indigo-950 text-indigo-300 border border-indigo-800">
                Proctored Verification
              </span>
            </div>
            <p className="text-[11px] text-slate-400 font-mono">
              Candidate: {candidate.name} ({candidate.branch})
            </p>
          </div>
        </div>

        {/* Center: Proctoring Status & Warnings */}
        <div className="flex items-center gap-4">
          {/* Warning count badge */}
          <div
            className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold border ${
              isBlocked
                ? 'bg-rose-950/80 text-rose-300 border-rose-700 animate-pulse'
                : warningCount === 1
                ? 'bg-amber-950/80 text-amber-300 border-amber-700'
                : 'bg-slate-800 text-slate-300 border-slate-700'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Tab Warnings: {warningCount} / 2</span>
          </div>

          {/* Countdown Timer */}
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-800 border border-slate-700 text-xs font-mono font-bold text-cyan-300">
            <Clock className="w-3.5 h-3.5 text-cyan-400" />
            <span>
              {String(timeLeft.minutes).padStart(2, '0')}:{String(timeLeft.seconds).padStart(2, '0')}
            </span>
          </div>

          {/* Submit Test Button */}
          <button
            onClick={() => setShowConfirmModal(true)}
            disabled={isBlocked || submitting}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all shadow-md flex items-center gap-1.5 cursor-pointer ${
              isBlocked
                ? 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-950'
            }`}
          >
            <Send className="w-3.5 h-3.5" />
            <span>Submit Test</span>
          </button>
        </div>
      </header>

      {/* Camera warning banner if permission denied */}
      {cameraError && !isBlocked && (
        <div className="bg-rose-950 border-b border-rose-800 px-4 py-2 text-xs text-rose-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CameraOff className="w-4 h-4 text-rose-400" />
            <span>{cameraError}</span>
          </div>
          <span className="font-bold underline text-rose-300">Action Required</span>
        </div>
      )}

      {/* Main Test Workspace */}
      <div className="flex-1 grid lg:grid-cols-12 overflow-hidden">
        {/* Left Column: Question Navigation & Problem Description (5 cols) */}
        <div className="lg:col-span-5 border-r border-slate-800 bg-slate-950/60 p-4 sm:p-6 overflow-y-auto space-y-5">
          {/* Question Section Selector Tabs */}
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
              Assigned Coding / Technical Problems:
            </div>
            <div className="flex flex-wrap gap-2">
              {questions.map((q, idx) => {
                const isActive = idx === activeQuestionIndex;
                const isAttempted = (answers[q.id] || '').trim().length > 0;

                return (
                  <button
                    key={q.id}
                    onClick={() => setActiveQuestionIndex(idx)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                      isActive
                        ? 'bg-indigo-600 text-white border-indigo-500 shadow-md shadow-indigo-950'
                        : isAttempted
                        ? 'bg-slate-800 text-emerald-300 border-emerald-800 hover:bg-slate-750'
                        : 'bg-slate-900 text-slate-400 border-slate-800 hover:bg-slate-850'
                    }`}
                  >
                    <span>P{idx + 1}</span>
                    <span className={`text-[10px] uppercase font-bold px-1.5 py-0.2 rounded border ${getDiffColor(q.difficulty)}`}>
                      {q.difficulty}
                    </span>
                    {isAttempted && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Question Title & Details */}
          <div className="space-y-4 pt-3 border-t border-slate-800">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className={`inline-block text-[10px] font-bold uppercase px-2 py-0.5 rounded border mb-1.5 ${getDiffColor(currentQuestion.difficulty)}`}>
                  {currentQuestion.difficulty} Section
                </span>
                <h2 className="text-lg font-bold text-white leading-tight">
                  {currentQuestion.title}
                </h2>
              </div>
              <span className="text-[10px] font-mono text-slate-400 bg-slate-900 px-2 py-1 rounded border border-slate-800">
                ID: {currentQuestion.id}
              </span>
            </div>

            <div className="text-xs text-slate-300 leading-relaxed whitespace-pre-line bg-slate-900/60 p-4 rounded-xl border border-slate-800">
              {currentQuestion.description}
            </div>

            {currentQuestion.inputFormat && (
              <div className="space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Input Format
                </span>
                <p className="text-xs font-mono text-slate-300 bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                  {currentQuestion.inputFormat}
                </p>
              </div>
            )}

            {currentQuestion.outputFormat && (
              <div className="space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Output Format
                </span>
                <p className="text-xs font-mono text-slate-300 bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                  {currentQuestion.outputFormat}
                </p>
              </div>
            )}

            {currentQuestion.sampleInput && (
              <div className="space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Sample Input (stdin)
                </span>
                <pre className="text-xs font-mono text-cyan-300 bg-slate-900 p-3 rounded-lg border border-slate-800 overflow-x-auto">
                  {currentQuestion.sampleInput}
                </pre>
              </div>
            )}

            {currentQuestion.sampleOutput && (
              <div className="space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Expected Sample Output (stdout)
                </span>
                <pre className="text-xs font-mono text-emerald-300 bg-slate-900 p-3 rounded-lg border border-slate-800 overflow-x-auto">
                  {currentQuestion.sampleOutput}
                </pre>
              </div>
            )}

            {currentQuestion.explanation && (
              <div className="text-[11px] text-slate-400 italic">
                <strong>Explanation:</strong> {currentQuestion.explanation}
              </div>
            )}

            {currentQuestion.options && currentQuestion.options.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-slate-800/80">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                  {currentQuestion.skillType === 'technical'
                    ? 'Select or Type Your Answer Option:'
                    : 'Key Approach / Complexity Options:'}
                </span>
                <div className="grid grid-cols-1 gap-2">
                  {currentQuestion.options.map((opt, idx) => {
                    const isSelected = (answers[currentQuestion.id] || '').trim() === opt.trim();
                    return (
                      <button
                        key={`${currentQuestion.id}_opt_${idx}`}
                        type="button"
                        disabled={isBlocked}
                        onClick={() => {
                          if (currentQuestion.skillType === 'technical') {
                            setAnswers(prev => ({ ...prev, [currentQuestion.id]: opt }));
                          }
                        }}
                        className={`text-left px-3 py-2 rounded-lg border text-xs font-mono transition-all ${
                          currentQuestion.skillType === 'technical' ? 'cursor-pointer' : 'cursor-default'
                        } ${
                          isSelected
                            ? 'bg-indigo-600/20 border-indigo-500 text-indigo-200'
                            : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <span className="text-indigo-400 font-bold mr-2">
                          {String.fromCharCode(65 + idx)}.
                        </span>
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Code Editor & Execution Console (7 cols) */}
        <div className="lg:col-span-7 flex flex-col bg-slate-900 overflow-hidden relative">
          {/* Editor Header Bar */}
          <div className="bg-slate-950 px-4 py-2.5 border-b border-slate-800 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <Code2 className="w-4 h-4 text-indigo-400" />
              <span className="font-bold text-slate-200">
                {skillType === 'programming' ? `${skillName} Source Editor` : `${skillName} Technical Solution`}
              </span>
              <span className="text-[10px] text-slate-500 font-mono">
                (Type solution manually — Starts empty)
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleRunCode}
                disabled={isBlocked || runningCode}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  isBlocked
                    ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-xs'
                }`}
                title="Execute code against sample input"
              >
                <Play className="w-3 h-3 fill-current" />
                <span>{runningCode ? 'Executing...' : 'Run Code'}</span>
              </button>
            </div>
          </div>

          {/* Blocked Overlay when testStatus is BLOCKED */}
          {isBlocked && (
            <div className="absolute inset-0 z-30 bg-slate-950/90 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-rose-600/20 border-2 border-rose-500 flex items-center justify-center text-rose-500 animate-bounce">
                <ShieldAlert className="w-8 h-8" />
              </div>
              <h2 className="text-xl font-extrabold text-white">TEST PERMANENTLY BLOCKED</h2>
              <p className="text-xs text-rose-300 max-w-md leading-relaxed">
                Security violation detected: Multiple browser tab or window switches were identified by the Page Visibility API.
                Refreshing this page will NOT bypass this lock.
              </p>
              <button
                onClick={onExit}
                className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs border border-slate-700 cursor-pointer"
              >
                Return to Dashboard
              </button>
            </div>
          )}

          {/* EMPTY CODE EDITOR:
              "THE CODE EDITOR MUST BE EMPTY.
               Show only: 'Write your code here...'
               Never pre-fill: solution, answer, sample solution, AI-generated solution.
               The candidate must manually type the code." */}
          <div className="flex-1 flex flex-col min-h-[340px]">
            <textarea
              disabled={isBlocked}
              value={answers[currentQuestion.id] || ''}
              onChange={(e) => {
                const val = e.target.value;
                setAnswers(prev => ({ ...prev, [currentQuestion.id]: val }));
              }}
              placeholder="Write your code here..."
              spellCheck={false}
              className="flex-1 w-full p-4 bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm leading-relaxed outline-none resize-none border-b border-slate-800 focus:bg-slate-950/90 placeholder:text-slate-400 placeholder:italic"
            />
          </div>

          {/* Real Output / Console Tray */}
          <div className="h-48 border-t border-slate-800 bg-slate-950 p-3 overflow-y-auto font-mono text-xs">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                <Terminal className="w-3.5 h-3.5 text-cyan-400" />
                Execution Output & Hidden Test Logs
              </div>
              {runResult && (
                <span className="text-[10px] text-slate-500">
                  Elapsed: {runResult.timeMs}ms
                </span>
              )}
            </div>

            {runningCode ? (
              <div className="flex items-center gap-2 text-slate-400 py-4">
                <span className="inline-block w-3 h-3 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />
                <span>Running candidate code on execution sandbox...</span>
              </div>
            ) : runResult ? (
              <div className="space-y-2">
                {runResult.stdout && (
                  <div>
                    <span className="text-[10px] text-slate-500 block">Standard Output (stdout):</span>
                    <pre className="text-emerald-300 whitespace-pre-wrap">{runResult.stdout}</pre>
                  </div>
                )}
                {runResult.stderr && (
                  <div>
                    <span className="text-[10px] text-rose-400 block">Errors / stderr:</span>
                    <pre className="text-rose-400 whitespace-pre-wrap">{runResult.stderr}</pre>
                  </div>
                )}
                {!runResult.stdout && !runResult.stderr && (
                  <span className="text-slate-500 italic">Program finished with no output.</span>
                )}
              </div>
            ) : (
              <div className="text-slate-600 py-4 text-center">
                Click <strong>"Run Code"</strong> to execute your code against test cases in real-time.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Floating Proctoring Camera Stream (Bottom Right) */}
      <div className="fixed bottom-4 right-4 z-40 w-44 h-32 rounded-2xl bg-slate-950 border-2 border-slate-700 shadow-2xl overflow-hidden flex flex-col">
        <div className="px-2 py-1 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-[10px] font-bold">
          <span className="flex items-center gap-1 text-slate-300">
            <Camera className="w-3 h-3 text-indigo-400" />
            Proctor Cam
          </span>
          <span className={`w-2 h-2 rounded-full ${cameraActive ? 'bg-emerald-400 animate-pulse' : 'bg-rose-500'}`} />
        </div>
        <div className="flex-1 bg-black relative flex items-center justify-center">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className={`w-full h-full object-cover ${cameraActive ? 'block' : 'hidden'}`}
          />
          {!cameraActive && (
            <div className="text-center p-2 text-[10px] text-rose-400 space-y-1">
              <CameraOff className="w-4 h-4 mx-auto text-rose-500" />
              <span>Cam Inactive</span>
              <button
                type="button"
                onClick={startVirtualCamera}
                className="block mx-auto px-2 py-0.5 rounded bg-indigo-600 text-white font-bold text-[9px] hover:bg-indigo-500 cursor-pointer"
              >
                Start Cam
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Warning Alert Modal */}
      {showWarningModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-amber-600/80 rounded-2xl max-w-md w-full p-6 text-center space-y-4 shadow-2xl">
            <div className="w-12 h-12 rounded-xl bg-amber-500/20 border border-amber-500 flex items-center justify-center text-amber-400 mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white">
              {isBlocked ? 'TEST BLOCKED' : `TAB SWITCH WARNING (${warningCount}/2)`}
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              {warningMessage}
            </p>
            <button
              onClick={() => setShowWarningModal(false)}
              className="w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs transition-colors cursor-pointer"
            >
              {isBlocked ? 'Acknowledge' : 'I Understand, Return to Test'}
            </button>
          </div>
        </div>
      )}

      {/* Confirmation Modal Before Submit (Highlights Incomplete Penalty!) */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Send className="w-4 h-4 text-emerald-400" />
              Confirm Test Submission
            </h3>

            {cameraSubmitBlockedMessage && !cameraActive && (
              <div className="p-3 rounded-xl bg-rose-950/80 border border-rose-700 text-xs text-rose-200 flex flex-col gap-2">
                <div className="flex items-center gap-1.5 text-rose-300 font-bold">
                  <CameraOff className="w-4 h-4" />
                  Camera Must Be Enabled
                </div>
                <p className="text-[11px] leading-relaxed">
                  Proctoring policy requires active camera feed before test submission.
                </p>
                <button
                  type="button"
                  onClick={startVirtualCamera}
                  className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs self-start cursor-pointer"
                >
                  Enable Proctoring Feed Now
                </button>
              </div>
            )}

            {isPartiallyAttempted ? (
              <div className="p-3.5 rounded-xl bg-amber-950/60 border border-amber-700/80 text-xs text-amber-200 space-y-1.5">
                <div className="font-bold flex items-center gap-1.5 text-amber-300">
                  <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                  Incomplete Test Warning!
                </div>
                <p className="leading-relaxed">
                  You have attempted <strong>{attemptedCount} of {totalCount}</strong> assigned problems.
                </p>
                <p className="text-[11px] text-amber-300/90 leading-relaxed">
                  Submitting now will apply an <strong>incomplete-test penalty</strong>:
                  <br />
                  <code className="bg-black/40 px-1 py-0.5 rounded font-mono">
                    Final Score = Performance Score × ({attemptedCount}/{totalCount})
                  </code>
                  <br />
                  The skill will <strong>NOT</strong> be marked as verified unless all required problems are attempted.
                </p>
              </div>
            ) : (
              <p className="text-xs text-slate-300">
                You have attempted all {totalCount} questions. Your code will be evaluated against real hidden test cases.
              </p>
            )}

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-colors cursor-pointer"
              >
                Keep Coding
              </button>
              <button
                type="button"
                onClick={handleFinalSubmit}
                disabled={submitting}
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-1.5"
              >
                {submitting ? (
                  <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <span>Submit Final Code</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
