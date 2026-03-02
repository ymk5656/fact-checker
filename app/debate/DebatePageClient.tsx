'use client';

import { useSearchParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Debater } from '@/types';
import DebateRoom from '@/components/DebateRoom';

interface SessionData {
  title: string;
  debaters: Debater[];
}

export default function DebatePageClient() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [session, setSession] = useState<SessionData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const raw = searchParams.get('session');
    if (!raw) {
      setError('세션 정보가 없습니다.');
      return;
    }
    try {
      const parsed = JSON.parse(decodeURIComponent(raw)) as SessionData;
      if (!parsed.debaters?.length) throw new Error('Invalid session');
      setSession(parsed);
    } catch {
      setError('세션 데이터가 올바르지 않습니다.');
    }
  }, [searchParams]);

  if (error) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-400 text-lg mb-4">{error}</p>
          <button
            onClick={() => router.push('/')}
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-500"
          >
            설정 화면으로 돌아가기
          </button>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-white">세션 로딩 중...</div>
      </div>
    );
  }

  return <DebateRoom title={session.title} debaters={session.debaters} />;
}
