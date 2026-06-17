# vchat — Reference Project Summary

> ## ⚠️ DISCLAIMER — REFERENCE ONLY, DO NOT IMPLEMENT
>
> **This document describes an unrelated reference project (`vchat`).** Nothing in this file is part of the tealGaia product and **MUST NOT be implemented, copied verbatim, or treated as a feature spec for the current project**.
>
> The vchat app is kept here purely as a **"keep that style and tech stack" signal** — i.e. as an example of:
> - the general look-and-feel direction,
> - the frontend tech stack to mirror (Vite + React 19 + TypeScript + Tailwind),
> - the shape of a clean FastAPI ↔ React wiring.
>
> Do **not** build voice/audio features, do **not** wire up Whisper/Gemini/ElevenLabs, do **not** use the Russian persona prompt, and do **not** copy the chat-history JSON persistence pattern. None of that belongs in tealGaia.
>
> Use this file as a **reference for style and stack only**. The authoritative product specs live in [`PLAN_GAIA_GRADE_PRD_specification.md`](PLAN_GAIA_GRADE_PRD_specification.md) and [`PLAN_TG_flow_and_sitemap.md`](PLAN_TG_flow_and_sitemap.md).

---

## What this is

`reference_project/vchat/` ("vladislaviy-chat") is a **voice-only AI chat web app** kept here as a reference implementation. It's a minimal full-stack template the tealGaia frontend can borrow from — it shows a working FastAPI ↔ React/Vite/TypeScript wiring, a real audio capture + streaming flow, and a clean separation between the React UI, REST endpoints, and external AI providers.

It is **not** a runnable part of tealGaia. It lives here as a working example to copy patterns from when the (currently empty) tealGaia frontend gets built.

### What the app does, end-to-end

1. User holds down a record button in the browser.
2. The browser captures microphone audio via `react-media-recorder`.
3. On release, a `.wav` blob is POSTed to `/post-audio` on the FastAPI backend.
4. The backend pipes the audio through three providers in sequence:
   - **OpenAI Whisper** → speech-to-text (Russian transcript)
   - **Google Gemini 2.5 Flash Lite** → chat response (with a Russian persona system prompt + 10-turn rolling history)
   - **ElevenLabs `eleven_multilingual_v2`** → text-to-speech (Russian voice "markos")
5. The synthesized MP3 is streamed back to the browser, played through `<audio>`, and added to the on-screen conversation list.
6. A reset button hits `/delete_conversations` to wipe history.

The persona is a Russian-speaking character named **Владиславий Панкорезов** ("Vladislaviy Pankorezov") — a casual friend who answers briefly. UI labels and button text are also in Russian.

---

## Top-level layout

```
reference_project/
├── summary.md                       ← this file
└── vchat/
    ├── .git/                        ← independent repo (separate from tealGaia)
    ├── .gitignore
    ├── README.md                    ← one line: "# vladislaviy-chat"
    ├── controller_check.docx        ← design notes for Controller.tsx (Word doc)
    ├── vchat_ai_summary.txt         ← snapshot of the whole codebase as plain text
    │                                  (an old AI-generated dump of every source file
    │                                  including a then-existing .env with placeholder
    │                                  API keys — see "Notable" below)
    ├── backend/
    │   ├── main.py                  ← FastAPI app + 4 endpoints
    │   ├── __pycache__/
    │   └── functions/
    │       ├── gemini_system_prompt.py   ← Russian persona prompt
    │       ├── openai_request.py         ← Whisper STT wrapper
    │       └── text_to_speech.py         ← ElevenLabs TTS wrapper
    └── frontend/                    ← Vite + React 19 + TS + Tailwind 4
        ├── .gitignore
        ├── README.md                ← stock Vite/React/TS template README
        ├── eslint.config.js
        ├── index.html
        ├── package.json
        ├── package-lock.json
        ├── yarn.lock
        ├── tsconfig.json
        ├── tsconfig.app.json
        ├── tsconfig.node.json
        ├── vite.config.ts
        └── src/
            ├── main.tsx             ← React 19 root
            ├── App.tsx              ← renders <Controller />
            ├── index.css            ← `@import "tailwindcss"` + body reset
            └── components/
                ├── Controller.tsx       ← top-level page; orchestrates the audio round-trip
                ├── Title.tsx            ← header bar; stop + reset buttons
                ├── RecordIcon.tsx       ← microphone SVG icon
                ├── RecordMessage.tsx    ← the "real" recorder w/ press-and-hold + debounce
                └── RecordMessage2.tsx   ← simpler v2 recorder (kept as alternative)
```

---

## Backend (`vchat/backend/`)

Single-file FastAPI app, **no router split, no DB, no auth**. Persistence is one JSON file on disk (`stored_data.json`) at the working directory.

### `main.py` — FastAPI app
- **Stack**: FastAPI, Uvicorn, `python-decouple` for env vars, `google-generativeai`, OpenAI SDK, ElevenLabs SDK.
- **CORS**: hard-coded allowlist for `localhost:5173 / 5174 / 4173 / 4174 / 3000` and `127.0.0.1:8000`.
- **Gemini config**: model `gemini-2.5-flash-lite-preview-09-2025`, `temperature=1`, `top_p=0.95`, `top_k=64`, `max_output_tokens=65536`, system instruction = the Russian persona prompt.
- **Module-level state** (this is the "in-memory chat session"):
  - `chat_history` — list of `{role, parts: [text]}` dicts loaded from `stored_data.json` at startup.
  - `context_window = 10` — the last 10 user/model pairs (so 20 entries) are kept; older ones drop off the front.

#### Endpoints
| Method | Path | Purpose |
|--------|------|---------|
| `GET`  | `/`                       | Health-style root: `{"message": "welcome to vchat!"}` |
| `GET`  | `/health`                 | `{"message": "healthy"}` |
| `POST` | `/post-audio`             | Main entry point. Accepts an `UploadFile`, writes it to disk under its original filename, runs **Whisper STT → `get_chat_response()` → ElevenLabs TTS**, returns the MP3 as a `StreamingResponse` (`application/octet-stream`). Raises 400 on any of the three failures. |
| `POST` | `/chat`                   | The chat function `get_chat_response(prompt: str)` is also exposed as an endpoint. It starts a new Gemini chat session seeded with `chat_history`, sends the prompt, appends both the user message and the model reply to `chat_history`, trims to the 10-turn window, and writes back to `stored_data.json`. |
| `GET`  | `/delete_conversations`   | Clears `chat_history` (global) and overwrites `stored_data.json` with `[]`. |

#### Notable quirks (worth knowing if borrowing patterns)
- `from streamlit import audio_input` is imported but unused — leftover dependency. Streamlit is not part of the runtime.
- `/post-audio` saves the uploaded file under the client-supplied `file.filename` with no sanitization (path-traversal smell — fine for a local toy, **not** for production).
- `/chat` is decorated `@app.post('/chat')` but is also called directly from `/post-audio`. Calling it as an HTTP endpoint would mean re-entering the same Gemini session that's mutating the global `chat_history`.
- `chat_history` is module-level mutable state — concurrent requests would race. Single-user assumption is baked in.
- `reset_messages` reassigns a local `json_path` shadowing the module global — harmless here, but a bug shape worth recognizing.

### `backend/functions/`
Three thin provider wrappers, each loads its key via `python-decouple` (so a `.env` is expected in the backend dir):

- **`gemini_system_prompt.py`** — exports `SYSTEM_PROMPT`, a 4-line Russian instruction making the model play "Vladislaviy Pankorezov", a chill friend who answers briefly and occasionally jokes.
- **`openai_request.py`** — `stt_convert(audio_file: UploadFile) -> str`. Calls `client.audio.transcriptions.create(model="whisper-1", file=audio_file)`. Returns transcript text or `"error while transcripting"`.
- **`text_to_speech.py`** — `el_tts(msg: str)`. Calls ElevenLabs `text_to_speech.convert` with `voice_id="ZHIn0jcgR6VIvVAXkwWV"` (markos), `model_id="eleven_multilingual_v2"`, `output_format="mp3_44100_128"`. Returns the audio iterator/bytes that FastAPI streams.

### Required environment variables
Read from `.env` in `backend/`:
```
GEMINI_API_KEY
OPENAI_API_KEY
OPENAI_ORG_ID         # optional
ELEVEN_LABS_API_KEY
```

### How to run
From `vchat/backend/`:
```
uvicorn main:app --reload
```
Default port 8000. The frontend hard-codes `http://127.0.0.1:8000` so don't change it without updating both sides.

---

## Frontend (`vchat/frontend/`)

Vite 7 + React 19 + TypeScript 5.9 + Tailwind 4 (via `@tailwindcss/vite`), plus `axios` and `react-media-recorder`. Strict TS config (`strict`, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`).

### Build / dev scripts (`package.json`)
- `npm run dev` — Vite dev server (default port 5173).
- `npm run build` — `tsc -b && vite build`.
- `npm run lint` — ESLint flat config.
- `npm run preview` — Vite preview.

### Entry chain
- **`index.html`** → mounts `<div id="root">`, loads `/src/main.tsx`.
- **`main.tsx`** → React 19 `createRoot`, wraps `<App />` in `<StrictMode>`, imports `index.css`.
- **`App.tsx`** → renders `<Controller />` only.
- **`index.css`** → `@import "tailwindcss"` + body reset (`margin: 0; min-width: 320px; min-height: 100vh`).

### Components

#### `Controller.tsx` — page-level orchestrator
Owns the conversation state and the audio round-trip.

State:
- `isLoading: boolean` — "Дай подумать..." spinner flag.
- `messages: any[]` — list of `{ sender: "me" | "model", blobUrl: string }`.
- `currentAudio: HTMLAudioElement | null` — last-played model reply, kept so a new recording can pause it.

Behaviour:
- `handleStart()` — when the user starts recording, pause and rewind any currently playing model audio.
- `handleStop(blobUrl)` — fetches the local recording blob, posts it to `http://127.0.0.1:8000/post-audio` as `multipart/form-data` with `responseType: "arraybuffer"`, wraps the response in a fresh `Audio` element, appends both the user clip and the model clip to `messages`, plays the model reply, and stores it in `currentAudio`.
- Layout: a fixed-height column — `<Title>` at the top, a circular avatar (`/vladislaviy.png`), a scrollable conversation list (each entry is a `<audio controls>` plus a "Я" / "Владиславий" label, color-coded blue/green), and a footer with the recorder button on a red→violet gradient.
- Loading and empty states show Russian placeholders: *"Поговори с Владиславием..."* and *"Дай подумать..."*.

#### `Title.tsx` — header bar
- Title text: *"Владиславий Панкорезов Чат"* on a dark-blue bar.
- Two icon buttons:
  1. **Stop button** — calls `stopModelAnswer` (which is `Controller`'s `handleStart` — same handler, used to pause an in-flight model reply).
  2. **Reset button** — `GET http://127.0.0.1:8000/delete_conversations`, then clears `messages` on success. Animates with `animate-pulse` while the request is in flight.

#### `RecordMessage.tsx` — the production recorder
The most-developed component in the project — it implements push-to-talk with **debounce, minimum-record-time, and double-click misalignment detection** to stop accidental zero-length recordings.

Constants:
- `TIME_TO_WAIT = 500` ms — long-press threshold before recording actually starts.
- `MIN_RECORD_TIME = 1000` ms — minimum length of a finished recording.
- `MARGIN_THRESHOLD = 950` / `MARGIN_WAIT = 50` — narrow window to handle a specific double-mousedown bug.

State machine (`useRef`s, not React state, to dodge re-render churn):
- `OOBCounter` — running balance of mouse-down vs mouse-up events. `> 1` means a missed-up; `< 0` means a missed-down. The `detectClickerMisalignment()` routine corrects each case.
- `overClickerCount` — debounce counter; if the button is pressed twice in the 500 ms wait window, the pending start is cancelled.
- `isUpped`, `isIgnored`, `isDCMFired`, `isRecAvailable` — flags coordinating the FSM.
- `lastTime` / `diff` — measured recording duration.
- `REC: "OFF" | "ON" | "PENDING"` — drives the user-visible Russian status text via a `useEffect` switch (*"нажмите и удерживайте"* / *"запись"* / *"кнопка недоступна, запись продлевается"*).

Wraps `<ReactMediaRecorder audio>`; the inner render prop wires `onMouseDown` and `onMouseUp` on a circular white button. The mic icon (`<RecordIcon>`) flips from `text-sky-500` to `animate-pulse text-red-500` while `status === "recording"`.

#### `RecordMessage2.tsx` — alternative simpler recorder
Same `<ReactMediaRecorder>` shell but with only `setTimeout`-based long-press detection (no misalignment counter, no minimum-record-time). Kept around as a reference implementation; not used by `Controller.tsx`. The icon is just the literal text `"ICON"`. Status text is shown raw.

#### `RecordIcon.tsx`
Stateless SVG microphone icon. Accepts a `classText` prop merged into the SVG's `className` so the parent can colour-cycle it.

### Configs worth scanning
- **`vite.config.ts`** — plugins: `@vitejs/plugin-react`, `@tailwindcss/vite`. Nothing else.
- **`tsconfig.app.json`** — `target: ES2022`, `module: ESNext`, `moduleResolution: bundler`, `jsx: react-jsx`, `strict: true`, `verbatimModuleSyntax: true`, `noUnusedLocals/Parameters: true`. Keeps source clean.
- **`eslint.config.js`** — flat config; extends `js.configs.recommended`, `tseslint.configs.recommended`, `react-hooks/recommended-latest`, `react-refresh/vite`. Globally ignores `dist`.
- **`.gitignore`** — standard Node + Vite + IDE dirs; also ignores `vladislaviy.png` (the avatar) and `stored_data.json` (the chat history file).

### Static asset
`Controller.tsx` references `/vladislaviy.png` for the round avatar. This file is **not** in the repo (it's git-ignored and was present locally during development). Provide it under `frontend/public/vladislaviy.png` if running the app.

---

## Architecture in one diagram

```
 ┌──────────────────── browser ────────────────────┐         ┌──────── FastAPI :8000 ─────────┐
 │                                                 │  POST   │                                │
 │  RecordMessage  ──hold/release──▶  Controller   │ ──────▶ │  /post-audio                   │
 │                                                 │ audio   │     ├─ openai whisper STT      │
 │                                  ◀─MP3 stream── │ ◀────── │     ├─ gemini 2.5-flash chat   │
 │                                                 │  bytes  │     │   (history in-process,    │
 │  Title.reset  ───click─────────▶                │  GET    │     │    persisted to JSON)     │
 │                                                 │ ──────▶ │     └─ elevenlabs TTS         │
 │                                  ◀──cleared──── │ ◀────── │  /delete_conversations         │
 └─────────────────────────────────────────────────┘         └────────────────────────────────┘
                                                                ⤷ stored_data.json (chat memory)
                                                                ⤷ .env (3 provider keys)
```

---

## Notable / cautions

- **`vchat_ai_summary.txt` contains an embedded `.env` block** with placeholder API keys (e.g. `XXXXXXXXXXX...`). They are not real keys, but the *shape* — variable names + the convention of dumping them into a text file — is worth being aware of when cleaning up reference material.
- **`controller_check.docx`** is a Word document with design notes on `Controller.tsx`. Not parsed here — open in Word/LibreOffice if needed.
- **Russian-language UX.** All button labels, status messages, and the system prompt are in Russian. tealGaia is U.S. market — anything copied from here will need translation.
- **Single-user, in-process state.** `chat_history`, `currentAudio`, and `messages` all assume one browser tab and one server process. tealGaia's eventual chat/recommendation flow will need a real session model, not module-level globals.
- **No tests.** No unit tests, no integration tests, no CI.
- **Hard-coded backend URL.** Frontend talks to `http://127.0.0.1:8000` directly. For tealGaia, route through env-driven base URLs (`import.meta.env.VITE_API_BASE`) before reusing this client code.

---

## Patterns worth lifting into tealGaia

| Pattern | Where it lives | Why useful for tealGaia |
|---------|----------------|--------------------------|
| Vite + React 19 + TS + Tailwind 4 baseline | `frontend/` (configs, `package.json`) | Drop-in starter for the still-empty `tealGaia/frontend/` |
| Flat ESLint config with `react-hooks` + `react-refresh` | `frontend/eslint.config.js` | Modern lint setup; works with strict TS |
| FastAPI + decouple + CORS allowlist | `backend/main.py` | Same shape works for the eventual tealGaia REST layer (QS1/QS2/QS3 + ranking) |
| `useRef` state machine for input gestures | `RecordMessage.tsx` | Reference for any tealGaia survey UI that needs debounce / press-and-hold |
| Provider abstraction in `backend/functions/` | One file per provider | Mirrors how tealGaia could wrap Supabase, scoring.py, and Claude calls cleanly |
| Streaming audio response via `StreamingResponse` | `/post-audio` | Pattern transfers to streaming any large/slow response (e.g. agent pipeline output) |
