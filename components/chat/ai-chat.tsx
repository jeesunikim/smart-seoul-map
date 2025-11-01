"use client";

import { useState, useRef, useEffect } from "react";
import { useChat } from "@ai-sdk/react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Send,
  Loader2,
  Lightbulb,
  Globe,
  Sparkles,
  MessageCircle,
} from "lucide-react";

interface AIChatProps {
  userId?: string;
}

export function AIChat({ userId }: AIChatProps) {
  const [input, setInput] = useState("");
  const { messages, sendMessage, status } = useChat();
  const isLoading = status === "streaming" || status === "submitted";
  const scrollRef = useRef<HTMLDivElement>(null);
  const [showQuickActions, setShowQuickActions] = useState(true);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  const quickActions = [
    {
      icon: <Lightbulb className="w-4 h-4" />,
      label: "Recommend cafes",
      prompt: "Can you recommend the best cafes in Seoul for coffee lovers?",
    },
    {
      icon: <Sparkles className="w-4 h-4" />,
      label: "Must-see spots",
      prompt:
        "What are the top 5 must-see attractions in Seoul for first-time visitors?",
    },
    {
      icon: <Globe className="w-4 h-4" />,
      label: "Translate Korean",
      prompt: "How do I say 'Thank you' and 'Excuse me' in Korean?",
    },
    {
      icon: <MessageCircle className="w-4 h-4" />,
      label: "Food guide",
      prompt:
        "What are the best traditional Korean dishes and where can I find them in Seoul?",
    },
  ];

  const handleQuickAction = (prompt: string) => {
    sendMessage({
      role: "user",
      parts: [{ type: "text", text: prompt }],
    });
    setShowQuickActions(false);
  };

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="border-b border-border">
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-amber-500" />
          Seoul Explorer AI
        </CardTitle>
        <CardDescription>Ask me anything about Seoul</CardDescription>
      </CardHeader>

      <ScrollArea className="flex-1">
        <CardContent className="p-4 space-y-4">
          {messages.length === 0 && showQuickActions ? (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Quick actions to get started:
              </p>
              {quickActions.map((action, idx) => (
                <Button
                  key={idx}
                  variant="outline"
                  className="w-full justify-start text-left h-auto py-3 px-3 bg-transparent"
                  onClick={() => handleQuickAction(action.prompt)}
                >
                  <span className="mr-3 text-primary">{action.icon}</span>
                  <span className="text-sm font-medium">{action.label}</span>
                </Button>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((message, idx) => (
                <div
                  key={idx}
                  className={`flex gap-3 ${
                    message.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                      message.role === "user"
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-foreground"
                    }`}
                  >
                    <p className="text-sm whitespace-pre-wrap">
                      {message.parts
                        .filter((part) => part.type === "text")
                        .map((part) => (part as { text: string }).text)
                        .join("")}
                    </p>
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="flex gap-3 justify-start">
                  <div className="bg-muted text-foreground px-4 py-2 rounded-lg">
                    <div className="flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span className="text-sm">Thinking...</span>
                    </div>
                  </div>
                </div>
              )}
              <div ref={scrollRef} />
            </div>
          )}
        </CardContent>
      </ScrollArea>

      <div className="border-t border-border p-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (input.trim()) {
              sendMessage({
                role: "user",
                parts: [{ type: "text", text: input }],
              });
              setInput("");
            }
          }}
          className="flex gap-2"
        >
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about Seoul..."
            disabled={isLoading}
            className="text-sm"
          />
          <Button
            type="submit"
            size="icon"
            disabled={isLoading || !input.trim()}
            className="shrink-0"
          >
            <Send className="w-4 h-4" />
          </Button>
        </form>
      </div>
    </Card>
  );
}
