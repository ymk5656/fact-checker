'use client';

import { useRef, useState, useEffect } from 'react';
import { Debater, Statement } from '@/types';
import { generateId } from '@/lib/utils';

interface DebaterControlsProps {
  debaters: Debater[];
  recording: string | null;
  onRecordingChange: (debaterId: string | null) => void;
  onStatementAdded: (statement: Statement) => void;
  onLiveTranscript: (debaterId: string | null, text: string) => void;
  stopRecordingRef: React.MutableRefObject<(() => void) | null>;
}

type InputMode = 'manual' | 'auto' | 'text';

const DEBATER_COLORS = [
  { idle: 'bg-blue-700 hover:bg-blue-600',          active: 'bg-blue-500',    ring: 'ring-blue-400',    border: 'border-blue-500' },
  { idle: 'bg-emerald-700 hover:bg-emerald-600',     active: 'bg-emerald-500', ring: 'ring-emerald-400', border: 'border-emerald-500' },
  { idle: 'bg-purple-700 hover:bg-purple-600',       active: 'bg-purple-500',  ring: 'ring-purple-400',  border: 'border-purple-500' },
  { idle: 'bg-orange-700 hover:bg-orange-600',       active: 'bg-orange-500',  ring: 'ring-orange-400',  border: 'border-orange-500' },
  { idle: 'bg-pink-700 hover:bg-pink-600',           active: 'bg-pink-500',    ring: 'ring-pink-400',    border: 'border-pink-500' },
];
const TEXT_COLORS   = ['text-blue-400','text-emerald-400','text-purple-400','text-orange-400','text-pink-400'];
const BORDER_COLORS = ['border-blue-600','border-emerald-600','border-purple-600','border-orange-600','border-pink-600'];

function getSpeechAPI(): typeof SpeechRecognition | null {
  if (typeof window === 'undefined') return null;
  return (
    (window as unknown as { SpeechRecognition?: typeof SpeechRecognition }).SpeechRecognition ??
    (window as unknown as { webkitSpeechRecognition?: typeof SpeechRecognition }).webkitSpeechRecognition ??
    null
  );
}

export default function DebaterControls({
  debaters,
  recording,
  onRecordingChange,
  onStatementAdded,
  onLiveTranscript,
  stopRecordingRef,
}: DebaterControlsProps) {
  const [mode, setMode] = useState<InputMode>('manual');

  // ── 수동 모드 ──
  const manualRecogRef   = useRef<SpeechRecognition | null>(null);
  const manualFinalRef   = useRef('');
  const manualDebaterRef = useRef<string | null>(null);
  const userStoppedRef   = useRef(false);
  const [liveText, setLiveText]   = useState('');

  // ── 자동 모드 ──
  const autoRecogRef    = useRef<SpeechRecognition | null>(null);
  const autoSpeakerRef  = useRef<string>('');
  const autoActiveRef   = useRef(false);
  const [autoListening, setAutoListening] = useState(false);
  const [autoSpeaker,   setAutoSpeaker]   = useState<string>('');

  // ── 텍스트 모드 ──
  const [selDebater,  setSelDebater]  = useState('');
  const [inputText,   setInputText]   = useState('');

  const [error, setError] = useState<string | null>(null);

  // 항상 최신 stopRecording을 ref에 등록 (DebateRoom에서 factcheck 클릭 시 호출)
  useEffect(() => {
    stopRecordingRef.current = () => {
      if (mode === 'manual') {
        manualRecogRef.current?.stop();
      } else if (mode === 'auto') {
        stopAuto(false); // 대기 중인 텍스트 저장하지 않고 중단
      }
    };
  });

  // ── 수동 모드 로직 ──
  function manualStart(debaterId: string) {
    const API = getSpeechAPI();
    if (!API) { setError('Chrome 브라우저를 사용해주세요.'); return; }

    setError(null);
    userStoppedRef.current   = false;
    manualFinalRef.current   = '';
    manualDebaterRef.current = debaterId;
    onRecordingChange(debaterId);
    launchManualRecog(debaterId, API);
  }

  function launchManualRecog(debaterId: string, API: typeof SpeechRecognition) {
    const r = new API();
    r.continuous     = true;
    r.interimResults = true;
    r.lang           = 'ko-KR';

    r.onresult = (e: SpeechRecognitionEvent) => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) manualFinalRef.current += e.results[i][0].transcript;
        else interim += e.results[i][0].transcript;
      }
      const full = manualFinalRef.current + interim;
      setLiveText(full);
      onLiveTranscript(debaterId, full);
    };

    r.onend = () => {
      manualRecogRef.current = null;
      // 사용자가 멈추지 않았으면 자동 재시작 (모바일 호환)
      if (!userStoppedRef.current && manualDebaterRef.current) {
        const savedAPI = getSpeechAPI();
        if (savedAPI) {
          setTimeout(() => launchManualRecog(manualDebaterRef.current!, savedAPI), 200);
          return;
        }
      }
      // 사용자가 멈췄거나 API 없음 → 저장 후 초기화
      const text = manualFinalRef.current.trim();
      const id   = manualDebaterRef.current;
      setLiveText('');
      onLiveTranscript(null, '');
      onRecordingChange(null);
      manualFinalRef.current   = '';
      manualDebaterRef.current = null;
      userStoppedRef.current   = false;
      if (text && id) {
        onStatementAdded({ id: generateId(), debaterId: id, content: text, factcheckUsed: false, timestamp: Date.now() });
      }
    };

    r.onerror = (e: SpeechRecognitionErrorEvent) => {
      if (e.error === 'no-speech' || e.error === 'aborted' || e.error === 'network') return;
      if (e.error === 'not-allowed') {
        setError('마이크 접근이 차단됐습니다. HTTPS 주소(ngrok 등)로 접속하거나 브라우저 마이크 권한을 허용해주세요.');
      } else {
        setError(`음성 인식 오류: ${e.error}`);
      }
      // 복구 불가 에러 → 완전 초기화
      userStoppedRef.current = true;
    };

    try {
      r.start();
      manualRecogRef.current = r;
    } catch {
      setError('마이크를 시작할 수 없습니다.');
      onRecordingChange(null);
      manualDebaterRef.current = null;
    }
  }

  function manualStop() {
    userStoppedRef.current = true;
    if (manualRecogRef.current) {
      manualRecogRef.current.stop();
    } else {
      // 이미 종료된 경우 직접 저장 및 초기화
      const text = manualFinalRef.current.trim();
      const id   = manualDebaterRef.current;
      setLiveText('');
      onLiveTranscript(null, '');
      onRecordingChange(null);
      manualFinalRef.current   = '';
      manualDebaterRef.current = null;
      if (text && id) {
        onStatementAdded({ id: generateId(), debaterId: id, content: text, factcheckUsed: false, timestamp: Date.now() });
      }
    }
  }

  // ── 자동 모드 로직 ──
  function startAuto() {
    const API = getSpeechAPI();
    if (!API) { setError('Chrome 브라우저를 사용해주세요.'); return; }

    setError(null);
    autoActiveRef.current = true;

    const first = debaters[0]?.id ?? '';
    if (!autoSpeakerRef.current) {
      autoSpeakerRef.current = first;
      setAutoSpeaker(first);
    }
    setAutoListening(true);
    onRecordingChange(autoSpeakerRef.current);
    launchAutoRecog();
  }

  function launchAutoRecog() {
    const API = getSpeechAPI();
    if (!API || !autoActiveRef.current) return;

    const r = new API();
    r.continuous     = true;
    r.interimResults = true;
    r.lang           = 'ko-KR';

    r.onresult = (e: SpeechRecognitionEvent) => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) {
          // 문장 완성 → 즉시 발언으로 저장
          const text = e.results[i][0].transcript.trim();
          if (text) {
            onStatementAdded({
              id: generateId(),
              debaterId: autoSpeakerRef.current,
              content: text,
              factcheckUsed: false,
              timestamp: Date.now(),
            });
          }
        } else {
          interim += e.results[i][0].transcript;
        }
      }
      // 중간 결과 실시간 표시
      if (interim) {
        onLiveTranscript(autoSpeakerRef.current, interim);
      } else {
        onLiveTranscript(null, '');
      }
    };

    r.onend = () => {
      onLiveTranscript(null, '');
      // 아직 자동 모드면 자동 재시작
      if (autoActiveRef.current) {
        setTimeout(() => launchAutoRecog(), 250);
      } else {
        setAutoListening(false);
        onRecordingChange(null);
      }
    };

    r.onerror = (e: SpeechRecognitionErrorEvent) => {
      if (e.error === 'no-speech' || e.error === 'aborted') return;
      setError(`음성 인식 오류: ${e.error}`);
    };

    try {
      r.start();
      autoRecogRef.current = r;
    } catch { /* 재시작 타이밍 충돌 무시 */ }
  }

  function stopAuto(saveInterim = true) {
    autoActiveRef.current = false;
    autoRecogRef.current?.stop();
    autoRecogRef.current = null;
    setAutoListening(false);
    onLiveTranscript(null, '');
    onRecordingChange(null);
  }

  function switchAutoSpeaker(debaterId: string) {
    // 발언자 전환 시 현재 인식 재시작 (새 발언자로)
    autoRecogRef.current?.stop(); // onend → launchAutoRecog 자동 재시작
    autoSpeakerRef.current = debaterId;
    setAutoSpeaker(debaterId);
    onRecordingChange(debaterId);
  }

  // 탭 전환 시 진행 중인 녹음 정리
  function switchMode(next: InputMode) {
    if (next === mode) return;
    if (mode === 'manual' && recording) manualStop();
    if (mode === 'auto'   && autoListening) stopAuto();
    setMode(next);
  }

  // ── 텍스트 입력 ──
  function submitText() {
    const text = inputText.trim();
    if (!text || !selDebater) return;
    onStatementAdded({ id: generateId(), debaterId: selDebater, content: text, factcheckUsed: false, timestamp: Date.now() });
    setInputText('');
  }

  // ────────────────────────────────────
  return (
    <div className="border-t border-gray-700 bg-gray-900">
      {/* 탭 */}
      <div className="flex border-b border-gray-700">
        {([
          { id: 'manual', label: '🎙 수동' },
          { id: 'auto',   label: '🤖 자동' },
          { id: 'text',   label: '✏️ 텍스트' },
        ] as { id: InputMode; label: string }[]).map((tab) => (
          <button
            key={tab.id}
            onClick={() => switchMode(tab.id)}
            className={`flex-1 py-2 text-xs font-medium transition-colors ${
              mode === tab.id
                ? 'bg-gray-800 text-white border-b-2 border-indigo-500'
                : 'text-gray-500 hover:text-gray-300'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 에러 */}
      {error && (
        <div className="mx-4 mt-2 px-3 py-2 bg-red-900/50 border border-red-700 rounded-lg text-xs text-red-300 flex gap-2">
          <span className="flex-shrink-0">⚠</span>
          <span className="flex-1">{error}</span>
          <button onClick={() => setError(null)}>✕</button>
        </div>
      )}

      {/* 실시간 전사 미리보기 (수동 모드용) */}
      {mode === 'manual' && recording && liveText && (
        <div className="mx-4 mt-2 px-3 py-2 bg-gray-800 border border-gray-600 rounded-lg">
          <div className="flex items-center gap-1.5 mb-1">
            <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-ping inline-block" />
            <span className="text-xs text-red-400 font-medium">실시간 전사 중...</span>
          </div>
          <p className="text-sm text-gray-200 italic leading-relaxed">{liveText}</p>
        </div>
      )}

      {/* ── 수동 모드 ── */}
      {mode === 'manual' && (
        <>
          <div className="px-4 pt-2 pb-1 flex items-center justify-between">
            <span className="text-xs text-gray-400">버튼 클릭 → 말하기 → 다시 클릭 → 발언 저장</span>
            {recording && (
              <span className="flex items-center gap-1 text-xs text-red-400 animate-pulse">
                <span className="w-2 h-2 bg-red-500 rounded-full animate-ping inline-block" />
                녹음 중...
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-3 px-4 pb-3 justify-center">
            {debaters.map((d, idx) => {
              const c = DEBATER_COLORS[idx % DEBATER_COLORS.length];
              const isRec   = recording === d.id;
              const isOther = recording !== null && recording !== d.id;
              return (
                <button
                  key={d.id}
                  onClick={() => isRec ? manualStop() : manualStart(d.id)}
                  disabled={isOther}
                  className={`relative flex flex-col items-center gap-1 px-5 py-3 rounded-xl border-2 font-semibold transition-all duration-200 min-w-[90px]
                    ${isRec   ? `${c.active} border-white/30 text-white ring-4 ${c.ring} ring-offset-2 ring-offset-gray-900`
                    : isOther ? 'bg-gray-800 border-gray-700 text-gray-600 cursor-not-allowed opacity-50'
                              : `${c.idle} border-transparent text-white`}`}
                >
                  <span className="text-xl">{isRec ? '⏹' : '🎙'}</span>
                  <span className="text-sm truncate max-w-[80px]">{d.name}</span>
                  <span className="text-[10px] opacity-75 h-3">{isRec ? '■ 중지' : '녹음 시작'}</span>
                  {isRec && <span className="absolute top-2 right-2 w-2.5 h-2.5 rounded-full bg-red-400 animate-ping" />}
                </button>
              );
            })}
          </div>
        </>
      )}

      {/* ── 자동 모드 ── */}
      {mode === 'auto' && (
        <div className="px-4 py-3 space-y-3">
          {/* 시작/중단 버튼 */}
          {!autoListening ? (
            <button
              onClick={startAuto}
              className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              🎤 자동 인식 시작
            </button>
          ) : (
            <button
              onClick={() => stopAuto()}
              className="w-full py-3 bg-red-700 hover:bg-red-600 text-white rounded-xl font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <span className="w-2 h-2 rounded-full bg-red-300 animate-ping" />
              자동 인식 중 — 클릭하여 중단
            </button>
          )}

          {/* 발언자 전환 버튼 */}
          <div>
            <p className="text-xs text-gray-400 mb-2">
              {autoListening ? '현재 발언자 (탭하여 전환 → 이전 발언 자동 저장)' : '시작 후 발언자를 선택하세요'}
            </p>
            <div className="flex flex-wrap gap-2">
              {debaters.map((d, idx) => {
                const c        = DEBATER_COLORS[idx % DEBATER_COLORS.length];
                const isActive = autoSpeaker === d.id && autoListening;
                return (
                  <button
                    key={d.id}
                    onClick={() => autoListening && switchAutoSpeaker(d.id)}
                    disabled={!autoListening}
                    className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border-2 transition-all
                      ${isActive
                        ? `${c.active} ${c.border} text-white ring-4 ${c.ring} ring-offset-1 ring-offset-gray-900 scale-105`
                        : autoListening
                        ? 'bg-gray-700 border-gray-600 text-gray-300 hover:bg-gray-600'
                        : 'bg-gray-800 border-gray-700 text-gray-600 cursor-not-allowed'
                      }`}
                  >
                    {isActive && <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />}
                    {d.name}
                    {isActive && <span className="text-[10px] opacity-75">발언 중</span>}
                  </button>
                );
              })}
            </div>
          </div>

          {autoListening && (
            <p className="text-xs text-gray-500">
              💡 문장이 끝나면 자동 저장됩니다. 발언자가 바뀔 때 이름 버튼을 탭하세요.
            </p>
          )}
        </div>
      )}

      {/* ── 텍스트 입력 모드 ── */}
      {mode === 'text' && (
        <div className="px-4 py-3 space-y-3">
          {/* 발언자 선택 - 모바일 터치 친화적 크기 */}
          <div className="flex gap-2 flex-wrap">
            {debaters.map((d, idx) => (
              <button
                key={d.id}
                onClick={() => setSelDebater(d.id)}
                className={`px-4 py-2.5 rounded-xl text-sm font-semibold border-2 transition-colors min-h-[44px] ${
                  selDebater === d.id
                    ? `${TEXT_COLORS[idx % TEXT_COLORS.length]} ${BORDER_COLORS[idx % BORDER_COLORS.length]} bg-gray-800`
                    : 'text-gray-400 border-gray-700 bg-gray-800 active:bg-gray-700'
                }`}
              >
                {d.name}
              </button>
            ))}
          </div>
          {/* 텍스트 입력 - textarea로 변경, 모바일에서 긴 발언 입력 편의 */}
          <textarea
            rows={3}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={selDebater
              ? `${debaters.find(d => d.id === selDebater)?.name}의 발언 입력...`
              : '먼저 발언자를 선택하세요'}
            disabled={!selDebater}
            className="w-full bg-gray-700 border border-gray-600 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-40 resize-none"
          />
          <button
            onClick={submitText}
            disabled={!inputText.trim() || !selDebater}
            className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-semibold rounded-xl transition-colors min-h-[48px]"
          >
            발언 추가
          </button>
        </div>
      )}
    </div>
  );
}
