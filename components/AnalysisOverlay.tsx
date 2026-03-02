'use client';

import { Debater, FactCheck } from '@/types';

interface AnalysisOverlayProps {
  debaters: Debater[];
  factchecks: FactCheck[];
  onClose: () => void;
}

function mode(arr: string[]): string {
  if (arr.length === 0) return '—';
  const freq: Record<string, number> = {};
  arr.forEach((v) => { freq[v] = (freq[v] ?? 0) + 1; });
  return Object.entries(freq).sort((a, b) => b[1] - a[1])[0][0];
}

const AVATAR_COLORS = [
  'from-blue-500 to-blue-700',
  'from-emerald-500 to-emerald-700',
  'from-purple-500 to-purple-700',
  'from-orange-500 to-orange-700',
  'from-pink-500 to-pink-700',
];

const TOKEN_MAX = 3;

export default function AnalysisOverlay({ debaters, factchecks, onClose }: AnalysisOverlayProps) {
  function getStats(debaterId: string) {
    const myFCs = factchecks.filter((f) => f.targetDebaterId === debaterId);
    return {
      total: myFCs.length,
      supported: myFCs.filter((f) => f.verdict === 'true').length,
      disputed: myFCs.filter((f) => f.verdict === 'false').length,
      inconclusive: myFCs.filter((f) => f.verdict === 'inconclusive').length,
      topTopic: mode(myFCs.map((f) => f.topic)),
    };
  }

  return (
    <div
      className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div
        className="bg-gray-900 rounded-2xl shadow-2xl border border-gray-700 w-full max-w-5xl max-h-[90vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-700 bg-gray-800/50">
          <div>
            <h2 className="text-white text-lg font-bold">📊 토론 분석</h2>
            <p className="text-gray-400 text-xs mt-0.5">팩트체크 완료 {factchecks.length}건 기준</p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-700 hover:bg-gray-600 text-gray-300 transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Cards grid */}
        <div className="overflow-y-auto p-6">
          {factchecks.length === 0 && (
            <div className="text-center text-gray-500 py-12">
              <p className="text-lg mb-2">아직 팩트체크 데이터가 없습니다.</p>
              <p className="text-sm">팩트체크를 진행하면 여기서 분석 결과를 확인할 수 있습니다.</p>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {debaters.map((d, idx) => {
              const stats = getStats(d.id);
              const avatarGradient = AVATAR_COLORS[idx % AVATAR_COLORS.length];
              const initial = d.name.charAt(0).toUpperCase();

              return (
                <div
                  key={d.id}
                  className="rounded-2xl overflow-hidden border border-gray-700 shadow-lg"
                  style={{
                    background: 'linear-gradient(135deg, #1f2937 0%, #1a1f2e 50%, #1e1a0e 100%)',
                  }}
                >
                  {/* Avatar section */}
                  <div className="flex flex-col items-center pt-6 pb-4 px-4">
                    <div className={`w-16 h-16 rounded-full bg-gradient-to-br ${avatarGradient} flex items-center justify-center text-white text-2xl font-bold shadow-lg ring-4 ring-gray-700`}>
                      {initial}
                    </div>
                    <h3 className="mt-3 text-white font-semibold text-base">{d.name}</h3>
                    <span className="text-gray-400 text-xs">{d.label}</span>
                  </div>

                  {/* Divider with connector */}
                  <div className="relative mx-4">
                    <div className="border-t border-gray-600/50" />
                    <div className="absolute left-1/2 -translate-x-1/2 -top-1 w-2 h-2 rounded-full bg-gray-500" />
                  </div>

                  {/* Stats */}
                  <div className="px-5 pb-5 pt-4 space-y-3">
                    <StatRow
                      dot="bg-gray-400"
                      label="총 주장 감지"
                      value={`${stats.total}개`}
                    />
                    <div className="w-full h-px bg-gray-700/50 mx-auto" />
                    <StatRow
                      dot="bg-green-400"
                      label="지지됨 (Supported)"
                      value={`${stats.supported}개`}
                      highlight="text-green-400"
                    />
                    <div className="w-full h-px bg-gray-700/50" />
                    <StatRow
                      dot="bg-red-400"
                      label="반박됨 (Disputed)"
                      value={`${stats.disputed}개`}
                      highlight="text-red-400"
                    />
                    <div className="w-full h-px bg-gray-700/50" />
                    <StatRow
                      dot="bg-amber-400"
                      label="주요 주제"
                      value={stats.topTopic}
                      highlight="text-amber-400"
                    />
                    <div className="w-full h-px bg-gray-700/50" />

                    {/* Token display */}
                    <div className="flex items-center gap-3">
                      <span className="w-2 h-2 rounded-full bg-blue-400 flex-shrink-0" />
                      <span className="text-gray-300 text-xs flex-1">남은 토큰</span>
                      <div className="flex gap-1">
                        {Array.from({ length: TOKEN_MAX }).map((_, i) => (
                          <span
                            key={i}
                            className={`w-3 h-3 rounded-full border ${
                              i < d.tokens
                                ? 'bg-amber-400 border-amber-300'
                                : 'bg-gray-700 border-gray-600'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Progress bar */}
                  {stats.total > 0 && (
                    <div className="px-5 pb-5">
                      <div className="flex rounded-full overflow-hidden h-1.5 bg-gray-700">
                        <div
                          className="bg-green-500 transition-all duration-500"
                          style={{ width: `${(stats.supported / stats.total) * 100}%` }}
                        />
                        <div
                          className="bg-red-500 transition-all duration-500"
                          style={{ width: `${(stats.disputed / stats.total) * 100}%` }}
                        />
                        <div
                          className="bg-yellow-500 transition-all duration-500"
                          style={{ width: `${(stats.inconclusive / stats.total) * 100}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-xs text-gray-500 mt-1">
                        <span>사실 {stats.total > 0 ? Math.round((stats.supported / stats.total) * 100) : 0}%</span>
                        <span>거짓 {stats.total > 0 ? Math.round((stats.disputed / stats.total) * 100) : 0}%</span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Summary bar */}
          {factchecks.length > 0 && (
            <div className="mt-6 p-4 bg-gray-800/50 rounded-xl border border-gray-700">
              <h3 className="text-gray-300 text-sm font-medium mb-3">전체 토론 요약</h3>
              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <p className="text-2xl font-bold text-white">{factchecks.length}</p>
                  <p className="text-xs text-gray-400">총 팩트체크</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-green-400">
                    {factchecks.filter((f) => f.verdict === 'true').length}
                  </p>
                  <p className="text-xs text-gray-400">사실 판정</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-red-400">
                    {factchecks.filter((f) => f.verdict === 'false').length}
                  </p>
                  <p className="text-xs text-gray-400">거짓 판정</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatRow({
  dot,
  label,
  value,
  highlight,
}: {
  dot: string;
  label: string;
  value: string;
  highlight?: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <span className={`w-2 h-2 rounded-full ${dot} flex-shrink-0`} />
      <span className="text-gray-300 text-xs flex-1">{label}</span>
      <span className={`text-xs font-semibold ${highlight ?? 'text-white'}`}>{value}</span>
    </div>
  );
}
