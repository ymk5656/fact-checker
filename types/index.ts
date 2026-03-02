export type Debater = {
  id: string;
  name: string;
  label: string;
  tokens: number;
};

export type Statement = {
  id: string;
  debaterId: string;
  content: string;
  factcheckUsed: boolean;
  timestamp: number;
};

export type FactCheck = {
  statementId: string;
  requesterId: string;
  verdict: 'true' | 'false' | 'inconclusive';
  claim: string;
  evidence: string;
  sources: { title: string; url: string }[];
  topic: string;
  targetDebaterId: string;
};

export type DebateState = {
  title: string;
  debaters: Debater[];
  statements: Statement[];
  factchecks: FactCheck[];
  recording: string | null; // debaterId currently recording
  checking: boolean;
  showAnalysis: boolean;
  startTime: number;
};

export type DebateAction =
  | { type: 'ADD_STATEMENT'; payload: Statement }
  | { type: 'ADD_FACTCHECK'; payload: FactCheck }
  | { type: 'DEDUCT_TOKEN'; debaterId: string }
  | { type: 'MARK_FACTCHECK_USED'; statementId: string }
  | { type: 'SET_RECORDING'; debaterId: string | null }
  | { type: 'SET_CHECKING'; value: boolean }
  | { type: 'TOGGLE_ANALYSIS' }
  | { type: 'CLOSE_ANALYSIS' };
