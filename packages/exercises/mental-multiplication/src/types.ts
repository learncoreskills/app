import type { Question } from "@learncoreskills/plugin-engine";

export type Tier = 1 | 2 | 3 | 4 | 5;

export interface MultiplicationQuestion extends Question {
  tier: Tier;
  factorA: number;
  factorB: number;
  correctProduct: number;
}

export interface MultiplicationSession {
  tier: Tier;
  questions: MultiplicationQuestion[];
}
