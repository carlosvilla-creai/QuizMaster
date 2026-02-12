import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const topics = pgTable("topics", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
});

export const scores = pgTable("scores", {
  id: serial("id").primaryKey(),
  topicId: integer("topic_id").notNull(),
  playerName: text("player_name").notNull(),
  score: integer("score").notNull(),
  completedAt: timestamp("completed_at").defaultNow(),
});

export const insertTopicSchema = createInsertSchema(topics).pick({
  name: true,
});

// Modified schema to allow either topicId or topicName
export const insertScoreSchema = z.object({
  topicId: z.number().optional(),
  topicName: z.string().optional(),
  playerName: z.string().min(1, "Player name is required"),
  score: z.number().min(0).max(10),
}).refine(data => data.topicId !== undefined || data.topicName !== undefined, {
  message: "Either topicId or topicName must be provided"
});

export type InsertTopic = z.infer<typeof insertTopicSchema>;
export type InsertScore = z.infer<typeof insertScoreSchema>;
export type Topic = typeof topics.$inferSelect;
export type Score = typeof scores.$inferSelect;

export interface Question {
  text: string;
  choices: string[];
  correctIndex: number;
  explanation?: string; // Add explanation field
}

export interface Quiz {
  id: string;
  topic: string;
  questions: Question[];
}