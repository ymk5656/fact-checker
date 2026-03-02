import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_AI_API_KEY!);

export async function transcribeAudio(
  audioBuffer: Buffer,
  _filename: string,
  mimeType: string = 'audio/webm'
): Promise<string> {
  const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

  // Gemini는 audio/webm;codecs=opus 같은 세미콜론 뒤 부분을 제거해야 함
  const baseMime = mimeType.split(';')[0].trim();

  const base64Audio = audioBuffer.toString('base64');

  const result = await model.generateContent([
    {
      inlineData: {
        mimeType: baseMime,
        data: base64Audio,
      },
    },
    '이 오디오를 한국어로 정확하게 전사해주세요. 말한 내용만 그대로 텍스트로 변환하고, 다른 설명이나 주석은 포함하지 마세요.',
  ]);

  return result.response.text().trim();
}
