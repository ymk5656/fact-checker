'use client';

import { useState, useRef, useEffect } from 'react';
import { Debater, Statement, FactCheck } from '@/types';

interface TranscriptPanelProps {
  debaters: Debater[];
  statements: Statement[];
  factchecks: FactCheck[];
  checking: boolean;
  liveStatement: { debaterId: string; content: string } | null;
  onFactCheckRequest: (statement: Statement, requesterId: string) => void;
}

const DEBATER_COLORS = [
  'bg-blue-500',
  'bg-emerald-500',
  'bg-purple-500',
  'bg-orange-500',
  'bg-pink-500',
];

export default function TranscriptPanel({
  debaters,
  statements,
  factchecks,
  checking,
  liveStatement,
  onFactCheckRequest,
}: TranscriptPanelProps) {
  const [requesterDialog, setRequesterDialog] = useState<Statement | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [statements]);

  function getDebater(id: string) {
    return debaters.find((d) => d.id === id);
  }

  function getColorClass(debaterId: string) {
    const idx = debaters.findIndex((d) => d.id === debaterId);
    return DEBATER_COLORS[idx % DEBATER_COLORS.length];
  }

  function canRequest(statement: Statement, requesterId: string) {
    if (statement.factcheckUsed) return false;
    const requester = debaters.find((d) => d.id === requesterId);
    return (requester?.tokens ?? 0) > 0;
  }

  function handleRequesterSelect(requesterId: string) {
    if (requesterDialog) {
      onFactCheckRequest(requesterDialog, requesterId);
      setRequesterDialog(null);
    }
  }

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 py-2 border-b border-gray-700">
        <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wide">💬 발언 기록</h2>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
        {statements.length === 0 && (
          <div className="text-center text-gray-500 text-sm mt-8">
            <p>녹음 버튼을 눌러 발언을 시작하세요.</p>
          </div>
        )}

        {statements.map((s) => {
          const debater = getDebater(s.debaterId);
          const colorClass = getColorClass(s.debaterId);
          const fc = factchecks.find((f) => f.statementId === s.id);
          const initial = debater?.name?.charAt(0) ?? '?';

          return (
            <div key={s.id} className="flex gap-3">
              <div
                className={`w-8 h-8 rounded-full ${colorClass} flex items-center justify-center text-white text-sm font-bold flex-shrink-0`}
              >
                {initial}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-sm font-medium text-gray-300">{debater?.name}</span>
                  <span className="text-xs text-gray-500">
                    {new Date(s.timestamp).toLocaleTimeString('ko-KR', {
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit',
                    })}
                  </span>
                  {fc && (
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                        fc.verdict === 'true'
                          ? 'bg-green-900 text-green-300'
                          : fc.verdict === 'false'
                          ? 'bg-red-900 text-red-300'
                          : 'bg-yellow-900 text-yellow-300'
                      }`}
                    >
                      {fc.verdict === 'true' ? '✓ 사실' : fc.verdict === 'false' ? '✗ 거짓' : '? 불분명'}
                    </span>
                  )}
                </div>
                <p className="text-sm text-gray-200 leading-relaxed break-words">{s.content}</p>

                {!s.factcheckUsed && !fc && (
                  <button
                    onClick={() => setRequesterDialog(s)}
                    disabled={checking}
                    className="mt-2 flex items-center gap-1.5 px-3 py-1.5 bg-indigo-700 hover:bg-indigo-600 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-medium rounded-lg transition-colors"
                  >
                    🔍 팩트체크 요청
                  </button>
                )}
                {s.factcheckUsed && !fc && (
                  <span className="mt-2 flex items-center gap-1.5 text-xs text-blue-400">
                    <span className="w-3 h-3 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
                    검증 중...
                  </span>
                )}
              </div>
            </div>
          );
        })}
        {/* 실시간 전사 라이브 엔트리 */}
        {liveStatement && (
          <div className="flex gap-3 opacity-80">
            <div
              className={`w-8 h-8 rounded-full ${getColorClass(liveStatement.debaterId)} flex items-center justify-center text-white text-sm font-bold flex-shrink-0 animate-pulse`}
            >
              {getDebater(liveStatement.debaterId)?.name.charAt(0) ?? '?'}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-sm font-medium text-gray-300">
                  {getDebater(liveStatement.debaterId)?.name}
                </span>
                <span className="flex items-center gap-1 text-xs text-red-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-ping inline-block" />
                  실시간
                </span>
              </div>
              <p className="text-sm text-gray-300 italic leading-relaxed break-words">
                {liveStatement.content}
                <span className="inline-block w-0.5 h-4 bg-gray-400 ml-0.5 animate-pulse align-text-bottom" />
              </p>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Requester selection dialog */}
      {requesterDialog && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50" onClick={() => setRequesterDialog(null)}>
          <div className="bg-gray-800 rounded-xl p-6 w-80 shadow-2xl border border-gray-700" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-white font-semibold mb-1">팩트체크 요청자 선택</h3>
            <p className="text-gray-400 text-xs mb-4">요청 시 토큰 1개 차감 (판정이 거짓/불분명이면 유지)</p>
            <div className="space-y-2">
              {debaters
                .filter((d) => d.id !== requesterDialog.debaterId)
                .map((d) => {
                  const eligible = canRequest(requesterDialog, d.id);
                  return (
                    <button
                      key={d.id}
                      onClick={() => eligible && handleRequesterSelect(d.id)}
                      disabled={!eligible}
                      className={`w-full flex items-center justify-between px-4 py-2.5 rounded-lg text-sm transition-colors ${
                        eligible
                          ? 'bg-gray-700 hover:bg-gray-600 text-white cursor-pointer'
                          : 'bg-gray-750 text-gray-500 cursor-not-allowed'
                      }`}
                    >
                      <span>{d.name}</span>
                      <span className="flex gap-1">
                        {Array.from({ length: 3 }).map((_, i) => (
                          <span
                            key={i}
                            className={`w-2.5 h-2.5 rounded-full ${i < d.tokens ? 'bg-amber-400' : 'bg-gray-600'}`}
                          />
                        ))}
                      </span>
                    </button>
                  );
                })}
            </div>
            <button
              onClick={() => setRequesterDialog(null)}
              className="mt-4 w-full text-center text-xs text-gray-500 hover:text-gray-400"
            >
              취소
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
