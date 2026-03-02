import { NextRequest, NextResponse } from 'next/server';
import { extractClaimAndTopic, judgeWithEvidence } from '@/lib/gemini';
import { searchWithPerplexity } from '@/lib/search';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { statementContent, targetDebaterId, context, requesterId } = body;

    if (!statementContent || !targetDebaterId || !requesterId) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Step 1: Gemini extracts claim and classifies topic
    const { claim, topic } = await extractClaimAndTopic(
      statementContent,
      context ?? ''
    );

    // Step 2: Perplexity searches for latest evidence
    const searchResults = await searchWithPerplexity(claim);

    // Step 3: Gemini judges claim against search results
    const { verdict, evidence, sources } = await judgeWithEvidence(
      claim,
      statementContent,
      searchResults
    );

    return NextResponse.json({ verdict, claim, evidence, sources, topic });
  } catch (error) {
    console.error('[factcheck] error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Fact check failed' },
      { status: 500 }
    );
  }
}
