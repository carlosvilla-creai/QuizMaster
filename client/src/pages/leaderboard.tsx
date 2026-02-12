import { useQuery } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Trophy, ArrowLeft, Medal, Loader2 } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Topic, Score } from "@shared/schema";
import { useState } from "react";

export default function LeaderboardPage() {
  const { topicId } = useParams<{ topicId?: string }>();
  const [selectedTopicId, setSelectedTopicId] = useState(topicId || "");

  const { data: topics, isLoading: isLoadingTopics } = useQuery<Topic[]>({
    queryKey: ["/api/topics"],
  });

  const { data: topicScores, isLoading: isLoadingTopicScores } = useQuery<Score[]>({
    queryKey: [`/api/topics/${selectedTopicId}/scores`],
    enabled: !!selectedTopicId,
  });

  const { data: globalScores, isLoading: isLoadingGlobalScores } = useQuery<Score[]>({
    queryKey: ["/api/scores/global"],
  });

  const selectedTopic = topics?.find((t) => t.id === parseInt(selectedTopicId));

  if (isLoadingTopics || isLoadingGlobalScores) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const renderScoresTable = (scores: Score[] | undefined, isLoading: boolean, showTopicName = false) => (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-16 text-center">Rank</TableHead>
          <TableHead>Player</TableHead>
          {showTopicName && <TableHead>Topic</TableHead>}
          <TableHead className="text-right">Score</TableHead>
          <TableHead className="text-right">Date</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          <TableRow>
            <TableCell colSpan={showTopicName ? 5 : 4} className="text-center py-8">
              <Loader2 className="w-6 h-6 animate-spin mx-auto" />
            </TableCell>
          </TableRow>
        ) : !scores?.length ? (
          <TableRow>
            <TableCell
              colSpan={showTopicName ? 5 : 4}
              className="text-center py-8 text-muted-foreground"
            >
              No scores recorded yet. Be the first to play!
            </TableCell>
          </TableRow>
        ) : (
          scores.map((score, idx) => (
            <TableRow key={score.id}>
              <TableCell className="font-medium text-center">
                {idx === 0 && (
                  <Medal className="w-4 h-4 text-yellow-500 inline mr-1" />
                )}
                #{idx + 1}
              </TableCell>
              <TableCell>{score.playerName}</TableCell>
              {showTopicName && (
                <TableCell>
                  {topics?.find(t => t.id === score.topicId)?.name}
                </TableCell>
              )}
              <TableCell className="text-right font-medium">
                {score.score}/10
              </TableCell>
              <TableCell className="text-right text-muted-foreground">
                {new Date(score.completedAt || "").toLocaleDateString()}
              </TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted p-6">
      <div className="max-w-4xl mx-auto">
        <header className="text-center mb-8 relative">
          <Link href="/">
            <Button variant="ghost" className="absolute left-0 top-0">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Topics
            </Button>
          </Link>

          <div className="flex items-center justify-center gap-2 mb-4">
            <Trophy className="w-12 h-12 text-primary" />
            <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-purple-600 text-transparent bg-clip-text">
              QuizWhirl Leaderboard
            </h1>
          </div>
        </header>

        <div className="space-y-8">
          {/* Global Top Scores */}
          <Card className="overflow-hidden">
            <div className="p-6 pb-4 border-b">
              <h2 className="text-xl font-semibold">Global Top Scores</h2>
              <p className="text-sm text-muted-foreground mt-1">
                Best performances across all topics
              </p>
            </div>
            {renderScoresTable(globalScores, isLoadingGlobalScores, true)}
          </Card>

          {/* Topic-specific scores */}
          <Card className="overflow-hidden">
            <div className="p-6 pb-4 border-b">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-semibold">Topic Leaderboard</h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    View scores for a specific topic
                  </p>
                </div>
                <div className="w-64">
                  <Select
                    value={selectedTopicId}
                    onValueChange={(value) => setSelectedTopicId(value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select a topic" />
                    </SelectTrigger>
                    <SelectContent>
                      {topics?.map((topic) => (
                        <SelectItem key={topic.id} value={topic.id.toString()}>
                          {topic.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
            {selectedTopicId ? (
              renderScoresTable(topicScores, isLoadingTopicScores)
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                Select a topic to view its leaderboard
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}