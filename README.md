# CScope AI — Execution-Aware C Programming Tutor

![Gemini 4 Sprints](https://img.shields.io/badge/Google_Gemini_4_Sprints-Dec_2026-4285F4?style=flat-square&logo=google&logoColor=white)
![Track: Education](https://img.shields.io/badge/Track-Education-34A853?style=flat-square)
![Model: Gemini 4](https://img.shields.io/badge/Powered_by-Gemini_API_(google--genai)-8E75B2?style=flat-square)
![Sprint deployment](https://img.shields.io/badge/Sprint_deployment-Google_Cloud_Run-EA4335?style=flat-square&logo=googlecloud&logoColor=white)

**Author:** Anmol Dhingra (BITS Pilani, K. K. Birla Goa Campus)  
**[Open CScope AI](https://anmol-dhingra-22.github.io/CScope/)** · [Source code](https://github.com/Anmol-Dhingra-22/CScope)

CScope AI pairs a browser-based C interpreter and memory visualiser with a tutor powered by the **Gemini API** (`google-genai`). Try **Follow the pointer**, advance to step 5 and ask why writing through `p` changed `x`.

The [original Cloud Run deployment](https://cscope-109661987957.asia-south1.run.app) went offline when sprint billing was disabled. The current demo runs the frontend on GitHub Pages and the tutor API on Render. The free API can take about a minute to wake up. The editor, memory explorer and live trace starters work in the browser during startup. Gemini requests send the current program and relevant context, including recent conversation history, to Gemini through the API. Avoid entering sensitive data.

> **Core Principle — Teach reasoning, not answer copying:**  
> CScope's deterministic C interpreter (`lib/c-engine.js`) remains the single source of truth for execution state, stack frames, heap allocations, and pointer chains. Gemini acts as the tutor—grounding explanations and interactive multi-step visualisations in actual runtime state rather than guessing memory values.

---

## Product Tour

### 1. Live Trace-Aware Socratic Tutor & Graduated Hints
Step through C code line by line while **CScope AI** reads the active execution snapshot (`Step X/Y`, stack frames, exact memory addresses like `0x1000`, pointer chains, and `stdout`) to deliver Socratic nudges (`Hint 1/3` → `Hint 2/3` → `Hint 3/3`), **Predict Next Step** checks, and **Highlight & Ask** explanations.

![CScope Workspace with Live Trace-Aware Socratic Tutor](docs/screenshots/01-workspace-tutor.png)

### 2. Expandable Interactive Memory Visualiser (`LIVE TRACE` Verified)
Ask CScope AI to *visualise* pointers, arrays, heap allocations, or stack frames and it expands smoothly into a side-by-side workspace—rendering Pydantic-validated structured JSON through a trusted React + SVG engine whose node addresses and values are cross-checked against CScope's live trace.

![CScope AI Expandable Interactive SVG Memory Visualiser](docs/screenshots/02-interactive-visualiser.png)

### 3. Transparent Concept Mastery & Study Profile
Tracks factual practice & Guided Learning evidence strictly separately from student self-reported confidence across 6 core C topics (`Pointers`, `Strings`, `Arrays`, `Structures`, `Heap`, `Functions`), with one-click **Practise with AI** handoffs and full browser-local reset control.

![CScope Transparent Concept Mastery & Study Profile](docs/screenshots/03-concept-profile.png)

---

## Baseline vs. New Gemini 4 Sprint Work

To keep pre-existing work and sprint work completely transparent:

| Directory / File | Status | Description |
|---|---|---|
| `Original/` | **Untouched Baseline** | Pre-sprint static CScope prototype (editor, deterministic JS C subset interpreter, 4 memory panels, 8 guided examples, practice questions, saved programs). |
| `Post Gemini Sprint/` | **Sprint Frontend** | Enhanced CScope workspace adding `components/ai-chat.js` (compact floating chat + expandable right-hand AI workspace, Highlight & Ask, Predict Next Step, Progressive Hints, Related Concepts, Markdown renderer), `components/ai-visualiser.js` (trusted React + SVG multi-step concept & trace visualiser), and `components/concept-profile.js` (transparent browser-local Concept Mastery & Study Profile). |
| `backend/app.py` | **New Sprint Backend** | FastAPI server serving `Post Gemini Sprint/` and `POST /api/chat` using the official `google-genai` SDK (`gemini-4-hydrogen` default), proxy-aware rate limiting, prompt-injection boundaries, fast text path, and strict Pydantic + trace ground-truth validation. |
| `docs/screenshots/` | **Documentation** | Product walkthrough screenshots embedded in `README.md`. |
| `Dockerfile` | **New Cloud Run Config** | Production container serving frontend + API on `0.0.0.0:$PORT` (`8080`). |

---

## Key Capabilities

1. **Trace-Aware Socratic Chat (`Milestone 1 & 2`)**
   - Floating **CScope AI** launcher in the bottom-right opens a theme-aware chat panel without obscuring the code editor or memory explorer.
   - Explicitly sends line-numbered C code, current execution step (`Step X/Y`), stack frames, variable/heap cells, console output, and pointer chains when `dirty=false`—and omits stale traces when the editor has unvisualised edits (`dirty=true`).
2. **Highlight & Ask (`Milestone 2`)**
   - Selecting lines in the C editor surfaces a contextual **Ask CScope AI (`LX–Y`)** pill that attaches the exact snippet and line range to the tutor prompt.
3. **Expandable Interactive Visualisation Workspace (`Milestone 3`)**
   - Asking to visualise pointers, arrays, heap blocks, or recursion smoothly expands CScope AI into the right-hand workspace alongside the live editor.
   - Renders validated structured JSON through a trusted React + SVG engine (`pointer_flow`, `array_walk`, `stack_frames`)—**never** executing model-generated HTML or JavaScript.
   - **Ground-Truth Verification:** Server-side validation cross-checks and snaps `live_trace` node addresses and values against CScope's actual execution trace, automatically downgrading hypothetical or mismatched diagrams to `Illustrative`.
4. **Guided Learning: Predict Next Step, Progressive Hints & Related Concepts (`Milestone 4`)**
   - **Deterministic "Predict Next Step":** Computes the exact `trace.steps[index] -> trace.steps[index + 1]` state diff in the frontend (stack frames, memory cells, heap blocks, pointer target chains, and `stdout`), sends both the student's prediction and the ground-truth diff to Gemini on the fast text path for Socratic feedback, and provides a one-click **Step Explorer Forward** button to confirm in live memory. Cleanly handles `dirty=true`, final steps, `scanf` input pauses, and trace errors.
   - **Graduated Hints & Concept Chips:** Offers 3-stage progressive hints (`Hint 1/3` nudge → `Hint 2/3` closer clue → `Hint 3/3` full walkthrough, auto-resetting per step) alongside compact related-concept chips grounded in the active C construct.
5. **Transparent Concept Mastery & Study Profile (`Milestone 5`)**
   - **Observed vs. Self-Reported Transparency:** Persists a browser-local learning profile (`localStorage` key `cscope-learning-profile`) across CScope's 6 core C topics (`Pointers`, `Strings`, `Arrays`, `Structures`, `Heap`, `Functions`), keeping factual observed activity (practice card accuracy/attempts + Guided Learning predictions & hints) strictly separate from student self-reported confidence (`Not set`, `Needs practice`, `Getting there`, `Comfortable`).
   - **Practice Tab Inspection, Reset & Tutor Handoff:** Displays a collapsible, theme-native **Concept Mastery & Study Profile** card at the top of **Practice** with one-click **Reset learning profile**, direct **Guided Example** workspace launches, and **Practise with AI** handoffs (including on missed quiz cards) that share self-marked weak/missed topics so Gemini tailors follow-up practice without claiming unverified mastery.

---

## Architecture

```text
Browser (Post Gemini Sprint/ on GitHub Pages)
  CScope Editor + Deterministic C Engine (lib/c-engine.js)
       │
       │  Code + Selected Lines + Live Trace Snapshot & Timeline
       ▼
FastAPI Backend (backend/app.py on Render)
       │  • Proxy-aware IP rate limiting (X-Forwarded-For)
       │  • Untrusted student code framing & XSS/markup rejection
       │  • Fast Markdown path vs. Constrained JSON Visualisation Schema
       ▼
Google Gemini API (google-genai SDK · gemini-3.5-flash-lite)
       │
       │  Pydantic-validated { reply, visualisation } + Trace Cross-Check
       ▼
Trusted CScope UI Renderer (ai-chat.js + ai-visualiser.js)
```

### Tutor availability

The page starts a single `/api/health` request to Render before loading the editor. The first question shares that request if it is still pending. This check sends no user code and makes no Gemini call. The notice in chat estimates about 50 seconds for startup, which can vary.

When connected, CScope asks Gemini first. During startup or after a failed response, the browser can use the current interpreter snapshots for the step explanation starter, next-step hints and the pointer walkthrough starter. The walkthrough supports short, single-frame stack examples with resolved targets, including **Follow the pointer**. These answers are labelled **Live trace**. Edited code needs a fresh **Visualise** run. For open-ended questions, **Try again** resends a failed question while the original code and trace are still current.

Render uses `gemini-3.5-flash-lite`. HTTP 500, 502, 503 and 504 responses trigger up to two retries after one and two seconds. If those attempts fail or the primary times out, the API-only deployment tries `gemini-4-hydrogen` once. The primary gets up to 12 seconds within a 20-second generation budget for text and 27 seconds within 45 seconds for diagrams. Key and quota errors stop immediately. The response includes the answering model and number of generation attempts.

---

## Local Setup

### Prerequisites
- Python 3.12+
- A Gemini API key (`GEMINI_API_KEY`)

### Run Locally

```bash
python3 -m venv .venv
.venv/bin/pip install -r backend/requirements.txt

cp .env.example .env
# Edit .env and set GEMINI_API_KEY=your_real_key_here

.venv/bin/uvicorn backend.app:app --host 127.0.0.1 --port 8080 --reload
```

Open `http://127.0.0.1:8080` in your browser.

### Reliability checks

Run the offline tests with Node.js 20+ and the Python environment above.

```bash
node --test tests/*.test.js
.venv/bin/python -m unittest discover -s tests
```

For a release check, block the API in the browser and try all three starters on **Follow the pointer**. Restore the connection and ask a free-form question such as “Why does writing through p change x?” to verify Gemini itself. A successful health check only confirms that a key is present.

---

## Deploy the frontend and API separately

1. Create a Render Blueprint from [render.yaml](render.yaml). Set `CSCOPE_FRONTEND_ORIGIN` to your GitHub Pages origin (no repository path) and enter `GEMINI_API_KEY` in Render's secret prompt. The API-only service exposes [health](https://cscope-ai-api.onrender.com/api/health) and chat routes. A 404 at the service root is expected.
2. In your GitHub repository settings, select GitHub Actions as the Pages source. For a fork, set the Actions repository variable `CSCOPE_API_ORIGIN` to your service's HTTPS origin ending in `.onrender.com`. Keep API keys out of Pages. The original repository has a default origin in [scripts/build_pages.py](scripts/build_pages.py).
3. Run **Publish CScope frontend** under Actions. The workflow also runs when frontend files change on `main`. After a variable change, run it manually. Test a tutor question to verify Gemini access. Health only reports whether a key is configured.

## Original Google Cloud Run setup

```bash
gcloud run deploy cscope-ai \
  --source . \
  --region asia-south1 \
  --allow-unauthenticated \
  --set-env-vars GEMINI_MODEL=gemini-4-hydrogen,GEMINI_API_KEY="YOUR_KEY"
```

*(For production hardening, bind `GEMINI_API_KEY` via Google Cloud Secret Manager `--set-secrets=GEMINI_API_KEY=cscope-gemini-key:latest`.)*

---

## Limitations

- **Educational C Subset:** CScope simulates a teaching subset of C (`int`, `char`, `size_t`, `void`, pointers/double pointers, 1D arrays, strings, `struct` definitions, functions/recursion up to 64 frames / 400 steps, `if/else`, `for/while`, `printf`, `scanf`, `malloc`, `calloc`, `free`, `strlen`) on deterministic 64-bit teaching addresses (`0x1000` stack, `0x10000000` heap). Unsupported C constructs (floats, globals, `switch`, `typedef`, 2D arrays) are explicitly flagged rather than guessed.
- **Stateless Server:** Chat history lives in browser memory per session; CScope's saved programs, practice progress, and transparent concept learning profile (`cscope-learning-profile`) persist locally in `localStorage`.
