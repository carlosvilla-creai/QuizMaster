import { useEffect, useState } from "react";
import { useParams, useLocation } from "wouter";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { generateQuiz, calculateScore, submitScore } from "@/lib/quiz";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import type { Quiz, Topic } from "@shared/schema";
import { Check, X } from "lucide-react";

export default function QuizPage() {
  const { topic } = useParams<{ topic: string }>();
  const [, navigate] = useLocation();
  const { toast } = useToast();

  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [timeLeft, setTimeLeft] = useState(10);
  const [showResults, setShowResults] = useState(false);
  const [showReview, setShowReview] = useState(false);
  const [playerName, setPlayerName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!topic) return;

    setIsLoading(true);
    generateQuiz(topic)
      .then(setQuiz)
      .catch((error) => {
        console.error('Quiz generation error:', error);
        toast({
          title: "Error",
          description: "Failed to generate quiz. Please try again.",
          variant: "destructive"
        });
        navigate("/");
      })
      .finally(() => setIsLoading(false));
  }, [topic]);

  useEffect(() => {
    if (!quiz || showResults || showReview) return;

    const timer = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          handleAnswer(-1);
          return 10;
        }
        return t - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [quiz, currentQuestion, showResults, showReview]);

  const handleAnswer = (answerIndex: number) => {
    const newAnswers = [...answers, answerIndex];
    setAnswers(newAnswers);

    if (currentQuestion < 9) {
      setCurrentQuestion(c => c + 1);
      setTimeLeft(10);
    } else {
      setShowReview(true);
    }
  };

  const handleSubmitScore = async () => {
    if (!quiz || !playerName.trim() || !topic) {
      console.error('Missing required data:', { quiz: !!quiz, playerName: playerName.trim(), topic });
      return;
    }

    setIsSubmitting(true);
    try {
      const finalScore = calculateScore(quiz.questions, answers);
      console.log('Submitting score:', {
        topicName: topic,
        playerName: playerName.trim(),
        score: finalScore
      });

      await submitScore({
        topicName: topic,
        playerName: playerName.trim(),
        score: finalScore
      });

      toast({
        title: "Success!",
        description: `Score saved successfully: ${finalScore}/10`,
      });

      navigate("/");
    } catch (error) {
      console.error('Score submission error:', error);
      toast({
        title: "Error",
        description: "Failed to submit score. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!quiz || !quiz.questions || quiz.questions.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center p-8">
          <p className="text-xl text-red-500">Failed to load quiz questions.</p>
          <Button onClick={() => navigate("/")} className="mt-4">
            Go Back
          </Button>
        </div>
      </div>
    );
  }

  if (showReview) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-background to-muted p-6">
        <div className="max-w-3xl mx-auto">
          <h1 className="text-2xl font-bold text-center mb-8">Quiz Review</h1>
          <div className="space-y-6">
            {quiz.questions.map((question, idx) => (
              <div key={idx} className="bg-card p-6 rounded-lg shadow">
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0">
                    {answers[idx] === question.correctIndex ? (
                      <Check className="w-6 h-6 text-green-500" />
                    ) : (
                      <X className="w-6 h-6 text-red-500" />
                    )}
                  </div>
                  <div className="flex-grow">
                    <h3 className="text-lg font-medium mb-2">
                      Question {idx + 1}: {question.text}
                    </h3>
                    <div className="grid gap-2">
                      {question.choices.map((choice, choiceIdx) => (
                        <div
                          key={choiceIdx}
                          className={`p-3 rounded ${
                            choiceIdx === question.correctIndex
                              ? "bg-green-100 dark:bg-green-900/20"
                              : choiceIdx === answers[idx]
                              ? "bg-red-100 dark:bg-red-900/20"
                              : "bg-muted"
                          }`}
                        >
                          {choice}
                          {choiceIdx === question.correctIndex && (
                            <span className="ml-2 text-sm text-muted-foreground">
                              (Correct Answer)
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                    {question.explanation && (
                      <p className="mt-2 text-sm text-muted-foreground">
                        {question.explanation}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-8 flex justify-center">
            <Button
              onClick={() => {
                setShowReview(false);
                setShowResults(true);
              }}
              size="lg"
            >
              Continue to Save Score
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted p-6">
      <div className="max-w-2xl mx-auto">
        {!showResults ? (
          <>
            <div className="mb-8">
              <h1 className="text-2xl font-bold text-center mb-2">{quiz.topic}</h1>
              <div className="flex justify-between items-center mb-4">
                <span>Question {currentQuestion + 1}/10</span>
                <span className="text-primary font-bold">{timeLeft}s</span>
              </div>
              <Progress value={(currentQuestion / 10) * 100} />
            </div>

            <motion.div
              key={currentQuestion}
              initial={{ x: 20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              className="space-y-6"
            >
              <div className="bg-card p-6 rounded-lg shadow">
                <h2 className="text-xl mb-4">
                  {quiz.questions[currentQuestion].text}
                </h2>

                <div className="grid gap-3">
                  {quiz.questions[currentQuestion].choices.map((choice, idx) => (
                    <Button
                      key={idx}
                      variant="outline"
                      className="text-left h-auto py-3"
                      onClick={() => handleAnswer(idx)}
                    >
                      {choice}
                    </Button>
                  ))}
                </div>
              </div>
            </motion.div>
          </>
        ) : (
          <Dialog open={true}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Quiz Complete!</DialogTitle>
                <DialogDescription>
                  You scored {calculateScore(quiz.questions, answers)} out of 10
                </DialogDescription>
              </DialogHeader>

              <div className="py-4">
                <label className="text-sm font-medium">
                  Enter your name to save your score:
                </label>
                <Input
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  placeholder="Your name"
                  className="mt-2"
                />
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={() => navigate("/")}>
                  Skip
                </Button>
                <Button
                  onClick={handleSubmitScore}
                  disabled={!playerName.trim() || isSubmitting}
                >
                  Save Score
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </div>
    </div>
  );
}