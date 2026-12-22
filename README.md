# Placement Copilot

[Hosted Gemini app](https://placementcopilot-two.vercel.app/) · [Local keyword checker](https://jathi333.github.io/Placement-copilot/) · [Download the local Chrome extension](https://jathi333.github.io/Placement-copilot/Placement-Copilot.zip)

Compare a PDF, DOCX or plain-text resume with a job description. Try the example, review matching and missing terms, then download a report. No login, API key or server setup is needed.

**Privacy and limits.** Local keyword checks process text on your device. A hosted Gemini report requires separate consent and sends the reviewed fields to the server and Google. Remove personal and confidential information first. Skill coverage counts matches from a fixed vocabulary. It does not predict hiring outcomes. AI tips appear only when a supported browser model is already available.

**Chrome setup.** Unzip the download, go to `chrome://extensions`, enable Developer mode, choose Load unpacked and select the folder containing `manifest.json`. Open the extension on a job page and choose Read active job tab, or paste the description.

**Build the public edition.** Run `npm ci --prefix extension`, then `bash scripts/public.sh` and `node scripts/test-public.mjs`. GitHub Pages serves `main/docs`. Third-party notices are included in the download.

## Hosted Gemini analysis

Deploy the repository root on Vercel using the included vercel.json. The static output is docs and the only API handler is api/analyze.mjs. Set GEMINI_API_KEY as a sensitive Production variable and redeploy. GEMINI_MODEL defaults to gemini-3.5-flash. Set GEMINI_PAID=true only for a paid Google project with appropriate data terms. Never put a secret into the docs directory or a VITE_ variable.

The default limits are 3 reports per IP per 15 minutes, 40 per 24 hours and two concurrent requests per warm instance. Serverless instances restart and scale independently. For shared limits set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN together. Without shared storage use provider quotas to control aggregate usage. GET /api/analyze reports configuration status without calling Gemini. Test a synthetic resume before sharing. GitHub Pages serves static files only.

Rebuild the function after changing prompts, schemas or server logic with npm ci --prefix server, npm ci --prefix extension and node scripts/build-api.mjs. Run node scripts/test-hosted.mjs to exercise the API with a simulated provider response. The website and original extension share the analysis function and score normalization.

## Self-hosted Gemini edition

The features and setup below apply to the separate full extension and backend.


**Placement Copilot** is an AI-powered Chrome Side Panel extension built for final-year **B.Tech CSE (AI & ML)** students preparing for campus placements. Compare your uploaded PDF/DOCX resumes directly against job descriptions and receive honest, weighted scores, missing skill breakdowns, section-by-section side-by-side rewrites, project recommendations, optimized bullet points, academic eligibility checks, and Overleaf-ready LaTeX code.

---

## Features

- **Local Resume Management**: Upload, preview, save, and delete multiple PDF, DOCX, or TXT resumes locally in `chrome.storage.local` using **PDF.js** (local bundled worker — zero CDN calls) and **Mammoth.js**.
- **Smart JD Extraction**: One-click extraction from the active webpage (LinkedIn, Naukri, Internshala, Indeed, Greenhouse, Lever, Workday, Unstop, Superset, Schema.org JSON-LD, or generic job pages), plus manual paste and text-selection priority.
- **Honest Weighted Match Scoring (Gemini AI)**:
  - Technical Skills: **35%**
  - Project Relevance: **25%**
  - Experience: **15%**
  - Education & Eligibility: **15%**
  - ATS Keywords: **10%**
  - Overall score is **mathematically recomputed** by the backend from the 5 category scores.
- **Ethical Grounding**: Prompts strictly forbid inventing skills, certifications, experience, or metrics. Missing numbers are marked with explicit placeholders (e.g., `[X%]`).
- **Skills Gap Analysis**: Green matching skills and red missing skills chips, plus ATS keyword diff.
- **Side-by-Side Section Changes**: Current content vs suggested replacement with `CRITICAL`, `IMPORTANT`, and `OPTIONAL` priority filters.
- **Project Recommendations**: Verdicts (`KEEP`, `IMPROVE`, `REPLACE`, `REMOVE`) with honest improvement tips and realistic replacement project ideas *to build* (never fake).
- **Optimized Resume Bullets**: Action-oriented rewrites with placeholder alerts and one-click copy buttons.
- **Overleaf-Ready LaTeX**: Complete compilable `.tex` resume populated only with real candidate data — Copy or download directly.
- **Academic Eligibility Check**: Compares your saved degree, branch, CGPA, graduation year, active backlogs, and 10th/12th percentages against JD criteria.
- **Multi-Resume Comparison**: Compare 2–4 resume versions against the same JD to pick your best version.
- **Analysis History & Exports**: Automatically saved locally; export reports as **HTML**, **Markdown (.md)**, **JSON**, or **LaTeX (.tex)**.
- **Premium UI**: Dark & Light mode with obsidian black and purple theme, animated SVG circular match score, animated progress bars, and responsive side-panel design.

---

## Security & Privacy

- **Zero API Keys in the Extension**: `GEMINI_API_KEY` lives exclusively in `server/.env`.
- **Local-First Storage**: Resumes and history are stored locally in `chrome.storage.local`.
- **Explicit Consent Modal**: Before any resume text is sent to the AI backend, you must review and approve data transmission.
- **Minimum Chrome Permissions**:
  - `sidePanel` — render the extension side panel
  - `storage` — persist resumes, history, and settings locally
  - `activeTab` + `scripting` — extract JD from the current tab *only when you click the button*
  - `host_permissions`: `http://localhost/*`, `http://127.0.0.1/*`
  - `optional_host_permissions`: requested only if you configure a custom remote HTTPS backend URL
- Never collects passwords, cookies, or login credentials.
- Backend enforces `helmet`, strict CORS, rate limiting, and Zod payload validation.

---

## Quick Start for MacBook Users (Pre-built Extension)

If you received `Placement-Copilot-Extension.zip`:

1. Download **`Placement-Copilot-Extension.zip`**.
2. Double-click the ZIP file in Finder to extract it (verify `manifest.json` is directly inside the extracted folder).
3. Open Google Chrome and navigate to: `chrome://extensions/`
4. Enable **Developer mode** (toggle in the top-right corner).
5. Click **Load unpacked**.
6. Select the extracted `Placement-Copilot-Extension` folder.
7. Click the puzzle-piece Extensions icon in Chrome's toolbar and **Pin** **Placement Copilot**.
8. Start the AI backend (see next section) and open **Settings** in the side panel to click **Save & Test Connection**.
9. Upload your resume and start analyzing job descriptions!

> **Note:** No `npm install` is needed to load the extension itself. However, the **AI analysis and multi-resume comparison features require the Node.js backend running** with your Gemini API key.

---

## Backend & Gemini API Setup (Required for AI Features)

### Step 1: Get a Gemini API Key
1. Visit **Google AI Studio**: https://aistudio.google.com/apikey
2. Sign in with your Google account.
3. Click **Create API key** and copy it.

### Step 2: Run the Backend Locally on macOS
Requires **Node.js 20+**.

1. Extract **`Placement-Copilot-Source-Code.zip`**.
2. Open **Terminal** and navigate into the `server` folder:
   ```bash
   cd path/to/placement-copilot/server
   ```
3. Create your `.env` file from the example:
   ```bash
   cp .env.example .env
   ```
4. Open `.env` in a text editor and paste your Gemini API key:
   ```env
   GEMINI_API_KEY=AIzaSy...your_actual_key...
   GEMINI_MODEL=gemini-2.5-flash
   PORT=8787
   ```
5. Install dependencies, build, and start the server:
   ```bash
   npm install
   npm run build
   npm start
   ```
6. You should see:
   ```
   Placement Copilot API running on http://127.0.0.1:8787
   Model: gemini-2.5-flash
   Gemini API key: CONFIGURED ✓
   ```
7. In Chrome, open **Placement Copilot → Settings**, confirm the Backend URL is `http://localhost:8787`, and click **Save & Test Connection**.

---

## Building From Source

From the repository root:

```bash
# 1. Install dependencies for both extension and server
npm run install:all

# 2. Generate icons and build extension + backend
npm run build

# 3. Validate Chrome MV3 manifest & run automated extraction/scoring tests
npm run validate:manifest
npm run test:extraction

# 4. Generate both delivery ZIP files
npm run zip
```

### Project Structure

```
.
├── extension/              # Chrome MV3 Extension (React + TS + Tailwind + Vite)
│   ├── public/manifest.json
│   ├── public/icons/       # 16, 32, 48, 128 PNG icons
│   └── src/
│       ├── background/     # MV3 service worker
│       ├── content/        # On-demand JD extractor (compiled to IIFE)
│       ├── lib/            # PDF.js/Mammoth parsers, storage, API client, report exporters
│       └── sidepanel/      # React UI + components
├── server/                 # Node.js + Express + TypeScript Gemini proxy backend
│   ├── .env.example
│   └── src/                # Config, prompts, Zod validators, Gemini client, routes
├── scripts/                # Icon generator, MV3 validator, extraction tests, ZIP packager
├── .env.example
├── package.json
└── README.md
```

---

## Troubleshooting

- **Backend shows Offline**: Make sure `npm start` is running in `server/` and the URL in **Settings** matches `http://localhost:8787`.
- **GEMINI_API_KEY Not Set**: Ensure `server/.env` exists (not `server/.env.example`), has no extra quotes/spaces around the key, and restart the server.
- **JD Extraction misses text on a portal**: Highlight the JD text on the webpage with your mouse and click **Extract JD from Active Webpage** again, or paste manually.
- **PDF upload shows empty text**: The PDF may be a scanned image. Export a text-based PDF from Overleaf/Word/Google Docs or upload a `.docx`.
- **MacBook `node` dyld/icu4c error**: Run `brew upgrade node` in Terminal if Homebrew updated `icu4c` separately.
