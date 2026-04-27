import {
  collection,
  doc,
  setDoc,
  getDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  getDocs,
  onSnapshot,
  Unsubscribe,
  serverTimestamp,
  writeBatch,
  runTransaction,
  arrayUnion,
  arrayRemove,
} from "firebase/firestore";
import { db } from "./firebase";
import {
  Room,
  User,
  Question,
  Answer,
  MatchResult,
  PlayerStats,
} from "./types";
import { generateRoomId, generateRoomCode } from "./utils";

// Fallback to mock implementation
import * as mockFirestore from "./firestore-mock";

let useMock = false;
const MAX_ROOM_PLAYERS = 30;

// Room Operations
export async function createRoom(
  hostId: string,
  questions: Question[],
): Promise<{ roomId: string; roomCode: string }> {
  try {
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

    await setDoc(doc(db, "rooms", roomId), room);
    return { roomId, roomCode };
  } catch (error) {
    console.warn("Firebase error, using mock:", error);
    useMock = true;
    return mockFirestore.createRoom(hostId, questions);
  }
}

export async function getRoom(roomId: string): Promise<Room | null> {
  try {
    if (useMock) return mockFirestore.getRoom(roomId);
    const docSnap = await getDoc(doc(db, "rooms", roomId));
    return docSnap.exists() ? (docSnap.data() as Room) : null;
  } catch (error) {
    useMock = true;
    return mockFirestore.getRoom(roomId);
  }
}

export async function updateRoomStatus(
  roomId: string,
  status: "waiting" | "playing" | "results" | "closed",
): Promise<void> {
  try {
    if (useMock) return mockFirestore.updateRoomStatus(roomId, status);
    await updateDoc(doc(db, "rooms", roomId), { status });
  } catch (error) {
    useMock = true;
    return mockFirestore.updateRoomStatus(roomId, status);
  }
}

export async function startGame(roomId: string): Promise<void> {
  try {
    if (useMock) return mockFirestore.startGame(roomId);
    await updateDoc(doc(db, "rooms", roomId), {
      status: "playing",
      currentQuestionIndex: 0,
      questionStartedAt: Date.now(),
      currentQuestionAnsweredBy: [],
    });
  } catch (error) {
    useMock = true;
    return mockFirestore.startGame(roomId);
  }
}

export async function nextQuestion(
  roomId: string,
  expectedQuestionIndex?: number,
): Promise<void> {
  try {
    if (useMock) return mockFirestore.nextQuestion(roomId);
    await runTransaction(db, async (tx) => {
      const roomRef = doc(db, "rooms", roomId);
      const roomSnap = await tx.get(roomRef);
      if (!roomSnap.exists()) return;

      const room = roomSnap.data() as Room;
      if (room.status !== "playing") return;
      if (
        typeof expectedQuestionIndex === "number" &&
        room.currentQuestionIndex !== expectedQuestionIndex
      ) {
        return;
      }

      const nextIndex = room.currentQuestionIndex + 1;
      if (nextIndex < room.questions.length) {
        tx.update(roomRef, {
          currentQuestionIndex: nextIndex,
          questionStartedAt: Date.now(),
          currentQuestionAnsweredBy: [],
        });
      } else {
        tx.update(roomRef, {
          status: "results",
          questionStartedAt: null,
          currentQuestionAnsweredBy: [],
        });
      }
    });
  } catch (error) {
    useMock = true;
    return mockFirestore.nextQuestion(roomId);
  }
}

export function subscribeToRoom(
  roomId: string,
  callback: (room: Room) => void,
): Unsubscribe {
  if (useMock) return mockFirestore.subscribeToRoom(roomId, callback);

  try {
    return onSnapshot(doc(db, "rooms", roomId), (docSnap) => {
      if (docSnap.exists()) {
        callback(docSnap.data() as Room);
      }
    });
  } catch (error) {
    useMock = true;
    return mockFirestore.subscribeToRoom(roomId, callback);
  }
}

// Player Operations
export async function addPlayer(
  roomId: string,
  userId: string,
  name: string,
  avatar: string,
): Promise<User> {
  try {
    if (useMock) return mockFirestore.addPlayer(roomId, userId, name, avatar);
    const user: User = {
      id: userId,
      name,
      avatar,
      roomId,
      joinedAt: Date.now(),
      answers: {},
    };

    await runTransaction(db, async (tx) => {
      const roomRef = doc(db, "rooms", roomId);
      const userRef = doc(db, "users", userId);

      const roomSnap = await tx.get(roomRef);
      if (!roomSnap.exists()) {
        throw new Error("Room not found.");
      }

      const roomData = roomSnap.data() as Room;
      const playerIds = roomData.players || [];
      const alreadyJoined = playerIds.includes(userId);

      if (!alreadyJoined && playerIds.length >= MAX_ROOM_PLAYERS) {
        throw new Error("Room is full. Maximum is 30 participants.");
      }

      tx.set(userRef, user);
      tx.update(roomRef, { players: arrayUnion(userId) });
    });

    return user;
  } catch (error) {
    if (
      error instanceof Error &&
      /maximum is 30 participants|Room not found/i.test(error.message)
    ) {
      throw error;
    }
    useMock = true;
    return mockFirestore.addPlayer(roomId, userId, name, avatar);
  }
}

export async function getPlayer(userId: string): Promise<User | null> {
  try {
    if (useMock) return mockFirestore.getPlayer(userId);
    const docSnap = await getDoc(doc(db, "users", userId));
    return docSnap.exists() ? (docSnap.data() as User) : null;
  } catch (error) {
    useMock = true;
    return mockFirestore.getPlayer(userId);
  }
}

export function subscribeToPlayer(
  userId: string,
  callback: (user: User) => void,
): Unsubscribe {
  if (useMock) return mockFirestore.subscribeToPlayer(userId, callback);

  try {
    return onSnapshot(doc(db, "users", userId), (docSnap) => {
      if (docSnap.exists()) {
        callback(docSnap.data() as User);
      }
    });
  } catch (error) {
    useMock = true;
    return mockFirestore.subscribeToPlayer(userId, callback);
  }
}

// Answer Operations
export async function submitAnswer(
  userId: string,
  questionId: string,
  answer: string,
): Promise<void> {
  try {
    if (useMock) return mockFirestore.submitAnswer(userId, questionId, answer);
    await runTransaction(db, async (tx) => {
      const userRef = doc(db, "users", userId);
      const userSnap = await tx.get(userRef);
      if (!userSnap.exists()) return;

      const user = userSnap.data() as User;
      const roomRef = doc(db, "rooms", user.roomId);
      const roomSnap = await tx.get(roomRef);

      tx.update(userRef, {
        [`answers.${questionId}`]: answer,
      });

      if (!roomSnap.exists()) return;
      const room = roomSnap.data() as Room;
      const currentQuestion = room.questions[room.currentQuestionIndex];
      if (room.status === "playing" && currentQuestion?.id === questionId) {
        tx.update(roomRef, {
          currentQuestionAnsweredBy: arrayUnion(userId),
        });
      }
    });

    // Save answer record
    const answerId = `${userId}-${questionId}`;
    const answerRecord: Answer = {
      userId,
      questionId,
      answer,
      timestamp: Date.now(),
    };

    await setDoc(doc(db, "answers", answerId), answerRecord);
  } catch (error) {
    useMock = true;
    return mockFirestore.submitAnswer(userId, questionId, answer);
  }
}

export async function getRoomPlayers(roomId: string): Promise<User[]> {
  try {
    if (useMock) return mockFirestore.getRoomPlayers(roomId);
    const q = query(collection(db, "users"), where("roomId", "==", roomId));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map((doc) => doc.data() as User);
  } catch (error) {
    useMock = true;
    return mockFirestore.getRoomPlayers(roomId);
  }
}

export function subscribeToRoomPlayers(
  roomId: string,
  callback: (players: User[]) => void,
): Unsubscribe {
  if (useMock) return mockFirestore.subscribeToRoomPlayers(roomId, callback);

  try {
    const q = query(collection(db, "users"), where("roomId", "==", roomId));
    return onSnapshot(q, (querySnapshot) => {
      const players = querySnapshot.docs.map((doc) => doc.data() as User);
      callback(players);
    });
  } catch (error) {
    useMock = true;
    return mockFirestore.subscribeToRoomPlayers(roomId, callback);
  }
}

export async function getPlatformSnapshot(): Promise<{
  liveParticipants: number;
  liveRooms: number;
  completedSessions: number;
}> {
  try {
    if (useMock) return mockFirestore.getPlatformSnapshot();

    const [usersSnap, roomsSnap] = await Promise.all([
      getDocs(collection(db, "users")),
      getDocs(collection(db, "rooms")),
    ]);

    const rooms = roomsSnap.docs.map((d) => d.data() as Room);
    return {
      liveParticipants: usersSnap.size,
      liveRooms: rooms.filter(
        (r) => r.status === "waiting" || r.status === "playing",
      ).length,
      completedSessions: rooms.filter(
        (r) => r.status === "results" || r.status === "closed",
      ).length,
    };
  } catch (error) {
    useMock = true;
    return mockFirestore.getPlatformSnapshot();
  }
}

// Results Operations
export async function saveMatchResults(
  roomId: string,
  results: Record<string, MatchResult[]>,
): Promise<void> {
  try {
    if (useMock) return mockFirestore.saveMatchResults(roomId, results);

    const batch = writeBatch(db);

    Object.entries(results).forEach(([userId, matches]) => {
      const resultsRef = doc(db, "rooms", roomId, "results", userId);
      batch.set(resultsRef, { matches, timestamp: serverTimestamp() });
    });

    await batch.commit();
  } catch (error) {
    useMock = true;
    return mockFirestore.saveMatchResults(roomId, results);
  }
}

export async function getMatchResults(
  roomId: string,
  userId: string,
): Promise<MatchResult[] | null> {
  try {
    if (useMock) return mockFirestore.getMatchResults(roomId, userId);
    const docSnap = await getDoc(doc(db, "rooms", roomId, "results", userId));
    return docSnap.exists() ? docSnap.data().matches : null;
  } catch (error) {
    useMock = true;
    return mockFirestore.getMatchResults(roomId, userId);
  }
}

export async function clearRoomSessionData(roomId: string): Promise<void> {
  try {
    if (useMock) return mockFirestore.clearRoomSessionData(roomId);

    const room = await getRoom(roomId);
    if (!room) return;

    const playersSnap = await getDocs(
      query(collection(db, "users"), where("roomId", "==", roomId)),
    );
    const resultsSnap = await getDocs(
      collection(db, "rooms", roomId, "results"),
    );

    const batch = writeBatch(db);

    playersSnap.docs.forEach((docSnap) => {
      batch.delete(doc(db, "users", docSnap.id));
    });

    resultsSnap.docs.forEach((docSnap) => {
      batch.delete(doc(db, "rooms", roomId, "results", docSnap.id));
    });

    batch.update(doc(db, "rooms", roomId), {
      status: "closed",
      players: [],
      questionStartedAt: null,
      currentQuestionAnsweredBy: [],
    });

    await batch.commit();
  } catch (error) {
    useMock = true;
    return mockFirestore.clearRoomSessionData(roomId);
  }
}

export function subscribeToMatchResults(
  roomId: string,
  userId: string,
  callback: (results: MatchResult[]) => void,
): Unsubscribe {
  return onSnapshot(doc(db, "rooms", roomId, "results", userId), (docSnap) => {
    if (docSnap.exists()) {
      callback(docSnap.data().matches);
    }
  });
}

// Cleanup
export async function closeRoom(roomId: string): Promise<void> {
  await clearRoomSessionData(roomId);
}
