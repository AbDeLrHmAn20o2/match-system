import { Question } from "./types";

type CompatibilityResult = {
  score: number;
  reason: string;
  icebreaker: string;
  label: string;
};

export async function analyzeCompatibility(
  player1Name: string,
  player1Answers: Record<string, string | null>,
  player2Name: string,
  player2Answers: Record<string, string | null>,
  questions: { id: string; question: string }[],
): Promise<CompatibilityResult> {
  try {
    const response = await fetch("/api/analyze-compatibility", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        player1Name,
        player1Answers,
        player2Name,
        player2Answers,
        questions,
      }),
    });

    if (!response.ok) {
      throw new Error("Failed to analyze compatibility");
    }

    return (await response.json()) as CompatibilityResult;
  } catch {
    return {
      score: 50,
      reason:
        "You share a surprisingly compatible vibe and conversational energy.",
      icebreaker:
        "If you could plan a perfect weekend together, what would it look like?",
      label: "Good Vibes",
    };
  }
}

export async function generateMeme(
  roomSize: number,
  matchedPairs: number,
  commonAnswers: { answer: string; count: number }[],
): Promise<string> {
  try {
    const response = await fetch("/api/generate-meme", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roomSize, matchedPairs, commonAnswers }),
    });

    if (!response.ok) {
      throw new Error("Failed to generate meme");
    }

    const data = (await response.json()) as { meme?: string };
    return data.meme || "Your room just generated premium social chemistry.";
  } catch {
    return "Your room just generated premium social chemistry.";
  }
}

export async function generateDynamicQuestions(): Promise<Question[]> {
  try {
    const response = await fetch("/api/generate-questions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    });

    if (!response.ok) {
      throw new Error("Failed to generate questions");
    }

    const data = (await response.json()) as { questions: Question[] };
    return data.questions;
  } catch {
    // Multiple fallback question pools for variety
    const fallbackPools: Question[][] = [
      [
        {
          id: "q1",
          question: "Which vibe fits your perfect weekend?",
          type: "multiple-choice",
          options: [
            "Exploring a city",
            "Movie marathon",
            "Nature escape",
            "Creative project",
          ],
          order: 0,
        },
        {
          id: "q2",
          question: "What kind of stories do you love most?",
          type: "text",
          order: 1,
        },
        {
          id: "q3",
          question: "Pick your social energy style:",
          type: "multiple-choice",
          options: [
            "Small circle",
            "Big crowd",
            "One-on-one",
            "Depends on mood",
          ],
          order: 2,
        },
        {
          id: "q4",
          question: "What's the best compliment you could receive?",
          type: "text",
          order: 3,
        },
        {
          id: "q5",
          question: "What's your ideal way to unwind?",
          type: "multiple-choice",
          options: [
            "Creative activity",
            "Physical exercise",
            "Learning",
            "Relaxing",
          ],
          order: 4,
        },
        {
          id: "q6",
          question: "What topic can you talk about for hours?",
          type: "text",
          order: 5,
        },
      ],
      [
        {
          id: "q1",
          question: "Coffee or tea? And why?",
          type: "text",
          order: 0,
        },
        {
          id: "q2",
          question: "What makes you laugh most?",
          type: "multiple-choice",
          options: [
            "Witty humor",
            "Absurd comedy",
            "Observational jokes",
            "Dark humor",
          ],
          order: 1,
        },
        {
          id: "q3",
          question: "What's your go-to comfort activity?",
          type: "text",
          order: 2,
        },
        {
          id: "q4",
          question: "Are you more of a planner or spontaneous?",
          type: "multiple-choice",
          options: [
            "Total planner",
            "Spontaneous",
            "Mix of both",
            "Ask my calendar",
          ],
          order: 3,
        },
        {
          id: "q5",
          question: "What's your superpower in a group?",
          type: "text",
          order: 4,
        },
        {
          id: "q6",
          question: "What's the best conversation starter?",
          type: "multiple-choice",
          options: [
            "Deep questions",
            "Funny stories",
            "Current events",
            "Personal interests",
          ],
          order: 5,
        },
      ],
      [
        {
          id: "q1",
          question: "What would be your perfect evening?",
          type: "text",
          order: 0,
        },
        {
          id: "q2",
          question: "How do you prefer to celebrate wins?",
          type: "multiple-choice",
          options: [
            "Solo reflection",
            "With close friends",
            "Big celebration",
            "Quiet joy",
          ],
          order: 1,
        },
        {
          id: "q3",
          question: "What's your biggest guilty pleasure?",
          type: "text",
          order: 2,
        },
        {
          id: "q4",
          question: "Pick your adventure type:",
          type: "multiple-choice",
          options: [
            "Urban exploration",
            "Outdoor adventure",
            "Cultural immersion",
            "Culinary",
          ],
          order: 3,
        },
        {
          id: "q5",
          question: "Who inspires you the most?",
          type: "text",
          order: 4,
        },
        {
          id: "q6",
          question: "What's a skill you'd love to learn?",
          type: "multiple-choice",
          options: [
            "Creative skill",
            "Technical skill",
            "Physical skill",
            "Social skill",
          ],
          order: 5,
        },
      ],
    ];

    // Randomly select a fallback pool
    const selectedPool =
      fallbackPools[Math.floor(Math.random() * fallbackPools.length)];
    return selectedPool;
  }
}
