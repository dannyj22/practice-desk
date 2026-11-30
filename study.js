/* My courses, course material and knowledge checks. All content comes from the API or the student. */
window.Study = (h => {
  const A = window.API, MINE = ['studies','check','material'];
  const e = v => h.esc(v), list = v => Array.isArray(v) ? v : [];
  let s = {}, n = 0;
  const fresh = (view, key) => ({ view, key, data:null, loading:false, error:'', busy:false, message:'', answers:{}, taught:'', result:null, history:[], saved:true, budget:'', title:'', code:'', text:'', file:null, found:null, picked:new Set() });
  const btn = (label, a, v = '', cls = '', off = false) => `<button class="${cls}" data-a="${a}" data-v="${e(v)}" ${off ? 'disabled' : ''}>${label}</button>`;
  const choice = (a, v, label, on) => `<button data-a="${a}" data-v="${e(v)}" aria-pressed="${!!on}">${e(label)}</button>`;
  const paid = r => /paid/i.test(r.cost || '');
  const BAND = { solid:'Solid', practise:'Needs practice', start:'Start here' };
  const TAUGHT = [['well','Taught well'],['rushed','Rushed or unclear'],['missed','Parts were skipped'],['notyet','Not taught yet']];
  const error = () => s.message ? h.state(s.message) : '';

  async function load() {
    const my = n; if (s.view === 'material') return;
    s.loading = true; s.error = ''; h.render();
    try {
      const d = s.view === 'studies' ? await A.topics() : await A.check(s.key); if (my !== n) return;
      s.data = d; if (s.view === 'check') { s.budget = d.budget || ''; s.history = list(d.history); s.result = d.last || null; }
    } catch (x) { if (my !== n) return; s.error = x.message; }
    s.loading = false; h.render();
  }

  /* ---------- my courses ---------- */
  function courses() {
    const t = list(s.data.topics);
    return `<h1>My courses</h1><p class="muted">Find out what you understand, then strengthen the weak parts.</p><p>${btn('Add a course or material','view','material/new','go')}</p>${error()}${h.message() ? h.state(h.message()) : ''}
    ${t.length ? `<div class="grid">${t.map(x => `<article class="card mycourse"><h2>${e(x.title)}</h2><p class="small muted">${[x.course, x.status].filter(Boolean).map(e).join(', ')}</p><p>${list(x.skills).map(e).join(', ')}</p>
      ${x.material ? `<p class="small muted">Material: ${e(x.material)}</p>` : ''}
      <p class="small">${x.lastCheck ? `<b>Last check: ${e(x.lastCheck.correct)} of ${e(x.lastCheck.total)}.</b> ${list(x.lastCheck.weak).length ? 'To strengthen: ' + x.lastCheck.weak.map(e).join(', ') : 'Basics look solid.'}` : x.canCheck === false ? 'No check questions for this course yet.' : 'Not checked yet.'}</p>
      <div class="row">${btn(x.lastCheck ? 'Check again' : 'Test my knowledge','view',`check/${x.id}`,'go')}${btn(x.material ? 'Update material' : 'Add material','view',`material/${x.id}`)}${x.practiseId ? btn('Try a practice task','practise', x.practiseId) : ''}${x.custom ? btn(h.armed() === 'rm' + x.id ? 'Press again to remove' : 'Remove','sremove', x.id) : ''}</div></article>`).join('')}</div>`
      : h.state('No courses yet. Select them on your course map, or add a course with your own material.')}`;
  }

  /* ---------- knowledge check ---------- */
  const budgetRow = () => `<div class="choices" role="group" aria-label="Which courses to show">${choice('sbudget','free','Free only', s.budget !== 'any')}${choice('sbudget','any','Free and paid', s.budget === 'any')}</div>${s.budget ? '' : '<p class="small muted">Free options are shown. Choose “Free and paid” if you can also pay for courses.</p>'}`;
  const shown = items => list(items).filter(r => s.budget === 'any' || !paid(r));
  const resource = r => `<article class="card"><span class="tag">${paid(r) ? 'Paid' : 'Free'}</span><h3>${e(r.title)}</h3><p class="small muted">${e(r.provider)}</p><div class="row">${h.link(r.url, 'Open course')}${r.courseId ? btn('Prove I learned this','prove', r.courseId) : ''}</div></article>`;
  function result() {
    const r = s.result, topics = list(r.topics), rec = r.recommendations || {}, weak = list(rec.topics), found = shown(rec.courses);
    return `<h2 id="score">${e(r.correct)} of ${e(r.total)} correct</h2><p class="muted small">A short check is only a snapshot, not a grade.${s.saved ? '' : ' Memory is paused, so this result was not saved.'}</p>
    ${['rushed','missed','notyet'].includes(r.taught) && weak.length ? '<p>Gaps are expected when a topic is rushed or not taught. They say nothing about your ability.</p>' : ''}
    <div class="card">${topics.map(t => `<div class="band ${e(t.level)}"><div class="row"><b>${e(t.label)}</b><span class="pill">${BAND[t.level] || ''}</span></div><div class="bar"><i style="width:${t.total ? Math.min(100, t.correct / t.total * 100) : 0}%"></i></div><span class="small muted">${e(t.correct)} of ${e(t.total)}${t.inMaterial === false ? '. Not found in your material' : ''}</span></div>`).join('')}</div>
    ${weak.length ? `<h2>Where to strengthen</h2>${budgetRow()}${found.length ? `<div class="grid">${found.map(resource).join('')}</div>` : '<p class="muted">No checked course is listed for this yet. Use the topic searches.</p>'}
      <div class="card"><h3>Search by weak topic</h3>${weak.map(t => `<p><b>${e(t.label)}</b><br>${shown(t.links).map(l => `${h.link(l.url, l.title)} <span class="small muted">(${paid(l) ? 'paid' : 'free'} search)</span>`).join('<br>')}</p>`).join('')}<p class="small muted">Search results are not checked. Read reviews before paying for anything.</p></div>`
      : '<p><b>These basics look solid.</b> The next step is to apply them.</p>'}
    ${s.history.length > 1 ? `<div class="card"><h3>Your progress</h3><ul>${s.history.map(x => `<li>${e(x.date)}: ${e(x.correct)} of ${e(x.total)}</li>`).join('')}</ul></div>` : ''}
    <div class="row">${btn('Take the check again','sagain','','go')}${s.data.practiseId ? btn('Try a practice task','practise', s.data.practiseId) : ''}${btn('My courses','view','studies')}</div>`;
  }
  function check() {
    const d = s.data, q = list(d.questions);
    const head = `${btn('Back to my courses','view','studies')}<h1 style="margin-top:1rem">Check what you know</h1><p><b>${e(d.title)}</b> <span class="muted">${e(d.code)}</span></p>`;
    const m = d.ai, agentCard = d.canAsk ? `<div class="card"><h3>Your agent’s map</h3>${m ? `<p>${e(m.summary)}</p><p class="small"><b>You could build:</b> ${(m.builds || []).map(b => `${e(b.title)} (start: ${e(b.firstStep)})`).join('; ')}</p><p class="small"><b>Used in:</b> ${(m.careers || []).map(c => e(c)).join(', ')}</p><p class="small muted">Written by the ${m.source === 'device' ? 'local' : 'cloud'} brain from ${e(m.basis)}. It can be wrong, so check it.</p>` : '<p class="small">Ask your agent what this course can build and to write new questions for it.</p>'}${mapNote ? `<p class="small" role="status">${e(mapNote)}</p>` : ''}${btn(mapping ? 'Mapping…' : m ? 'Map it again' : 'Map this course with my agent','smap', d.key, '', mapping)}</div>` : '';
    if (!q.length) return `${head}${agentCard}<div class="card"><p>${e(d.note || 'There are no questions for this course yet.')}</p>${budgetRow()}<p>${shown(d.links).map(l => h.link(l.url, l.title)).join('<br>')}</p><div class="row">${btn('Update material','view',`material/${s.key}`,'go')}</div></div>`;
    if (s.result) return head + result();
    const done = Object.keys(s.answers).length;
    return `${head}${agentCard}<p class="muted">This is not an exam. Choose “I don’t know yet” instead of guessing. ${d.material ? `Material: ${e(d.material)}.` : `<br>Add your material to see which topics it leaves out. ${btn('Add material','view',`material/${s.key}`)}`}</p>
    <div class="card" role="group" aria-labelledby="taught-h"><p id="taught-h"><b>How was this course taught?</b> <span class="muted small">Optional</span></p><div class="choices">${TAUGHT.map(([v, l]) => choice('staught', v, l, s.taught === v)).join('')}</div></div>
    ${list(d.topics).map(t => `<h2>${e(t.label)} ${t.inMaterial === false ? '<span class="pill">Not found in your material</span>' : ''}</h2>${q.map((x, i) => x.topic !== t.id ? '' : `<div class="card q" role="group" aria-label="Question ${i + 1}"><p><b>${i + 1}. ${e(x.text)}</b></p><div class="choices">${[...list(x.options), 'I don’t know yet'].map((o, j) => `<button data-a="sanswer" data-q="${i}" data-v="${j}" aria-pressed="${s.answers[i] === j}">${e(o)}</button>`).join('')}</div></div>`).join('')}`).join('')}
    ${error()}<p class="small muted">${done} of ${q.length} answered</p><div class="row">${btn(s.busy ? 'Checking…' : 'See my result','ssubmit','','go', s.busy || done < q.length)}${d.last ? btn('Back to last result','slast') : ''}</div>`;
  }

  /* ---------- course material ---------- */
  function material() {
    const isNew = s.key === 'new', local = window.CONFIG.mode === 'local', f = s.found;
    const groups = f ? [...new Set(list(f.found).map(t => t.courseTitle))] : [];
    return `${btn('Back to my courses','view','studies')}<h1 style="margin-top:1rem">${isNew ? 'Add a course' : 'Course material'}</h1>
    <p>${isNew ? 'Upload what you were given, or tell your agent about the course in your own words.' : `<b>${e(s.title)}</b>. Upload what you were given, or say what was taught.`}</p>
    <div class="card">${isNew ? `<label for="s-title"><b>Course name</b></label><p><input class="field" id="s-title" maxlength="80" style="width:100%" value="${e(s.title)}"></p><label for="s-code"><b>Course code (optional)</b></label><p><input class="field" id="s-code" maxlength="20" style="width:100%" value="${e(s.code)}"></p>` : ''}
      <p><b>Upload material</b> <span class="small muted">PDF, Word (.docx), PowerPoint (.pptx) or text, up to 10 MB</span></p><div class="filepick"><input type="file" id="s-file" accept=".pdf,.docx,.pptx,.txt,.md,.csv"><label for="s-file">Choose a file</label><span class="small">${s.file ? `Selected: ${e(s.file.name)}` : 'No file chosen'}</span>${s.file ? btn('Remove file','sclearfile') : ''}</div>
      <label for="s-text"><b>Or tell the agent about the course</b></label><p><textarea class="field" id="s-text" rows="5" maxlength="20000" style="width:100%" placeholder="Topics taught, what was skipped, what confused you">${e(s.text)}</textarea></p>
      <p class="small muted">${local ? 'The preview reads files on this device and keeps only the file name, topics and headings.' : 'Your file is sent to the service to be read.'} Upload only material you are allowed to share, without other people’s personal details.</p>
      ${btn(s.busy ? 'Reading…' : f ? 'Read again' : 'Analyse material','sread','', f ? '' : 'go', s.busy)}</div>${error()}
    ${f ? `<div class="card" id="found"><h2>What the agent found</h2><p class="small muted">${e(f.source)}</p>
      ${list(f.found).length ? `<p>Untick anything that is wrong.</p>${groups.map(g => `${isNew || groups.length > 1 ? `<p class="small muted">Related to ${e(g)}</p>` : ''}<div class="choices">${f.found.filter(t => t.courseTitle === g).map(t => choice('spick', t.id, t.label, s.picked.has(t.id))).join('')}</div>`).join('')}`
        : `<p><b>No topics matched the questions available.</b> The course can still be saved.</p>${list(f.headings).length ? `<p>Headings read: ${f.headings.map(e).join(', ')}</p>` : ''}`}
      ${list(f.missing).length ? `<p><b>Not found in this material:</b> ${f.missing.map(t => e(t.label)).join(', ')}.</p><p class="small muted">This does not prove they were skipped. The check includes them so you can find out.</p>` : ''}
      ${btn(isNew ? 'Save course' : 'Save material','ssave','','go', s.busy)}</div>` : ''}`;
  }

  async function run(fn) {
    if (s.busy) return; const my = n; s.busy = true; s.message = ''; h.render();
    try { await fn(my); } catch (x) { if (my === n) s.message = x.message; }
    if (my === n) { s.busy = false; h.render(); }
  }
  let mapping = false, mapNote = '';
  const actions = {
    smap: async key => { if (mapping) return; mapping = true; mapNote = 'Your agent is mapping this course…'; h.render();
      try { h.eco.setAi(key, await window.API.mapCourse(key)); mapNote = ''; mapping = false; h.go(`#check/${key}`); }
      catch (x) { mapping = false; mapNote = x.message; h.render(); } },
    sremove: v => { if (!h.confirm('rm' + v)) return; h.eco.removeCourse(v); load(); },
    staught: v => { s.taught = s.taught === v ? '' : v; h.render(); },
    sanswer: (v, d) => { s.answers[d.q] = +v; h.render(); },
    ssubmit: () => run(async my => {
      const answers = s.data.questions.map((q, i) => ({ questionId:q.id, optionIndex:s.answers[i] < list(q.options).length ? s.answers[i] : null }));
      const r = await A.submitCheck(s.key, { answers, taught:s.taught }); h.reply(r); if (my !== n) return;
      s.result = r.result; s.history = list(r.history); s.saved = r.saved !== false; s.data.last = s.saved ? r.result : s.data.last; window.scrollTo(0, 0); h.top();
    }),
    sagain: () => run(async my => { const d = await A.check(s.key); if (my !== n) return; s.data = d; s.result = null; s.answers = {}; s.taught = ''; h.top(); }),
    slast: () => { s.result = s.data.last; h.render(); h.top(); },
    sbudget: v => run(async () => { await A.setBudget(v); s.budget = v; }),
    sclearfile: () => { s.file = null; s.found = null; h.render(); },
    sread: () => {
      if (s.key === 'new' && !s.title.trim()) { s.message = 'Enter the course name.'; return h.render(); }
      if (!s.file && !s.text.trim()) { s.message = 'Choose a file, or write a few words about the course.'; return h.render(); }
      run(async my => { const f = new FormData(); f.append('title', s.title.trim()); f.append('courseId', s.key === 'new' ? '' : s.key); f.append('description', s.text.trim()); if (s.file) f.append('file', s.file);
        s.found = null; const found = await A.readMaterial(f); if (my !== n) return; s.found = found; s.picked = new Set(list(found.found).map(t => t.id)); });
    },
    spick: v => { s.picked.has(v) ? s.picked.delete(v) : s.picked.add(v); h.render(); },
    ssave: () => run(async my => {
      const kept = list(s.found.found).filter(t => s.picked.has(t.id));
      const entry = { topics:kept.map(t => t.id), headings:list(s.found.headings), source:s.found.source };
      const key = h.eco.saveMaterial(s.key, { ...entry, title:s.title.trim(), code:s.code.trim(), links:[...new Set(kept.map(t => t.courseId))] });
      await h.eco.flush(); if (my === n) h.go(`#check/${encodeURIComponent(key)}`);
    })
  };
  document.addEventListener('input', x => { const k = { 's-title':'title', 's-code':'code', 's-text':'text' }[x.target.id]; if (k) { s[k] = x.target.value; if (k === 'text') s.found = null; } });
  document.addEventListener('change', x => { if (x.target.id === 's-file') { s.file = x.target.files[0] || null; s.found = null; s.message = ''; h.render(); } });

  return {
    actions:{ ...actions, sretry:() => load() }, views:MINE,
    enter(view, arg) {
      n++; s = fresh(view, view === 'material' ? arg || 'new' : arg);
      if (view === 'check' && !arg) return h.go('#studies');
      if (view === 'material') { const known = s.key === 'new' ? '' : h.eco.title(s.key); if (known === undefined) s.key = 'new'; s.title = known || ''; return h.render(); }
      load();
    },
    render() {
      if (s.view === 'material') return material();
      if (s.error) return `${btn('Back to my courses','view','studies')}${h.state(s.error, 'sretry')}`;
      if (s.loading || !s.data) return h.state('Loading…');
      return s.view === 'studies' ? courses() : check();
    }
  };
});
