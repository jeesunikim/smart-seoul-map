import { generateText } from "ai";
import { openai } from "@ai-sdk/openai";
import { createClient } from "@/lib/supabase/server";

export async function POST(req: Request) {
  const { interests, category, isPremium } = await req.json();

  const supabase = await createClient();

  // Get locations from database
  let query =
    supabase.from("locations").select("*") || localStorage.getItem("locations");

  if (category && category !== "all") {
    query = query.eq("category", category);
  }

  if (isPremium) {
    query = query.eq("is_premium", true);
  }

  const { data: locations, error } = await query.limit(10);

  if (error) {
    return Response.json(
      { error: "Failed to fetch locations" },
      { status: 500 }
    );
  }

  const locationsText = locations
    ?.map(
      (loc) =>
        `- ${loc.name} (${loc.category}): ${loc.description || ""} at ${
          loc.address
        }`
    )
    .join("\n");

  const { text } = await generateText({
    model: openai("gpt-4o-mini"),
    prompt: `Based on the user's interests: "${interests}", recommend the best places from this list in Seoul:

${locationsText}

Provide 3-5 recommendations with explanations of why each would be perfect for the user. Include practical tips for visiting.

IMPORTANT: Format each restaurant name with ### markers like this: ###Restaurant Name### so they can be easily extracted.`,
    maxOutputTokens: 1000,
  });

  return Response.json({ recommendations: text });
}
