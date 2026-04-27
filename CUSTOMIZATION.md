# 🎨 Customization Guide

This guide shows you how to customize Human Match Live for your needs.

## 🎮 Customize Questions

Edit `src/lib/questions.ts`:

```typescript
export const DEFAULT_QUESTIONS: Question[] = [
  {
    id: 'q1',
    question: 'Your Question Here?',
    type: 'multiple-choice', // or 'text'
    options: ['Option A 🎯', 'Option B 🌟'], // for multiple-choice
    order: 0,
  },
  // Add more questions...
];
```

## 🎨 Customize Colors & Theme

Edit `src/app/globals.css` and component classes:

```css
/* Global colors */
:root {
  --pink: rgb(236, 72, 153);
  --purple: rgb(147, 51, 234);
  --dark: rgb(17, 24, 39);
}
```

Or modify Tailwind classes in components:
```typescript
className="bg-gradient-to-r from-pink-500 to-purple-600"
// Change to your colors
className="bg-gradient-to-r from-blue-500 to-cyan-600"
```

## 👥 Customize Avatars

Edit `src/lib/utils.ts`:

```typescript
export const avatarOptions = [
  '😎', '🥳', '😊', '🤓', '😍', '🤔', '😂', '🎉',
  // Add more emojis
];
```

Or use images instead:

```typescript
export const avatarOptions = [
  '/avatars/avatar-1.png',
  '/avatars/avatar-2.png',
  // ...
];
```

Then in `src/app/join/page.tsx`:

```typescript
<img src={avatar} alt="avatar" className="w-12 h-12" />
// instead of:
// <div className="text-4xl">{avatar}</div>
```

## 🤖 Customize AI Matching

Edit `src/lib/ai-matching.ts`:

```typescript
// Change model
model: 'gpt-4', // or 'gpt-4-turbo' for better results

// Adjust prompt for different personalities
const prompt = `You are a ${your_custom_analyzer}...`;

// Change temperature for more/less creative responses
temperature: 0.9, // Higher = more creative (0-1)
```

## 🏠 Customize Home Page

Edit `src/app/page.tsx`:

- Change hero section text
- Modify feature cards
- Adjust colors and layout
- Update "How It Works" steps

## 📊 Add Custom Analytics

Create `src/lib/analytics.ts`:

```typescript
export async function trackEvent(event: string, data: any) {
  // Send to your analytics service
  console.log(`Event: ${event}`, data);
}
```

Then use in your components:
```typescript
trackEvent('game_started', { roomId, playerCount });
```

## 🔐 Add Authentication

Install Firebase Auth:
```bash
npm install firebase
```

Create `src/lib/auth.ts`:
```typescript
import { signInAnonymously } from 'firebase/auth';
import { auth } from './firebase';

export async function anonymousLogin() {
  const { user } = await signInAnonymously(auth);
  return user.uid;
}
```

## 💬 Add Messaging/Chat

Create new page `src/app/chat/[id]/page.tsx`:

```typescript
'use client';

import { useState, useEffect } from 'react';
import { db } from '@/lib/firebase';
import { collection, addDoc, query, where, onSnapshot } from 'firebase/firestore';

export default function ChatPage() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');

  useEffect(() => {
    // Subscribe to messages
    const q = query(collection(db, 'messages'), where('roomId', '==', roomId));
    onSnapshot(q, (snapshot) => {
      setMessages(snapshot.docs.map(doc => doc.data()));
    });
  }, []);

  const sendMessage = async () => {
    await addDoc(collection(db, 'messages'), {
      roomId,
      userId,
      text: input,
      timestamp: Date.now(),
    });
    setInput('');
  };

  return (
    // Chat UI...
  );
}
```

## 🎵 Add Sound Effects

Install howler:
```bash
npm install howler
```

Create `src/lib/sounds.ts`:
```typescript
import { Howl } from 'howler';

const questionSound = new Howl({
  src: ['/sounds/question.mp3'],
  volume: 0.5,
});

export function playQuestionSound() {
  questionSound.play();
}
```

## 📱 Add Push Notifications

```bash
npm install firebase-messaging
```

Create `src/lib/notifications.ts`:
```typescript
import { getMessaging, getToken } from 'firebase/messaging';

export async function enableNotifications() {
  const messaging = getMessaging();
  const token = await getToken(messaging);
  // Send token to backend
}
```

## 🌐 Multi-Language Support

Install i18next:
```bash
npm install i18next react-i18next
```

Create `public/locales/en.json`:
```json
{
  "welcome": "Welcome to Human Match Live",
  "joinGame": "Join Game",
  "createRoom": "Create Room"
}
```

## 🎯 Add Leaderboards

Create `src/lib/leaderboard.ts`:
```typescript
export async function updateLeaderboard(userId: string, score: number) {
  await setDoc(doc(db, 'leaderboard', userId), {
    score,
    timestamp: Date.now(),
  });
}

export async function getLeaderboard() {
  const q = query(
    collection(db, 'leaderboard'),
    orderBy('score', 'desc'),
    limit(10)
  );
  return getDocs(q);
}
```

## 🎊 Add Achievements/Badges

Create `src/lib/achievements.ts`:
```typescript
export const ACHIEVEMENTS = {
  FIRST_MATCH: 'first_match',
  PERFECT_MATCH: 'perfect_match',
  SOCIAL_BUTTERFLY: 'social_butterfly',
};

export async function unlockAchievement(userId: string, achievement: string) {
  await updateDoc(doc(db, 'users', userId), {
    [`achievements.${achievement}`]: true,
  });
}
```

## 🎨 Dark/Light Mode Toggle

Create `src/components/ThemeToggle.tsx`:
```typescript
'use client';

import { useEffect, useState } from 'react';

export function ThemeToggle() {
  const [isDark, setIsDark] = useState(true);

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDark]);

  return (
    <button onClick={() => setIsDark(!isDark)}>
      {isDark ? '☀️' : '🌙'}
    </button>
  );
}
```

## 📧 Add Email Notifications

```bash
npm install nodemailer
```

Create `src/lib/email.ts`:
```typescript
import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

export async function sendMatchNotification(email: string, match: any) {
  await transporter.sendMail({
    from: process.env.EMAIL_USER,
    to: email,
    subject: `You matched with ${match.name}!`,
    html: `<p>Check out your new connection!</p>`,
  });
}
```

## 🎬 Add Video Recording

```bash
npm install recordrtc
```

## 📊 Add Database Backups

Create a scheduled Cloud Function to backup Firestore daily.

## 🚀 Performance Optimization

1. **Image optimization:** Use next/image
2. **Code splitting:** Next.js does this automatically
3. **Database indexing:** Create indexes in Firestore
4. **Caching:** Add service workers for offline support

## 🔍 SEO Improvements

Update `src/app/layout.tsx`:
```typescript
export const metadata: Metadata = {
  title: 'Human Match Live - Find Your Connection',
  description: 'Real-time multiplayer game for finding compatible people',
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://yourdomain.com',
    // ...
  },
};
```

## 📈 Analytics Integration

Add Google Analytics:
```bash
npm install @vercel/analytics @vercel/web-vitals
```

Then in `src/app/layout.tsx`:
```typescript
import { Analytics } from '@vercel/analytics/react';

export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
```

---

## 🎯 Common Customizations Checklist

- [ ] Change colors to match your brand
- [ ] Add your questions
- [ ] Customize avatars
- [ ] Add authentication
- [ ] Deploy to production
- [ ] Add analytics
- [ ] Customize home page copy
- [ ] Add achievements
- [ ] Enable notifications
- [ ] Set up email alerts

---

Happy customizing! 🚀
