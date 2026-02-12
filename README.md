# QuizMaster 🎯

An AI-powered multiplayer quiz game that generates dynamic questions using Google Gemini. Players can create quiz topics and compete in real-time trivia challenges.

## Features

- 🤖 **AI-Generated Questions**: Dynamic quiz questions powered by Google Gemini Flash 2.0
- 🎮 **Multiplayer Support**: Compete with up to 10 players simultaneously
- 🏆 **Real-time Leaderboard**: Live scoring and rankings
- ⏱️ **Timed Questions**: 10-second countdown for each question
- 🎨 **Modern UI**: Beautiful interface built with React, Tailwind CSS, and shadcn/ui
- 💾 **Database Storage**: Persistent storage with Drizzle ORM
- 🔄 **WebSocket Support**: Real-time game synchronization

## Tech Stack

### Frontend
- React 18 + TypeScript
- Tailwind CSS
- shadcn/ui components
- Vite
- Wouter (routing)
- TanStack Query

### Backend
- Node.js + Express
- WebSockets (ws)
- Google Generative AI (Gemini)
- Drizzle ORM
- PostgreSQL/Neon Database

## Setup

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Configure Environment**
   - Copy `.env.example` to `.env`
   - Add your Google Gemini API key:
     ```
     GEMINI_API_KEY=your-gemini-api-key-here
     ```
   - Add your database URL:
     ```
     DATABASE_URL=your-database-url-here
     ```
   - Get Gemini API key from: https://makersuite.google.com/app/apikey

3. **Set up Database**
   ```bash
   npm run db:push
   ```

4. **Run Development Server**
   ```bash
   npm run dev
   ```

5. **Build for Production**
   ```bash
   npm run build
   npm start
   ```

## Project Structure

```
QuizMaster/
├── client/              # React frontend
│   ├── src/
│   │   ├── components/  # UI components
│   │   ├── hooks/       # Custom React hooks
│   │   └── lib/         # Utilities
│   └── index.html       # Entry point
├── server/              # Express backend
│   ├── routes.ts        # API routes & Gemini integration
│   ├── storage.ts       # Database operations
│   ├── vite.ts          # Vite middleware
│   └── index.ts         # Server entry
├── shared/              # Shared types and schemas
│   └── schema.ts        # Database schema
├── package.json         # Dependencies
└── README.md            # This file
```

## How to Play

1. **Create/Join Topic**: Enter a quiz topic (e.g., "Space", "History", "Movies")
2. **Enter Name**: Set your player name
3. **AI Generation**: Gemini generates 10 unique questions
4. **Answer Questions**: 10 seconds per question
5. **View Results**: See final scores and rankings

## API Integration

The game uses Google Gemini Flash 2.0 to:
- Generate topic-specific quiz questions
- Create multiple choice answers
- Ensure variety and difficulty balance
- Validate question quality

## Features in Detail

### Real-time Gameplay
- WebSocket-powered synchronization
- Live score updates
- Player join/leave notifications
- Concurrent game sessions

### AI Question Generation
- Topic-aware question creation
- Randomized difficulty
- Multiple choice format
- Fallback questions for testing

### Scoring System
- Points for correct answers
- Time-based bonuses
- Leaderboard rankings
- Score persistence

## Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm start` - Run production server
- `npm run check` - TypeScript type checking
- `npm run db:push` - Push database schema changes

## Environment Variables

**Required:**
- `GEMINI_API_KEY` or `GOOGLE_API_KEY` - Google Gemini API key

**Optional:**
- `DATABASE_URL` - PostgreSQL connection string (defaults to in-memory)
- `NODE_ENV` - Environment mode (development/production)

## Game Configuration

- **Max Players**: 10 concurrent players per topic
- **Question Time**: 10 seconds per question
- **Total Questions**: 10 questions per game
- **Difficulty**: Varied (Easy, Medium, Hard)

## Development

The app includes:
- Hot reload for development
- TypeScript type checking
- ESLint configuration
- Tailwind CSS styling
- Component-based architecture

## License

MIT

## Credits

Built with React, Express, and Google Gemini AI
