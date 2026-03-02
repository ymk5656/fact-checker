import { Suspense } from 'react';
import DebatePageClient from './DebatePageClient';

export default function DebatePage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-white text-lg">로딩 중...</div>
      </div>
    }>
      <DebatePageClient />
    </Suspense>
  );
}
