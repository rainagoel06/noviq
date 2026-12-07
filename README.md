# Noviq — AI-Powered Text Intelligence

> **Understand More. Do More.**

Noviq is a full-stack Next.js 15 application for summarizing, analyzing, querying, and organizing documents and long-form text. It features email/password authentication, per-user history persistence, universal document parsing, and five AI-powered text intelligence workflows backed by the Groq API (with an automatic offline heuristic fallback when no API key is configured).

---

## Features

- **AI Summarize & Key Points (`/dashboard/summarize`)**
  - Paste text or upload files to generate concise summaries alongside extracted key bullet points.
  - Automatically saves summaries to user history and displays mode status (Groq AI vs. offline heuristic fallback).
- **Document Insights & Analysis (`/dashboard/insights`, `/dashboard/analyzer`)**
  - Visualizes metrics across summarized documents: readability index, text reduction/compression ratio, estimated reading time, time saved, and key discoveries.
  - Includes server-side readability (Flesch score), complexity, tone, and sentiment analysis (`/api/ai/analyze`).
- **Ask AI & Smart Notes (`/dashboard/ask`, `/dashboard/notes`)**
  - Chat-style document Q&A with conversation history, quick prompt suggestions, and file attachment support.
  - Integrated Smart Notes workspace with a note library, search, formatting toolbar, and file text loading.
- **Universal File Parser (`/api/parse-file`, `/api/parse-pdf`)**
  - Pure Node.js extraction (`zlib`) for PDFs, ZIP-based Office formats (`.docx`, `.xlsx`, `.pptx`, `.odt`, `.ods`, `.odp`), HTML/XML, Markdown, JSON, CSV, and source code/text files (up to 10 MB).
- **Live Dashboard, History & Account Settings (`/dashboard`, `/dashboard/history`, `/dashboard/settings`)**
  - Real-time polling dashboard showing recent activity and document progress.
  - Filterable history modal viewer (Summaries, Questions, Notes) with copy and delete actions.
  - Profile name updates, history clearing, and full account deletion.
- **Authentication & Local Persistence**
  - Salted `crypto.scryptSync` password hashing and HMAC-SHA256 signed `httpOnly` session cookies (`noviq_session`).
  - Route gating via `middleware.js` plus server-side session verification in `app/dashboard/layout.js` and all authenticated API routes.
  - Local JSON storage in `.data/db.json` (no external database required).

---

## Tech Stack

- **Framework:** Next.js 15 (App Router) & React 19
- **AI Engine:** Groq Chat Completions API (`openai/gpt-oss-120b` default, with model fallback and offline local heuristic fallback in `lib/ai.js`)
- **Auth & Crypto:** Node.js `crypto` (`scryptSync`, `timingSafeEqual`, HMAC-SHA256 cookies)
- **File Parsing:** Custom Node.js `zlib` PDF & ZIP/XML parser (`lib/pdf-parser.js`, `lib/universal-file-parser.js`)
- **Storage:** Local atomic JSON file store (`lib/db.js` -> `.data/db.json`)

---

## Project Structure

```text
noviq/
├── app/
│   ├── api/
│   │   ├── account/route.js          # Profile update, clear history, delete account
│   │   ├── ai/[feature]/route.js     # summarize, insights, ask, notes, analyze endpoints
│   │   ├── auth/
│   │   │   ├── login/route.js
│   │   │   ├── logout/route.js
│   │   │   └── signup/route.js
│   │   ├── history/route.js          # Per-user history CRUD
│   │   ├── parse-file/route.js       # Universal file upload & text extraction
│   │   └── parse-pdf/route.js        # PDF/document extraction endpoint
│   ├── auth/page.js                  # Login & signup page
│   ├── dashboard/
│   │   ├── analyzer/page.js
│   │   ├── ask/page.js
│   │   ├── history/page.js
│   │   ├── insights/page.js
│   │   ├── notes/page.js
│   │   ├── settings/page.js
│   │   ├── summarize/page.js
│   │   ├── layout.js                 # Server-side auth check & sidebar shell
│   │   └── page.js                   # Live dashboard overview
│   ├── globals.css
│   ├── layout.js
│   └── page.js                       # Landing page
├── components/                       # Client workspaces, charts, navbar, sidebar, forms
├── lib/
│   ├── ai.js                         # Groq client + offline heuristic fallback
│   ├── auth.js                       # Password hashing & signed cookie sessions
│   ├── db.js                         # Local JSON store helpers
│   ├── format.js                     # Shared formatting & markdown helpers
│   ├── pdf-parser.js                 # Pure JS/zlib PDF text extractor
│   ├── textstats.js                  # Flesch readability & text metrics
│   └── universal-file-parser.js      # Multi-format file text extractor
├── middleware.js                     # Cookie gate for /dashboard/*
├── .env.example
└── package.json
```

---

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env.local` and set your values:

```bash
cp .env.example .env.local
```

```env
# Server-side only. Never prefix with NEXT_PUBLIC_.
GROQ_API_KEY=
GROQ_MODEL=openai/gpt-oss-120b
# Long random string used to sign session cookies. Change before deploying.
AUTH_SECRET=change-this-to-a-long-random-string
```

- `GROQ_API_KEY` is used only in server-side API routes. If omitted, Noviq automatically runs its built-in offline heuristic engine and indicates this in the UI.

### 3. Run the application

```bash
# Development server (http://localhost:3000)
npm run dev

# Production build & start
npm run build
npm start
```

> **Storage note:** `.data/db.json` requires a persistent disk (local machine, VPS, or Docker volume). If deploying to serverless platforms with ephemeral filesystems, replace `lib/db.js` with a hosted database.
