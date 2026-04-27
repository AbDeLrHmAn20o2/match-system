// Mock Firestore implementation for local development
import {
  Room,
  User,
  Question,
  Answer,
  MatchResult,
  PlayerStats,
} from "./types";
import { generateRoomId, generateRoomCode } from "./utils";

const mockDatabase = {
  rooms: new Map<string, Room>(),
  users: new Map<string, User>(),
  answers: new Map<string, Answer>(),
  results: new Map<string, MatchResult[]>(),
};

const listeners = {
  rooms: new Map<string, ((room: Room) => void)[]>(),
  users: new Map<string, ((user: User) => void)[]>(),
  roomPlayers: new Map<string, ((players: User[]) => void)[]>(),
};

const MAX_ROOM_PLAYERS = 30;

// Room Operations
export async function createRoom(
  hostId: string,
  questions: Question[],
): Promise<{ roomId: string; roomCode: string }> {
  const roomId = generateRoomId();
  const roomCode = generateRoomCode();

  const room: Room = {
    id: roomId,
    hostId,
    code: roomCode,
    createdAt: Date.now(),
    status: "waiting",
    currentQuestionIndex: 0,
    questionStartedAt: null,
    questionTimeLimitSec: 12,
    currentQuestionAnsweredBy: [],
    questions,
    players: [],
  };

  mockDatabase.rooms.set(roomId, room);
  notifyRoomListeners(roomId, room);
  return { roomId, roomCode };
}

export async function getRoom(roomId: string): Promise<Room | null> {
  return mockDatabase.rooms.get(roomId) || null;
}

export async function updateRoomStatus(
  roomId: string,
  status: "waiting" | "playing" | "results" | "closed",
): Promise<void> {
  const room = mockDatabase.rooms.get(roomId);
  if (room) {
    room.status = status;
    mockDatabase.rooms.set(roomId, room);
    notifyRoomListeners(roomId, room);
  }
}

export async function startGame(roomId: string): Promise<void> {
  const room = mockDatabase.rooms.get(roomId);
  if (room) {
    room.status = "playing";
    room.currentQuestionIndex = 0;
    room.questionStartedAt = Date.now();
    room.currentQuestionAnsweredBy = [];
    mockDatabase.rooms.set(roomId, room);
    notifyRoomListeners(roomId, room);
  }
}

export async function nextQuestion(roomId: string): Promise<void> {
  const room = mockDatabase.rooms.get(roomId);
  if (!room) return;

  const nextIndex = room.currentQuestionIndex + 1;
  if (nextIndex < room.questions.length) {
    room.currentQuestionIndex = nextIndex;
    room.questionStartedAt = Date.now();
    room.currentQuestionAnsweredBy = [];
  } else {
    room.status = "results";
    room.questionStartedAt = null;
    room.currentQuestionAnsweredBy = [];
  }
  mockDatabase.rooms.set(roomId, room);
  notifyRoomListeners(roomId, room);
}

export function subscribeToRoom(
  roomId: string,
  callback: (room: Room) => void,
): () => void {
  const room = mockDatabase.rooms.get(roomId);
  if (room) {
    callback(room);
  }

  if (!listeners.rooms.has(roomId)) {
    listeners.rooms.set(roomId, []);
  }
  listeners.rooms.get(roomId)!.push(callback);

  return () => {
    const cbs = listeners.rooms.get(roomId);
    if (cbs) {
      const index = cbs.indexOf(callback);
      if (index > -1) cbs.splice(index, 1);
    }
  };
}

function notifyRoomListeners(roomId: string, room: Room) {
  const cbs = listeners.rooms.get(roomId);
  if (cbs) {
    cbs.forEach((cb) => cb(room));
  }
}

// Player Operations
export async function addPlayer(
  roomId: string,
  userId: string,
  name: string,
  avatar: string,
): Promise<User> {
  const room = mockDatabase.rooms.get(roomId);
  if (!room) {
    throw new Error("Room not found.");
  }

  if (
    !room.players.includes(userId) &&
    room.players.length >= MAX_ROOM_PLAYERS
  ) {
    throw new Error("Room is full. Maximum is 30 participants.");
  }

  const user: User = {
    id: userId,
    name,
    avatar,
    roomId,
    joinedAt: Date.now(),
    answers: {},
  };

  mockDatabase.users.set(userId, user);

  if (room && !room.players.includes(userId)) {
    room.players.push(userId);
    mockDatabase.rooms.set(roomId, room);
    notifyRoomListeners(roomId, room);
    notifyRoomPlayersListeners(roomId);
  }

  return user;
}

export async function getPlayer(userId: string): Promise<User | null> {
  return mockDatabase.users.get(userId) || null;
}

export function subscribeToPlayer(
  userId: string,
  callback: (user: User) => void,
): () => void {
  const user = mockDatabase.users.get(userId);
  if (user) {
    callback(user);
  }

  if (!listeners.users.has(userId)) {
    listeners.users.set(userId, []);
  }
  listeners.users.get(userId)!.push(callback);

  return () => {
    const cbs = listeners.users.get(userId);
    if (cbs) {
      const index = cbs.indexOf(callback);
      if (index > -1) cbs.splice(index, 1);
    }
  };
}

// Answer Operations
export async function submitAnswer(
  userId: string,
  questionId: string,
  answer: string,
): Promise<void> {
  const user = mockDatabase.users.get(userId);
  if (!user) return;

  user.answers[questionId] = answer;
  mockDatabase.users.set(userId, user);

  const room = mockDatabase.rooms.get(user.roomId);
  if (room) {
    const currentQuestion = room.questions[room.currentQuestionIndex];
    if (room.status === "playing" && currentQuestion?.id === questionId) {
      const answered = new Set(room.currentQuestionAnsweredBy || []);
      answered.add(userId);
      room.currentQuestionAnsweredBy = [...answered];
      mockDatabase.rooms.set(room.id, room);
      notifyRoomListeners(room.id, room);
    }
  }

  if (listeners.users.has(userId)) {
    listeners.users.get(userId)!.forEach((cb) => cb(user));
  }

  const answerId = `${userId}-${questionId}`;
  const answerRecord: Answer = {
    userId,
    questionId,
    answer,
    timestamp: Date.now(),
  };

  mockDatabase.answers.set(answerId, answerRecord);
}

export async function getRoomPlayers(roomId: string): Promise<User[]> {
  return Array.from(mockDatabase.users.values()).filter(
    (user) => user.roomId === roomId,
  );
}

export function subscribeToRoomPlayers(
  roomId: string,
  callback: (players: User[]) => void,
): () => void {
  const players = Array.from(mockDatabase.users.values()).filter(
    (user) => user.roomId === roomId,
  );
  callback(players);

  if (!listeners.roomPlayers.has(roomId)) {
    listeners.roomPlayers.set(roomId, []);
  }
  listeners.roomPlayers.get(roomId)!.push(callback);

  return () => {
    const cbs = listeners.roomPlayers.get(roomId);
    if (cbs) {
      const index = cbs.indexOf(callback);
      if (index > -1) cbs.splice(index, 1);
    }
  };
}

function notifyRoomPlayersListeners(roomId: string) {
  const cbs = listeners.roomPlayers.get(roomId);
  if (cbs) {
    const players = Array.from(mockDatabase.users.values()).filter(
      (user) => user.roomId === roomId,
    );
    cbs.forEach((cb) => cb(players));
  }
}

function resultsKey(roomId: string, userId: string): string {
  return `${roomId}__${userId}`;
}

export async function saveMatchResults(
  roomId: string,
  results: Record<string, MatchResult[]>,
): Promise<void> {
  Object.entries(results).forEach(([userId, matches]) => {
    mockDatabase.results.set(resultsKey(roomId, userId), matches);
  });
}

export async function getMatchResults(
  roomId: string,
  userId: string,
): Promise<MatchResult[] | null> {
  return mockDatabase.results.get(resultsKey(roomId, userId)) || null;
}

export async function getPlatformSnapshot(): Promise<{
  liveParticipants: number;
  liveRooms: number;
  completedSessions: number;
}> {
  const rooms = Array.from(mockDatabase.rooms.values());
  return {
    liveParticipants: mockDatabase.users.size,
    liveRooms: rooms.filter(
      (r) => r.status === "waiting" || r.status === "playing",
    ).length,
    completedSessions: rooms.filter(
      (r) => r.status === "results" || r.status === "closed",
    ).length,
  };
}

export async function clearRoomSessionData(roomId: string): Promise<void> {
  const room = mockDatabase.rooms.get(roomId);
  if (room) {
    room.status = "closed";
    room.players = [];
    room.questionStartedAt = null;
    room.currentQuestionAnsweredBy = [];
    mockDatabase.rooms.set(roomId, room);
  }

  Array.from(mockDatabase.users.values()).forEach((user) => {
    if (user.roomId === roomId) {
      mockDatabase.users.delete(user.id);
    }
  });

  Array.from(mockDatabase.results.keys()).forEach((key) => {
    if (key.startsWith(`${roomId}__`)) {
      mockDatabase.results.delete(key);
    }
  });

  notifyRoomPlayersListeners(roomId);
}
