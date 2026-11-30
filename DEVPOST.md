# Devpost form copy

Paste each field as-is. Every claim is true of this build. Replace the two
`TO FILL` links after the site is deployed and the video is uploaded.

## Project name

Practice Desk

## Tagline

An agent that turns your computer science courses into real, checked practice — and keeps the proof.

## What it does

Practice Desk is a study agent for computer science students. You set your level (100–400), experience,
goal, hours and whether you want free resources. Choose the courses you are taking, and the agent gives you
one next step instead of a blank chat.

It runs short knowledge checks and shows which topics are solid and which need work, with a study plan that
is free by default. You can paste your own course material; the agent finds the topics that were taught and
the ones it could not find. Then, through Firebase AI Logic, the cloud brain maps the course: a summary,
what you can build with it, the careers that use it, and new questions written from your material.

Practice briefs are framed as real client requests. Each requirement is checked by rules, the AI reviewer
adds feedback, and the task only counts once you explain your choices. Finished work goes to a portfolio
where every item says how it was checked. "My direction" refuses to suggest a path until there is enough
evidence, and every memory shows its source and can be paused or deleted.

## How we built it

Plain HTML, CSS and JavaScript with no framework, so it stays small and works offline through a service
worker. Firebase AI Logic provides Gemini in the cloud; App Check protects the endpoint. `brain.js` routes
each job: Gemini Nano in Chrome for small jobs when the Prompt API is available, Gemini in the cloud for
longer or larger jobs, and built-in rules for core features when neither is available. The app labels every
answer by source and says it can be wrong.

The demo was recorded with a small Chrome DevTools Protocol harness driving headless Chrome at 1920×1080;
the two real AI calls in the video are the course map and the practice-brief reviewer.

## Challenges

The honest hard part was the hybrid boundary. A demo can easily pretend the on-device model answered; this
laptop has 7.7 GB of memory and cannot run Gemini Nano, so the Agent brain screen reports exactly that while
the cloud brain handles the larger jobs. The same code keeps small jobs on the device on a machine where
Nano is available.

The second challenge was proof. It is easy to generate feedback and call it verification. Instead, practice
briefs are editorial, the checks are rule-based, and every portfolio item states whether a person or an AI
reviewed it.

## Accomplishments

- One next step everywhere, not an empty chat.
- A real course map written by Gemini from the student's own material, with the question bank growing from
  six to twelve.
- AI feedback that is labelled and never presented as human review.
- A portfolio that says how each item was checked.
- Core features that keep working without internet, and an app that tells the truth when the local model is
  not available.

## What we learned

Students do not need another chatbot. They need to know what to do next, whether they actually understand
a topic, and what evidence they can show. Small, checked steps beat a long generated answer.

## What's next

- Replace the App Check debug token with reCAPTCHA Enterprise for public traffic.
- Let students attach a project repository to a portfolio item.
- Add more reviewed practice briefs per course.
- Test the local brain on hardware that can run Gemini Nano.

## Built with

JavaScript, HTML, CSS, Firebase AI Logic (Gemini), Firebase App Check, Gemini Nano / Prompt API, Service
Worker, Chrome DevTools Protocol (for the demo recording), ffmpeg.

## Try it out

- Live demo: https://dannyj22.github.io/practice-desk/ (GitHub Pages)
- Video: TO FILL (YouTube, public, under 3:00)
- Repository: https://github.com/dannyj22/practice-desk (Apache 2.0)

## Notes for the submitter

- The hosted demo needs the App Check debug token registered for its origin, or a reCAPTCHA Enterprise key.
  The token in `config.js` is a debug token for the recorded origin; do not treat it as production security.
- Devpost asks for the video to be public on YouTube. Title: `Practice Desk — Build Hybrid AI 2026`.
- Do not add "Gemini Nano answered on this laptop" anywhere. It did not, and the app says so.
