import type { Question } from "@learncoreskills/plugin-engine";

export type Tier = 1 | 2 | 3 | 4 | 5;

export interface SubtractionQuestion extends Question {
  tier: Tier;
  minuend: number;
  subtrahend: number;
  correctDifference: number;
}

export interface SubtractionSession {
  tier: Tier;
  questions: SubtractionQuestion[];
}
