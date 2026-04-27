import { NextRequest, NextResponse } from "next/server";
import { OpenAI } from "openai";

function getOpenAIClient(): OpenAI | null {
  if (!process.env.OPENAI_API_KEY) {
    return null;
  }
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
}

export async function POST(request: NextRequest) {
  try {
    const { roomSize, matchedPairs, commonAnswers } = await request.json();

    const topAnswer = commonAnswers[0];
    const prompt = `Generate a SHORT, FUNNY one-liner meme comment about a room of ${roomSize} people taking a compatibility quiz. 
There were ${matchedPairs} great matches found.
The most popular answer was "${topAnswer?.answer || "random"}" chosen by ${topAnswer?.count || 0} people.
Keep it under 20 words, make it humorous and relatable. Return only the joke, nothing else.`;

    const client = getOpenAIClient();
    if (!client) throw new Error("Missing OPENAI_API_KEY");

    const response = await client.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "user",
          content: prompt,
        },
      ],
      temperature: 0.9,
      max_tokens: 50,
    });

    return NextResponse.json({
      meme:
        response.choices[0]?.message?.content ||
        "🎉 Friendship factory activated! 🎉",
    });
  } catch (error) {
    console.error("Error generating meme:", error);
    return NextResponse.json(
      { meme: "🎉 Great connections made! 🎉" },
      { status: 200 }, // Return 200 even on error to use fallback
    );
  }
}
