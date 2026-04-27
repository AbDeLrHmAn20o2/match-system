import { v4 as uuidv4 } from "uuid";

export function generateRoomId(): string {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

export function generateRoomCode(): string {
  return uuidv4();
}

export function getRoomQRUrl(roomId: string): string {
  return `${typeof window !== "undefined" ? window.location.origin : ""}/join/${roomId}`;
}

export function generateAvatarColor(name: string): string {
  const colors = [
    "bg-red-500",
    "bg-blue-500",
    "bg-green-500",
    "bg-yellow-500",
    "bg-purple-500",
    "bg-pink-500",
    "bg-indigo-500",
    "bg-cyan-500",
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
}

export function getInitials(name: string): string {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export function calculateSimilarityScore(
  answers1: Record<string, string | null>,
  answers2: Record<string, string | null>,
): number {
  const keys = Object.keys(answers1);
  if (keys.length === 0) return 0;

  let matches = 0;
  keys.forEach((key) => {
    if (answers1[key] && answers2[key] && answers1[key] === answers2[key]) {
      matches++;
    }
  });

  return Math.round((matches / keys.length) * 100);
}

export function isAvatarUrl(value: string): boolean {
  return value.startsWith("http://") || value.startsWith("https://");
}

export const avatarOptions = [
  "https://api.dicebear.com/9.x/personas/svg?seed=Astra",
  "https://api.dicebear.com/9.x/personas/svg?seed=Nova",
  "https://api.dicebear.com/9.x/personas/svg?seed=Iris",
  "https://api.dicebear.com/9.x/personas/svg?seed=Lyra",
  "https://api.dicebear.com/9.x/personas/svg?seed=Zayn",
  "https://api.dicebear.com/9.x/personas/svg?seed=Kai",
  "https://api.dicebear.com/9.x/personas/svg?seed=Mila",
  "https://api.dicebear.com/9.x/personas/svg?seed=Omar",
  "https://api.dicebear.com/9.x/personas/svg?seed=Ravi",
  "https://api.dicebear.com/9.x/personas/svg?seed=Noor",
  "https://api.dicebear.com/9.x/personas/svg?seed=Eden",
  "https://api.dicebear.com/9.x/personas/svg?seed=Juno",
  "https://api.dicebear.com/9.x/personas/svg?seed=Aria",
  "https://api.dicebear.com/9.x/personas/svg?seed=Theo",
  "https://api.dicebear.com/9.x/personas/svg?seed=Rami",
  "https://api.dicebear.com/9.x/personas/svg?seed=Sora",
  "https://api.dicebear.com/9.x/personas/svg?seed=Lea",
  "https://api.dicebear.com/9.x/personas/svg?seed=Finn",
  "https://api.dicebear.com/9.x/personas/svg?seed=Hadi",
  "https://api.dicebear.com/9.x/personas/svg?seed=Lina",
  "https://api.dicebear.com/9.x/personas/svg?seed=Rin",
  "https://api.dicebear.com/9.x/personas/svg?seed=Yara",
  "https://api.dicebear.com/9.x/personas/svg?seed=Adam",
  "https://api.dicebear.com/9.x/personas/svg?seed=Sami",
];
