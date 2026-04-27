import { NextResponse } from "next/server";
import { OpenAI } from "openai";
import { Question } from "@/lib/types";

function getOpenAIClient(): OpenAI | null {
  if (!process.env.OPENAI_API_KEY) {
    return null;
  }
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
}

const fallbackQuestions: Question[] = [
  {
    id: "q1",
    question: "Which weekend vibe feels most like you?",
    type: "multiple-choice",
    options: [
      "Big city plans",
      "Home comfort",
      "Nature and calm",
      "Creative hangout",
    ],
    order: 0,
  },
  {
    id: "q2",
    question: "What kind of stories do you love the most?",
    type: "text",
    order: 1,
  },
  {
    id: "q3",
    question: "Pick your social style:",
    type: "multiple-choice",
    options: ["Small group", "Large group", "One-on-one", "Depends on mood"],
    order: 2,
  },
  {
    id: "q4",
    question: "What movie, show, or game are you obsessed with lately?",
    type: "text",
    order: 3,
  },
  {
    id: "q5",
    question: "What sounds like a perfect evening?",
    type: "multiple-choice",
    options: [
      "Board games",
      "Deep conversations",
      "Music and energy",
      "Trying new food",
    ],
    order: 4,
  },
  {
    id: "q6",
    question: "What topic can you talk about for hours?",
    type: "text",
    order: 5,
  },
];

export async function POST() {
  try {
    const prompt = `Generate 6 social-connection questions for a live matching game.
Rules:
- Mix: exactly 3 multiple-choice and 3 text questions
- Multiple-choice questions must each have 4 options
- Questions should help detect personality and interest compatibility
- Questions should be fresh and not generic
- Return strict JSON only in this shape:
{
  "questions": [
    {
      "id": "q1",
      "question": "...",
      "type": "multiple-choice" | "text",
      "options": ["...", "...", "...", "..."] // only for multiple-choice
    }
  ]
}`;

    const client = getOpenAIClient();
    if (!client) throw new Error("Missing OPENAI_API_KEY");

    const response = await client.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
      temperature: 1,
      max_tokens: 700,
    });

    const content = response.choices[0]?.message?.content || "{}";
    const parsed = JSON.parse(content) as {
      questions?: Array<Omit<Question, "order">>;
    };
    const questions = (parsed.questions || fallbackQuestions)
      .slice(0, 6)
      .map((q, idx) => ({
        id: q.id || `q${idx + 1}`,
        question: q.question,
        type: q.type,
        options:
          q.type === "multiple-choice" ? q.options?.slice(0, 4) : undefined,
        order: idx,
      }));

    if (!questions.length) {
      return NextResponse.json({ questions: fallbackQuestions });
    }

    return NextResponse.json({ questions });
  } catch {
    return NextResponse.json({ questions: fallbackQuestions });
  }
}
