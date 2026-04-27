# 🚀 Setup Guide - Human Match Live

Complete step-by-step guide to get Human Match Live running on your machine.

## ⚡ Quick Setup (5 minutes)

### Step 1: Install Dependencies

```bash
npm install
```

### Step 2: Create .env.local

```bash
cp .env.example .env.local
```

Edit `.env.local` with your credentials (see below).

### Step 3: Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) 🎉

---

## 🔧 Detailed Setup

### Required: Firebase Setup

1. **Go to [Firebase Console](https://console.firebase.google.com)**
   - Click "Create a new project"
   - Name: "Human Match Live" (or your preference)
   - Analytics: optional

2. **Enable Firestore Database**
   - In the left sidebar, click "Build" → "Firestore Database"
   - Click "Create Database"
   - Select "Start in test mode" (for development)
   - Choose your location
   - Click "Enable"

3. **Get Your Firebase Config**
   - Go to "Project Settings" (gear icon → Project settings)
   - Go to "Service accounts" tab
   - Copy the config from code example
   - Or use the Web SDK snippet

4. **Add to `.env.local`**

```
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
```

### Required: OpenAI API Key

1. **Go to [OpenAI Platform](https://platform.openai.com)**
   - Sign in or create an account
   - Go to "API keys" section
   - Click "Create new secret key"
   - Copy the key

2. **Add to `.env.local`**

```
OPENAI_API_KEY=sk-your-key-here

# Recommended: public URL used in QR codes
NEXT_PUBLIC_APP_URL=https://your-public-domain.com
```

### Optional: Firebase Emulator (for testing without Firebase)

```bash
npm install -g firebase-tools
firebase init emulators
firebase emulators:start
```

Then add to `.env.local`:

```
FIREBASE_EMULATOR_HOST=localhost:8080
FIRESTORE_EMULATOR_HOST=localhost:8080
```

---

## 📋 Firestore Database Rules

For development, use test mode.

For production with public QR joining (no sign-in), use the included `firestore.rules` file.
It is configured for this app's room/player/answers flow.

If you need to paste rules manually, use:

```firestore
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /rooms/{roomId} {
      allow read: if true;
      allow create: if true;
         allow update: if true;
         allow delete: if false;

         match /results/{userId} {
            allow read, write: if true;
         }
    }

    match /users/{userId} {
      allow read: if true;
         allow create: if true;
         allow update: if true;
         allow delete: if false;
    }

    match /answers/{answerId} {
         allow read, create: if true;
         allow update, delete: if false;
    }

      match /{document=**} {
         allow read, write: if false;
    }
  }
}
```

Deploy rules and indexes:

```bash
npx firebase login
npx firebase use --add
npx firebase deploy --only firestore:rules,firestore:indexes
```

---

## 🏃 Running the Application

### Development Mode

```bash
npm run dev
```

- Opens at [http://localhost:3000](http://localhost:3000)
- Hot reloads on code changes
- Shows errors in console

### Production Build

```bash
npm run build
npm start
```

- Creates optimized build
- Production-ready code
- Loads at [http://localhost:3000](http://localhost:3000)

### Check for Errors

```bash
npm run lint
```

---

## 📱 Testing the Application

### Test as Host

1. Open [http://localhost:3000](http://localhost:3000)
2. Click "Create Room (Host)"
3. Share the QR code or room ID
4. Go to host dashboard
5. Start the game when players join

### Test as Player

1. In another browser tab/window, go to [http://localhost:3000](http://localhost:3000)
2. Click "Join Game"
3. Scan QR code or enter room ID manually
4. Choose name and avatar
5. Answer questions as they appear

### Test on Mobile

1. Get your local IP: `ipconfig` (Windows) or `ifconfig` (Mac/Linux)
2. Visit: `http://YOUR_IP:3000` on mobile
3. Click "Join Game" and scan QR code

Note: For QR links to work on other devices, set `NEXT_PUBLIC_APP_URL` to a reachable URL (public domain for internet access, or LAN IP for local network tests).

---

## 🐛 Troubleshooting

### "Firebase config not found"

- Check `.env.local` exists
- Verify all Firebase keys are present
- Restart dev server: `npm run dev`

### "OpenAI API error"

- Check API key in `.env.local`
- Verify quota in OpenAI dashboard
- Check network connection

### "QR code not scanning"

- Ensure good lighting
- Try manual room ID entry
- Check browser camera permissions

### Build fails with TypeScript errors

- Delete `node_modules`: `rm -rf node_modules`
- Reinstall: `npm install`
- Rebuild: `npm run build`

### Real-time updates not working

- Check Firestore Database is enabled
- Verify Firebase credentials
- Check browser console for errors
- Try refreshing page

---

## 📚 Project Structure

```
human-match-live/
├── src/
│   ├── app/
│   │   ├── page.tsx                 # Home page
│   │   ├── create-room/
│   │   │   └── page.tsx             # Host creates room
│   │   ├── join/
│   │   │   └── page.tsx             # Players join
│   │   ├── room/[id]/
│   │   │   └── page.tsx             # Game play
│   │   ├── host/[id]/
│   │   │   └── page.tsx             # Host dashboard
│   │   ├── results/[id]/
│   │   │   └── page.tsx             # Results & matching
│   │   ├── layout.tsx               # Root layout
│   │   └── globals.css              # Global styles
│   └── lib/
│       ├── firebase.ts              # Firebase config
│       ├── firestore.ts             # Database operations
│       ├── types.ts                 # TypeScript types
│       ├── utils.ts                 # Utility functions
│       ├── ai-matching.ts           # AI engine
│       └── questions.ts             # Question data
├── public/                          # Static files
├── .env.example                     # Environment template
├── .env.local                       # Your secrets (not in git)
├── package.json                     # Dependencies
├── tsconfig.json                    # TypeScript config
├── next.config.ts                   # Next.js config
├── tailwind.config.ts               # Tailwind CSS config
├── README.md                        # Project docs
└── SETUP.md                         # This file
```

---

## 🚀 Deployment

### Deploy to Vercel (Recommended)

1. **Push code to GitHub**

   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin your-repo-url
   git push -u origin main
   ```

2. **Create Vercel account** at [vercel.com](https://vercel.com)

3. **Import project**
   - Click "New Project"
   - Select your repository
   - Click "Import"

4. **Add environment variables**
   - Go to "Settings" → "Environment Variables"
   - Add all variables from `.env.local`
   - Ensure `NEXT_PUBLIC_APP_URL` is set to your Vercel/custom domain URL
   - Click "Save"

5. **Deploy**
   - Click "Deploy"
   - Wait for build to complete
   - Visit your live site!

### Deploy to Netlify

1. **Connect repository** to Netlify
2. **Build settings:**
   - Build command: `npm run build`
   - Publish directory: `.next`
3. **Environment variables:**
   - Add all from `.env.local` in Netlify UI
4. **Deploy** and wait for live site

### Deploy to AWS / Azure / Other

Works with any Node.js hosting. Key requirements:

- Node.js 16+
- Environment variables setup
- Run `npm run build && npm start`

---

## 🔒 Security Checklist

Before deploying to production:

- [ ] Add Firebase Authentication
- [ ] Update Firestore Rules (see above)
- [ ] Rate limit OpenAI API calls
- [ ] Add input validation
- [ ] Use HTTPS only
- [ ] Add CORS policies
- [ ] Hide sensitive keys
- [ ] Enable audit logs
- [ ] Test with real data
- [ ] Set up monitoring

---

## 📞 Getting Help

- Check [README.md](README.md) for feature details
- Review code comments
- Check browser console for errors
- Verify Firebase and OpenAI credentials
- Create GitHub issue if stuck

---

## 🎉 You're Ready!

Run `npm run dev` and start building connections! 💕

Questions? Issues? Let's make this amazing together! 🚀
