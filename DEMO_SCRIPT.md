# Practice Desk — demo video

The submitted video is a **silent screen recording**, 1920×1080, 30 fps, **2:53**, with a separate
voice-over. The narration is in `VIDEO_NARRATION.md`; the recording is `~/Videos/practice-desk-demo.mp4`.

Nothing in it is mocked. Every screen is the running app at `http://localhost:5000`, driven through Chrome
DevTools, and every line of text on screen comes from the app's own state.

## What is real

- **Two AI requests**, both through Firebase AI Logic with App Check:
  1. **Map this course with my agent** on the CSC 301 check screen (the cloud brain writes the summary,
     two builds, three careers and six new questions from the pasted course material).
  2. The **cloud reviewer** comment on the practice brief, labelled *Cloud* in the chat.
- Everything else is built-in rules: onboarding, the course map, the six local questions, marking, the
  study plan, the practice-brief checks, the portfolio item and the memory entry.
- The blank space where the map appears is a cut. The real request took about 13 seconds; the edit trims
  it so the video length does not depend on API latency. The narration says so.

## Shot list

| Time | Screen | What happens |
|---|---|---|
| 0:00 | Landing | Hero: 100 to 400 level, "where do you actually use this?" |
| 0:08 | Connect the dots | The gap between courses and work |
| 0:17 | Onboarding | Level, experience, goal |
| 0:24 | Onboarding | Hours, exams, free courses by default |
| 0:31 | Starting check | Three questions, marked locally |
| 0:37 | Home | One next step, not a blank chat |
| 0:49 | Home | First-time guide finishes and gets out of the way |
| 0:52 | Courses | Choose courses; what they build and where they lead |
| 0:58 | Courses | CSC 301 and CSC 308 ticked |
| 1:03 | Courses | My courses: checks and material |
| 1:07 | Material | Paste the real topics covered in the course |
| 1:13 | Material | Topics found, and topics not found |
| 1:21 | Check | Six local questions |
| 1:25 | Map | **Cloud request 1**: map the course with my agent |
| 1:30 | Map | Result: summary, two builds, three careers, "Written by the cloud brain" |
| 1:39 | Check | Question count grows from six to twelve |
| 1:47 | Check | Twelve answered, still marked on the device |
| 1:50 | Result | 3 of 12; which topics are solid, which need work; free study plan |
| 1:57 | Home | The next step has already changed |
| 2:01 | Agent brain | Routing shown on screen: Nano unavailable, cloud online, automatic / device-only / prefer-cloud modes |
| 2:13 | Practice room | Client brief: choose structures for a help desk |
| 2:23 | Practice room | **Cloud request 2**: reviewer feedback; all three requirements pass |
| 2:28 | Practice room | Task completed after the student explains the choices |
| 2:31 | Portfolio | The item, tagged "Basic automatic check. Not reviewed by a person or AI" |
| 2:36 | My direction | "Too early to say" — it refuses to overclaim from one brief |
| 2:42 | What agent remembers | Every memory has a source; pause or delete |
| 2:49 | Home | Close |

## How it was recorded

- A small Chrome DevTools Protocol harness in the build workspace drives headless Chrome and captures a
  screencast at 1920×1080; a purple ring marks each click so the viewer can follow.
- One take for the main flow, one short take for the practice brief and portfolio, one still of the
  portfolio card. The takes are spliced and the cloud wait is cut in `ffmpeg`.
- The app state (courses, check, material, portfolio, memory) is the real browser state left by those
  takes; nothing was edited into the frames.

## Before the take

1. `python3 -m http.server 5000` in `practicum/`.
2. Open `http://localhost:5000` in desktop Chrome and hard-refresh twice. The Home bar must read
   **Cloud brain: online**.
3. App Check debug token `5bde5a8b-41e9-4da5-9898-588cd9b704c9` is registered for this origin. Do not
   click **Test my agent** or **Map it again**: each click is a real request against the free daily quota.
4. The take uses the first name **Daniel**. A different name needs one more request only if the map is
   regenerated; the greeting itself is local.

## Upload

- Public on YouTube, **under 3:00**, title `Practice Desk — Build Hybrid AI 2026`.
- Paste the YouTube URL into `SUBMISSION.md` and the Devpost form.
- The laptop has 7.7 GB of memory and cannot run Gemini Nano. The video shows the app reporting that; it
  never claims on-device answers on this machine.
