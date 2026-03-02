import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_AI_API_KEY!);

export async function searchWithPerplexity(query: string): Promise<string> {
  // Google Search Grounding으로 Perplexity 대체
  const model = genAI.getGenerativeModel(
    { model: 'gemini-2.5-flash' },
    { apiVersion: 'v1beta' }   // googleSearchRetrieval은 v1beta에서 지원
  );

  const result = await model.generateContent({
    contents: [
      {
        role: 'user',
        parts: [
          {
            text: `다음 주장에 대해 최신 데이터와 신뢰할 수 있는 출처를 찾아 사실 여부를 확인해주세요: "${query}"\n\n관련 통계, 공식 데이터, 출처 URL을 포함해서 알려주세요.`,
          },
        ],
      },
    ],
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    tools: [{ google_search: {} }] as any,
  });

  return result.response.text().trim();
}
