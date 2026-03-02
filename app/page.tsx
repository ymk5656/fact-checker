'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { generateId } from '@/lib/utils';

const DEBATER_COUNT_OPTIONS = [2, 3, 4, 5] as const;
type DebaterCount = (typeof DEBATER_COUNT_OPTIONS)[number];

export default function SetupPage() {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [count, setCount] = useState<DebaterCount>(2);
  const [names, setNames] = useState<string[]>(['', '']);

  function handleCountChange(n: DebaterCount) {
    setCount(n);
    setNames((prev) => {
      const next = [...prev];
      while (next.length < n) next.push('');
      return next.slice(0, n);
    });
  }

  function handleNameChange(i: number, value: string) {
    setNames((prev) => {
      const next = [...prev];
      next[i] = value;
      return next;
    });
  }

  function handleStart() {
    const filledNames = names.map((n, i) => n.trim() || `토론자 ${i + 1}`);
    const debaters = filledNames.map((name, i) => ({
      id: generateId(),
      name,
      label: `D${i + 1}`,
      tokens: 3,
    }));
    const session = { title: title.trim() || 'AI 팩트체크 토론', debaters };
    const encoded = encodeURIComponent(JSON.stringify(session));
    router.push(`/debate?session=${encoded}`);
  }

  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-indigo-600 mb-4">
            <span className="text-3xl">🔍</span>
          </div>
          <h1 className="text-3xl font-bold text-white">AI 팩트체크</h1>
          <p className="text-gray-400 mt-1 text-sm">실시간 토론 사실 검증 시스템</p>
        </div>

        <div className="bg-gray-800 rounded-2xl p-6 border border-gray-700 shadow-2xl space-y-6">
          {/* Title */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">토론 주제</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="예: AI 규제 찬반 토론"
              className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2.5 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm"
            />
          </div>

          {/* Debater count */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">토론자 수</label>
            <div className="flex gap-2">
              {DEBATER_COUNT_OPTIONS.map((n) => (
                <button
                  key={n}
                  onClick={() => handleCountChange(n)}
                  className={`flex-1 py-2 rounded-lg text-sm font-medium border transition-all ${
                    count === n
                      ? 'bg-indigo-600 border-indigo-500 text-white'
                      : 'bg-gray-700 border-gray-600 text-gray-300 hover:bg-gray-600'
                  }`}
                >
                  {n}명
                </button>
              ))}
            </div>
          </div>

          {/* Debater names */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">토론자 이름</label>
            <div className="space-y-2">
              {Array.from({ length: count }).map((_, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="w-8 h-8 rounded-full bg-indigo-700 flex items-center justify-center text-xs font-bold text-white flex-shrink-0">
                    D{i + 1}
                  </span>
                  <input
                    type="text"
                    value={names[i] ?? ''}
                    onChange={(e) => handleNameChange(i, e.target.value)}
                    placeholder={`토론자 ${i + 1} 이름`}
                    className="flex-1 bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm"
                    onKeyDown={(e) => e.key === 'Enter' && handleStart()}
                  />
                </div>
              ))}
            </div>
            <p className="text-xs text-gray-500 mt-2">이름을 비워두면 기본값(토론자 1, 2...)이 사용됩니다.</p>
          </div>

          {/* Token info */}
          <div className="bg-gray-700/50 rounded-xl p-4 border border-gray-600/50">
            <div className="flex items-start gap-3">
              <span className="text-amber-400 text-lg flex-shrink-0">●●●</span>
              <div>
                <p className="text-sm font-medium text-gray-200">팩트체크 토큰 시스템</p>
                <p className="text-xs text-gray-400 mt-0.5">
                  각 토론자는 3개의 토큰으로 시작합니다. 상대방 발언에 팩트체크를 요청할 때 토큰 1개를 사용합니다.
                  <br />
                  <span className="text-green-400">사실</span> 판정 시 토큰 차감 ·{' '}
                  <span className="text-red-400">거짓/불분명</span> 판정 시 토큰 유지
                </p>
              </div>
            </div>
          </div>

          {/* Start button */}
          <button
            onClick={handleStart}
            className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-semibold text-base transition-colors shadow-lg shadow-indigo-900/50"
          >
            토론 시작 →
          </button>
        </div>

        <p className="text-center text-xs text-gray-600 mt-4">
          Powered by Gemini 1.5 Pro · Whisper · Perplexity
        </p>
      </div>
    </div>
  );
}
