import type { Question } from "@learncoreskills/plugin-engine";

export type Tier = 1 | 2 | 3 | 4 | 5;

export interface DivisionQuestion extends Question {
  tier: Tier;
  dividend: number;
  divisor: number;
  correctQuotient: number;
}

export interface DivisionSession {
  tier: Tier;
  questions: DivisionQuestion[];
}
