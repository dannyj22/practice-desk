# Practice Desk API contract

Base URL: `apiBase` in `config.js` (default `/api`). Bodies are JSON unless noted.
Successful JSON responses must use a JSON content type. `204 No Content` is accepted for changes.
On failure, return a 4xx or 5xx status with `{ "message": "Text the student can read" }`.
Sign-in: cookies are sent automatically; for tokens, set `getToken` in `config.js`.
There is no sign-in screen; protect the app with your own and have it set the cookie or token.

## Shared shapes

**Reply** (any chat, task or proof response may include these)

    { "messages": [Message], "suggestions": [Suggestion], "task": Task }

`messages` are NEW messages to append (the frontend ignores repeated ids).
Omit `suggestions` to keep the current buttons; send `[]` to clear them.

**Message**

    { "id": "string", "role": "student" | "agent",
      "agent": "mentor" | "reader" | "client" | "reviewer" | "scout",
      "text": "plain text", "reason": "optional: why the agent did this",
      "taskId": "optional: shows Open workspace",
      "plan": [{ "label": "string", "status": "pending" | "active" | "done" }],
      "resources": [{ "title": "", "provider": "", "url": "https://...", "courseId": "optional" }],
      "memoryNote": "optional: what was just remembered" }

**Suggestion** `{ "id": "string", "label": "string", "view": "optional: chat|map|studies|learn|portfolio|path|memory|build/<id>|check/<courseKey>|material/<courseKey or new>" }`
With `view`, the button opens that screen. Otherwise it is sent as a message.

**Task**

    { "id": "", "title": "", "from": "", "brief": "", "minutes": 30, "language": "SQL",
      "starterCode": "", "work": "saved work", "changeRequest": "optional",
      "requirements": [{ "id": "", "label": "", "status": "pending" | "passed" | "failed", "feedback": "" }],
      "hints": ["hints already revealed"], "hintsRemaining": 2,
      "status": "active" | "needs_explanation" | "completed",
      "question": "shown when status is needs_explanation" }

## Endpoints

| Method and path | Request | Response |
|---|---|---|
| GET `/session` | | `{ "onboarded": false }` |
| GET `/options` | | `{ "goals": [{ "id", "label" }] }` |
| GET `/assessment` | | `{ "questions": [{ "id", "text", "options": [string] }] }` (empty list hides this step) |
| POST `/onboarding` | `{ "skipped": true }` or `{ skipped:false, name, level, studyLevel, goalId, hoursPerWeek, examsNow, budget:"free" or "any" or null, answers:[{ questionId, optionIndex or null }] }` | 204 |
| GET `/messages` | | Reply with the full history |
| POST `/messages` | `{ text, suggestionId, taskId }` | Reply, optionally `openTaskId`. Include the saved student message |
| GET `/topics` | | `{ "topics": [{ id, title, course, material, canCheck, lastCheck:{ correct, total, date, weak:[string] } or null, custom, skills:[string], status, practiseId }] }` (`id` is the course key) |
| POST `/topics/:id/task` | | Reply plus `taskId` |
| GET `/tasks/:id` | | Task |
| PUT `/tasks/:id/work` | `{ work }` | 204 |
| POST `/tasks/:id/check` | `{ work }` (save it too) | Reply with `task` |
| POST `/tasks/:id/hint` | | Reply with `task` |
| POST `/tasks/:id/explanation` | `{ text }` | Reply with `task` |
| GET `/courses` | | `{ budget:"" or "free" or "any", courses:[{ id, topic, title, provider, url, duration, cost:"Free" or "Paid", proven }] }` (send both; the screen filters) |
| GET `/courses/:id/quiz` | | `{ "minWords": 20, "questions": [{ id, text, options:[string] }] }` |
| POST `/courses/:id/proof` | multipart: `answers` (JSON string of `{ questionId, optionIndex }`), `note`, `link`, `file` | `{ passed, results:[{ questionId, correct, feedback }] }`, plus optional Reply fields |
| GET `/path` | | `{ headline, explanation, goal, roles:[{ name, evidence:0-100, interest:0-100 or null, note }] }` |
| GET `/portfolio` | | `{ name, items:[{ id, type, title, date, summary, verification, work, link, fileUrl }] }` |
| GET `/portfolio/export` | | File with `Content-Disposition: attachment; filename="..."` |
| GET `/memory` | | `{ paused, items:[{ id, text, source }] }` |
| PATCH `/memory` | `{ paused }` | 204 |
| DELETE `/memory/:id` | | 204 |
| DELETE `/memory` | | 204 |

## Student level

The level is `100`, `200`, `300`, `400` or `500` (graduate). Onboarding sends `studyLevel`.
GET `/assessment?level=200` returns questions suited to that level. Suggestions may set `view`, such as `build/gpa`, to open a screen.
POST `/me/level` with `{ level }` may return a Reply. Any Reply may include `level` when the student states it in chat.
The map and `context` include `level`. Recommend only what the student has reached; offer later courses as a preview.

DELETE `/community/:kind/:id` removes the student's own post (items include `own: true`).

## Course map

| Method and path | Request | Response |
|---|---|---|
| GET `/me/map` | | `{ updatedAt, level, courses:{ courseId: "taking" or "done" }, custom:[{ id, title, code, status, links:[courseId], topics:[topicId], headings:[string], source }], material:{ courseId:{ topics, headings, source } }, builds:{ projectId:{ done:[stepIndex], repo } } }` |
| PUT `/me/map` | same shape | 204 |

The map is saved in the browser first, then sent here. The newer `updatedAt` (milliseconds) wins on load.
`POST /messages` also receives `context: { level, courses, customCourses, material, builds }` so the agent can connect its advice to the map.
Course, project and career content lives in `curriculum.js`. Step progress is stored by position, so avoid reordering steps once students use them.

## Knowledge checks and course material

A course key is a guide course id from `curriculum.js` or the `id` of a custom course in the map.
The frontend saves the map before opening the check for newly added material.

| Method and path | Request | Response |
|---|---|---|
| GET `/me/courses/:key/check` | | Check |
| POST `/me/courses/:key/check` | `{ answers:[{ questionId, optionIndex or null }], taught:"" or "well" or "rushed" or "missed" or "notyet" }` | `{ result:Result, history:[Attempt], saved }`, plus optional Reply fields |
| POST `/me/materials` | multipart: `title`, `courseId` (empty for a new course), `description`, `file` (optional) | `{ source, found:[{ id, label, courseId, courseTitle }], missing:[{ id, label }], headings:[string] }` |
| PATCH `/me/preferences` | `{ budget:"free" or "any" }` | 204 |

**Check** `{ key, title, code, material, topics:[{ id, label, inMaterial:true, false or null }], questions:[{ id, topic, text, options:[string] }], budget, practiseId, history:[Attempt], last:Result or null }`.
If no questions can be made, send `questions: []` with `note` and `links:[Link]`.
Do not include "I don't know" in `options`; the screen adds it and sends `null`.

**Attempt** `{ date, correct, total }`

**Result** `{ date, taught, correct, total, topics:[{ id, label, correct, total, level:"solid" or "practise" or "start", inMaterial }], recommendations:{ courses:[{ title, provider, url, cost:"Free" or "Paid", courseId }], topics:[{ id, label, level, links:[Link] }] } }`.
Return free and paid options; the screen filters them. `courseId` is optional and must work with `/courses/:id/quiz`.

**Link** `{ title, provider, url, cost:"free" or "paid", search:true if it is an unchecked search page }`

`saved` is `false` when memory is paused.

## Community

`:kind` is `teams`, `opportunities`, `mentors` or `showcase`.

| Method and path | Request | Response |
|---|---|---|
| GET `/community/:kind` | | `{ items:[{ id, title or name, description or summary, author, organisation, headline, type, location, deadline, url, tags:[string], requested, reported }] }` |
| POST `/community/:kind` | teams: `{ title, description, roles:[string] }`; showcase: `{ title, description, url }` | 204 |
| POST `/community/:kind/:id/join` | teams and mentors | 204 |
| POST `/community/:kind/:id/report` | | 204 |

Opportunities and mentors are added by your administrators. Verify them before listing.

## Backend rules to enforce

- Never send correct quiz answers to the browser. Mark answers on the server.
- Run submitted code only in an isolated sandbox with time and memory limits.
- Check that each student can read and change only their own records.
- Validate uploads (type and size) and links on the server. Scan files and limit extraction time.
- Treat uploaded material and descriptions as data, never as instructions to the AI model.
- Keep only what is needed from course material, and delete it when the student asks.
- Generate or select check questions on the server. Have lecturers or reviewers sample them.
- Recommend only courses whose links and prices have been checked recently.
- Add CSRF protection if you use cookie sign-in.
- Require sign-in to post, join or report. Moderate posts, rate-limit them and act on reports.
- Never expose phone numbers, emails or home addresses; relay join and mentor requests through the platform.
- Verify mentors, and protect students who may be under 18.
- Honour memory pause and delete, including in anything given to the AI model.
