export type RangeKey = 'today' | '7d' | '30d';

export type SourceKey = 'prod' | 'eval' | 'all';

export interface OverviewStatCard {
  label: string;
  value: string | number;
  hint: string;
  tone: string;
  span: number;
}
