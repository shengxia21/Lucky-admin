export type ModelTestType = 'success' | 'warning' | 'error';

export interface ModelTestState {
  visible: boolean;
  title: string;
  type: ModelTestType;
  summary: string;
  hint: string;
  content: string;
  latencyMs: number;
  promptTokens: number;
  completionTokens: number;
  finishReason: string;
  vectorDimension: number;
  expectedDimension: number;
  dimensionMatched: boolean;
}

export interface DictOption {
  label: string;
  value: string;
}
