import { NextRequest, NextResponse } from 'next/server';
import { transcribeAudio } from '@/lib/whisper';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const audio = formData.get('audio') as Blob | null;
    const debaterId = formData.get('debaterId') as string | null;

    if (!audio || !debaterId) {
      return NextResponse.json({ error: 'Missing audio or debaterId' }, { status: 400 });
    }

    const mimeType = (formData.get('mimeType') as string | null) ?? 'audio/webm';
    const buffer = Buffer.from(await audio.arrayBuffer());
    const text = await transcribeAudio(buffer, `recording-${debaterId}.webm`, mimeType);

    return NextResponse.json({ text });
  } catch (error) {
    console.error('[transcribe] error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Transcription failed' },
      { status: 500 }
    );
  }
}
