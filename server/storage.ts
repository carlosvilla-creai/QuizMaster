import { Topic, InsertTopic, Score, InsertScore, Quiz } from "@shared/schema";

export interface IStorage {
  // Topics
  getTopics(): Promise<Topic[]>;
  getTopic(id: number): Promise<Topic | undefined>;
  createTopic(topic: InsertTopic): Promise<Topic>;

  // Scores
  getScores(topicId: number): Promise<Score[]>;
  createScore(score: InsertScore): Promise<Score>;
  getPlayerScore(topicId: number, playerName: string): Promise<Score | undefined>;
  getGlobalTopScores(): Promise<Score[]>; // New method

  // Quizzes
  saveQuiz(quiz: Quiz): Promise<void>;
  getQuiz(id: string): Promise<Quiz | undefined>;
}

export class MemStorage implements IStorage {
  private topics: Map<number, Topic>;
  private scores: Map<number, Score>;
  private quizzes: Map<string, Quiz>;
  private currentTopicId: number;
  private currentScoreId: number;

  constructor() {
    this.topics = new Map();
    this.scores = new Map();
    this.quizzes = new Map();
    this.currentTopicId = 1;
    this.currentScoreId = 1;

    // Initialize default topics
    const defaultTopics = [
      "General Knowledge",
      "Movies & TV Shows", 
      "Science & Technology",
      "History & Civilization",
      "Sports & Athletics",
      "Music & Entertainment",
      "Geography & World Culture",
      "Food & Cuisine",
      "Art & Literature",
      "Current Events"
    ];

    defaultTopics.forEach(topic => {
      this.createTopic({ name: topic });
    });
  }

  async getTopics(): Promise<Topic[]> {
    return Array.from(this.topics.values());
  }

  async getTopic(id: number): Promise<Topic | undefined> {
    return this.topics.get(id);
  }

  async createTopic(insertTopic: InsertTopic): Promise<Topic> {
    const id = this.currentTopicId++;
    const topic = { ...insertTopic, id };
    this.topics.set(id, topic);
    return topic;
  }

  async getScores(topicId: number): Promise<Score[]> {
    return Array.from(this.scores.values())
      .filter(score => score.topicId === topicId)
      .sort((a, b) => b.score - a.score)
      .slice(0, 10); // Only return top 10 scores
  }

  async getGlobalTopScores(): Promise<Score[]> {
    return Array.from(this.scores.values())
      .sort((a, b) => b.score - a.score)
      .slice(0, 10); // Return top 10 scores across all topics
  }

  async createScore(insertScore: InsertScore): Promise<Score> {
    const id = this.currentScoreId++;
    const score = { 
      ...insertScore, 
      id,
      completedAt: new Date()
    };
    this.scores.set(id, score);
    return score;
  }

  async getPlayerScore(topicId: number, playerName: string): Promise<Score | undefined> {
    // Don't check for existing scores - allow multiple scores per player per topic
    return undefined;
  }

  async saveQuiz(quiz: Quiz): Promise<void> {
    this.quizzes.set(quiz.id, quiz);
  }

  async getQuiz(id: string): Promise<Quiz | undefined> {
    return this.quizzes.get(id);
  }
}

export const storage = new MemStorage();