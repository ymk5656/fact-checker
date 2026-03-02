'use client';

import { Debater } from '@/types';

interface TokenBarProps {
  debaters: Debater[];
}

const TOKEN_MAX = 3;

export default function TokenBar({ debaters }: TokenBarProps) {
  return (
    <div className="flex flex-wrap gap-4 justify-center px-4 py-3 bg-gray-800 border-t border-gray-700">
      {debaters.map((d) => (
        <div key={d.id} className="flex items-center gap-2 min-w-[120px]">
          <span className="text-sm font-medium text-gray-300 truncate max-w-[80px]" title={d.name}>
            {d.name}
          </span>
          <div className="flex gap-1">
            {Array.from({ length: TOKEN_MAX }).map((_, i) => (
              <span
                key={i}
                className={`w-3 h-3 rounded-full border ${
                  i < d.tokens
                    ? 'bg-amber-400 border-amber-300'
                    : 'bg-gray-600 border-gray-500'
                }`}
              />
            ))}
          </div>
          <span className="text-xs text-gray-500">({d.tokens}/{TOKEN_MAX})</span>
        </div>
      ))}
    </div>
  );
}
