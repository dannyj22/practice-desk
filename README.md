# Practice Desk

An agent that shows computer science students how their courses connect to real work, tests what they
understand, recommends what to study, and keeps working without internet.

## Hybrid AI
Firebase AI Logic hybrid inference: Gemini Nano in Chrome as the local brain and Gemini in the cloud for bigger
jobs. Built-in rules keep core features working when neither is available. Routing is described in
`BUILD_WITH_YOUR_AGENT.md` and implemented in `brain.js`.

## Run
1. `config.js` already has the Firebase web settings for project `agent-765bb`. For your own project,
   replace them and add your App Check site key.
2. `python3 -m http.server 5000`
3. Open `http://localhost:5000` in desktop Chrome.
4. Register the App Check debug token printed in the console (or set `self.FIREBASE_APPCHECK_DEBUG_TOKEN`).
5. For the local brain, enable `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input`, restart,
   then download it from Progress, Agent brain.

Without Firebase settings, the app runs on its built-in rules.

## Demo
`DEMO_SCRIPT.md` describes the recorded demo and `VIDEO_NARRATION.md` is its narration.
`SUBMISSION.md` is the Devpost entry.

## Privacy
Student data is stored in the browser. The cloud brain receives the question and related course details.
The "This device only" setting sends nothing to an AI service. Review Google's terms for the Gemini API plan in use.

Note: `config.js` contains the Firebase Web API key. It is public by design in Firebase web apps and is not a
secret; access to Firebase services is controlled by App Check and Firebase security rules. The repo holds no
service accounts, tokens or other credentials.

## Limits
AI answers and questions can be wrong and are labelled by source. Community posts stay on one device.
Preview check answers are visible in browser code.

## Licence
Apache License 2.0 (`LICENSE`). Bundled: pdf.js (Apache 2.0, `vendor/PDFJS-LICENSE`) and the Firebase JavaScript
SDK (Apache 2.0).
