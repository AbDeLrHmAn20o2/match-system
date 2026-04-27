# 💞 Human Match Live

A real-time multiplayer web application that transforms strangers in the same room into meaningful connections through interactive games and AI-powered matching.

## 🎯 Features

- 🎮 **Real-Time Multiplayer Gameplay** - Live synchronization for all players using Firebase Firestore
- 📱 **QR Code Join System** - Easy mobile-first joining experience with QR codes or room codes
- 🤖 **AI-Powered Matching** - OpenAI-powered compatibility analysis with semantic understanding
- 💕 **Intelligent Matching System** - Calculate similarity scores and find compatible players
- 👥 **Social Features** - Room statistics, leaderboards, and group discovery
- 😂 **Dynamic Meme Generation** - AI-generated humorous comments about room behavior
- 🎨 **Modern UI** - Dark theme with smooth animations and mobile optimization
- ⚡ **Fast & Responsive** - Built with Next.js 14 and Tailwind CSS

## 📋 Prerequisites

- Node.js 16+ and npm/pnpm
- Firebase account (free tier works fine)
- OpenAI API key (for AI matching features)

## 🚀 Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Set Up Firebase

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Create a new project
3. Enable Firestore Database (start in test mode for development)
4. Go to Project Settings and copy your config
5. Create a `.env.local` file:

```bash
cp .env.example .env.local
```

6. Fill in your Firebase credentials in `.env.local`

### 3. Set Up OpenAI API

1. Go to [OpenAI Platform](https://platform.openai.com)
2. Create an API key
3. Add it to `.env.local`:

```
OPENAI_API_KEY=your_key_here
```

### 4. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## 📱 How to Use

### For Hosts (Desktop)

1. Click "🎮 Create Room (Host)" on the home page
2. Share the QR code or room ID with players
3. Go to the host dashboard to:
   - Monitor live players
   - Start the game
   - Navigate through questions
   - View player responses in real-time
4. When the game ends, click "📊 View Results" to see matches

### For Players (Mobile)

1. Click "📱 Join Game"
2. Scan the QR code or enter the room ID manually
3. Choose your name and avatar
4. Answer questions as they appear
5. View your compatibility matches and best friend matches after the game ends

## 🎮 Game Flow

1. **Room Creation** - Host creates a room and gets a unique QR code
2. **Player Joining** - Players scan QR code and enter their details
3. **Questions** - Players answer mixed questions (multiple choice and text)
4. **AI Matching** - Server analyzes all answers using OpenAI
5. **Results** - Players see compatibility scores and icebreakers
6. **Social Features** - View room statistics and meme comments

## 📊 Question Types

### Multiple Choice

- Coffee vs Tea ☕🍵
- Movies vs Sports 🎬⚽
- Morning vs Night 🌅🌙
- Introvert vs Extrovert 🤐🎉
- Adventure vs Comfort 🏔️🛋️

### Text Input

- Favorite movie
- Favorite music artist
- Favorite hobby
- Can you cook? What dish?

### Skip Option

Users can skip any question

## 🤖 AI Matching Algorithm

The system uses OpenAI's GPT-3.5-turbo to:

1. **Semantic Analysis** - Understand text answers beyond exact matches
2. **Personality Grouping** - Identify personality types and traits
3. **Compatibility Scoring** - Generate scores 0-100%
4. **Reason Generation** - Explain why two people are compatible
5. **Icebreaker Creation** - Suggest conversation starters
6. **Label Assignment** - "Twin Energy 👯", "Strong Match 🔥", etc.

Fallback to basic similarity scoring if API fails (exact match counting).

## 🏗️ Project Structure

```
src/
├── app/
│   ├── page.tsx              # Home page
│   ├── create-room/          # Host room creation
│   ├── join/                 # Player join flow
│   ├── host/[id]/            # Host dashboard
│   ├── room/[id]/            # Player game page
│   ├── results/[id]/         # Results & matching page
│   └── layout.tsx            # Root layout
├── lib/
│   ├── firebase.ts           # Firebase initialization
│   ├── firestore.ts          # Firestore operations
│   ├── types.ts              # TypeScript interfaces
│   ├── utils.ts              # Utility functions
│   ├── ai-matching.ts        # AI matching engine
│   └── questions.ts          # Default questions
├── globals.css               # Global styles
└── favicon.ico
```

## 🔄 Real-Time Features

All updates are powered by Firestore's real-time listeners:

- **Live Players** - See who's in the room
- **Live Answers** - Watch responses as they come in
- **Status Sync** - Everyone knows the game status
- **Question Sync** - All players see the same question

## 🛠️ Configuration

### Firestore Database Rules (Development)

```firestore
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if true;  // Development only!
    }
  }
}
```

### Production Rules

For production, implement proper authentication and security rules.

## 📝 Environment Variables

Create `.env.local`:

```
# Required
NEXT_PUBLIC_FIREBASE_API_KEY=...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=...
NEXT_PUBLIC_FIREBASE_PROJECT_ID=...
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=...
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
NEXT_PUBLIC_FIREBASE_APP_ID=...
OPENAI_API_KEY=...

# Recommended for public QR links
NEXT_PUBLIC_APP_URL=https://your-public-domain.com

# Optional (for emulator testing)
FIREBASE_EMULATOR_HOST=localhost:8080
FIRESTORE_EMULATOR_HOST=localhost:8080
```

## 🧪 Testing with Emulators

### Install Firebase Emulator Suite

```bash
npm install -g firebase-tools
firebase init emulators
firebase emulators:start
```

Then enable emulator connections in your `.env.local`:

```
FIREBASE_EMULATOR_HOST=localhost:8080
FIRESTORE_EMULATOR_HOST=localhost:8080
```

## 📦 Dependencies

- **Next.js 14** - React framework
- **Firebase** - Real-time database & auth
- **Tailwind CSS** - Styling
- **Lucide React** - Icons
- **QR Code** - QR code generation
- **HTML5 QR Code** - QR code scanner
- **OpenAI** - AI matching engine
- **UUID** - ID generation

## 🚀 Deployment

### Deploy to Vercel

```bash
git init
git add .
git commit -m "Initial commit"
git push origin main

# On Vercel dashboard, import this repository
# Add environment variables in project settings
```

### Deploy to Other Platforms

Works with any Node.js hosting (Netlify, AWS, Azure, etc.)

### Public Launch Checklist (QR Access For Everyone)

1. Deploy the web app (Vercel recommended).
2. Set `NEXT_PUBLIC_APP_URL` to your live domain.
3. Deploy Firestore rules and indexes:

```bash
npx firebase login
npx firebase use --add
npx firebase deploy --only firestore:rules,firestore:indexes
```

4. Create a room and verify the host dashboard QR opens your public domain (not localhost).

## 🔐 Security Notes

⚠️ **Development Only**: The current setup uses public Firebase rules. For production:

1. Implement Firebase Authentication
2. Add proper security rules
3. Rate limit the OpenAI API
4. Validate all user inputs
5. Add CORS policies
6. Use private environment variables

## 🐛 Troubleshooting

### QR Code Not Scanning

- Ensure good lighting
- Try manual room ID entry
- Check browser camera permissions

### QR Opens Localhost / Not Accessible To Others

- Set `NEXT_PUBLIC_APP_URL` to your public domain before building/deploying
- If testing on LAN, run `npm run dev:lan` and set `NEXT_PUBLIC_APP_URL=http://YOUR_LOCAL_IP:3000`
- Redeploy or restart the app after updating environment variables

### Firestore Connection Issues

- Verify Firebase credentials in `.env.local`
- Check Firebase project is active
- Ensure Firestore Database is created

### AI Matching Fails

- Verify OpenAI API key is valid
- Check API quota/credits
- System falls back to similarity scoring

### Real-Time Updates Not Working

- Check browser console for errors
- Verify Firestore listeners are active
- Try refreshing the page

## 📈 Future Features

- [ ] User authentication system
- [ ] Persistent user profiles
- [ ] Leaderboards across rooms
- [ ] Video chat integration
- [ ] Custom question sets
- [ ] Analytics dashboard
- [ ] Private messaging
- [ ] Group creation post-game
- [ ] Mobile app (React Native)
- [ ] Sound effects

## 🤝 Contributing

Contributions welcome! Please:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## 📄 License

MIT License - feel free to use for personal or commercial projects.

## 💬 Support

For issues or questions:

- Open a GitHub issue
- Check the documentation
- Review the code examples

## 🙏 Acknowledgments

Built with ❤️ to reduce social isolation and create meaningful human connections.

---

**Remember**: This is a "Third Place" experience designed to turn strangers into friends. Focus on creating a welcoming, inclusive environment where people feel comfortable being themselves! 💕
This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
