# Devpost submission

## Checklist
- [x] Firebase AI Logic configured; the cloud brain answers with a "Cloud" label
- [x] App Check enabled (debug token for the demo; replace with reCAPTCHA Enterprise for public launch)
- [x] Hybrid routing implemented in `brain.js`; this laptop cannot run Gemini Nano and the app says so
- [x] Public repository with `LICENSE` (Apache 2.0)
- [ ] Hosted link works (GitHub Pages; verified 30 Nov 2026)
- [ ] YouTube video, 3 minutes or less, public
- [x] Description below, edited so every sentence is true of this build

## Description

**Practice Desk** helps computer science students connect courses from 100 to 400 level to real work.
A student sets their level, experience and goal, chooses or uploads their courses, takes short knowledge
checks, gets free study suggestions, practises realistic briefs and builds a portfolio. A first-time guide
and a Home screen always show one next step, instead of a blank chat.

**What the AI does.** All inference goes through Firebase AI Logic. The agent answers open questions in a
chat, adds reviewer feedback to practice work, and maps a course: a two-sentence summary, what you could
build, the careers that use it, and new multiple-choice questions written from the student's own material.
Every AI answer is labelled by source and says it can be wrong.

**Hybrid inference.** `brain.js` routes small jobs to Gemini Nano in Chrome when it is available, larger
jobs to Gemini in the cloud, and everything else to built-in rules. The recording laptop has 7.7 GB of
memory and cannot run Nano; the Agent brain screen reports that instead of pretending, and the cloud brain
handles the larger jobs. On a desktop where Nano is available, the same code keeps small jobs on the device
and core features keep working offline.

**Privacy and control.** App Check protects the AI endpoint. "This device only" sends nothing to an AI
service. In preview mode student data stays in the browser. Every memory is shown with its source and can
be paused or deleted.

**Proof, not vibes.** Practice briefs are editorial content and grading is rule-based; each portfolio item
says exactly how it was checked. The AI reviewer adds feedback, and an answer only counts as proof once the
student explains their choices. A knowledge check is a snapshot, not a grade, and gaps are never blamed on
the student.

**Built with.** Plain HTML, CSS and JavaScript; Firebase AI Logic (Gemini); Firebase App Check; a service
worker for offline use; and a reviewed course, project and career guide. Licence: Apache 2.0.

## Video

Silent screen recording, 2:51, with a separate voice-over: `practicum/DEMO_SCRIPT.md` has the shot list
and `practicum/VIDEO_NARRATION.md` the timestamped narration.

The take makes two AI requests through Firebase AI Logic: the course map and the practice-brief reviewer.
The list is the local rules engine, and the app labels every answer by source.

Recorded on a laptop that cannot run Gemini Nano. The video shows the app saying so at the Agent brain
screen; it does not claim on-device answers on that machine.

## Links

- Repository: https://github.com/dannyj22/practice-desk
- Hosted demo: https://dannyj22.github.io/practice-desk/
- Video: (add YouTube URL after upload)
