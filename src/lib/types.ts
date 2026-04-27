export interface User {
  id: string;
  name: string;
  avatar: string;
  roomId: string;
  joinedAt: number;
  answers: Record<string, string | null>;
}

export interface Answer {
  userId: string;
  questionId: string;
  answer: string;
  timestamp: number;
}

export interface Question {
  id: string;
  question: string;
  type: "multiple-choice" | "text" | "skip";
  options?: string[];
  order: number;
}

export interface Room {
  id: string;
  hostId: string;
  code: string;
  createdAt: number;
  status: "waiting" | "playing" | "results" | "closed";
  currentQuestionIndex: number;
  questionStartedAt: number | null;
  questionTimeLimitSec: number;
  currentQuestionAnsweredBy: string[];
  questions: Question[];
  players: string[];
}

export interface MatchResult {
  userId: string;
  matchedUserId: string;
  compatibilityScore: number;
  reason: string;
  icebreaker: string;
  label: string; // "Twin Energy", "Strong Match", etc
  pairMessage?: string;
  pairSymbol?: string;
  groupId?: string;
}

export interface PlayerStats {
  userId: string;
  name: string;
  avatar: string;
  matchResults: MatchResult[];
  bestMatch?: MatchResult;
  groupId?: string;
}
