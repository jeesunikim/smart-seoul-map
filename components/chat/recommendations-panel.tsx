"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Loader2, Zap } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

export function RecommendationsPanel() {
  const [interests, setInterests] = useState("")
  const [recommendations, setRecommendations] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const { toast } = useToast()

  const handleGetRecommendations = async () => {
    if (!interests.trim()) {
      toast({
        title: "Please enter your interests",
        description: "Tell us what you're interested in to get recommendations",
      })
      return
    }

    setIsLoading(true)
    try {
      const response = await fetch("/api/recommendations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          interests,
          isPremium: false,
        }),
      })

      const data = await response.json()
      setRecommendations(data.recommendations || "")
    } catch (error) {
      console.error("Error getting recommendations:", error)
      toast({
        title: "Error",
        description: "Failed to get recommendations",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="border-b border-border">
        <CardTitle className="flex items-center gap-2">
          <Zap className="w-5 h-5 text-yellow-500" />
          Get Recommendations
        </CardTitle>
      </CardHeader>

      <CardContent className="flex-1 flex flex-col gap-4 p-4">
        <div className="space-y-2">
          <label className="text-sm font-medium">What are you interested in?</label>
          <Input
            placeholder="e.g., street food, traditional temples, nightlife..."
            value={interests}
            onChange={(e) => setInterests(e.target.value)}
            disabled={isLoading}
            className="text-sm"
          />
        </div>

        <Button onClick={handleGetRecommendations} disabled={isLoading || !interests.trim()} className="w-full">
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Getting recommendations...
            </>
          ) : (
            <>
              <Zap className="w-4 h-4 mr-2" />
              Get AI Recommendations
            </>
          )}
        </Button>

        {recommendations && (
          <div className="bg-muted rounded-lg p-4 text-sm max-h-48 overflow-y-auto">
            <p className="whitespace-pre-wrap">{recommendations}</p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
