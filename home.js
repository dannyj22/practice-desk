/* Home (one clear next step), the first-time guide and the Agent brain screen.
   Everything shown comes from the student's own data. */
window.Home = (h => {
  const A = window.API, e = h.esc, list = v => Array.isArray(v) ? v : [];
  const btn = (label, a, v = '', cls = '', off = false) => `<button class="${cls}" data-a="${a}" data-v="${e(v)}" ${off ? 'disabled' : ''}>${label}</button>`;
  let s = { topics:[], items:[], loaded:false }, brain = null, progress = null, note = '', n = 0;

  const TOUR = [
    ['home', 'Home', 'Start here. It always shows your one next step.'],
    ['map', 'Courses', 'Tick your courses, add your material and test what you know.'],
    ['chat', 'Agent', 'Ask anything. Your agent explains, plans and gives hints.'],
    ['build', 'Projects', 'Build something real, find online courses and meet other students.'],
    ['portfolio', 'Progress', 'Your portfolio, your direction, memory and the agent brain.']
  ];
  const seen = { get() { try { return localStorage.getItem('pd-tour'); } catch { return '1'; } }, set() { try { localStorage.setItem('pd-tour', '1'); } catch {} } };
  let step = -1;

  async function enter(view) {
    const my = ++n; note = '';
    if (view === 'brain') { h.render(); return refreshBrain(); }
    if (!seen.get()) step = 0;
    h.render(); refreshBrain();
    const [t, p] = await Promise.allSettled([A.topics(), A.portfolio()]);
    if (my !== n) return;
    s = { topics:list(t.value?.topics), items:list(p.value?.items), name:p.value?.name || '', error:t.status === 'rejected' ? t.reason.message : '', loaded:true };
    h.render();
  }
  async function refreshBrain() { if (!window.BRAIN) return; brain = await window.BRAIN.status(); if (['home','brain'].includes(h.view())) h.render(); }

  /* ---------- home ---------- */
  function steps() {
    const t = s.topics, checked = t.filter(x => x.lastCheck), weak = checked.find(x => list(x.lastCheck.weak).length);
    const toCheck = t.find(x => !x.lastCheck && x.status === 'Taking now') || t.find(x => !x.lastCheck);
    const has = type => s.items.some(i => i.type === type), prac = t.find(x => x.practiseId && x.status !== 'Practice completed');
    return [
      { title:'Choose your courses', text:'Tick what you are taking or have completed. You can also add your own course.', done:t.length > 0, label:'Choose my courses', a:'view', v:'map' },
      { title:'Test what you know', text:toCheck ? `A short check on ${toCheck.title} shows which topics need work.` : 'Short checks show which topics need work.', done:checked.length > 0, label:'Start a check', a:'view', v:toCheck ? `check/${toCheck.id}` : 'studies' },
      { title:'Strengthen weak topics', text:weak ? `In ${weak.title}, work on: ${weak.lastCheck.weak.join(', ')}.` : 'Study a recommended course, then prove what you learned.', done:has('Course proof') || (checked.length > 0 && !weak), label:weak ? 'See what to study' : 'Find a course', a:'view', v:weak ? `check/${weak.id}` : 'learn' },
      { title:'Practise on a real task', text:prac ? `Use ${prac.title} to solve a problem framed as a real request.` : 'Solve a problem framed as a real request.', done:has('Practice brief'), label:'Try a practice task', a:prac ? 'practise' : 'view', v:prac ? prac.practiseId : 'studies' },
      { title:'Build and show your work', text:'Pick a project that joins your courses. Finished steps appear in your portfolio.', done:has('Project build'), label:'Pick a project', a:'view', v:'build' }
    ];
  }
  const WHERE = { device:'On device', cloud:'Cloud', rules:'Built-in' };
  function brainBar() {
    if (!window.BRAIN) return '';
    const b = brain;
    const text = !b ? 'Checking your agent…' : !b.configured ? 'AI brains are not set up yet. Built-in guidance is working.'
      : `Local brain: ${b.local === 'ready' ? 'ready' : b.local === 'unsupported' ? 'not on this computer' : 'needs download'}. Cloud brain: ${b.cloud === 'ready' ? 'online' : 'offline'}.`;
    return `<div class="brainbar"><span class="dot ${b?.configured && (b.local === 'ready' || b.cloud === 'ready') ? 'on' : ''}" aria-hidden="true"></span><span>${e(text)}</span>${btn('Agent brain','view','brain')}</div>`;
  }
  function home() {
    if (!s.loaded) return h.state('Loading…');
    const level = h.eco.level(), all = steps(), at = all.findIndex(x => !x.done), next = all[at < 0 ? all.length - 1 : at], done = all.filter(x => x.done).length;
    return `<h1>${s.name ? `Hello, ${e(s.name)}` : 'Welcome'}</h1><p class="muted">${level ? (level >= 500 ? 'Graduate' : `${level} level`) + '. ' : ''}${done} of ${all.length} steps started.</p>
    ${s.error ? h.state(s.error, 'hretry') : ''}${h.message() ? h.state(h.message()) : ''}
    <section class="next" aria-label="Your next step"><p class="small">${at < 0 ? 'Keep going' : `Your next step (${at + 1} of ${all.length})`}</p><h2>${e(next.title)}</h2><p>${e(next.text)}</p>
      <div class="row">${btn(next.label, next.a, next.v, 'go')}${btn('Ask my agent instead','hask','Why is this my next step?')}</div></section>
    <h2>Your journey</h2><ol class="hsteps">${all.map((x, i) => `<li class="${x.done ? 'done' : i === at ? 'on' : ''}"><span class="hnum" aria-hidden="true">${x.done ? '✓' : i + 1}</span><div><b>${e(x.title)}</b><span class="sr">, ${x.done ? 'started' : 'not started'}</span><br><span class="small muted">${e(x.text)}</span></div>${btn('Open', x.a === 'practise' ? 'view' : x.a, x.a === 'practise' ? 'studies' : x.v)}</li>`).join('')}</ol>
    ${brainBar()}<p>${btn('Show me around','tstart')}</p>`;
  }

  /* ---------- agent brain ---------- */
  const JOBS = [
    ['Built-in rules', 'This device, no internet', 'Course map, level rules, marking checks, reading files, memory, portfolio'],
    ['Local brain (Gemini Nano)', 'This device, no internet after download', 'Chat answers, explanations, feedback on your work, short mapping and questions'],
    ['Cloud brain (Gemini)', 'Online', 'Mapping new courses, questions from long material, longer plans']
  ];
  function brainView() {
    const B = window.BRAIN, b = brain;
    if (!B) return h.state('This version uses your own backend.');
    if (!b) return h.state('Checking your agent…');
    const LOCAL = { ready:'Ready. Works without internet.', download:'Supported. Download the model once to use it offline.', downloading:'Downloading…', unsupported:'Not available in this browser. Use recent desktop Chrome and turn on the Prompt API.', setup:'Waiting for setup.' };
    const CLOUD = { ready:'Online.', offline:'You are offline.', setup:'Waiting for setup.' };
    return `<h1>Agent brain</h1><p class="muted">Your agent thinks on this computer when it can, and online for bigger jobs.</p>
    ${!b.configured ? '<div class="card"><h3>Setup needed</h3><p>Add your Firebase settings to <b>config.js</b> to switch on both AI brains. The steps are in README.md. Built-in guidance works without them.</p></div>' : ''}
    <div class="grid"><div class="card"><h3>Local brain</h3><p>${e(LOCAL[b.local])}</p>${b.configured && ['download','downloading'].includes(b.local) ? btn(progress === null ? 'Download local brain' : `Downloading ${progress}%`,'hdownload','','go', progress !== null) : ''}</div>
    <div class="card"><h3>Cloud brain</h3><p>${e(CLOUD[b.cloud])}</p></div></div>
    <h2>Where should your agent think?</h2><div class="choices" role="group" aria-label="Brain choice">${[['auto','Automatic'],['device','This device only (private)'],['cloud','Prefer cloud']].map(([v, l]) => `<button data-a="hpref" data-v="${v}" aria-pressed="${B.pref() === v}">${l}</button>`).join('')}</div>
    <p class="small muted">The cloud brain sends your question and related course details to Google through Firebase. “This device only” sends nothing to an AI service.</p>
    ${note ? h.state(note) : ''}<div class="row">${btn('Test my agent','htest','','go', !b.configured)}${btn('Check again','hrefresh')}</div>
    <h2>Who does what</h2>${JOBS.map(([a, w, j]) => `<div class="card"><h3>${a}</h3><p class="small"><b>${w}</b></p><p class="small">${j}</p></div>`).join('')}`;
  }

  /* ---------- tour ---------- */
  const tour = () => {
    if (step < 0) return '';
    const [, title, text] = TOUR[step];
    return `<div class="tour" role="dialog" aria-label="Guide"><p class="small muted">Guide ${step + 1} of ${TOUR.length}</p><h3>${title}</h3><p>${text}</p><div class="row">${btn(step === TOUR.length - 1 ? 'Finish' : 'Next','tnext','','go')}${btn('Skip','tend')}</div></div>`;
  };
  const end = () => { step = -1; seen.set(); h.render(); };

  return {
    views:['home','brain'], enter, tour,
    glow: () => step < 0 ? '' : TOUR[step][0],
    render: view => view === 'brain' ? brainView() : home(),
    source: v => WHERE[v] || '',
    actions:{
      tstart: () => { step = 0; h.render(); },
      tnext: () => { if (step >= TOUR.length - 1) return end(); step++; h.render(); },
      tend: end,
      hretry: () => enter('home'),
      hask: v => h.ask(v),
      hpref: v => { window.BRAIN.pref(v); h.render(); },
      hrefresh: () => { brain = null; h.render(); refreshBrain(); },
      hdownload: async () => { progress = 0; note = ''; h.render();
        try { await window.BRAIN.download(p => { progress = Math.round(p * 100); if (h.view() === 'brain') h.render(); }); note = 'The local brain is ready.'; }
        catch (x) { note = x.message; }
        progress = null; refreshBrain(); },
      htest: async () => { note = 'Asking your agent…'; h.render();
        try { const r = await window.BRAIN.ask({ prompt:'In one short sentence, greet a computer science student.' }); note = `${WHERE[r.source]} brain replied: ${r.text}`; }
        catch (x) { note = x.message; }
        if (h.view() === 'brain') h.render(); refreshBrain(); }
    }
  };
});
