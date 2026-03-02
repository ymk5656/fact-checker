import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_AI_API_KEY!);

export const geminiModel = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

export async function extractClaimAndTopic(
  statement: string,
  context: string
): Promise<{ claim: string; topic: string }> {
  const prompt = `당신은 토론 팩트체크 전문가입니다. 아래 토론 문맥과 발언을 분석하세요.

[토론 문맥]
${context}

[검증 대상 발언]
"${statement}"

다음을 JSON 형식으로 반환하세요:
{
  "claim": "발언에서 핵심 사실 주장을 한 문장으로 추출 (수치, 통계, 역사적 사실 등 검증 가능한 주장)",
  "topic": "주제 분류 (경제/안보/환경/사회/과학기술/기타 중 하나)"
}

JSON만 반환하고 다른 텍스트는 포함하지 마세요.`;

  const result = await geminiModel.generateContent(prompt);
  const text = result.response.text().trim();
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error('Gemini did not return valid JSON for claim extraction');
  return JSON.parse(jsonMatch[0]);
}

export async function judgeWithEvidence(
  claim: string,
  statement: string,
  searchResults: string
): Promise<{ verdict: 'true' | 'false' | 'inconclusive'; evidence: string; sources: { title: string; url: string }[] }> {
  const prompt = `당신은 팩트체크 전문가입니다. 아래 주장과 검색 결과를 비교해 판정하세요.

[검증 주장]
"${claim}"

[원본 발언]
"${statement}"

[검색 결과]
${searchResults}

다음 JSON 형식으로 반환하세요:
{
  "verdict": "true | false | inconclusive",
  "evidence": "판정 근거를 2-3문장으로 요약 (구체적 수치나 출처 언급)",
  "sources": [
    {"title": "출처 제목", "url": "https://..."}
  ]
}

판정 기준:
- true: 주장이 검색 결과와 일치하거나 사실로 확인됨
- false: 주장이 검색 결과와 명백히 다르거나 거짓으로 확인됨
- inconclusive: 검색 결과가 불충분하거나 판단이 어려움

sources는 최대 3개, 실제 URL이 있는 것만 포함하세요.
JSON만 반환하고 다른 텍스트는 포함하지 마세요.`;

  const result = await geminiModel.generateContent(prompt);
  const text = result.response.text().trim();
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error('Gemini did not return valid JSON for judgment');
  return JSON.parse(jsonMatch[0]);
}
