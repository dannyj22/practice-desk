/* Practice Desk backend — one file, zero dependencies (Node 18+).
 *
 * Serves the frontend (index.html and friends) and the API in API.md from
 * one origin, so apiBase "/api" just works.
 *
 *   Run:   node server.js            → http://localhost:5173
 *   Needs: GEMINI_API_KEY in .env    → https://aistudio.google.com/apikey
 *
 * What is real: the Mentor, Reader, Client and Reviewer speak through
 * Gemini; practice briefs are generated and graded for the student's own
 * course; knowledge checks are marked on the server (answers never reach
 * the browser); course material is read on the server; every memory line
 * has a source and can be paused, deleted or wiped. Guide content — the
 * course list, question bank and learning links — is editorial, kept in
 * guide.json and bank.json, and open for lecturers to review.
 */

const http = require("http");
const fs = require("fs");
const fsp = require("fs/promises");
const path = require("path");
const crypto = require("crypto");
const { execFile } = require("child_process");

/* ── environment ─────────────────────────────────────────────── */
(function loadDotEnv() {
  try {
    const raw = fs.readFileSync(path.join(__dirname, ".env"), "utf8");
    for (const line of raw.split("\n")) {
      const m = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/.exec(line);
      if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2];
    }
  } catch {}
})();

const KEYS = (process.env.GEMINI_API_KEY || "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);
const PORT = Number(process.env.PORT) || 5173;
/* Tried in order: the first pair that answers is used. */
const MODELS = ["gemini-3-flash-preview", "gemini-3.8-flash", "gemini-3.5-flash-lite"];

if (!KEYS.length) {
  console.error("Missing GEMINI_API_KEY. Create .env with GEMINI_API_KEY=… (aistudio.google.com/apikey)");
  process.exit(1);
}

/* ── guide + question bank (editorial content) ───────────────── */
const GUIDE = JSON.parse(fs.readFileSync(path.join(__dirname, "guide.json"), "utf8"));
const BANK = JSON.parse(fs.readFileSync(path.join(__dirname, "bank.json"), "utf8"));
const course = (id) => GUIDE.courses.find((c) => c.id === id);
const topicsFor = (key) => BANK.topics.filter((t) => t.course === key);
const resourcesFor = (courseId) => BANK.resources.filter((r) => r.course === courseId);

/* ── small utilities ──────────────────────────────────────────── */
const uid = () => crypto.randomBytes(9).toString("base64url");
const today = () => new Date().toISOString().slice(0, 10);
const words = (t) => String(t || "").trim().split(/\s+/).filter(Boolean).length;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const T = { STRING: "STRING", INTEGER: "INTEGER", BOOLEAN: "BOOLEAN" };
const S = {
  str: { type: T.STRING },
  int: { type: T.INTEGER },
  bool: { type: T.BOOLEAN },
  obj: (properties, required) => ({ type: "OBJECT", properties, required }),
  arr: (items) => ({ type: "ARRAY", items }),
  opt: (schema) => ({ ...schema, nullable: true }),
};

/* ── Gemini ───────────────────────────────────────────────────── */
async function ask({ system, user, schema, temperature = 0.7 }) {
  const base = {
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: "user", parts: [{ text: user }] }],
  };

  const combos = [];
  for (const model of MODELS) for (const key of KEYS) combos.push({ model, key });

  let lastErr = null;
  for (const { model, key } of combos) {
    const lite = /lite/i.test(model);
    const payload = {
      ...base,
      generationConfig: {
        temperature,
        maxOutputTokens: 2000,
        ...(lite ? {} : { thinkingConfig: { thinkingBudget: 0 } }),
        ...(schema ? { responseMimeType: "application/json", responseSchema: schema } : {}),
      },
    };

    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
          {
            method: "POST",
            headers: { "content-type": "application/json", "x-goog-api-key": key },
            body: JSON.stringify(payload),
            signal: AbortSignal.timeout(30000),
          }
        );

        if (!res.ok) {
          let msg = "";
          try {
            msg = (await res.json()).error?.message || "";
          } catch {}
          if (res.status === 429) {
            if (/per day/i.test(msg)) {
              lastErr = new Error("This model's free daily limit is used up.");
              break;
            }
            lastErr = new Error(
              "The AI service hit its free-tier limit for a moment. It clears shortly — try again."
            );
            await sleep(attempt === 0 ? 15000 : 25000);
            continue;
          }
          if (res.status === 503) {
            lastErr = new Error("The AI service is busy right now. Try again in a moment.");
            break;
          }
          lastErr = new Error(msg || `The AI service answered ${res.status}.`);
          break;
        }

        const data = await res.json();
        const parts = data.candidates?.[0]?.content?.parts || [];
        const text = parts.map((p) => p.text || "").join("").trim();
        if (!text) {
          lastErr = new Error("The AI service returned an empty answer.");
          await sleep(500);
          continue;
        }
        if (!schema) return text;
        try {
          return JSON.parse(text);
        } catch {
          lastErr = new Error("The AI service returned something unreadable.");
          await sleep(500);
          continue;
        }
      } catch (e) {
        if (e.name === "TimeoutError" || e.name === "AbortError") {
          lastErr = new Error("The AI service took too long. Try again.");
          break;
        }
        lastErr = new Error("The AI service could not be reached. Check your connection.");
        await sleep(500);
      }
    }
  }
  throw lastErr || new Error("The AI service could not be reached.");
}

const HOUSE = [
  "You are one agent in a small team helping a computer-science student in Nigeria connect their courses to real use, projects and careers.",
  "Work at the student's level. Mention later courses only as a short preview, with no expectation to know them.",
  "Speak plainly and warmly. No markdown: no headings, bullets, bold or backticks.",
  "Use 1-3 short sentences. Be concrete.",
  "Never invent facts, people, organisations, opportunities, links, results or the student's history. Recommend only links given to you here.",
  "Never blame the student, and never judge a lecturer.",
  "You are an agent, not a person. Any name or fact given below belongs to the student, never to you.",
].join("\n");

/* ── session store ────────────────────────────────────────────── */
const DATA_DIR = path.join(__dirname, "data");
const UPLOAD_DIR = path.join(__dirname, "uploads");
fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const sessions = new Map();
const saveTimers = new Map();

function freshSession() {
  return {
    onboarded: false,
    profile: null,
    paused: false,
    memory: [],
    messages: [],
    suggestions: [],
    map: null,
    checks: {},
    tasks: {},
    portfolio: [],
    proven: {},
    posts: { teams: [], showcase: [] },
    joins: [],
    reports: [],
    seq: 0,
  };
}

function fileFor(sid) {
  return path.join(DATA_DIR, `${sid.replace(/[^a-zA-Z0-9_-]/g, "")}.json`);
}

async function getSession(sid) {
  if (sessions.has(sid)) return sessions.get(sid);
  let st = null;
  try {
    st = JSON.parse(await fsp.readFile(fileFor(sid), "utf8"));
  } catch {
    st = null;
  }
  const state = { ...freshSession(), ...(st || {}) };
  sessions.set(sid, state);
  return state;
}

function persist(sid) {
  clearTimeout(saveTimers.get(sid));
  saveTimers.set(
    sid,
    setTimeout(async () => {
      try {
        const st = sessions.get(sid);
        if (st) await fsp.writeFile(fileFor(sid), JSON.stringify(st));
      } catch (e) {
        console.error("could not save session:", e.message);
      }
    }, 250)
  );
}

/* ── the student's map (kept in the browser, backed up here) ──── */
const emptyMap = () => ({ updatedAt: 0, level: 0, courses: {}, custom: [], material: {}, builds: {} });
function mapOf(st) {
  const m = st.map;
  return {
    ...emptyMap(),
    ...(m && typeof m === "object" ? m : {}),
    courses: (m && m.courses) || {},
    custom: (m && m.custom) || [],
    material: (m && m.material) || {},
    builds: (m && m.builds) || {},
  };
}

const levelOf = (st) => Number(mapOf(st).level) || Number(st.profile?.studyLevel) || 0;
const topLevel = (st) => Math.min(levelOf(st) || 100, 400);
const reached = (st, id) => {
  const c = course(id);
  if (!c) return true;
  return c.level <= (levelOf(st) || 100) || !!mapOf(st).custom.some((x) => (x.links || []).includes(id));
};

/* ── memory ───────────────────────────────────────────────────── */
function remember(st, kind, ref, text, source, value) {
  if (st.paused) return null;
  st.memory = st.memory.filter((m) => !(m.kind === kind && m.ref === ref));
  const item = { id: `mem-${++st.seq}`, kind, ref, text, source, ...(value !== undefined ? { value } : {}) };
  st.memory.push(item);
  return item;
}
const recall = (st, kind, ref) => st.memory.find((m) => m.kind === kind && m.ref === ref);
function memoryLines(st) {
  if (st.paused) return "";
  const lines = st.memory.slice(-12).map((m) => `- ${m.text}`);
  return lines.length
    ? `Facts about the student (every line below describes the student, never you):\n${lines.join("\n")}`
    : "";
}

/* ── messages ────────────────────────────────────────────────── */
function push(st, msg) {
  const m = { id: `m-${++st.seq}`, at: Date.now(), ...msg };
  st.messages.push(m);
  return m;
}
const sug = (id, label, view) => ({ id, label, ...(view ? { view } : {}) });

/* ── checks: questions live on the server only ───────────────── */
function infoOf(st, key) {
  const m = mapOf(st);
  const g = course(key);
  if (g) {
    const mat = m.material[key];
    return {
      key,
      title: g.title,
      code: g.code,
      level: g.level,
      material: mat?.source || "",
      topics: topicsFor(key).map((t) => ({
        id: t.id,
        label: t.label,
        keys: t.keys,
        questions: t.questions,
        inMaterial: mat ? (mat.topics || []).includes(t.id) : null,
      })),
    };
  }
  const c = m.custom.find((x) => x.id === key);
  if (!c) return null;
  return {
    key,
    title: c.title,
    code: c.code || "Your course",
    custom: true,
    links: c.links || [],
    material: c.source || "",
    topics: BANK.topics
      .filter((t) => (c.topics || []).includes(t.id))
      .map((t) => ({ ...t, inMaterial: true })),
  };
}

const shuffled = ([text, right, ...wrongs], seed) => {
  const opts = [right, ...wrongs];
  let h = 2166136261;
  for (const ch of String(seed)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  const out = [...opts];
  for (let i = out.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (i + 1), 16777619) >>> 0;
    const j = h % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return { text, options: out, right: out.indexOf(right) };
};

function questionsFor(st, info) {
  const attempt = (st.checks[info.key] || []).length;
  return info.topics.flatMap((t) =>
    t.questions.map((q, n) => {
      const s = shuffled(q, `${t.id}${n}${attempt}`);
      return { id: `${t.id}#${n}`, topic: t.id, text: s.text, options: s.options, right: s.right };
    })
  );
}

const bandOf = (correct, total) => (correct === total ? "solid" : correct === 0 ? "start" : "practise");

function resultView(info, attempt) {
  const topics = info.topics
    .map((t) => {
      const r = attempt.topics.find((x) => x.id === t.id);
      return (
        r && {
          id: t.id,
          label: t.label,
          correct: r.correct,
          total: r.total,
          level: bandOf(r.correct, r.total),
          inMaterial: t.inMaterial,
        }
      );
    })
    .filter(Boolean);
  const weak = topics.filter((t) => t.level !== "solid").sort((a, b) => a.correct - b.correct);
  const courseIds = [...new Set(weak.map((t) => t.id.split(".")[0]))];
  return {
    date: attempt.date,
    taught: attempt.taught,
    correct: attempt.correct,
    total: attempt.total,
    topics,
    recommendations: {
      courses: courseIds.flatMap((id) =>
        resourcesFor(id).map((r) => ({
          title: r.title,
          provider: r.provider,
          url: r.url,
          cost: r.cost === "free" ? "Free" : "Paid",
          courseId: `res-${r.id}`,
        }))
      ),
      topics: weak.map((t) => ({
        id: t.id,
        label: t.label,
        level: t.level,
        links: [searchLink(t.label, "free"), searchLink(t.label, "paid")],
      })),
    },
  };
}

const searchLink = (label, cost) =>
  cost === "free"
    ? {
        title: `Search YouTube: ${label}`,
        provider: "Search results, not checked",
        url: `https://www.youtube.com/results?search_query=${encodeURIComponent(label + " tutorial")}`,
        cost,
        search: true,
      }
    : {
        title: `Search Udemy: ${label}`,
        provider: "Search results, not checked",
        url: `https://www.udemy.com/courses/search/?q=${encodeURIComponent(label)}`,
        cost,
        search: true,
      };

function checkView(st, key) {
  const info = infoOf(st, key);
  if (!info) return null;
  const history = st.checks[key] || [];
  const last = history[history.length - 1];
  return {
    key,
    title: info.title,
    code: info.code,
    material: info.material,
    topics: info.topics.map((t) => ({ id: t.id, label: t.label, inMaterial: t.inMaterial })),
    questions: questionsFor(st, info).map(({ id, topic, text, options }) => ({ id, topic, text, options })),
    budget: st.profile?.budget || "free",
    practiseId: practiseFor(st, key),
    history: history.map((h) => ({ date: h.date, correct: h.correct, total: h.total })),
    last: last ? resultView(info, last) : null,
    ...(info.topics.length
      ? {}
      : {
          note: "There are no questions for the topics in this course yet.",
          links: [searchLink(info.title, "free"), searchLink(info.title, "paid")],
        }),
  };
}

function practiseFor(st, key) {
  const ids = course(key) ? [key] : mapOf(st).custom.find((c) => c.id === key)?.links || [];
  return ids.find((id) => reached(st, id) && st.tasks[id]?.status !== "completed") || null;
}

/* ── finding topics in course material ────────────────────────── */
const escapeRe = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
function topicsIn(text, pool) {
  const need = words(text) < 80 ? 1 : 2;
  return pool.filter((t) =>
    [...new Set([...t.keys, t.label.toLowerCase()])].reduce(
      (n, k) =>
        n +
        (new RegExp(`(?<![a-z0-9])${escapeRe(k)}(?:s|es)?(?![a-z0-9])`, "i").test(text)
          ? k.includes(" ")
            ? 2
            : 1
          : 0),
      0
    ) >= need
  );
}
const headingsIn = (text) =>
  [
    ...new Set(
      text
        .split("\n")
        .map((l) => l.replace(/\s+/g, " ").replace(/^[\s•\-–*\d.)]+/, "").trim())
        .filter(
          (l) =>
            l.length >= 4 &&
            l.length <= 60 &&
            l.split(" ").length <= 7 &&
            /^[A-Z]/.test(l) &&
            !/[.,;:?]$/.test(l)
        )
    ),
  ].slice(0, 10);

function runTool(cmd, args) {
  return new Promise((resolve) => {
    execFile(cmd, args, { timeout: 25000, maxBuffer: 12 * 1024 * 1024 }, (err, stdout) =>
      resolve(err ? null : stdout)
    );
  });
}

/* read a PDF / Word / PowerPoint / text file into plain text */
async function extractText(file) {
  const name = (file.filename || "").toLowerCase();
  const tmp = path.join(UPLOAD_DIR, `read-${uid()}`);
  try {
    if (name.endsWith(".pdf")) {
      await fsp.writeFile(tmp, file.data);
      const out = await runTool("pdftotext", ["-l", "60", tmp, "-"]);
      return out || "";
    }
    if (name.endsWith(".docx")) {
      await fsp.writeFile(tmp, file.data);
      const xml = await runTool("unzip", ["-p", tmp, "word/document.xml"]);
      return xml ? xml.replace(/<[^>]+>/g, " ").replace(/&#\d+;/g, " ") : "";
    }
    if (name.endsWith(".pptx")) {
      await fsp.writeFile(tmp, file.data);
      const xml = await runTool("unzip", ["-p", tmp, "ppt/slides/slide1.xml"]);
      const xml2 = await runTool("unzip", ["-p", tmp, "ppt/slides/slide2.xml"]);
      const xml3 = await runTool("unzip", ["-p", tmp, "ppt/slides/slide3.xml"]);
      const xml4 = await runTool("unzip", ["-p", tmp, "ppt/slides/slide4.xml"]);
      const xml5 = await runTool("unzip", ["-p", tmp, "ppt/slides/slide5.xml"]);
      return [xml, xml2, xml3, xml4, xml5]
        .filter(Boolean)
        .join("\n")
        .replace(/<[^>]+>/g, " ")
        .replace(/&#\d+;/g, " ");
    }
    if (/\.(txt|md|csv)$/.test(name)) return file.data.toString("utf8");
    return "";
  } catch {
    return "";
  } finally {
    fsp.unlink(tmp).catch(() => {});
  }
}

/* ── agent pieces ─────────────────────────────────────────────── */
const levelName = (l) => (l >= 500 ? "a graduate" : `in ${l} level`);

function contextLines(st, ctx) {
  const m = mapOf(st);
  const level = Number(ctx?.level) || levelOf(st);
  const taking = Object.entries(ctx?.courses || {}).filter(([, v]) => v === "taking").map(([k]) => k);
  const courseNames = taking
    .map((id) => course(id)?.title)
    .filter(Boolean)
    .slice(0, 12);
  const done = Object.entries(ctx?.courses || {}).filter(([, v]) => v === "done").map(([k]) => k);
  const doneNames = done.map((id) => course(id)?.title).filter(Boolean).slice(0, 12);
  const custom = (ctx?.customCourses || m.custom || []).slice(0, 8).map((c) => c.title).filter(Boolean);
  const builds = (ctx?.builds || []).slice(0, 8);
  const parts = [
    level ? `The student is ${levelName(level)}.` : "The student has not said their level.",
    courseNames.length ? `Courses taking now: ${courseNames.join(", ")}.` : "",
    doneNames.length ? `Courses completed: ${doneNames.join(", ")}.` : "",
    custom.length ? `Their own courses: ${custom.join(", ")}.` : "",
    builds.length ? `Projects they are building: ${builds.join(", ")}.` : "",
  ].filter(Boolean);
  return parts.join("\n");
}

async function aiWelcome(st) {
  const p = st.profile || {};
  const goal = GUIDE.careers.find((g) => g.id === p.goalId);
  const user = [
    "Write the Mentor's first message to this student.",
    p.name ? `Their first name is ${p.name}. Use it once, warmly.` : "They did not give a name.",
    p.studyLevel ? `They are ${levelName(p.studyLevel)}.` : "",
    goal ? `They are interested in ${goal.title.toLowerCase()} work. Treat that as a hypothesis to test, not a promise.` : "",
    memoryLines(st),
    "Explain briefly what this desk does: it connects their courses to real work, checks what they actually understand, and helps them build proof of what they can do.",
    "End by asking them to add their courses on the map, or to tell you what they are taking now.",
  ]
    .filter(Boolean)
    .join("\n");

  const text = await ask({ system: HOUSE, user, temperature: 0.8 });
  push(st, { role: "agent", agent: "mentor", text, reason: "Based on your introduction." });
  st.suggestions = defaultsFor(st);
}

function defaultsFor(st) {
  if (!levelOf(st)) {
    return [100, 200, 300, 400, 500].map((l) =>
      sug(`level:${l}`, l === 500 ? "I have graduated" : `I am in ${l} level`)
    );
  }
  const m = mapOf(st);
  const unchecked = [
    ...m.custom.filter((c) => c.status === "taking" && (c.topics || []).length).map((c) => c.id),
    ...GUIDE.courses.filter((c) => m.courses[c.id] === "taking").map((c) => c.id),
  ]
    .filter((k) => !(st.checks[k] || []).length)
    .slice(0, 1)
    .map((k) => sug(`check:${k}`, `Check my ${(infoOf(st, k) || {}).title || "course"}`, `check/${k}`));
  const open = openCourses(st).slice(0, 2).map((c) => sug(`start:${c.id}`, `Practise ${c.title}`));
  return [...unchecked, ...open, sug("map", "Open my course map", "map")];
}

function openCourses(st) {
  const m = mapOf(st);
  const level = levelOf(st) || 100;
  return GUIDE.courses
    .filter((c) => c.level <= level && !st.tasks[c.id])
    .sort((a, b) => (m.courses[a.id] === "taking" ? -1 : 0) - (m.courses[b.id] === "taking" ? -1 : 0) || a.level - b.level);
}

async function aiRecommend(st) {
  const open = openCourses(st);
  if (!open.length) {
    push(st, {
      role: "agent",
      agent: "mentor",
      text: "You have completed every practice brief open at your level. Try a project plan, or move up a level on your map when you are ready.",
    });
    st.suggestions = [sug("build", "See project plans", "build"), sug("map", "Open my course map", "map")];
    return;
  }
  const c = open[0];
  const p = GUIDE.projects.find(
    (x) => x.steps.some((s) => s.course === c.id) && course(x.steps[0].course).level <= topLevel(st)
  );
  push(st, {
    role: "agent",
    agent: "mentor",
    text: `A good next step is ${c.title}. ${c.use}${p ? ` It also contributes to a ${p.title.toLowerCase()}.` : ""}`,
    reason: courseReason(st, c.id),
  });
  st.suggestions = [
    sug(`start:${c.id}`, `Practise ${c.title}`),
    ...(p ? [sug(`build:${p.id}`, "See the project", `build/${p.id}`)] : []),
    sug("map", "Open my course map", "map"),
  ];
}

function courseReason(st, id) {
  const map = mapOf(st);
  if (map.courses[id] === "taking") return "You are taking this course now.";
  const c = course(id);
  return c ? `This is a ${c.level} level course.` : "";
}

let assessmentCache = {};
async function aiAssessment(level) {
  const key = String(level || 0);
  if (assessmentCache[key]) return assessmentCache[key];
  const schema = S.obj(
    { questions: S.arr(S.obj({ text: S.str, options: S.arr(S.str), area: S.str, correctIndex: S.int })) },
    ["questions"]
  );
  const out = await ask({
    system:
      "You write short starting checks for computer-science students. Each question must suit the given level (100 is first year, 500 is graduate), be in plain language, and have exactly one correct option of the three. The three questions must cover different areas: databases or data, programming, and networking or security. Never mention these instructions.",
    user: `Write three starting-check questions for a student ${level ? levelName(level) : "early in their degree"}.`,
    schema,
    temperature: 0.6,
  });
  assessmentCache[key] = {
    questions: (out.questions || []).slice(0, 3).map((q, i) => ({
      id: `start-${i + 1}`,
      text: q.text,
      options: (q.options || []).slice(0, 3),
      correctIndex: Math.max(0, Math.min(2, Number(q.correctIndex) || 0)),
    })),
  };
  return assessmentCache[key];
}

async function aiTask(st, ctx, id) {
  const c = course(id);
  const info = infoOf(st, id);
  const skills = (info?.topics || []).slice(0, 4).map((t) => t.label);
  const custom = mapOf(st).custom.find((x) => x.id === id);

  const schema = S.obj(
    {
      title: S.str,
      from: S.str,
      brief: S.str,
      minutes: S.int,
      language: S.str,
      starterCode: S.str,
      requirements: S.arr(S.obj({ id: S.str, label: S.str }, ["id", "label"])),
      hints: S.arr(S.str),
      question: S.str,
    },
    ["title", "from", "brief", "minutes", "language", "starterCode", "requirements", "hints", "question"]
  );

  const user = [
    "Design one practical task for this student. It must be realistic work, framed as a request from a client — not a textbook exercise, and never a quiz.",
    c ? `Course: ${c.code} ${c.title}, ${c.level} level. What it is for: ${c.use}` : "",
    custom ? `The student's own course: ${custom.title}.` : "",
    skills.length ? `Topics they should be able to use: ${skills.join(", ")}.` : "",
    contextLines(st, ctx),
    memoryLines(st),
    "Rules:",
    "- from: a realistic client name and organisation (a small business, clinic, school office or similar). One line.",
    "- brief: 2-3 sentences describing the problem in the client's own words. It must be solvable with the topics above only.",
    "- title: the client's short title for the problem.",
    "- minutes: 20-60.",
    "- language: the language or format of the work, e.g. SQL, JavaScript, Plain text.",
    "- starterCode: a small starting point or an instruction comment in that language.",
    "- requirements: 4-5 short, separately checkable requirements, each one sentence, each with a short id.",
    "- hints: exactly 3 hints, from gentle to concrete. Never the full answer.",
    "- question: one question that asks the student to explain their main design choice.",
  ]
    .filter(Boolean)
    .join("\n");

  const out = await ask({ system: HOUSE + "\nYou are the Client agent.", user, schema, temperature: 0.8 });
  const reqs = (out.requirements || []).slice(0, 6).map((r, i) => ({
    id: r.id || `r${i + 1}`,
    label: r.label,
    status: "pending",
    feedback: "",
  }));
  if (reqs.length < 3) throw new Error("The task could not be planned properly. Try again.");

  return {
    id,
    courseTitle: c ? c.title : custom ? custom.title : "your course",
    title: out.title,
    from: out.from,
    brief: out.brief,
    minutes: Math.max(15, Math.min(90, Number(out.minutes) || 30)),
    language: out.language || "Plain text",
    starterCode: out.starterCode || "",
    work: out.starterCode || "",
    requirements: reqs,
    hintsAll: (out.hints || []).slice(0, 3),
    hints: [],
    status: "active",
    question: out.question,
    tries: 0,
    checks: 0,
    explanation: "",
  };
}

async function aiGrade(st, task) {
  const schema = S.obj(
    {
      results: S.arr(S.obj({ id: S.str, passed: S.bool, feedback: S.str }, ["id", "passed", "feedback"])),
      note: S.str,
    },
    ["results", "note"]
  );
  const user = [
    "Grade the student's work against every requirement. Be strict but fair: only pass a requirement the work clearly meets.",
    `The task: ${task.title}.`,
    `The brief: ${task.brief}`,
    "Requirements:",
    ...task.requirements.map((r, i) => `${i + 1}. [${r.id}] ${r.label}`),
    "",
    "The student's work:",
    (task.work || "(empty)").slice(0, 6000),
    "",
    "For each requirement return id, passed and a one-sentence feedback. If it fails, point at what to improve without writing the answer for them. note: one short sentence about the work overall.",
    memoryLines(st),
  ].join("\n");
  return ask({ system: HOUSE + "\nYou are the Reviewer agent.", user, schema, temperature: 0.2 });
}

async function aiExplain(st, task, text) {
  const schema = S.obj({ accepted: S.bool, feedback: S.str }, ["accepted", "feedback"]);
  const user = [
    "The student passed every requirement of their task. Before it counts as proof, they must explain their choices in their own words.",
    `The question: ${task.question}`,
    "The student's work:",
    (task.work || "").slice(0, 3000),
    `Their explanation: "${text}"`,
    "Accept it only if the explanation shows they understand the main choice they made. Never accept an empty or vague answer.",
    memoryLines(st),
  ].join("\n");
  return ask({ system: HOUSE + "\nYou are the Reviewer agent.", user, schema, temperature: 0.2 });
}

async function aiReply(st, ctx, text, extra = "") {
  const done = Object.values(st.tasks).filter((t) => t.status === "completed").length;
  const user = [
    "You are the Mentor. The student said something that needs a direct, helpful answer in 1-3 short sentences.",
    contextLines(st, ctx),
    `Completed practice briefs so far: ${done}.`,
    "If they ask why a course matters, give one concrete use and offer a small next step. If they seem lost, suggest adding their courses on the map, or taking a check on My courses.",
    memoryLines(st),
    extra,
    `The student says: "${text}"`,
  ].join("\n");
  return ask({ system: HOUSE, user, temperature: 0.7 });
}

/* ── HTTP plumbing ───────────────────────────────────────────── */
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".pdf": "application/pdf",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
};

function send(res, status, body, headers = {}) {
  res.writeHead(status, headers);
  res.end(body);
}
function sendJSON(res, status, obj) {
  send(res, status, JSON.stringify(obj), { "content-type": "application/json" });
}
function fail(res, status, message) {
  sendJSON(res, status, { message });
}

function readBody(req, limit = 12 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (c) => {
      size += c.length;
      if (size > limit) {
        reject(new Error("That upload is too large."));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

function parseCookies(header) {
  const out = {};
  for (const part of String(header || "").split(";")) {
    const i = part.indexOf("=");
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

function parseMultipart(buf, contentType) {
  const m = /boundary=(?:"([^"]+)"|([^;]+))/i.exec(contentType || "");
  const fields = {};
  const files = {};
  if (!m) return { fields, files };
  const delim = Buffer.from("--" + (m[1] || m[2]).trim());
  let pos = buf.indexOf(delim);
  while (pos !== -1) {
    const next = buf.indexOf(delim, pos + delim.length);
    if (next === -1) break;
    let chunk = buf.slice(pos + delim.length, next);
    if (chunk.slice(0, 2).toString("latin1") === "\r\n") chunk = chunk.slice(2);
    if (chunk.slice(-2).toString("latin1") === "\r\n") chunk = chunk.slice(0, -2);
    const headEnd = chunk.indexOf("\r\n\r\n");
    if (headEnd !== -1) {
      const head = chunk.slice(0, headEnd).toString("latin1");
      const body = chunk.slice(headEnd + 4);
      const name = /name="([^"]*)"/i.exec(head)?.[1];
      const filename = /filename="([^"]*)"/i.exec(head)?.[1];
      const type = /content-type:\s*([^\r\n]+)/i.exec(head)?.[1] || "";
      if (filename !== undefined) files[name] = { filename, contentType: type, data: body };
      else if (name) fields[name] = body.toString("utf8");
    }
    pos = next;
  }
  return { fields, files };
}

function serveStatic(req, res, urlPath) {
  (async () => {
    let base = __dirname;
    let rel = decodeURIComponent(urlPath.split("?")[0]);
    if (rel.startsWith("/uploads/")) {
      base = UPLOAD_DIR;
      rel = rel.slice("/uploads/".length);
    }
    if (rel === "/" || rel === "") rel = "/index.html";
    const file = path.normalize(path.join(base, rel));
    if (!file.startsWith(base)) return fail(res, 403, "Not allowed.");
    try {
      const data = await fsp.readFile(file);
      const ext = path.extname(file).toLowerCase();
      send(res, 200, data, { "content-type": MIME[ext] || "application/octet-stream" });
    } catch {
      fail(res, 404, "Not found.");
    }
  })();
}

async function ensureSession(req, res) {
  const cookies = parseCookies(req.headers.cookie);
  let sid = cookies.pd_sid;
  if (!sid || !/^[a-zA-Z0-9_-]+$/.test(sid)) {
    sid = uid();
    res.setHeader("Set-Cookie", `pd_sid=${sid}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000`);
  }
  return { sid, st: await getSession(sid) };
}

function replyOf(st, messages) {
  return {
    messages: messages.filter((x) => x.id && x.role !== "note"),
    suggestions: st.suggestions,
  };
}
function withNotes(out, replyMessages) {
  const notes = replyMessages
    .filter((x) => x.role === "note")
    .map((x) => ({ id: x.id, role: "agent", agent: "mentor", memoryNote: x.memoryNote }));
  return { ...out, messages: [...out.messages, ...notes] };
}
const note = (st, text) => ({ id: `note-${++st.seq}`, role: "note", memoryNote: text });

/* ── the API ──────────────────────────────────────────────────── */
async function api(req, res, url) {
  const route = `${req.method} ${url.pathname.replace(/\/+$/, "")}`;
  const parts = url.pathname.split("/").filter(Boolean);
  const p = (i) => parts[i] || "";

  const { sid, st } = await ensureSession(req, res);
  const body = async () => {
    const raw = await readBody(req);
    if (!raw.length) return {};
    const type = req.headers["content-type"] || "";
    if (type.includes("application/json")) {
      try {
        return JSON.parse(raw.toString("utf8"));
      } catch {
        throw new Error("The request was not valid JSON.");
      }
    }
    return { __raw: raw, __type: type };
  };

  switch (route) {
    /* session + onboarding ------------------------------------ */
    case "GET /api/session": {
      sendJSON(res, 200, { onboarded: !!st.onboarded });
      return;
    }
    case "GET /api/options": {
      sendJSON(res, 200, { goals: GUIDE.careers.map((c) => ({ id: c.id, label: c.title })) });
      return;
    }
    case "GET /api/assessment": {
      const level = Number(url.searchParams.get("level")) || 0;
      const a = await aiAssessment(level);
      sendJSON(res, 200, {
        questions: a.questions.map((q) => ({ id: q.id, text: q.text, options: q.options })),
      });
      return;
    }
    case "POST /api/onboarding": {
      const data = await body();
      const a = await aiAssessment(data.studyLevel);
      st.profile = data.skipped
        ? { name: "", studyLevel: 0, level: "", goalId: "", hours: 6, exams: false, budget: "", skipped: true }
        : {
            name: String(data.name || "").slice(0, 60),
            studyLevel: Number(data.studyLevel) || 0,
            level: String(data.level || ""),
            goalId: String(data.goalId || ""),
            hours: Number(data.hoursPerWeek) || 6,
            exams: !!data.examsNow,
            budget: data.budget === "any" ? "any" : "free",
            skipped: false,
          };

      if (!data.skipped) {
        if (st.profile.name) remember(st, "name", "name", `Your name is ${st.profile.name}`, "Your introduction");
        if (st.profile.studyLevel)
          remember(
            st,
            "level",
            "level",
            st.profile.studyLevel >= 500 ? "You have graduated" : `You are in ${st.profile.studyLevel} level`,
            "Your journey"
          );
        if (st.profile.level) remember(st, "experience", "experience", `Experience: ${st.profile.level.toLowerCase()}`, "Your introduction");
        remember(st, "time", "time", `${st.profile.hours} practice ${st.profile.hours === 1 ? "hour" : "hours"} a week`, "Your introduction");
        if (st.profile.exams) remember(st, "exam", "exam", "Exams are on, so keep tasks light", "Your introduction");
        const goal = GUIDE.careers.find((g) => g.id === st.profile.goalId);
        if (goal) remember(st, "goal", "goal", `Your stated goal: ${goal.title.toLowerCase()} work`, "Your introduction");
        remember(
          st,
          "budget",
          "budget",
          st.profile.budget === "any" ? "You are open to free and paid courses" : "You prefer free learning resources",
          "Your choice"
        );
        for (const ans of data.answers || []) {
          const q = a.questions.find((x) => x.id === ans.questionId);
          if (!q) continue;
          remember(
            st,
            "start",
            q.id,
            `Starting check: ${ans.optionIndex === q.correctIndex ? "answered correctly" : "new to you"}`,
            "Your introduction"
          );
        }
      }

      st.onboarded = true;
      st.messages = [];
      await aiWelcome(st);
      persist(sid);
      send(res, 204, "");
      return;
    }

    /* chat ----------------------------------------------------- */
    case "GET /api/messages": {
      const open = Object.values(st.tasks).find((t) => t.status !== "completed");
      if (open && !st.suggestions.length)
        st.suggestions = [
          sug(`hint:${open.id}`, "Give me a hint"),
          ...(infoOf(st, open.id)?.topics.length
            ? [sug(`check:${open.id}`, `Check my ${open.courseTitle}`, `check/${open.id}`)]
            : []),
          ...(resourcesFor(open.id).length ? [sug(`learn:${open.id}`, "Where can I learn this?")] : []),
        ];
      sendJSON(res, 200, { messages: st.messages, suggestions: st.suggestions });
      return;
    }
    case "POST /api/messages": {
      const data = await body();
      const text = String(data.text || "").trim();
      if (!text) throw new Error("Write a message first.");
      const ctx = data.context || {};

      const replyMessages = [];
      replyMessages.push(push(st, { role: "student", text }));

      const sugId = String(data.suggestionId || "");
      const task = data.taskId ? st.tasks[data.taskId] : Object.values(st.tasks).find((t) => t.status !== "completed");
      let openTaskId;

      if (sugId.startsWith("feel:")) {
        const [, sentiment, courseId] = sugId.split(":");
        await handleFeel(st, sentiment, courseId || task?.id || "", replyMessages);
      } else if (sugId.startsWith("hint:") && task) {
        if (task.hints.length >= task.hintsAll.length) {
          replyMessages.push(
            push(st, { role: "agent", agent: "mentor", text: "You have seen all the hints. They are in your workspace." })
          );
        } else {
          const hint = task.hintsAll[task.hints.length];
          task.hints.push(hint);
          replyMessages.push(
            push(st, {
              role: "agent",
              agent: "mentor",
              text: `Hint ${task.hints.length} is in your workspace: ${hint}`,
              reason: `Hint ${task.hints.length} of ${task.hintsAll.length}.`,
            })
          );
        }
        st.suggestions = [sug(`hint:${task.id}`, "Give me a hint")];
      } else if (sugId.startsWith("start:")) {
        const id = sugId.split(":")[1];
        openTaskId = await startTask(st, ctx, id, replyMessages);
      } else if (sugId.startsWith("learn:")) {
        const id = sugId.split(":")[1];
        const list = resourcesFor(id);
        replyMessages.push(
          push(st, {
            role: "agent",
            agent: "scout",
            text: "Pick one practical resource. When you finish it, prove what you learned on the Learn screen.",
            resources: list.map((r) => ({ title: r.title, provider: r.provider, url: r.url, courseId: `res-${r.id}` })),
            reason: "Recommended from a small catalog of real, checked resources.",
          })
        );
        st.suggestions = [sug("learn", "Open the Learn screen", "learn")];
      } else if (sugId.startsWith("level:")) {
        const l = Number(sugId.split(":")[1]) || 100;
        const mem = remember(st, "level", "level", l >= 500 ? "You have graduated" : `You are in ${l} level`, "Your journey");
        if (mem) replyMessages.push(note(st, mem.text));
        replyMessages.push(
          push(st, {
            role: "agent",
            agent: "mentor",
            text: `Noted: you are ${levelName(l)}. I will keep suggestions to what you have reached, and show what comes next only as a preview.`,
          })
        );
        st.suggestions = defaultsFor(st);
      } else if (sugId === "next") {
        await aiRecommend(st);
      } else {
        // free text: the Mentor answers, grounded in the student's own context
        const reply = await aiReply(st, ctx, text);
        replyMessages.push(
          push(st, { role: "agent", agent: "mentor", text: reply, reason: "Answered from your courses, your work and what your agent remembers." })
        );
        if (!st.suggestions.length) st.suggestions = defaultsFor(st);
      }

      persist(sid);
      const out = withNotes(replyOf(st, replyMessages), replyMessages);
      if (task) out.task = taskView(task);
      if (openTaskId) out.openTaskId = openTaskId;
      sendJSON(res, 200, out);
      return;
    }

    /* my courses ----------------------------------------------- */
    case "GET /api/topics": {
      const m = mapOf(st);
      const row = (key, extra) => {
        const info = infoOf(st, key);
        const h = st.checks[key];
        const last = h?.[h.length - 1];
        const view = last && info ? resultView(info, last) : null;
        return {
          id: key,
          title: info?.title || key,
          course: info?.code || "",
          material: info?.material || "",
          canCheck: (info?.topics || []).length > 0,
          lastCheck: view
            ? {
                correct: view.correct,
                total: view.total,
                date: view.date,
                weak: view.topics.filter((t) => t.level !== "solid").map((t) => t.label),
              }
            : null,
          ...extra,
        };
      };
      const out = [
        ...m.custom.map((c) => {
          const practise = (c.links || []).find((id) => st.tasks[id]?.status !== "completed");
          return row(c.id, {
            custom: true,
            skills: (infoOf(st, c.id)?.topics || []).map((t) => t.label),
            status: c.status === "done" ? "Course completed" : "Taking now",
            practiseId: practise || null,
          });
        }),
        ...GUIDE.courses
          .filter((c) => m.courses[c.id])
          .map((c) =>
            row(c.id, {
              custom: false,
              skills: [c.use],
              status:
                st.tasks[c.id]?.status === "completed"
                  ? "Practice completed"
                  : m.courses[c.id] === "taking"
                    ? "Taking now"
                    : "Course completed",
              practiseId: c.id,
            })
          ),
      ];
      sendJSON(res, 200, { topics: out });
      return;
    }

    /* map backup ----------------------------------------------- */
    case "GET /api/me/map": {
      sendJSON(res, 200, mapOf(st));
      return;
    }
    case "PUT /api/me/map": {
      const data = await body();
      if (data && typeof data === "object" && !data.__raw) st.map = data;
      persist(sid);
      send(res, 204, "");
      return;
    }

    case "POST /api/me/level": {
      const data = await body();
      const l = Number(data.level) || 0;
      const out = {};
      if (l) {
        const mem = remember(st, "level", "level", l >= 500 ? "You have graduated" : `You are in ${l} level`, "Your journey");
        const replyMessages = [];
        if (mem) replyMessages.push(note(st, mem.text));
        replyMessages.push(
          push(st, {
            role: "agent",
            agent: "mentor",
            text: `Noted: you are ${levelName(l)}. I will keep suggestions to what you have reached.`,
          })
        );
        st.suggestions = defaultsFor(st);
        Object.assign(out, withNotes(replyOf(st, replyMessages), replyMessages), { level: l });
      }
      persist(sid);
      sendJSON(res, 200, out);
      return;
    }

    case "PATCH /api/me/preferences": {
      const data = await body();
      const b = data.budget === "any" ? "any" : "free";
      if (st.profile) st.profile.budget = b;
      remember(
        st,
        "budget",
        "budget",
        b === "any" ? "You are open to free and paid courses" : "You prefer free learning resources",
        "Your choice"
      );
      persist(sid);
      send(res, 204, "");
      return;
    }

    case "POST /api/me/materials": {
      const raw = await readBody(req);
      const { fields, files } = parseMultipart(raw, req.headers["content-type"]);
      const key = String(fields.courseId || "");
      const described = String(fields.description || "").trim();
      const file = files.file;

      if (file && file.data.length > 10 * 1024 * 1024) throw new Error("Choose a file smaller than 10 MB.");
      let text = described;
      let source = described ? "Your description" : "";
      if (file && file.data.length) {
        const extracted = await extractText(file);
        if (words(extracted) < 3 && !described)
          throw new Error(
            `The file could not be read${extracted ? " fully" : ""}. Add a few words about what the course covers.`
          );
        text = `${extracted}\n${described}`.trim();
        source = `File: ${file.filename}`;
      }
      if (words(text) < 3) throw new Error("Choose a file, or write a few words about what the course covers.");

      const pool = course(key) ? topicsFor(key) : BANK.topics;
      const found = topicsIn(text, pool);
      sendJSON(res, 200, {
        source,
        found: found.map((t) => ({
          id: t.id,
          label: t.label,
          courseId: t.course,
          courseTitle: course(t.course)?.title || t.course,
        })),
        missing: course(key)
          ? pool.filter((t) => !found.includes(t)).map((t) => ({ id: t.id, label: t.label }))
          : [],
        headings: headingsIn(text),
      });
      return;
    }

    case "GET /api/courses": {
      const budget = st.profile?.budget === "any" ? "any" : "free";
      sendJSON(res, 200, {
        budget,
        courses: BANK.resources.map((r) => ({
          id: `res-${r.id}`,
          topic: course(r.course)?.title || r.course,
          title: r.title,
          provider: r.provider,
          url: r.url,
          duration: "",
          cost: r.cost === "free" ? "Free" : "Paid",
          proven: !!st.proven[`res-${r.id}`],
        })),
      });
      return;
    }

    case "GET /api/path": {
      sendJSON(res, 200, pathData(st));
      return;
    }
    case "GET /api/portfolio": {
      sendJSON(res, 200, {
        name: st.profile?.name || "",
        items: st.portfolio.map((x) => ({
          id: x.id,
          type: x.type,
          title: x.title,
          date: x.date,
          summary: x.summary,
          verification: x.verification,
          work: x.work || "",
          link: x.link || "",
          fileUrl: x.fileUrl || "",
        })),
      });
      return;
    }
    case "GET /api/portfolio/export": {
      const L = [
        `PORTFOLIO${st.profile?.name ? `: ${st.profile.name}` : ""}`,
        "",
        "PRACTICAL TASKS (requirements checked by the Reviewer agent)",
      ];
      st.portfolio
        .filter((x) => x.type === "Practical task")
        .forEach((x) => L.push("", x.title, x.summary, x.work));
      L.push("", "COURSES (quiz marked on the server; study is self-reported)");
      st.portfolio
        .filter((x) => x.type === "Course proof")
        .forEach((x) =>
          L.push("", x.title, x.summary, x.link ? `Proof link: ${x.link}` : "", x.fileUrl ? `Attachment: ${x.fileUrl}` : "")
        );
      send(res, 200, L.join("\n"), {
        "content-type": "text/plain; charset=utf-8",
        "content-disposition": `attachment; filename="portfolio.txt"`,
      });
      return;
    }

    case "GET /api/memory": {
      sendJSON(res, 200, {
        paused: !!st.paused,
        items: st.memory.map((m) => ({ id: m.id, text: m.text, source: m.source })),
      });
      return;
    }
    case "PATCH /api/memory": {
      const data = await body();
      st.paused = !!data.paused;
      persist(sid);
      send(res, 204, "");
      return;
    }
    case "DELETE /api/memory": {
      st.memory = [];
      persist(sid);
      send(res, 204, "");
      return;
    }

    default:
      break;
  }

  /* parameterised routes -------------------------------------- */
  const par = parts.slice(1); // after "api"

  /* knowledge checks */
  if (par[0] === "me" && par[1] === "courses" && par[3] === "check") {
    const key = par[2];
    const info = infoOf(st, key);
    if (!info) throw new Error("That course was not found.");
    if (info.level && !reached(st, key)) throw new Error(`${info.title} comes at ${info.level} level.`);

    if (req.method === "GET") {
      const view = checkView(st, key);
      if (!view) throw new Error("That course was not found.");
      sendJSON(res, 200, view);
      return;
    }
    if (req.method === "POST") {
      const data = await body();
      if (!info.topics.length) throw new Error("There is nothing to check for this course yet.");
      const qs = questionsFor(st, info);
      const answers = data.answers || [];
      const marked = qs.map((q) => ({
        topic: q.topic,
        ok: answers.find((a) => a.questionId === q.id)?.optionIndex === q.right,
      }));
      const attempt = {
        date: today(),
        taught: data.taught || "",
        total: qs.length,
        correct: marked.filter((x) => x.ok).length,
        topics: info.topics.map((t) => ({
          id: t.id,
          total: t.questions.length,
          correct: marked.filter((x) => x.topic === t.id && x.ok).length,
        })),
      };
      const view = resultView(info, attempt);
      const weak = view.topics.filter((t) => t.level !== "solid").sort((a, b) => a.correct - b.correct);

      const replyMessages = [];
      let saved = true;
      if (!st.paused) {
        (st.checks[key] ||= []).push(attempt);
        if (st.checks[key].length > 10) st.checks[key].shift();
        const mem = remember(
          st,
          "knowledge",
          key,
          `${info.title} check: ${attempt.correct} of ${attempt.total}${weak.length ? `. To strengthen: ${weak.map((t) => t.label.toLowerCase()).join(", ")}` : ""}`,
          "Your check",
          attempt.correct * 2 < attempt.total || weak.some((t) => t.level === "start") ? "low" : "ok"
        );
        if (mem) replyMessages.push(note(st, mem.text));
      } else {
        saved = false;
      }

      const rough =
        ["rushed", "missed", "notyet"].includes(data.taught) && weak.length
          ? " Gaps are expected when a topic is rushed or not taught. They say nothing about your ability."
          : "";
      replyMessages.push(
        push(st, {
          role: "agent",
          agent: "mentor",
          text: `You answered ${attempt.correct} of ${attempt.total} in ${info.title}. ${weak.length ? `Start with ${weak[0].label.toLowerCase()}.` : "These basics look solid. Try applying them next."}${rough}`,
          reason: "A short check shows only part of what you know.",
        })
      );
      const ids = [...new Set(weak.map((t) => t.id.split(".")[0]))];
      st.suggestions = [
        ...ids
          .filter((id) => resourcesFor(id).length && reached(st, id))
          .slice(0, 2)
          .map((id) => sug(`learn:${id}`, `Learn ${course(id)?.title || id}`)),
        ...(infoOf(st, key)?.topics.length ? [sug(`check:${key}`, `Check my ${info.title} again`, `check/${key}`)] : []),
        sug("next", "What should I do now?"),
      ];

      persist(sid);
      const out = withNotes(replyOf(st, replyMessages), replyMessages);
      out.result = view;
      out.history = (st.checks[key] || []).map((h) => ({ date: h.date, correct: h.correct, total: h.total }));
      out.saved = saved;
      sendJSON(res, 200, out);
      return;
    }
  }

  /* community */
  if (par[0] === "community" && ["teams", "opportunities", "mentors", "showcase"].includes(par[1])) {
    const kind = par[1];
    if (req.method === "GET" && par.length === 2) {
      const own =
        kind === "teams" || kind === "showcase"
          ? (st.posts[kind] || []).map((x) => ({ ...x, own: true }))
          : [];
      sendJSON(res, 200, { items: own });
      return;
    }
    if (req.method === "POST" && par.length === 2) {
      const data = await body();
      const title = String(data.title || "").trim();
      const description = String(data.description || "").trim();
      if (words(title) < 2) throw new Error("Give your post a clear title.");
      if (words(description) < 5) throw new Error("Say a little more so others understand it.");
      if (!["teams", "showcase"].includes(kind)) throw new Error("These are added by the administrators.");
      st.posts[kind].push({
        id: `post-${++st.seq}`,
        title: title.slice(0, 100),
        description: description.slice(0, 1000),
        ...(kind === "teams" ? { roles: (data.roles || []).slice(0, 5).map(String) } : { url: String(data.url || "") }),
        author: st.profile?.name || "You",
        requested: 0,
        reported: false,
      });
      persist(sid);
      send(res, 204, "");
      return;
    }
    if (req.method === "POST" && par[3] === "join") {
      const item = (st.posts[par[1]] || []).find((x) => x.id === par[2]);
      if (item) item.requested = (item.requested || 0) + 1;
      persist(sid);
      send(res, 204, "");
      return;
    }
    if (req.method === "POST" && par[3] === "report") {
      st.reports.push({ kind: par[1], id: par[2] });
      persist(sid);
      send(res, 204, "");
      return;
    }
    if (req.method === "DELETE" && par.length === 3) {
      st.posts[par[1]] = (st.posts[par[1]] || []).filter((x) => x.id !== par[2]);
      persist(sid);
      send(res, 204, "");
      return;
    }
  }

  /* tasks */
  if (par[0] === "topics" && par[2] === "task" && req.method === "POST") {
    const replyMessages = [];
    const open = await startTask(st, {}, par[1], replyMessages);
    if (!open) throw new Error("There is no practice brief for that course yet.");
    persist(sid);
    const out = withNotes(replyOf(st, replyMessages), replyMessages);
    out.taskId = open;
    out.openTaskId = open;
    sendJSON(res, 200, out);
    return;
  }

  if (par[0] === "tasks" && par[1]) {
    const task = st.tasks[par[1]];
    if (!task) throw new Error("That task was not found.");

    if (req.method === "GET" && par.length === 2) {
      sendJSON(res, 200, taskView(task));
      return;
    }
    if (req.method === "PUT" && par[2] === "work") {
      const data = await body();
      if (task.status !== "completed") {
        task.work = String(data.work ?? "").slice(0, 20000);
        if (task.work !== data.work) {
          /* work changed: previous results no longer apply */
          task.requirements.forEach((r) => {
            r.status = "pending";
            r.feedback = "";
          });
          if (task.status === "needs_explanation") task.status = "active";
        }
      }
      persist(sid);
      send(res, 204, "");
      return;
    }
    if (req.method === "POST" && par[2] === "check") {
      const data = await body();
      task.work = String(data.work ?? task.work).slice(0, 20000);
      if (!task.work.trim()) throw new Error("Write your answer first.");
      const replyMessages = [];
      task.checks++;

      const graded = await aiGrade(st, task);
      const byId = Object.fromEntries((graded.results || []).map((r) => [r.id, r]));
      let allPass = true;
      for (const r of task.requirements) {
        const g = byId[r.id];
        r.status = g ? (g.passed ? "passed" : "failed") : "pending";
        r.feedback = g ? g.feedback : "";
        if (r.status !== "passed") allPass = false;
      }
      const good = task.requirements.filter((r) => r.status === "passed").length;

      if (!allPass) {
        const first = task.requirements.find((r) => r.status !== "passed");
        replyMessages.push(
          push(st, {
            role: "agent",
            agent: "reviewer",
            text: `${good} of ${task.requirements.length} requirements pass. ${first ? `Improve next: ${first.label.toLowerCase()} — ${first.feedback}` : graded.note}`,
            reason: `Attempt ${task.checks}. Only the first gap is shown so you can focus.`,
          })
        );
        st.suggestions = [
          sug(`hint:${task.id}`, "Give me a hint"),
          ...(resourcesFor(task.id).length ? [sug(`learn:${task.id}`, "Where can I learn this?")] : []),
        ];
      } else {
        task.status = "needs_explanation";
        replyMessages.push(
          push(st, {
            role: "agent",
            agent: "reviewer",
            text: `All requirements pass. Now explain, in at least 15 words: ${task.question}`,
            reason: "Explaining your choices shows the understanding is yours.",
          })
        );
        st.suggestions = [];
      }
      persist(sid);
      const out = withNotes(replyOf(st, replyMessages), replyMessages);
      out.task = taskView(task);
      sendJSON(res, 200, out);
      return;
    }
    if (req.method === "POST" && par[2] === "hint") {
      const replyMessages = [];
      if (task.hints.length < task.hintsAll.length) {
        const hint = task.hintsAll[task.hints.length];
        task.hints.push(hint);
        replyMessages.push(
          push(st, {
            role: "agent",
            agent: "mentor",
            text: `Hint ${task.hints.length} is in your workspace: ${hint}`,
            reason: `Hint ${task.hints.length} of ${task.hintsAll.length}.`,
          })
        );
      } else {
        replyMessages.push(
          push(st, { role: "agent", agent: "mentor", text: "You have seen all the hints. They are in your workspace." })
        );
      }
      st.suggestions = [sug(`hint:${task.id}`, "Give me a hint")];
      persist(sid);
      const out = withNotes(replyOf(st, replyMessages), replyMessages);
      out.task = taskView(task);
      sendJSON(res, 200, out);
      return;
    }
    if (req.method === "POST" && par[2] === "explanation") {
      const data = await body();
      const text = String(data.text || "").trim();
      if (task.status !== "needs_explanation") throw new Error("Your work changed. Check it again first.");
      if (words(text) < 15) throw new Error(`Explain in at least 15 words. You have ${words(text)}.`);
      const verdict = await aiExplain(st, task, text);
      const replyMessages = [];
      if (!verdict.accepted) {
        replyMessages.push(
          push(st, { role: "agent", agent: "reviewer", text: verdict.feedback || "Explain the main choice you made and why." })
        );
        persist(sid);
        const out = withNotes(replyOf(st, replyMessages), replyMessages);
        out.task = taskView(task);
        sendJSON(res, 200, out);
        return;
      }
      await completeTask(st, task, text, replyMessages);
      persist(sid);
      const out = withNotes(replyOf(st, replyMessages), replyMessages);
      out.task = taskView(task);
      sendJSON(res, 200, out);
      return;
    }
  }

  /* course proofs (learn screen) */
  if (par[0] === "courses" && par[2] === "quiz" && req.method === "GET") {
    const rid = String(par[1]).replace(/^res-/, "");
    const r = BANK.resources.find((x) => x.id === rid);
    if (!r) throw new Error("That course is not in the catalog.");
    const quiz = await aiQuiz(r);
    sendJSON(res, 200, {
      minWords: quiz.minWords,
      questions: quiz.questions.map((q) => ({ id: q.id, text: q.text, options: q.options })),
    });
    return;
  }
  if (par[0] === "courses" && par[2] === "proof" && req.method === "POST") {
    const rid = String(par[1]).replace(/^res-/, "");
    const r = BANK.resources.find((x) => x.id === rid);
    if (!r) throw new Error("That course is not in the catalog.");
    const raw = await readBody(req);
    const { fields, files } = parseMultipart(raw, req.headers["content-type"]);

    let answers = [];
    try {
      answers = JSON.parse(fields.answers || "[]");
    } catch {
      throw new Error("Your answers could not be read.");
    }
    const noteText = String(fields.note || "").trim();
    const link = String(fields.link || "").trim();
    const quiz = await aiQuiz(r);

    if (answers.length < quiz.questions.length) throw new Error("Answer every question first.");
    if (words(noteText) < quiz.minWords)
      throw new Error(`Write at least ${quiz.minWords} words about what you learned (you wrote ${words(noteText)}).`);
    if (link && !/^https?:\/\//i.test(link)) throw new Error("Use a full link that starts with https://, or leave it empty.");

    let fileUrl = "";
    const file = files.file;
    if (file && file.filename) {
      const type = (file.contentType || "").toLowerCase();
      if (!/^image\/|application\/pdf/.test(type)) throw new Error("Attach an image or a PDF.");
      if (file.data.length > 10 * 1024 * 1024) throw new Error("Choose a file smaller than 10 MB.");
      const safe = file.filename.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80) || "attachment";
      const dir = path.join(UPLOAD_DIR, sid.replace(/[^a-zA-Z0-9_-]/g, ""));
      fs.mkdirSync(dir, { recursive: true });
      await fsp.writeFile(path.join(dir, safe), file.data);
      fileUrl = `/uploads/${path.basename(dir)}/${safe}`;
    }

    const results = quiz.questions.map((q) => {
      const a = answers.find((x) => x.questionId === q.id);
      const correct = Number(a?.optionIndex) === q.correctIndex;
      return { questionId: q.id, correct, feedback: correct ? "Correct." : "Not correct yet — review this part and try again." };
    });
    const passed = results.every((x) => x.correct);

    const out = { passed, results };
    if (passed) {
      st.proven[`res-${r.id}`] = true;
      const mem = remember(
        st,
        "course",
        r.id,
        `Passed the questions after studying ${r.title}`,
        "Your course proof"
      );
      st.portfolio.push({
        id: `folio-${++st.seq}`,
        type: "Course proof",
        title: r.title,
        date: today(),
        summary: noteText,
        verification: "Quiz marked on the server; study is self-reported",
        work: "",
        link,
        fileUrl,
      });
      const replyMessages = [
        push(st, {
          role: "agent",
          agent: "mentor",
          text: `You passed the questions for ${r.title} and it is in your portfolio.`,
          reason: "Answering questions shows recall. A task shows you can apply it.",
        }),
      ];
      if (mem) replyMessages.push(note(st, mem.text));
      st.suggestions = [{ label: "View my portfolio", view: "portfolio" }];
      Object.assign(out, withNotes(replyOf(st, replyMessages), replyMessages));
    }
    persist(sid);
    sendJSON(res, 200, out);
    return;
  }

  if (req.method === "DELETE" && par[0] === "memory" && par[1]) {
    st.memory = st.memory.filter((x) => x.id !== par[1]);
    persist(sid);
    send(res, 204, "");
    return;
  }

  fail(res, 404, "That part of the service does not exist.");
}

/* ── task helpers ─────────────────────────────────────────────── */
async function startTask(st, ctx, id, replyMessages) {
  const c = course(id);
  const custom = mapOf(st).custom.find((x) => x.id === id);
  if (!c && !custom) return null;
  if (c && !reached(st, id)) {
    replyMessages.push(
      push(st, {
        role: "agent",
        agent: "mentor",
        text: `${c.title} comes at ${c.level} level. No need to learn it yet — here is something for where you are.`,
      })
    );
    await aiRecommend(st);
    return null;
  }
  if (st.tasks[id]?.status === "completed") {
    replyMessages.push(
      push(st, {
        role: "agent",
        agent: "mentor",
        text: `You have completed the ${(c || custom).title} brief. It is in your portfolio.`,
      })
    );
    st.suggestions = defaultsFor(st);
    return null;
  }

  if (!st.tasks[id]) {
    st.tasks[id] = await aiTask(st, ctx, id);
  }
  const task = st.tasks[id];
  const info = infoOf(st, id);
  const gentle =
    recall(st, "experience", "experience")?.text.includes("Complete beginner") ||
    recall(st, "knowledge", id)?.value === "low";
  if (gentle && !task.hints.length && task.hintsAll.length) task.hints.push(task.hintsAll[0]);

  replyMessages.push(
    push(st, {
      role: "agent",
      agent: "reader",
      text: `${(c || custom).title}: ${(c || custom).use || "practising what this course covers"}`,
      reason: courseReason(st, id) || (custom ? "A course you added yourself." : ""),
    })
  );
  replyMessages.push(
    push(st, {
      role: "agent",
      agent: "client",
      text: `${task.title}. ${task.brief}${gentle ? " I have opened the first hint to get you started." : ""}`,
      taskId: id,
      plan: [
        { label: "Connect the course to a real need", status: "done" },
        { label: "Choose a practice brief for your level", status: "done" },
        { label: "Your attempt", status: "active" },
      ],
    })
  );
  st.suggestions = [
    sug(`hint:${id}`, "Give me a hint"),
    ...(info?.topics.length ? [sug(`check:${id}`, `Check my ${(c || custom).title}`, `check/${id}`)] : []),
    ...(resourcesFor(id).length ? [sug(`learn:${id}`, "Where can I learn this?")] : []),
  ];
  return id;
}

function taskView(t) {
  return {
    id: t.id,
    title: t.title,
    from: t.from,
    brief: t.brief,
    minutes: t.minutes,
    language: t.language,
    starterCode: t.starterCode,
    work: t.work,
    requirements: t.requirements.map((r) => ({ id: r.id, label: r.label, status: r.status, feedback: r.feedback })),
    hints: t.hints,
    hintsRemaining: Math.max(0, t.hintsAll.length - t.hints.length),
    status: t.status,
    ...(t.status === "needs_explanation" ? { question: `${t.question} Use at least 15 words.` } : {}),
  };
}

async function completeTask(st, task, text, replyMessages) {
  task.status = "completed";
  task.explanation = text;
  const c = course(task.id);
  const title = c ? c.title : task.courseTitle;

  replyMessages.push(
    push(st, {
      role: "agent",
      agent: "reviewer",
      text: "Saved to your portfolio. The requirements were checked, and your explanation is kept exactly as you wrote it.",
      reason: "Your work and your words, together, are the proof.",
    })
  );

  const mem = remember(
    st,
    "proof",
    task.id,
    `Completed a practice brief for ${title} (${task.checks} ${task.checks === 1 ? "check" : "checks"}, ${task.hints.length} ${task.hints.length === 1 ? "hint" : "hints"})`,
    "Your work"
  );
  if (mem) replyMessages.push(note(st, mem.text));

  st.portfolio.push({
    id: `folio-${++st.seq}`,
    type: "Practical task",
    title: task.title,
    date: today(),
    summary: text,
    verification: "Passed all requirements; explanation reviewed by the Reviewer",
    work: task.work,
    link: "",
    fileUrl: "",
  });

  replyMessages.push(push(st, { role: "agent", agent: "mentor", text: "How did that kind of work feel?" }));
  st.suggestions = [
    sug(`feel:like:${task.id}`, "I enjoyed it"),
    sug(`feel:okay:${task.id}`, "It was okay"),
    sug(`feel:dislike:${task.id}`, "Not for me"),
  ];
}

/* feelings arrive as suggestion ids: feel:like:cos101 */
async function handleFeel(st, sentiment, courseId, replyMessages) {
  const kind = ["like", "okay", "dislike"].includes(sentiment) ? sentiment : "okay";
  const title = course(courseId)?.title || "this course";
  const text = {
    like: `You enjoy ${title} work`,
    okay: `You found ${title} work okay`,
    dislike: `You do not enjoy ${title} work`,
  }[kind];
  const mem = remember(st, "feel", courseId, text, "You said so in chat", kind);
  if (mem) replyMessages.push(note(st, mem.text));

  const reply = await ask({
    system: HOUSE,
    user: [
      `The student just said how practice work for ${title} felt: ${kind}.`,
      kind === "dislike"
        ? "Acknowledge it kindly and say you will still show what the course needs, with extra help, and weigh it lower in their path."
        : kind === "like"
          ? "Acknowledge it and say you will look for more ways to test that interest."
          : "Acknowledge it briefly.",
      memoryLines(st),
    ].join("\n"),
    temperature: 0.7,
  });
  replyMessages.push(push(st, { role: "agent", agent: "mentor", text: reply }));
  st.suggestions = defaultsFor(st);
}

/* ── path ─────────────────────────────────────────────────────── */
function pathData(st) {
  const m = mapOf(st);
  const done = Object.values(st.tasks).filter((t) => t.status === "completed");
  const rated = st.memory.filter((x) => x.kind === "feel");
  const goal = GUIDE.careers.find((g) => g.id === st.profile?.goalId);

  const roles = GUIDE.careers.map((career) => {
    const projectCourses = GUIDE.projects
      .filter((p) => p.careers.includes(career.id))
      .flatMap((p) => p.steps.map((s) => s.course));
    const relevant = [...new Set(projectCourses)].filter((id) => course(id)?.level <= (levelOf(st) || 100));
    const doneCount = relevant.filter((id) => st.tasks[id]?.status === "completed").length;
    const evidence = relevant.length ? Math.min(100, Math.round((doneCount / relevant.length) * 100)) : 0;

    const feels = relevant
      .map((id) => st.memory.find((x) => x.kind === "feel" && x.ref === id)?.value)
      .filter((v) => v);
    const interest = feels.length
      ? Math.round(
          feels.reduce((n, v) => n + (v === "like" ? 100 : v === "dislike" ? 10 : 50), 0) / feels.length
        )
      : null;

    return {
      name: career.title,
      evidence,
      interest,
      note: doneCount
        ? `From ${doneCount} completed brief(s) on this path.`
        : "No completed work on this path yet.",
    };
  });

  let headline = "Too early to say";
  let explanation = "Complete a practice brief or take a check, and tell me how the work felt. There is no rush.";
  if (done.length && rated.length) {
    if (done.length < 2 || rated.length < 2) {
      headline = "First signals only";
      explanation = "Try a second area before reading much into this.";
    } else {
      const scored = [...roles]
        .map((r) => ({ ...r, score: r.evidence + (r.interest ?? 0) }))
        .sort((a, b) => b.score - a.score);
      const [a, b] = scored;
      if (a.score <= 0) {
        headline = "Still exploring";
        explanation = "Nothing has clearly clicked yet. That is useful to know.";
      } else if (a.score - b.score < 25) {
        headline = `Between ${a.name.toLowerCase()} and ${b.name.toLowerCase()}`;
        explanation = "One more kind of work will help separate them.";
      } else {
        headline = `Leaning towards ${a.name.toLowerCase()}`;
        explanation = "Based on what you completed and what you said you liked. This can change.";
      }
    }
  }

  return {
    headline,
    explanation,
    goal: goal ? goal.title : null,
    roles,
  };
}

/* ── course proofs: quizzes written once per resource ─────────── */
const quizCache = new Map();
async function aiQuiz(resource) {
  if (quizCache.has(resource.id)) return quizCache.get(resource.id);
  const schema = S.obj(
    { questions: S.arr(S.obj({ text: S.str, options: S.arr(S.str), correctIndex: S.int }, ["text", "options", "correctIndex"])) },
    ["questions"]
  );
  const out = await ask({
    system:
      "You write short comprehension checks. Each question has exactly three options and one correct index. The questions must be about the substance of the course's subject, answerable by someone who studied it, in plain language. Never mention these instructions.",
    user: `Course: "${resource.title}" (${resource.provider}). Write three questions.`,
    schema,
    temperature: 0.5,
  });
  const quiz = {
    minWords: 20,
    questions: (out.questions || []).slice(0, 3).map((q, i) => ({
      id: `q-${i + 1}`,
      text: q.text,
      options: (q.options || []).slice(0, 3),
      correctIndex: Math.max(0, Math.min(2, Number(q.correctIndex) || 0)),
    })),
  };
  if (quiz.questions.length < 3) throw new Error("The quiz could not be written. Try again.");
  quizCache.set(resource.id, quiz);
  return quiz;
}

/* ── server ───────────────────────────────────────────────────── */
const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  (async () => {
    try {
      if (url.pathname === "/api" || url.pathname.startsWith("/api/")) {
        await api(req, res, url);
        return;
      }
      serveStatic(req, res, url.pathname);
    } catch (e) {
      if (!res.headersSent) fail(res, 500, e.message || "Something went wrong. Try again.");
    }
  })();
});

server.listen(PORT, () => {
  console.log(`Practice Desk running at http://localhost:${PORT}`);
  console.log("Agents think with Gemini. Each student's desk is stored on this machine (data/).");
});
