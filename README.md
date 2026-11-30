# Practice Desk

Plain HTML, CSS and JavaScript frontend, plus a zero-dependency Node backend
that serves it and the API in `API.md`. No build step.

- `index.html`: the page
- `config.js`: app name, mode (`api` or `local`), API address and agent names
- `client.js`: every backend call
- `app.js`, `eco.js`, `study.js`: screens and interactions
- `curriculum.js`: the guide (courses, projects, careers) shown on the map
- `bank.js` + `local.js`: the built-in preview agent (only used when `mode` is `local`)
- `reader.js` + `vendor/`: file reading for the preview (pdf.js, Apache 2.0)
- `server.js`: the backend — serves the frontend and the API on one port
- `guide.json`, `bank.json`: the same guide and question bank, kept server-side
  (check questions are marked here; correct answers never reach the browser)
- `AGENTS.md`: rules for anyone adding to this project
- `AGENT_PROMPT.md`: system prompt for the live agent
- `API.md`: the contract the backend follows

## Run

1. Create a free Gemini API key: https://aistudio.google.com/apikey
2. Put it in a `.env` file next to the code (never committed):

       GEMINI_API_KEY=your-key

3. Start the app (needs Node 18+):

       node server.js

Open http://localhost:5173. One command runs the whole thing: the landing
page, the course map, knowledge checks, course material reading, the five
agents, practice briefs with grading, the Learn track, the community board,
portfolio, memory and the path.

For the frontend preview only (no key, no server), set `mode: 'local'` in
`config.js`. Production uses `mode: 'api'`.

Each student gets their own desk (a cookie session) stored on the server
machine under `data/`. Attachments are stored under `uploads/`.

## What is real

- The Mentor, Curriculum reader, Client and Reviewer speak through Gemini,
  grounded in the student's own level, courses, material and memory.
- The student's own words drive everything: courses are added on the map,
  material is uploaded or described, and the team turns it into checks and
  realistic practice briefs.
- Knowledge checks are marked on the server against the question bank;
  correct answers never reach the browser.
- Practice briefs are generated for the student's course and graded
  against their own requirements; the explanation gate decides whether
  the work counts as proof.
- Community posts are the student's own; opportunities and mentors stay
  empty until real, verified ones are added by administrators.
- Every memory line has a source, and memory can be paused, deleted or
  wiped at any time.

## Free-tier note

The Gemini free tier allows a limited number of requests per model per day.
The server tries several models and every key in turn, so one busy or
exhausted model does not stop the app. For heavy use, enable billing on
your Google AI project, or list several keys separated by commas in `.env`:

       GEMINI_API_KEY=key-one,key-two

## Before launch

Choose the final name, add privacy and terms pages, add sign-in, and confirm
that every claim on the landing page is true of your finished backend.
