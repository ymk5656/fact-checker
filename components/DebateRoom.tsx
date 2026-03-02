'use client';

import { useReducer, useEffect, useCallback, useState, useRef } from 'react';
import { DebateState, DebateAction, Debater, Statement, FactCheck } from '@/types';
import TranscriptPanel from './TranscriptPanel';
import FactCheckPanel from './FactCheckPanel';
import TokenBar from './TokenBar';
import DebaterControls from './DebaterControls';
import AnalysisOverlay from './AnalysisOverlay';

type ExtendedAction = DebateAction | { type: 'RESTORE_TOKEN'; debaterId: string };

function debateReducer(state: DebateState, action: ExtendedAction): DebateState {
  switch (action.type) {
    case 'ADD_STATEMENT':
      return { ...state, statements: [...state.statements, action.payload] };
    case 'ADD_FACTCHECK':
      return { ...state, factchecks: [...state.factchecks, action.payload], checking: false };
    case 'DEDUCT_TOKEN':
      return {
        ...state,
        debaters: state.debaters.map((d) =>
          d.id === action.debaterId ? { ...d, tokens: Math.max(0, d.tokens - 1) } : d
        ),
      };
    case 'RESTORE_TOKEN':
      return {
        ...state,
        debaters: state.debaters.map((d) =>
          d.id === action.debaterId ? { ...d, tokens: Math.min(3, d.tokens + 1) } : d
        ),
      };
    case 'MARK_FACTCHECK_USED':
      return {
        ...state,
        checking: true,
        statements: state.statements.map((s) =>
          s.id === action.statementId ? { ...s, factcheckUsed: true } : s
        ),
      };
    case 'SET_RECORDING':
      return { ...state, recording: action.debaterId };
    case 'SET_CHECKING':
      return { ...state, checking: action.value };
    case 'TOGGLE_ANALYSIS':
      return { ...state, showAnalysis: !state.showAnalysis };
    case 'CLOSE_ANALYSIS':
      return { ...state, showAnalysis: false };
    default:
      return state;
  }
}

function createInitialState(title: string, debaters: Debater[]): DebateState {
  return {
    title, debaters,
    statements: [], factchecks: [],
    recording: null, checking: false, showAnalysis: false,
    startTime: Date.now(),
  };
}

interface DebateRoomProps {
  title: string;
  debaters: Debater[];
}

const STORAGE_KEY = 'factcheck-debate-state';

export default function DebateRoom({ title, debaters: initialDebaters }: DebateRoomProps) {
  const [state, dispatch] = useReducer(debateReducer, undefined, () => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as DebateState;
          if (parsed.debaters?.length === initialDebaters.length &&
              parsed.debaters[0]?.id === initialDebaters[0]?.id) {
            return { ...parsed, recording: null, checking: false, showAnalysis: false };
          }
        }
      } catch { /* ignore */ }
    }
    return createInitialState(title, initialDebaters);
  });

  const [elapsed, setElapsed] = useState(0);
  const [activeTab, setActiveTab] = useState<'transcript' | 'factcheck'>('transcript');
  const prevFactchecksLen = useRef(0);

  // 팩트체크 결과 도착 시 자동으로 탭 전환
  useEffect(() => {
    if (state.factchecks.length > prevFactchecksLen.current) {
      setActiveTab('factcheck');
      prevFactchecksLen.current = state.factchecks.length;
    }
  }, [state.factchecks.length]);

  // 실시간 전사 텍스트 (TranscriptPanel에 live 엔트리로 표시)
  const [liveStatement, setLiveStatement] = useState<{ debaterId: string; content: string } | null>(null);

  // DebaterControls에서 등록되는 stopRecording 함수
  const stopRecordingRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const toSave = { ...state, recording: null, checking: false, showAnalysis: false };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
  }, [state]);

  useEffect(() => {
    const id = setInterval(() => {
      setElapsed(Math.floor((Date.now() - state.startTime) / 1000));
    }, 1000);
    return () => clearInterval(id);
  }, [state.startTime]);

  function formatTime(secs: number) {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    return h > 0
      ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
      : `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function handleLiveTranscript(debaterId: string | null, text: string) {
    if (debaterId && text) {
      setLiveStatement({ debaterId, content: text });
    } else {
      setLiveStatement(null);
    }
  }

  const handleFactCheckRequest = useCallback(
    async (statement: Statement, requesterId: string) => {
      // 녹음 중이면 팩트체크 전에 중단
      if (state.recording) {
        stopRecordingRef.current?.();
        // onend가 비동기이므로 잠깐 대기
        await new Promise((r) => setTimeout(r, 400));
      }

      dispatch({ type: 'MARK_FACTCHECK_USED', statementId: statement.id });
      dispatch({ type: 'DEDUCT_TOKEN', debaterId: requesterId });

      const idx = state.statements.findIndex((s) => s.id === statement.id);
      const contextStatements = state.statements.slice(Math.max(0, idx - 4), idx + 1);
      const context = contextStatements
        .map((s) => {
          const name = state.debaters.find((d) => d.id === s.debaterId)?.name ?? s.debaterId;
          return `[${name}]: ${s.content}`;
        })
        .join('\n');

      try {
        const res = await fetch('/api/factcheck', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            statementContent: statement.content,
            targetDebaterId: statement.debaterId,
            context,
            requesterId,
          }),
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? 'Fact check failed');

        const factcheck: FactCheck = {
          statementId: statement.id,
          requesterId,
          verdict: data.verdict,
          claim: data.claim,
          evidence: data.evidence,
          sources: data.sources ?? [],
          topic: data.topic,
          targetDebaterId: statement.debaterId,
        };

        dispatch({ type: 'ADD_FACTCHECK', payload: factcheck });

        if (data.verdict !== 'true') {
          dispatch({ type: 'RESTORE_TOKEN', debaterId: requesterId });
        }
      } catch (err) {
        console.error('Factcheck error:', err);
        dispatch({ type: 'RESTORE_TOKEN', debaterId: requesterId });
        dispatch({ type: 'SET_CHECKING', value: false });
        alert('팩트체크 중 오류가 발생했습니다: ' +
          (err instanceof Error ? err.message : String(err)));
      }
    },
    [state.statements, state.debaters, state.recording]
  );

  function handleEndSession() {
    if (confirm('토론을 종료하고 세션을 초기화하시겠습니까?')) {
      localStorage.removeItem(STORAGE_KEY);
      window.location.href = '/';
    }
  }

  return (
    <div className="flex flex-col h-screen bg-gray-900 text-white overflow-hidden">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-3 bg-gray-800 border-b border-gray-700 flex-shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-lg flex-shrink-0">🎙</span>
          <h1 className="text-base font-semibold text-white truncate">{state.title}</h1>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <span className="text-sm font-mono text-gray-400 tabular-nums hidden sm:block">
            {formatTime(elapsed)}
          </span>
          <button
            onClick={() => dispatch({ type: 'TOGGLE_ANALYSIS' })}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-700 hover:bg-indigo-600 rounded-lg text-sm font-medium transition-colors"
          >
            📊 <span className="hidden sm:inline">분석 보기</span>
          </button>
          <button
            onClick={handleEndSession}
            className="px-3 py-1.5 bg-gray-700 hover:bg-gray-600 rounded-lg text-sm font-medium transition-colors"
          >
            종료
          </button>
        </div>
      </header>

      {/* 모바일 탭 바 */}
      <div className="flex lg:hidden border-b border-gray-700 bg-gray-800 flex-shrink-0">
        <button
          onClick={() => setActiveTab('transcript')}
          className={`flex-1 py-2.5 text-sm font-medium transition-colors ${
            activeTab === 'transcript'
              ? 'text-white border-b-2 border-indigo-500'
              : 'text-gray-500'
          }`}
        >
          💬 발언기록
          {state.statements.length > 0 && (
            <span className="ml-1.5 text-xs bg-gray-600 text-gray-300 px-1.5 py-0.5 rounded-full">
              {state.statements.length}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab('factcheck')}
          className={`flex-1 py-2.5 text-sm font-medium transition-colors ${
            activeTab === 'factcheck'
              ? 'text-white border-b-2 border-indigo-500'
              : 'text-gray-500'
          }`}
        >
          🔍 팩트체크
          {state.checking && (
            <span className="ml-1.5 inline-block w-2 h-2 bg-blue-400 rounded-full animate-pulse" />
          )}
          {!state.checking && state.factchecks.length > 0 && (
            <span className="ml-1.5 text-xs bg-indigo-800 text-indigo-300 px-1.5 py-0.5 rounded-full">
              {state.factchecks.length}
            </span>
          )}
        </button>
      </div>

      {/* Main */}
      <div className="flex flex-1 overflow-hidden min-h-0">
        <div className={`${activeTab === 'transcript' ? 'flex' : 'hidden'} lg:flex flex-1 min-w-0 lg:border-r border-gray-700 overflow-hidden flex-col`}>
          <TranscriptPanel
            debaters={state.debaters}
            statements={state.statements}
            factchecks={state.factchecks}
            checking={state.checking}
            liveStatement={liveStatement}
            onFactCheckRequest={handleFactCheckRequest}
          />
        </div>
        <div className={`${activeTab === 'factcheck' ? 'flex' : 'hidden'} lg:flex w-full lg:w-72 xl:w-96 flex-shrink-0 overflow-hidden flex-col`}>
          <FactCheckPanel
            factchecks={state.factchecks}
            statements={state.statements}
            debaters={state.debaters}
            checking={state.checking}
          />
        </div>
      </div>

      <div className="flex-shrink-0">
        <TokenBar debaters={state.debaters} />
      </div>

      <div className="flex-shrink-0">
        <DebaterControls
          debaters={state.debaters}
          recording={state.recording}
          onRecordingChange={(id) => dispatch({ type: 'SET_RECORDING', debaterId: id })}
          onStatementAdded={(s) => dispatch({ type: 'ADD_STATEMENT', payload: s })}
          onLiveTranscript={handleLiveTranscript}
          stopRecordingRef={stopRecordingRef}
        />
      </div>

      {state.showAnalysis && (
        <AnalysisOverlay
          debaters={state.debaters}
          factchecks={state.factchecks}
          onClose={() => dispatch({ type: 'CLOSE_ANALYSIS' })}
        />
      )}
    </div>
  );
}
