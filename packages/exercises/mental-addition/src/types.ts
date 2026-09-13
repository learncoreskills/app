import type { Question } from "@learncoreskills/plugin-engine";

export type Tier = 1 | 2 | 3 | 4 | 5;

export interface AdditionQuestion extends Question {
  tier: Tier;
  operandA: number;
  operandB: number;
  correctSum: number;
}

export interface AdditionSession {
  tier: Tier;
  questions: AdditionQuestion[];
}
