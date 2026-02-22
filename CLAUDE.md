# Bridge

AI-mediated context transfer tool. When someone is confused about a document, decision, or anything work-related, they point at the confusion and Bridge handles the rest: figures out what they don't know, interviews the right expert, catches contradictions, and delivers an actionable workspace.

Replaces meetings that exist only because one person has context another person needs.

## Tech Stack

- **Framework**: Next.js 14+ (App Router), TypeScript, strict mode
- **UI**: Tailwind CSS v4 + shadcn/ui
- **Database**: Supabase (Postgres + Auth + Realtime + Storage)
- **AI**: Anthropic Claude via `@anthropic-ai/sdk`, streaming via `ai` (Vercel AI SDK)
- **Background Jobs**: Inngest (durable workflows, deployed as Next.js API route at `/api/inngest`)
- **Email**: Resend + react-email
- **Audio Transcription**: OpenAI Whisper API
- **Doc Parsing**: pdf-parse (PDF), mammoth (DOCX)
- **Hosting**: Vercel

## Project Structure

```
src/
  app/
    page.tsx                           # Landing page
    layout.tsx                         # Root layout (DM Sans, Newsreader, JetBrains Mono fonts)
    auth/callback/route.ts             # OAuth callback
    auth/confirm/route.ts              # Magic link confirmation
    (sender)/new/page.tsx              # Upload doc, highlight, send
    (sender)/bridge/[id]/page.tsx      # View context package + chat
    (expert)/respond/[token]/page.tsx  # Expert response (no auth, token = access)
    api/inngest/route.ts               # Inngest webhook (analyzeDocumentWorkflow registered) ✅
    api/chat/route.ts                  # Streaming chat
    api/bridges/route.ts               # Create bridge (POST: validate, persist, trigger Inngest) ✅
    api/bridges/[id]/route.ts          # Get bridge with details (GET) ✅
    api/bridges/[id]/send/route.ts     # Send to expert
    api/questions/[id]/respond/route.ts # Expert submits response
    api/upload/route.ts                # File + audio upload
  lib/
    env.ts                             # Zod-validated environment variables
    utils.ts                           # shadcn cn() utility
    supabase/client.ts                 # Browser Supabase client
    supabase/server.ts                 # Server Supabase client + service role client
    supabase/middleware.ts             # Session refresh + route protection
    inngest/client.ts                  # Inngest client instance
    urgency.ts                         # Urgency deadline calculation utility
    ai/analyze-document.ts             # Single Claude call: confusion + questions + pre-drafts + urgency ✅
    ai/__tests__/                      # AI module tests
    ai/detect-contradictions.ts        # Compare expert answer vs document
    ai/synthesize-package.ts           # Synthesize all responses into package
    ai/chat-agent.ts                   # Follow-up chat with context
    workflows/analyze-document.ts      # Inngest: full analysis pipeline ✅
    workflows/process-response.ts      # Inngest: process expert response + contradictions
    workflows/synthesize.ts            # Inngest: synthesize package + notify sender
    workflows/send-notification.ts     # Inngest: send expert email
    workflows/transcribe-audio.ts      # Inngest: audio → Whisper → transcript
    email/expert-notification.tsx      # React email template
    db/queries.ts                      # All database queries (components never call Supabase directly) ✅
    db/types.ts                        # Database types (Bridge, Section, Question, etc.) ✅
    __tests__/                         # Lib-level tests (urgency, etc.)
    docs/parse.ts                      # PDF (pdf-parse) + DOCX (mammoth) text extraction
    docs/sentences.ts                  # Sentence tokenization for highlight interface
  components/
    ui/                                # shadcn/ui components
    flower.tsx                         # Bridge pixel flower logo
    typing-indicator.tsx               # Animated typing dots
    label-tag.tsx                      # Uppercase label component
    landing.tsx                        # Landing page with auth
    highlight-editor.tsx               # Sentence blocks sender clicks to mark confusion
    document-input.tsx                 # Drag-drop/browse/paste for PDF, DOCX, text
    freeform-input.tsx                 # Freeform confusion description textarea
    audio-recorder.tsx                 # MediaRecorder wrapper for expert audio
    section-card.tsx                   # Section display (expert + package views)
    chat-interface.tsx                 # Streaming chat component
    __tests__/                         # Component tests (Vitest + testing-library)
  test/
    setup.ts                           # Vitest setup (jest-dom matchers)
  middleware.ts                        # Route protection + session refresh
```

## Architecture Decisions

- **Single AI call for analysis**: Document analysis, confusion detection, question generation, pre-drafts, and urgency assessment in ONE structured Claude call. Faster, cheaper, simpler.
- **Sentence-level parsing**: Documents parsed server-side into sentence blocks. Sender clicks whole sentences (not character ranges). More reliable than `window.getSelection()`.
- **Expert auth via token**: Experts access `/respond/[token]` with a crypto-random UUID. No account needed. Token validated server-side.
- **Inngest for async work**: AI pipeline, audio transcription, email sending, package synthesis — all Inngest workflows (background, retryable, durable).
- **Supabase Realtime**: Notifies senders when expert responses arrive. Subscribe to `bridges` and `questions` table changes.
- **Partial responses**: Expert can submit at any time, even with unanswered sections. Sender gets what's available immediately.
- **Demo mode**: Auth is optional — compose page and API routes work without Supabase auth configured. Uses placeholder sender_id for unauthenticated users.
- **Zod 4**: Uses `.issues` (not `.errors`) for validation error details. All API input validated with Zod schemas.

## Code Conventions

- Server actions for mutations, API routes for streaming/webhooks
- All AI prompts in `/lib/ai/` — never inline prompts in components or routes
- Database queries in `/lib/db/queries.ts` — components never call Supabase directly
- Zod for all API input validation and AI response parsing
- Error handling: try/catch at API boundaries, let errors propagate internally
- No `any` types. Use `unknown` and narrow.
- Named exports (except page components which use default export)
- Environment variables in `.env.local`, typed in `/lib/env.ts`

## Data Model

Full schema in `/supabase-schema.sql`. Key tables:
- `bridges` — core entity: document, sentences, highlights, analysis, expert info, synthesized package, urgency + deadline
- `sections` — grouped questions within a bridge
- `questions` — individual questions with pre-drafts, expert responses (confirmed/typed/audio), contradictions
- `chat_messages` — sender follow-up chat history

## Design System

Warm, editorial aesthetic from prototype:
- Background: `#F5F3EF`, Surface: `#FFFFFF`, Text: `#1A1A1A`
- Accent: `#C17832` (warm orange), Danger: `#B8463E`, Blue: `#3670B5`, Green: `#2D8E5C`
- Serif: Newsreader (headings, quotes), Sans: DM Sans (body, UI), Mono: JetBrains Mono (labels)
- Minimal corners (radius: 0.125rem), uppercase labels, subtle grid background
- Custom Tailwind colors: `bridge-bg`, `bridge-surface`, `bridge-text`, `bridge-secondary`, `bridge-muted`, `bridge-faint`, `bridge-border`, `bridge-accent`, `bridge-accent-light`, `bridge-accent-mid`, `bridge-danger`, `bridge-danger-light`, `bridge-blue`, `bridge-blue-light`, `bridge-green`, `bridge-green-light`
- Animations: `animate-fade-in`, `animate-slide-up`, `.grid-bg`

## Environment Variables

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
ANTHROPIC_API_KEY=
OPENAI_API_KEY=
RESEND_API_KEY=
INNGEST_SIGNING_KEY=
INNGEST_EVENT_KEY=
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

## Commands

```bash
npm run dev          # Start dev server (turbopack)
npm run build        # Production build
npm run lint         # ESLint
npm test             # Run tests (single run)
npm run test:watch   # Run tests in watch mode
```

## Testing

- **Framework**: Vitest + @testing-library/react + @testing-library/jest-dom
- **Config**: `vitest.config.ts` (jsdom environment, `@` path alias, css disabled)
- **Setup**: `src/test/setup.ts` (imports jest-dom matchers)
- **Location**: `__tests__/` directories co-located with source files
- **Naming**: `*.test.ts` for unit tests, `*.test.tsx` for component tests

### Test patterns
- Pure functions: Direct import and assertion, no mocking
- Components: render with @testing-library/react, interact with userEvent, assert with jest-dom matchers
- AI modules: Test exported helpers (prompt builders, JSON extractors) directly; mock Anthropic SDK for integration tests
- API routes: Covered by integration tests (mock Supabase + Inngest)
- Mock external dependencies (Supabase, fetch, Anthropic) when needed

## AI Pipeline

The analysis pipeline is triggered via Inngest when a bridge is created:

1. **POST `/api/bridges`** — Validates input, creates bridge in DB (status: `analyzing`), sends `bridge/document.submitted` event to Inngest
2. **Inngest `analyze-document` workflow** — Loads bridge data, calls Claude (Sonnet) for analysis, saves sections + questions to DB, updates bridge status to `questions_ready`
3. **GET `/api/bridges/[id]`** — Returns bridge with sections and questions (sender bridge view polls this)

The AI module (`lib/ai/analyze-document.ts`) makes a single Claude call that returns:
- `confusion_summary` — why the sender is confused
- `highlight_explanations` — per-sentence explanation
- `stakes_summary` — what's at risk
- `expert_reason` — why the expert is the right person
- `sections` with `questions` — each with `question_text`, `predraft_text`, `predraft_confidence`
