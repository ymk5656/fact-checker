'use client';

import { Debater, FactCheck, Statement } from '@/types';

interface FactCheckPanelProps {
  factchecks: FactCheck[];
  statements: Statement[];
  debaters: Debater[];
  checking: boolean;
}

const VERDICT_CONFIG = {
  true: {
    label: '✅ 사실',
    bg: 'bg-green-900/40',
    border: 'border-green-700',
    badge: 'bg-green-800 text-green-200',
    dot: 'bg-green-400',
  },
  false: {
    label: '❌ 거짓',
    bg: 'bg-red-900/40',
    border: 'border-red-700',
    badge: 'bg-red-800 text-red-200',
    dot: 'bg-red-400',
  },
  inconclusive: {
    label: '⚠️ 불분명',
    bg: 'bg-yellow-900/40',
    border: 'border-yellow-700',
    badge: 'bg-yellow-800 text-yellow-200',
    dot: 'bg-yellow-400',
  },
};

export default function FactCheckPanel({ factchecks, statements, debaters, checking }: FactCheckPanelProps) {
  const latest = factchecks[factchecks.length - 1];

  function getDebaterName(id: string) {
    return debaters.find((d) => d.id === id)?.name ?? id;
  }

  function getStatement(id: string) {
    return statements.find((s) => s.id === id);
  }

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 py-2 border-b border-gray-700">
        <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wide">🔍 팩트체크 결과</h2>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-3">
        {checking && (
          <div className="flex items-center gap-3 p-4 bg-blue-900/30 border border-blue-700 rounded-xl mb-4 animate-pulse">
            <div className="w-5 h-5 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
            <div>
              <p className="text-blue-300 text-sm font-medium">팩트체크 진행 중...</p>
              <p className="text-blue-400/70 text-xs">Gemini 분석 → Perplexity 검색 → 판정</p>
            </div>
          </div>
        )}

        {!latest && !checking && (
          <div className="text-center text-gray-500 text-sm mt-8">
            <p>팩트체크 요청이 없습니다.</p>
            <p className="text-xs mt-1">발언 목록에서 [팩트체크 요청]을 눌러보세요.</p>
          </div>
        )}

        {latest && (() => {
          const config = VERDICT_CONFIG[latest.verdict];
          const statement = getStatement(latest.statementId);
          const targetName = getDebaterName(latest.targetDebaterId);
          const requesterName = getDebaterName(latest.requesterId);

          return (
            <div className={`rounded-xl border ${config.bg} ${config.border} p-4 space-y-3`}>
              <div className="flex items-center justify-between">
                <span className={`text-sm font-bold px-3 py-1 rounded-full ${config.badge}`}>
                  {config.label}
                </span>
                <span className="text-xs text-gray-400 bg-gray-800 px-2 py-1 rounded-full">
                  {latest.topic}
                </span>
              </div>

              <div>
                <p className="text-xs text-gray-400 mb-1">📌 검증 주장</p>
                <p className="text-sm text-white font-medium">"{latest.claim}"</p>
              </div>

              <div>
                <p className="text-xs text-gray-400 mb-1">📋 원본 발언 ({targetName})</p>
                <p className="text-xs text-gray-300 italic line-clamp-2">"{statement?.content}"</p>
              </div>

              <div>
                <p className="text-xs text-gray-400 mb-1">📊 판정 근거</p>
                <p className="text-sm text-gray-200 leading-relaxed">{latest.evidence}</p>
              </div>

              {latest.sources.length > 0 && (
                <div>
                  <p className="text-xs text-gray-400 mb-1">🔗 출처</p>
                  <ul className="space-y-1">
                    {latest.sources.map((src, i) => (
                      <li key={i}>
                        <a
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-blue-400 hover:text-blue-300 underline truncate block"
                        >
                          {src.title || src.url}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className={`flex items-center gap-2 pt-2 border-t ${config.border}`}>
                <span className={`w-2 h-2 rounded-full ${config.dot}`} />
                <span className="text-xs text-gray-300">
                  {latest.verdict === 'true'
                    ? `${requesterName} 토큰 −1 차감`
                    : `${requesterName} 토큰 유지 (판정: ${config.label})`}
                </span>
              </div>
            </div>
          );
        })()}

        {factchecks.length > 1 && (
          <div className="mt-4">
            <p className="text-xs text-gray-500 mb-2">이전 결과 ({factchecks.length - 1}건)</p>
            <div className="space-y-2">
              {[...factchecks].reverse().slice(1).map((fc, i) => {
                const cfg = VERDICT_CONFIG[fc.verdict];
                return (
                  <div key={i} className={`rounded-lg border ${cfg.border} ${cfg.bg} px-3 py-2 flex items-center gap-2`}>
                    <span className={`w-2 h-2 rounded-full ${cfg.dot}`} />
                    <span className="text-xs text-gray-300 flex-1 truncate">"{fc.claim}"</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${cfg.badge}`}>{cfg.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
