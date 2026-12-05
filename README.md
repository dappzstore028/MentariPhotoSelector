# Mentari Photo Selector

Mentari Photo Selector is a local-first React application for matching a client selection list to RAW, JPEG, HEIC, and PNG photos. The default workflow runs in the browser so a photographer can process a large folder without uploading original files.

## Architecture

```text
React + TypeScript + Vite
├─ Zustand persist store             preferences, workflow, session history
├─ Parser                            normalisation, sequence numbers, extensions
├─ Matcher                           exact, trailing digits, duplicate, fuzzy
├─ Web Worker                        non-blocking matching for 20,000+ files
├─ Local adapter                     File System Access API + input/ZIP fallback
├─ Drive adapter                     Picker API + Drive API v3, OAuth in browser
└─ UI                                Tailwind tokens, shadcn-style primitives, Framer Motion
```

The source and destination cards use a provider-neutral shape. A future Dropbox or OneDrive adapter can implement the same `listFiles`, `copy`, `move`, and `download` operations as `GoogleDriveClient`.

## Project structure

```text
src/
├─ components/
│  ├─ ui.tsx                    reusable shadcn-style primitives
│  ├─ Header.tsx, Logo.tsx
│  ├─ Landing.tsx, StatsPanel.tsx, SessionHistory.tsx
│  ├─ StepSource.tsx
│  ├─ StepFileTypes.tsx
│  ├─ StepSelection.tsx
│  ├─ StepReview.tsx
│  └─ SummaryPanel.tsx, Stepper.tsx, HelpModal.tsx
├─ lib/
│  ├─ parser.ts                 client list parser
│  ├─ matcher.ts                matching and Levenshtein logic
│  ├─ file-system.ts            local scan, copy/move, ZIP fallback
│  ├─ google-drive.ts            Picker and Drive API adapter
│  ├─ i18n.ts, utils.ts
│  └─ parser.test.ts, matcher.test.ts
├─ store/useAppStore.ts
├─ workers/matcher.worker.ts
├─ App.tsx
├─ index.css
└─ main.tsx
```

## Run locally

Requires Node.js 20 or newer.

```bash
npm install
npm run dev
```

Open the URL printed by Vite. Chrome and Edge provide the full local-folder workflow. The fallback also works in Firefox and Safari with a folder file input and ZIP download.

Run the checks:

```bash
npm test
npm run build
```

## Google Drive setup

The app can run fully locally without a Google Cloud project. Set up Drive only if cloud folders are needed.

1. Open [Google Cloud Console](https://console.cloud.google.com/) and create or select a project.
2. Enable **Google Drive API** and **Google Picker API** under **APIs & Services → Library**.
3. Under **OAuth consent screen**, choose External for a personal account, add the app name, and add your email as a test user. The app requests `drive.file` and `drive.readonly`.
4. Under **Credentials**, create an **API key**. Restrict it to the Google Picker API and add the Vercel/Netlify domain under website restrictions after deployment.
5. Create an **OAuth client ID** with application type **Web application**. Add `http://localhost:5173` and the production origin to **Authorised JavaScript origins**. No redirect URI is required because Google Identity Services uses a token client.
6. Copy the project number from **Project settings** for `VITE_GOOGLE_APP_ID`.
7. Copy `.env.example` to `.env.local` and fill the values.

```bash
cp .env.example .env.local
```

Never commit `.env.local`. OAuth tokens exist only in the browser tab and are not sent to a Mentari server.

## Deploy to Vercel

1. Push this folder to a Git repository.
2. Import the repository in Vercel.
3. Use `npm run build` as the build command and `dist` as the output directory.
4. Add the three `VITE_GOOGLE_*` variables in Vercel project settings.
5. Add the Vercel production origin to OAuth JavaScript origins and the API key website restrictions.

## Deploy to Netlify

1. Create a new site from the repository.
2. Set build command to `npm run build` and publish directory to `dist`.
3. Add the same environment variables in **Site configuration → Environment variables**.
4. Add the Netlify production origin to Google Cloud OAuth and API key restrictions.

## Core workflow decisions

- Source scanning reads all supported image extensions on step 1. The selected chip set is applied before matching, so changing the filter does not require rescanning a folder handle.
- A number-only token with three to five digits matches a file whose trailing digit run ends with that token. This handles `8986` → `RYN08986` while avoiding broad substring matches.
- A single input matching several files is marked **Ambiguous**. Repeated inputs that point to the same file are marked **Duplicate** after the first result.
- Fuzzy matching is opt-in and uses Levenshtein distance. Suggestions are shown as a warning and are not auto-selected unless an exact candidate exists.
- The worker receives file metadata and returns result IDs. The main thread hydrates those IDs back to File System handles before an action runs.

## Browser limitations and solutions

| Limitation | Behaviour | Solution |
| --- | --- | --- |
| File System Access API is Chromium-specific | Firefox and Safari cannot write directly to a chosen folder | Use the fallback folder input and download a ZIP. |
| A browser cannot decode every RAW format natively | RAW rows show a neutral file thumbnail | Matching and copying still work. Add `libraw-wasm` or `dcraw` in a production build for embedded previews. |
| File handles are permission-scoped | A refreshed tab can lose write permission | Re-select the destination folder before execution. |
| Google Drive quotas and network failures | Drive actions can fail with an API error | The UI surfaces the error. Retry after reconnecting or use local mode. |
| ZIP generation uses browser memory | Very large selections can increase memory usage | Use Chromium direct folder output for large sets, or export in smaller batches. |
| Cross-provider copy is not implicit | Local-to-Drive and Drive-to-local transfers are intentionally separate | Select the same provider for source and destination, or use the local ZIP flow. |

## Privacy

Local mode processes names and bytes inside the browser. No Mentari backend is required. Google Drive is an explicit opt-in and uses the minimum practical OAuth scopes for picking, listing, copying, and moving files.
