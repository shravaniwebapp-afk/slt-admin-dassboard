# Shravani Admin Dashboard (Standalone Owner App)

This folder (`admin-dashboard/`) is a **completely separate, ready-to-deploy web app** exclusively for **`spgangamma6@gmail.com`**, connected to your Firebase project **`shravaniladiestailor-4aad6`** (`(default)` Firestore database).

> Nothing has been uploaded/deployed to Firebase automatically — you control uploading rules and hosting yourself.

## What Is Included
- `Overview` — Live counts of customers, live location shares, Firebase photos, chats, and reviews.
- `Customers` — Searchable & filterable table (Name, Phone, Email, Live Google Maps Location, Role), direct **Reply** button, and **CSV Export**.
- `Photos & Media` — View customer uploads & catalog items, **Delete photo** from Firebase Firestore (+ optional server cleanup), and **Auto-Delete (>7 / 30 / 90 days)**.
- `Replies Inbox` — 2-pane live chat inbox with manual reply, **Draft AI**, and **Auto-Reply** (balanced Gemini AI + ChatGPT when `VITE_API_BASE_URL` is configured).
- `Feedback` — View and remove customer ratings and inquiries.
- `AI Auto-Reply` — Configure greeting, mode (`Auto Reply`, `Auto + Manual`, `Manual Only`), no-prices system instructions, and auto-delete window.
- `Setup Guide` — Built-in Firebase & Netlify checklist.
- `firestore.rules` — Reference copy of the security rules to paste & publish in your Firebase Console yourself.

## Step 1: Set Your Own Password in Firebase Console
1. Open [Firebase Console → Authentication](https://console.firebase.google.com/project/shravaniladiestailor-4aad6/authentication/users).
2. Under **Sign-in method**, enable **Email/Password** and **Google**.
3. Under **Users**, add **`spgangamma6@gmail.com`** with your chosen password (never hardcoded in code).
4. Under **Settings → Authorized domains**, add your Netlify domain (e.g. `your-admin-site.netlify.app`).
5. Under **Firestore Database → Rules**, paste `firestore.rules` from this folder and click **Publish**.

## Step 2: Host on Netlify (2 Easy Ways)
- **Option A — Netlify Drop (fastest)**: Drag-and-drop the built **`admin-dashboard/dist`** folder directly into Netlify Drop.
- **Option B — Git / CLI**: Connect the `admin-dashboard` folder with:
  - Build command: `npm run build`
  - Publish directory: `dist`
  - Optional env var: `VITE_API_BASE_URL` (your hosted main backend URL for live Gemini + ChatGPT auto-replies).

## Local Development
```bash
npm install
npm run dev
```
Production build:
```bash
npm run build
```
