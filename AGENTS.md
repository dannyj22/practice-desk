# Rules for anyone (person or AI) adding to this project

## Real content only
1. Never add dummy, sample or placeholder records: no invented students, names, posts, mentors, opportunities, testimonials, statistics, scores or conversations.
2. Never add "lorem ipsum", "coming soon" screens or buttons that do nothing.
3. Dynamic content comes from the backend (`client.js`) or from what the student enters.
4. If there is no data, show an honest empty state that tells the student what to do. Show loading and error states too.
5. Guide content (courses, projects, careers, practice briefs) is editorial. Check facts, and open every external link before adding it.
6. State how portfolio items were checked. Never call self-reported work verified.

## Student journey
7. Everything follows the student's level. Do not expect knowledge of courses they have not reached.
8. Build understanding gradually from levels, courses, work and stated likes. Say when it is too early to suggest a path.
9. Students can see, pause and delete what is remembered.
10. Check understanding before recommending a course. A check is a snapshot, not a grade, and gaps are never blamed on the student.
11. Respect the free or paid choice. Show free options until the student chooses otherwise.
12. Let students upload or describe their own course. Do not force it to match a guide course, and say what could not be read or tested.
13. Core features must work without internet. Route small jobs to the local brain and larger jobs to the cloud brain.
14. Label AI answers by source, say they can be wrong, and never send data to the cloud in "This device only" mode.

## Code
15. Escape every value from users or the backend; allow only http and https links.
16. A new feature needs: a call in `client.js`, the same behaviour in `local.js` (preview), an entry in `API.md`, and a test on phone and desktop widths.
17. `local.js` stores only what the student does. Do not seed it. Production uses `mode: 'api'` in `config.js`.
18. Make targeted changes and keep the existing design tokens in `styles.css`.
