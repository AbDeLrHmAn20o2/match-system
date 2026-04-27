import { NextRequest, NextResponse } from "next/server";
import { OpenAI } from "openai";

function getOpenAIClient(): OpenAI | null {
  if (!process.env.OPENAI_API_KEY) {
    return null;
  }
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
}

export async function POST(request: NextRequest) {
  const payload = await request.json();
  const {
    player1Name,
    player1Answers,
    player2Name,
    player2Answers,
    questions,
  } = payload;

  try {
    const formattedAnswers = questions
      .map(
        (q: any) =>
          `Q: ${q.question}\n${player1Name}: ${player1Answers[q.id] || "Skipped"}\n${player2Name}: ${player2Answers[q.id] || "Skipped"}`,
      )
      .join("\n\n");

    const prompt = `You are a social compatibility analyzer. Analyze the compatibility between these two people based on their answers:

${formattedAnswers}

Provide your analysis in this exact JSON format (no markdown, just raw JSON):
{
  "compatibilityScore": <0-100 number>,
  "reason": "<2-3 sentence explanation of why they're compatible, including semantic similarity like Batman/Spider-Man as superhero overlap>",
  "icebreaker": "<a fun conversation starter for these two people>",
  "label": "<one of: 'Twin Energy', 'Strong Match', 'Good Vibes', 'Different Energy'>"
}`;

    const client = getOpenAIClient();
    if (!client) throw new Error("Missing OPENAI_API_KEY");

    const response = await client.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content:
            "You are a social compatibility analyzer. Detect conceptual similarity (genre, themes, taste clusters) not only exact matching. Return strict JSON only.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      temperature: 0.7,
      max_tokens: 300,
    });

    const content = response.choices[0]?.message?.content || "{}";
    const parsed = JSON.parse(content);

    return NextResponse.json({
      score: Math.min(100, Math.max(0, parsed.compatibilityScore || 50)),
      reason: parsed.reason || "Great match!",
      icebreaker: parsed.icebreaker || "What was your favorite answer?",
      label: parsed.label || "Good Vibes",
    });
  } catch (error) {
    console.error("Error analyzing compatibility:", error);

    // Fallback: lightweight semantic heuristic using token overlap
    const tokenize = (input: string) =>
      input
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ")
        .split(/\s+/)
        .filter((t) => t.length > 2);

    const categoryHints: Record<string, string[]> = {
      superhero: ["batman", "spider", "marvel", "dc", "hero", "avengers"],
      sciFi: ["sci", "space", "future", "alien", "robot", "cyber"],
      sports: ["football", "soccer", "nba", "tennis", "gym", "sport"],
      music: ["music", "song", "band", "pop", "rock", "rap"],
      travel: ["travel", "trip", "beach", "mountain", "adventure"],
    };

    const answers1 = Object.values(player1Answers).filter(Boolean).join(" ");
    const answers2 = Object.values(player2Answers).filter(Boolean).join(" ");
    const tokens1 = new Set(tokenize(answers1));
    const tokens2 = new Set(tokenize(answers2));

    let overlap = 0;
    tokens1.forEach((t) => {
      if (tokens2.has(t)) overlap += 1;
    });

    let categoryScore = 0;
    Object.values(categoryHints).forEach((hints) => {
      const has1 = hints.some((h) => tokens1.has(h));
      const has2 = hints.some((h) => tokens2.has(h));
      if (has1 && has2) categoryScore += 1;
    });

    const score = Math.min(
      95,
      Math.max(40, 45 + overlap * 6 + categoryScore * 12),
    );

    const matchCount = Object.keys(player1Answers).filter(
      (key) => player1Answers[key] === player2Answers[key],
    ).length;

    return NextResponse.json({
      score,
      reason:
        matchCount > 0
          ? "You share overlap in both direct answers and overall interests, suggesting a naturally compatible vibe."
          : "Even with different wording, your answers point to similar themes and lifestyle preferences.",
      icebreaker:
        "What is one movie, song, or topic you both unexpectedly connect on?",
      label:
        score > 80
          ? "Twin Energy"
          : score > 65
            ? "Strong Match"
            : score > 50
              ? "Good Vibes"
              : "Different Energy",
    });
  }
}
