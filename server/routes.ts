import { WebSocketServer } from "ws";
import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertScoreSchema, insertTopicSchema } from "@shared/schema";
import { nanoid } from "nanoid";
import { GoogleGenerativeAI } from "@google/generative-ai";

// Initialize Gemini AI with environment variable
const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
if (!apiKey) {
  console.error("⚠️ GEMINI_API_KEY or GOOGLE_API_KEY environment variable is required");
  process.exit(1);
}
const genAI = new GoogleGenerativeAI(apiKey);

async function testGeminiAPI() {
  try {
    const models = ["gemini-2.0-flash"];
    let workingModel = null;

    for (const modelName of models) {
      try {
        const model = genAI.getGenerativeModel({ model: modelName });
        const result = await model.generateContent({
          contents: [{
            parts: [{ text: "Say hello!" }]
          }]
        });
        const response = await result.response;
        console.log(`Success with model: ${modelName}`);
        console.log("Response:", response.text());
        workingModel = modelName;
        break;
      } catch (error) {
        console.log(`Failed with model ${modelName}:`, error.message);
      }
    }

    if (!workingModel) {
      console.error("No working models found");
    }
  } catch (error) {
    console.error("API Key test failed:", error);
  }
}

testGeminiAPI();

const MAX_CONCURRENT_USERS = 10;
const QUESTION_TIME_LIMIT = 10000; // 10 seconds

// Fallback questions for development/testing
const FALLBACK_QUESTIONS = [
  {
    text: "What is the capital of France?",
    choices: ["London", "Berlin", "Paris", "Madrid"],
    correctIndex: 2
  },
  {
    text: "Which planet is known as the Red Planet?",
    choices: ["Venus", "Mars", "Jupiter", "Saturn"],
    correctIndex: 1
  },
  {
    text: "Who painted the Mona Lisa?",
    choices: ["Van Gogh", "Da Vinci", "Picasso", "Rembrandt"],
    correctIndex: 1
  },
  {
    text: "What is the largest ocean on Earth?",
    choices: ["Atlantic", "Indian", "Arctic", "Pacific"],
    correctIndex: 3
  },
  {
    text: "Which element has the chemical symbol 'Au'?",
    choices: ["Silver", "Gold", "Copper", "Aluminum"],
    correctIndex: 1
  },
  {
    text: "In which year did World War II end?",
    choices: ["1943", "1944", "1945", "1946"],
    correctIndex: 2
  },
  {
    text: "What is the capital of Japan?",
    choices: ["Seoul", "Beijing", "Tokyo", "Bangkok"],
    correctIndex: 2
  },
  {
    text: "Who wrote 'Romeo and Juliet'?",
    choices: ["Charles Dickens", "William Shakespeare", "Jane Austen", "Mark Twain"],
    correctIndex: 1
  },
  {
    text: "What is the largest mammal in the world?",
    choices: ["African Elephant", "Blue Whale", "Giraffe", "Polar Bear"],
    correctIndex: 1
  },
  {
    text: "Which of these is not a primary color?",
    choices: ["Red", "Blue", "Green", "Yellow"],
    correctIndex: 2
  }
];

interface Connection {
  id: string;
  socket: WebSocket;
  isActive: boolean;
}

interface WaitingUser {
  id: string;
  position: number;
}

class ConnectionManager {
  private connections: Connection[] = [];
  private waitingQueue: WaitingUser[] = [];

  addConnection(socket: WebSocket): Connection {
    const connection = {
      id: nanoid(),
      socket,
      isActive: false
    };

    if (this.connections.filter(c => c.isActive).length < MAX_CONCURRENT_USERS) {
      connection.isActive = true;
      this.connections.push(connection);
      return connection;
    }

    const position = this.waitingQueue.length + 1;
    this.waitingQueue.push({ id: connection.id, position });
    this.connections.push(connection);
    return connection;
  }

  removeConnection(id: string) {
    const idx = this.connections.findIndex(c => c.id === id);
    if (idx !== -1) {
      this.connections.splice(idx, 1);
    }

    const waitingIdx = this.waitingQueue.findIndex(w => w.id === id);
    if (waitingIdx !== -1) {
      this.waitingQueue.splice(waitingIdx, 1);
    }

    if (this.connections.filter(c => c.isActive).length < MAX_CONCURRENT_USERS &&
        this.waitingQueue.length > 0) {
      const nextUser = this.waitingQueue.shift();
      if (nextUser) {
        const connection = this.connections.find(c => c.id === nextUser.id);
        if (connection) {
          connection.isActive = true;
          connection.socket.send(JSON.stringify({ type: 'ACTIVATED' }));
        }
      }
    }

    this.waitingQueue.forEach((user, idx) => {
      user.position = idx + 1;
      const connection = this.connections.find(c => c.id === user.id);
      if (connection) {
        connection.socket.send(JSON.stringify({
          type: 'QUEUE_UPDATE',
          position: user.position
        }));
      }
    });
  }

  getPosition(id: string): number {
    const waiting = this.waitingQueue.find(w => w.id === id);
    return waiting ? waiting.position : 0;
  }

  isActive(id: string): boolean {
    const connection = this.connections.find(c => c.id === id);
    return connection?.isActive || false;
  }
}

async function generateQuizQuestions(topic: string): Promise<any[]> {
  try {
    if (topic.toLowerCase() === "general knowledge") {
      return FALLBACK_QUESTIONS;
    }

    const model = genAI.getGenerativeModel({ 
      model: "gemini-2.0-flash",
      generationConfig: {
        temperature: 0.7,
        topK: 40,
        topP: 0.95,
        maxOutputTokens: 1024,
      },
    });

    const prompt = `Create a quiz about ${topic} with exactly 10 multiple choice questions.
Each question should have:
- 4 options with one correct answer
- A brief explanation (max 20 words) of why the correct answer is right
Keep questions clear and concise.
Format your response strictly as a JSON array like this:
[
  {
    "text": "What is the capital of France?",
    "choices": ["London", "Berlin", "Paris", "Madrid"],
    "correctIndex": 2,
    "explanation": "Paris has been France's capital since 987 AD and is its political and cultural center."
  }
]`;

    const result = await model.generateContent({
      contents: [{
        parts: [{ text: prompt }]
      }]
    });

    const response = await result.response;
    const text = response.text();
    console.log("Gemini API Response:", text);

    try {
      const jsonMatch = text.match(/\[[\s\S]*\]/);
      if (!jsonMatch) {
        console.error("No JSON found in response:", text);
        throw new Error("No JSON found in response");
      }

      const questions = JSON.parse(jsonMatch[0]);
      if (!Array.isArray(questions) || questions.length !== 10) {
        console.error("Invalid question format:", questions);
        throw new Error("Invalid question format");
      }

      const isValidQuestions = questions.every(q =>
        q.text &&
        Array.isArray(q.choices) &&
        q.choices.length === 4 &&
        typeof q.correctIndex === 'number' &&
        q.correctIndex >= 0 &&
        q.correctIndex <= 3
      );

      if (!isValidQuestions) {
        throw new Error("Invalid question structure");
      }

      return questions;
    } catch (error) {
      console.error("Failed to parse quiz questions:", error);
      if (topic.toLowerCase() === "general knowledge") {
        return FALLBACK_QUESTIONS;
      } else {
        throw new Error("Failed to generate quiz questions for this topic. Please try another topic or try again later.");
      }
    }
  } catch (error) {
    console.error("Gemini API error:", error);
    if (error.message?.includes("API key expired") || error.message?.includes("API_KEY_INVALID")) {
      throw new Error("API key is invalid or expired. Please check your API key configuration.");
    }
    if (topic.toLowerCase() === "general knowledge") {
      return FALLBACK_QUESTIONS;
    }
    throw new Error("Failed to generate quiz questions. The AI service is currently unavailable.");
  }
}

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
  const connectionManager = new ConnectionManager();

  wss.on('connection', (socket: WebSocket) => {
    const connection = connectionManager.addConnection(socket);

    if (connectionManager.isActive(connection.id)) {
      socket.send(JSON.stringify({ type: 'ACTIVATED' }));
    } else {
      socket.send(JSON.stringify({
        type: 'QUEUED',
        position: connectionManager.getPosition(connection.id)
      }));
    }

    socket.on('close', () => {
      connectionManager.removeConnection(connection.id);
    });
  });

  app.get('/api/topics', async (_req, res) => {
    const topics = await storage.getTopics();
    res.json(topics);
  });

  app.post('/api/topics', async (req, res) => {
    const parsed = insertTopicSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error });
    }
    const topic = await storage.createTopic(parsed.data);
    res.json(topic);
  });

  app.get('/api/topics/:id/scores', async (req, res) => {
    const scores = await storage.getScores(parseInt(req.params.id));
    res.json(scores);
  });

  app.get('/api/scores/global', async (_req, res) => {
    const scores = await storage.getGlobalTopScores();
    res.json(scores);
  });

  app.post('/api/scores', async (req, res) => {
    const parsed = insertScoreSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error });
    }

    try {
      // Get topic ID from request or create new topic
      let topicId = parsed.data.topicId;
      if (!topicId && parsed.data.topicName) {
        // Try to find existing topic by name
        const topics = await storage.getTopics();
        const existingTopic = topics.find(t => t.name.toLowerCase() === parsed.data.topicName.toLowerCase());

        if (existingTopic) {
          topicId = existingTopic.id;
        } else {
          // Create new topic
          const newTopic = await storage.createTopic({ name: parsed.data.topicName });
          console.log("Created new topic:", newTopic);
          topicId = newTopic.id;
        }
      }

      if (!topicId) {
        console.error("Failed to get or create topic:", { 
          providedTopicId: parsed.data.topicId,
          providedTopicName: parsed.data.topicName 
        });
        return res.status(400).json({ 
          error: "Topic ID or topic name is required" 
        });
      }

      const score = await storage.createScore({
        topicId,
        playerName: parsed.data.playerName,
        score: parsed.data.score
      });

      console.log("Created new score:", score);
      res.json(score);
    } catch (error) {
      console.error("Score submission error:", error);
      res.status(500).json({ 
        error: "Failed to submit score" 
      });
    }
  });

  app.get('/api/test-gemini', async (_req, res) => {
    try {
      const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
      const result = await model.generateContent({contents: [{parts: [{text: "Say hello!"}]}]});
      const response = await result.response;
      res.json({ success: true, response: response.text() });
    } catch (error) {
      console.error("Gemini API test failed:", error);
      res.status(500).json({
        success: false,
        error: error.message,
        details: error.toString()
      });
    }
  });

  app.post('/api/quiz/generate', async (req, res) => {
    const { topic } = req.body;
    if (!topic) {
      return res.status(400).json({ error: "Topic is required" });
    }

    try {
      const questions = await generateQuizQuestions(topic);
      const quiz = {
        id: nanoid(),
        topic,
        questions
      };
      await storage.saveQuiz(quiz);
      res.json(quiz);
    } catch (error) {
      console.error("Quiz generation error:", error);
      res.status(500).json({ error: error.message || "Failed to generate quiz" });
    }
  });

  return httpServer;
}