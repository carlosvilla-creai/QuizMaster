import { apiRequest } from "./queryClient";
import type { Topic, Score, Quiz } from "@shared/schema";

export async function generateQuiz(topic: string): Promise<Quiz> {
  const res = await apiRequest("POST", "/api/quiz/generate", { topic });
  return res.json();
}

export async function submitScore(score: {
  topicId?: number;
  topicName?: string;
  playerName: string;
  score: number;
}): Promise<Score> {
  const res = await apiRequest("POST", "/api/scores", score);
  return res.json();
}

export function calculateScore(
  questions: Quiz["questions"],
  answers: number[]
): number {
  return questions.reduce((score, q, idx) => {
    return score + (q.correctIndex === answers[idx] ? 1 : 0);
  }, 0);
}