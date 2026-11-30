# Instructions for your coding agent

Paste this file into your coding agent. Deadline: 30 November 2026, 2:00 PM Pacific (11:00 PM Lagos).
Confirm the time on the Devpost page.

## What exists
A plain HTML, CSS and JavaScript web app with no build step.

| File | Job |
|---|---|
| `config.js` | Mode, Firebase settings, App Check key, cloud model name |
| `brain.js` | Local and cloud brains through Firebase AI Logic hybrid inference |
| `local.js` | Agent engine: rules, chat, checks, memory, and the calls to the brains |
| `home.js` | Home screen, first-time guide, Agent brain screen |
| `study.js` | My courses, knowledge check, course material, agent course map |
| `eco.js` | Course map, projects, community |
| `app.js` | Navigation, introduction, chat and page rendering |
| `bank.js`, `curriculum.js` | Reviewed guide courses, questions and links |
| `reader.js`, `vendor/` | File reading and bundled libraries |
| `sw.js` | Offline loading |
| `client.js`, `API.md` | Only for `mode: 'api'` (own backend, optional) |

Changed since the earlier version: new `brain.js`, `home.js`, `sw.js`, `firebase.json`,
`vendor/firebase.bundle.js`; edited `config.js`, `index.html`, `local.js`, `eco.js`, `study.js`,
`app.js`, `styles.css`, `client.js`. If earlier files were edited by hand, merge those edits; do not overwrite them blindly.

## Brain routing
| Job | Runs on |
|---|---|
| Course map, level rules, marking, file reading, memory | Built-in rules, no internet |
| Chat, explanations, work feedback | Local brain first, cloud if needed |
| Course mapping, new questions, long or planning requests | Cloud first, local brain if offline |
| "This device only" setting | Local brain or rules, never the cloud |

## Tasks, in order. Stop after each and confirm it works.
1. **Firebase setup.** Create a project, add a web app, paste its settings into `config.js`.
   Turn on AI Logic with the Gemini Developer API. Register App Check with reCAPTCHA Enterprise and paste the site key
   into `recaptchaSiteKey`.
2. **Run locally.** `python3 -m http.server 5000`, open `http://localhost:5000`. Copy the App Check debug token
   from the browser console into Firebase console, App Check, Manage debug tokens.
3. **Cloud brain.** Open Progress, Agent brain, press "Test my agent". If the model is not found, change `cloudModel`
   to a model listed in the Firebase AI Logic documentation.
4. **Local brain.** Desktop Chrome 139 or later. Enable `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input`,
   restart, press "Download local brain", then choose "This device only" and test.
5. **Offline.** Load the app once, turn off the internet, reload, ask the agent a question.
6. **Adaptive mapping.** Courses, Test knowledge, add a course, then "Map this course with my agent".
   If the answer fails to parse, inspect the console and adjust `MAP_SCHEMA` in `local.js`.
7. **Deploy.** `npm i -g firebase-tools`, `firebase login`, `firebase use YOUR_PROJECT_ID`,
   `firebase deploy --only hosting`. Add the hosted domain to the reCAPTCHA key.
8. **Submit.** Follow `SUBMISSION.md`.

## Rules for the agent
- Keep fixes small. Do not redesign or add features before tasks 1 to 8 are done.
- No demo data, invented links or invented results (see `AGENTS.md`).
- Escape all model and user text before showing it. Model output never supplies links.
- Never commit private keys or App Check debug tokens.
- After editing files, change `VERSION` in `sw.js`.

## Good next steps after submission
Agent-written project plans saved to the map, server-side marking, lecturer review of questions, shared community data.
