import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { quizSocket } from "@/lib/socket";
import { motion } from "framer-motion";
import { Search, Brain, Trophy } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Score } from "@shared/schema";
import { queryClient } from "@/lib/queryClient";

export default function Home() {
  const [location, navigate] = useLocation();
  const [customTopic, setCustomTopic] = useState("");
  const [isQueued, setIsQueued] = useState(false);
  const [queuePosition, setQueuePosition] = useState(0);

  const { data: topics } = useQuery({
    queryKey: ["/api/topics"],
  });

  const { data: globalScores, isLoading: isLoadingScores } = useQuery<Score[]>({
    queryKey: ["/api/scores/global"],
    refetchInterval: 5000, // Refresh every 5 seconds
  });

  console.log("Global scores data:", globalScores);

  const startQuiz = (topic: string) => {
    navigate(`/quiz/${encodeURIComponent(topic)}`);
  };

  quizSocket.on("QUEUED", (data) => {
    setIsQueued(true);
    setQueuePosition(data.position);
  });

  quizSocket.on("ACTIVATED", () => {
    setIsQueued(false);
  });

  // Add this function to get topic name
  const getTopicName = (topicId: number) => {
    const topic = topics?.find((t) => t.id === topicId);
    return topic?.name || "Unknown Topic";
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted p-6 relative">
      <div className="max-w-4xl mx-auto">
        <header className="text-center mb-12">
          <div className="flex items-center justify-center gap-2 mb-4 relative">
            <Brain className="w-12 h-12 text-primary" />
            <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-purple-600 text-transparent bg-clip-text">
              QuizWhirl
            </h1>
            <Dialog>
              <DialogTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="absolute right-0 top-1/2 -translate-y-1/2 hover:bg-primary/10"
                  onClick={() => {
                    queryClient.invalidateQueries({
                      queryKey: ["/api/topics"],
                    });
                    queryClient.invalidateQueries({
                      queryKey: ["/api/scores/global"],
                    });
                  }}
                >
                  <Trophy className="w-6 h-6 text-primary" />
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[625px]">
                <DialogHeader>
                  <DialogTitle>Top Scores</DialogTitle>
                  <DialogDescription>
                    Latest achievements across all topics
                  </DialogDescription>
                </DialogHeader>
                <div className="overflow-y-auto max-h-[400px]">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-16 text-center">Rank</TableHead>
                        <TableHead>Player</TableHead>
                        <TableHead>Topic</TableHead>
                        <TableHead className="text-right">Score</TableHead>
                        <TableHead className="text-right">Date</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {isLoadingScores ? (
                        <TableRow>
                          <TableCell colSpan={5} className="text-center py-8">
                            Loading scores...
                          </TableCell>
                        </TableRow>
                      ) : !globalScores?.length ? (
                        <TableRow>
                          <TableCell
                            colSpan={5}
                            className="text-center py-8 text-muted-foreground"
                          >
                            No scores recorded yet. Be the first to play!
                          </TableCell>
                        </TableRow>
                      ) : (
                        globalScores.map((score, idx) => (
                          <TableRow key={score.id}>
                            <TableCell className="font-medium text-center">
                              {idx === 0 && (
                                <Trophy className="w-4 h-4 text-yellow-500 inline mr-1" />
                              )}
                              #{idx + 1}
                            </TableCell>
                            <TableCell>{score.playerName}</TableCell>
                            <TableCell>
                              {getTopicName(score.topicId)}
                            </TableCell>
                            <TableCell className="text-right font-medium">
                              {score.score}/10
                            </TableCell>
                            <TableCell className="text-right text-muted-foreground">
                              {new Date(
                                score.completedAt || "",
                              ).toLocaleDateString()}
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </DialogContent>
            </Dialog>
          </div>
          <p className="text-muted-foreground">
            Test your knowledge across various topics with our AI-powered quizzes
          </p>
        </header>

        {isQueued ? (
          <div className="text-center p-8 bg-card rounded-lg shadow-lg">
            <h2 className="text-xl font-semibold mb-4">Waiting in Queue</h2>
            <p className="text-muted-foreground mb-2">
              Position: {queuePosition}
            </p>
            <p className="text-sm">Please wait while we prepare your quiz...</p>
          </div>
        ) : (
          <div className="flex flex-col gap-8 pb-24">
            <div className="flex flex-col sm:flex-row gap-4 justify-center w-full px-4 sm:px-0">
              <Input
                placeholder="Enter custom topic..."
                value={customTopic}
                onChange={(e) => setCustomTopic(e.target.value)}
                className="w-full sm:max-w-xs"
              />
              <Button
                onClick={() => startQuiz(customTopic)}
                disabled={!customTopic}
                className="w-full sm:w-auto"
              >
                <Search className="w-4 h-4 mr-2" />
                Start Custom Quiz
              </Button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {topics?.map((topic) => (
                <motion.div
                  key={topic.id}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <Button
                    variant="outline"
                    className="w-full h-24 text-lg"
                    onClick={() => startQuiz(topic.name)}
                  >
                    {topic.name}
                  </Button>
                </motion.div>
              ))}
            </div>
          </div>
        )}
      </div>
      <footer className="fixed bottom-0 left-0 right-0 p-4 bg-background/80 backdrop-blur-sm border-t shadow-lg">
        <div className="max-w-4xl mx-auto text-center text-sm text-muted-foreground">
          <p>
            Created by Carlos Villa for creai's research events using:
            <span className="font-semibold">
              {" "}
              React, TypeScript, TailwindCSS, shadcn/ui, WebSocket, Google
              Gemini 2.0-flash
            </span>
          </p>
        </div>
      </footer>
    </div>
  );
}