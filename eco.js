/* Course map, build lab and community. */
window.Eco = (h => {
  const G = window.GUIDE, KEY = 'pd-map-v1';
  const blank = () => ({ updatedAt:0, level:0, courses:{}, custom:[], material:{}, ai:{}, builds:{} });
  /* older saves named one similar course instead of listing topics */
  const clean = d => { const m = { ...blank(), ...(d && typeof d === 'object' ? d : {}) }; m.custom = (m.custom || []).map((c, i) => c.id ? c : { id:`u${i + 1}`, title:c.title, code:'', status:c.status, links:c.like ? [c.like] : [], topics:[], headings:[], source:'' }); return m; };
  let map = blank();
  try { const saved = JSON.parse(localStorage.getItem(KEY)); map = clean(saved); if (saved?.custom?.some(c => !c.id)) localStorage.setItem(KEY, JSON.stringify(map)); } catch {}
  let level = Math.min(map.level || 100, 400), focus = '', saveNote = '', timer, pulled = false, changing = false;
  let com = { tab:'', loading:false, error:'', items:[], busy:false, note:'', form:{ title:'', description:'', roles:'', url:'' } };
  const E = () => h.esc;

  function save() {
    map.updatedAt = Date.now();
    try { localStorage.setItem(KEY, JSON.stringify(map)); saveNote = 'Saved on this device'; } catch { saveNote = 'This browser could not save your map'; }
    clearTimeout(timer);
    timer = setTimeout(() => window.API.saveMap(map).then(() => { saveNote = 'Saved to your account'; paintNote(); }, () => {}), 800);
  }
  const paintNote = () => { const e = document.getElementById('mapnote'); if (e) e.textContent = saveNote; };
  async function pull() {
    if (pulled) return; pulled = true;
    try { const d = await window.API.getMap(); if (d && d.updatedAt > map.updatedAt) { map = clean(d); h.render(); }
      else if (map.updatedAt > (d?.updatedAt || 0)) await window.API.saveMap(map);
    } catch { pulled = false; }
  }

  const course = id => G.courses.find(c => c.id === id);
  /* courses above the student's level do not count, even if added before a level change.
     A student's own course counts towards the guide courses whose topics were found in its material. */
  const own = id => map.level && course(id)?.level > Math.min(map.level, 400) ? '' : map.courses[id] || '';
  const status = id => own(id) || map.custom.find(c => (c.links || []).includes(id))?.status || '';
  const mine = () => [...map.custom.map(c => ({ key:c.id, title:c.title, code:c.code || 'Your course', covers:c.links || [], custom:c })),
    ...G.courses.filter(c => own(c.id)).map(c => ({ key:c.id, title:c.title, code:c.code, covers:[c.id] }))];
  const needs = p => [...new Set(p.steps.map(s => s.course))];
  const have = p => needs(p).filter(status);
  const related = career => [...new Set(G.projects.filter(p => p.careers.includes(career)).flatMap(needs))];
  /* a project is open to a student once they have reached the course behind its first step */
  const reachable = p => course(p.steps[0].course).level <= Math.min(map.level || 100, 400);
  const projectsFor = () => G.projects.filter(p => have(p).length).sort((a, b) => have(b).length / needs(b).length - have(a).length / needs(a).length);
  const label = c => `${c.code} ${c.title}`;

  /* ---------- map ---------- */
  const LEVELS = [100,200,300,400,500];
  const lname = l => l >= 500 ? 'Graduate' : `${l} level`;
  const top = () => Math.min(map.level || 100, 400);
  function setLevel(l, quiet) {
    l = +l; if (!LEVELS.includes(l)) return; changing = false; if (map.level === l) return h.render();
    if (map.level && l > map.level) G.courses.forEach(c => { if (c.level < l && map.courses[c.id] === 'taking') map.courses[c.id] = 'done'; });
    map.level = l; level = Math.min(l, 400); focus = ''; save();
    if (!quiet) window.API.setLevel(l).then(h.reply, () => {});
    h.render();
  }
  const levelButtons = () => `<div class="choices" role="group" aria-label="Your level">${LEVELS.map(l => `<button data-a="emylevel" data-v="${l}" aria-pressed="${map.level === l}">${lname(l)}</button>`).join('')}</div>`;
  function journey() {
    const steps = [100,200,300,400].map(l => { const all = G.courses.filter(c => c.level === l), n = all.filter(c => status(c.id)).length, now = map.level === l, past = map.level > l;
      return `<li class="${now ? 'now' : past ? 'past' : ''}"><b>${l} level</b><span>${now || past ? `${n} ${n === 1 ? 'course' : 'courses'} on your map` : 'Ahead of you'}</span></li>`; });
    return `<ol class="journey" aria-label="Your journey">${steps.join('')}<li class="${map.level === 500 ? 'now' : ''}"><b>Beyond school</b><span>${map.level === 500 ? 'You are here' : 'Career and further learning'}</span></li></ol>`;
  }
  function header() {
    return `${journey()}<div class="row"><b>You are ${map.level === 500 ? 'a graduate' : 'in ' + map.level + ' level'}.</b><button data-a="echange" aria-expanded="${changing}">Change level</button>${map.level < 500 ? `<button data-a="emove">${h.armed() === 'move' ? 'Press again to confirm' : map.level === 400 ? 'I have graduated' : `Move up to ${map.level + 100} level`}</button>` : ''}</div>${changing ? levelButtons() : ''}`;
  }
  function picker() {
    const e = E(); level = Math.min(level, top());
    const tabs = [100,200,300,400].filter(l => l <= top()), current = level === map.level;
    return `<section class="card"><h2>Your courses so far</h2><p class="muted small">${current ? 'Select once for <b>taking now</b>, twice for <b>completed</b>, and again to remove.' : 'Add the courses you have completed. Select again if you are still carrying one.'}</p>
    ${tabs.length > 1 ? `<div class="choices" role="group" aria-label="Show courses for">${tabs.map(l => `<button data-a="elevel" data-v="${l}" aria-pressed="${level === l}">${l} level</button>`).join('')}</div>` : ''}
    <p><button data-a="eall" data-v="${level}">${current ? `Add all ${level} level courses as taking now` : `Mark all ${level} level courses completed`}</button></p>
    <div class="picks">${G.courses.filter(c => c.level === level).map(c => `<button class="pick ${map.courses[c.id] || ''}" data-a="ecourse" data-v="${c.id}"><span>${e(c.code)}</span><b>${e(c.title)}</b><em>${map.courses[c.id] === 'taking' ? 'Taking now' : map.courses[c.id] === 'done' ? 'Completed' : 'Add'}</em></button>`).join('')}</div>
    <div class="own"><p><b>Taking a course that is not here, or taught differently?</b> Upload its material or describe it, and your agent works out what it covers.</p><button data-a="view" data-v="material/new">Add my own course</button>
      ${map.custom.map(c => `<div class="row"><span><b>${e(c.title)}</b> <span class="muted small">${e(c.source || 'No material yet')}</span></span><button data-a="view" data-v="check/${e(c.id)}">Test my knowledge</button><button data-a="view" data-v="material/${e(c.id)}">Update material</button><button data-a="ermcourse" data-v="${e(c.id)}">${h.armed() === 'rm' + c.id ? 'Press again to remove' : 'Remove'}</button></div>`).join('')}</div>
    <p class="small muted" id="mapnote" role="status">${e(saveNote)}</p></section>`;
  }
  function ahead() {
    if (map.level >= 400) return ''; const next = map.level + 100, e = E();
    return `<details class="card ahead"><summary>A look ahead at ${next} level. Nothing to learn yet</summary>${G.courses.filter(c => c.level === next).map(c => `<p><b>${e(c.title)}.</b> ${e(c.use)}</p>`).join('')}</details>`;
  }
  function node(kind, id, title, sub) {
    return `<button class="node ${kind}" data-a="efocus" data-v="${kind}:${id}" data-node="${kind}:${id}" aria-pressed="${focus === kind + ':' + id}"><b>${E()(title)}</b>${sub ? `<span>${E()(sub)}</span>` : ''}</button>`;
  }
  function graph() {
    const courses = mine(), projects = projectsFor();
    if (!courses.length) return '<div class="state"><p>Add at least one course to see what it connects to.</p></div>';
    const careers = G.careers.filter(k => projects.some(p => p.careers.includes(k.id)));
    if (!projects.length) return '<div class="state"><p>The guide has no project for these courses yet. Add more courses or ask your agent.</p></div>';
    return `<section><h2>Connect the dots</h2><p class="muted">Select any box to trace its connections.</p><div class="graph" id="graph"><svg id="wires" aria-hidden="true"></svg>
      <div class="gcol"><h3>Your courses</h3>${courses.map(c => node('course', c.key, c.title, c.code)).join('')}</div>
      <div class="gcol"><h3>What they help you build</h3>${projects.map(p => node('project', p.id, p.title, `${have(p).length} of ${needs(p).length} courses added`)).join('')}</div>
      <div class="gcol"><h3>Where it can lead</h3>${careers.map(k => node('career', k.id, k.title)).join('')}</div></div>${detail()}</section>`;
  }
  function detail() {
    const [kind, id] = focus.split(':'), e = E();
    const tag = c => `<li class="${status(c) ? 'ok' : ''}">${e(label(course(c)))}${status(c) ? '' : ` <span class="muted small">(${course(c).level > map.level ? `comes at ${course(c).level} level` : 'not added'})</span>`}</li>`;
    const open = p => `<button data-a="ebuild" data-v="${p.id}">${e(p.title)}</button>`;
    let body = '';
    const node_ = kind === 'course' && mine().find(c => c.key === id);
    if (node_) {
      const c = course(id), ps = G.projects.filter(p => needs(p).some(x => node_.covers.includes(x)));
      body = `<h3>${e(node_.code)} ${e(node_.title)}</h3><p>${c ? e(c.use) : node_.covers.length ? `Its material connects to ${node_.covers.map(x => e(course(x)?.title)).join(', ')}.` : 'No connection found yet. Add or update its material.'}</p>${ps.length ? `<p><b>Where you would use it</b></p>${ps.map(p => `<div class="use">${open(p)}<span>${p.steps.filter(s => node_.covers.includes(s.course)).map(s => e(s.text)).join('. ')}</span></div>`).join('')}` : '<p class="muted">No guide project uses this course yet. Ask your agent for an idea.</p>'}<p><button data-a="view" data-v="check/${e(id)}">Test my knowledge</button></p>`;
    } else if (kind === 'project') {
      const p = G.projects.find(x => x.id === id); if (p) body = `<h3>${e(p.title)}</h3><p>${e(p.problem)}</p><ul class="checks">${needs(p).map(tag).join('')}</ul><button class="go" data-a="ebuild" data-v="${p.id}">See the build plan</button>`;
    } else if (kind === 'career') {
      const k = G.careers.find(x => x.id === id); if (k) body = `<h3>${e(k.title)}</h3><p>${e(k.does)}</p><p><b>Related courses in this guide</b></p><ul class="checks">${related(id).map(tag).join('')}</ul><p><b>Projects to try</b></p><div class="row">${G.projects.filter(p => p.careers.includes(id)).map(open).join('')}</div>`;
    }
    if (!body) return '';
    return `<div class="card focus" id="detail" aria-live="polite">${body}<p><button data-a="eask" data-v="${e(focus)}">Ask my agent about this</button></p></div>`;
  }
  function semester() {
    const now = mine().filter(n => n.custom ? n.custom.status === 'taking' : own(n.key) === 'taking'); if (!now.length) return '';
    const e = E();
    return `<section><h2>This semester, put it to work</h2><div class="grid">${now.map(n => { const uses = [...projectsFor(), ...G.projects].filter(x => needs(x).some(c => n.covers.includes(c))), p = uses.find(reachable) || uses[0]; const step = p?.steps.find(s => n.covers.includes(s.course)), c = course(n.key);
      return `<div class="card"><p class="small muted">${e(n.code)} ${e(n.title)}</p>${c ? `<p>${e(c.use)}</p>` : ''}${p ? `<p><b>Try this:</b> ${e(step.text)} for a ${e(p.title.toLowerCase())}.</p>` : ''}<div class="row"><button data-a="view" data-v="check/${e(n.key)}">Test my knowledge</button>${p ? `<button data-a="ebuild" data-v="${p.id}">Open build plan</button>` : ''}</div></div>`; }).join('')}</div></section>`;
  }
  const mapView = () => !map.level
    ? `<h1>See the bigger picture</h1><section class="card"><h2>What level are you in?</h2><p class="muted">You will only see the courses you have reached. The rest unfolds as you move up.</p>${levelButtons()}</section>`
    : `<h1>See the bigger picture</h1><p class="muted">Your courses are pieces. See what they build together.</p>${header()}${picker()}${graph()}${semester()}${ahead()}
    <p class="small muted">Starter guide: course titles follow the Nigerian Universities Commission computing list. Project and career links are general guidance, and your department may differ.</p>
    <button data-a="eclear">${h.armed() === 'clear' ? 'Press again to clear' : 'Clear my map'}</button>`;

  /* ---------- build lab ---------- */
  function buildView(id) {
    const e = E(), p = G.projects.find(x => x.id === id);
    if (!p) {
      const now = x => x.steps.find((s, i) => course(s.course).level <= (map.level || 100) && !map.builds[x.id]?.done.includes(i));
      const open = G.projects.filter(x => map.builds[x.id] || (reachable(x) && now(x))).sort((a, b) => (!!map.builds[b.id] - !!map.builds[a.id]) || have(b).length / needs(b).length - have(a).length / needs(a).length);
      const later = G.projects.filter(x => !open.includes(x));
      const card = x => { const b = map.builds[x.id], s = now(x), from = course(x.steps[0].course).level;
        return `<article class="card plan-card"><h3>${e(x.title)}</h3><p>${e(x.problem)}</p><div class="bar"><i style="width:${have(x).length / needs(x).length * 100}%"></i></div><p class="small muted">${b ? `In your builds: ${b.done.length} of ${x.steps.length} steps` : s ? `Start now with: ${e(s.text)}` : `Opens from ${from} level`}</p><button class="go" data-a="ebuild" data-v="${x.id}">${b ? 'Continue' : 'See the plan'}</button></article>`; };
      return `<h1>Build something real</h1><p class="muted">${map.level ? 'Plans you can begin with what you have reached.' : 'Set your level on the course map to tailor this list.'}</p><div class="grid">${open.map(card).join('')}</div>${later.length ? `<details class="ahead"><summary>${later.length} projects that open later</summary><div class="grid">${later.map(card).join('')}</div></details>` : ''}`; }
    const b = map.builds[p.id];
    return `<button data-a="view" data-v="build">All projects</button><h1 style="margin-top:1rem">${e(p.title)}</h1><p>${e(p.problem)}</p><p class="muted">Leads toward: ${p.careers.map(k => e(G.careers.find(x => x.id === k).title)).join(', ')}</p>
    ${b ? `<div class="bar"><i style="width:${b.done.length / p.steps.length * 100}%"></i></div><p class="small muted">${b.done.length} of ${p.steps.length} steps marked done by you</p>` : `<p><button class="go" data-a="estart" data-v="${p.id}">Start this build</button></p>`}
    <ol class="road">${p.steps.map((s, i) => { const c = course(s.course), done = b?.done.includes(i); return `<li class="${done ? 'done' : ''}"><div><b>${e(s.text)}</b><p class="small muted">Uses ${e(label(c))}. ${e(c.use)}${c.level > (map.level || 100) ? ` <b>Comes at ${c.level} level.</b>` : status(c.id) ? '' : ' Not on your map yet.'}</p></div>${b ? `<button data-a="estep" data-v="${p.id}:${i}" aria-pressed="${!!done}">${done ? 'Done' : 'Mark done'}</button>` : ''}</li>`; }).join('')}</ol>
    ${b ? `<div class="card"><label for="repo"><b>Link to your work</b></label><p><input id="repo" class="field" style="width:100%" type="url" data-build="${p.id}" placeholder="https://" value="${e(b.repo)}"></p>
      <div class="row"><button data-a="eask" data-v="project:${p.id}">Ask my agent for help</button><button data-a="eteam" data-v="${p.id}">Find teammates</button><button data-a="eshow" data-v="${p.id}">Add to showcase</button><button data-a="edrop" data-v="${p.id}">${h.armed() === 'drop' ? 'Press again to remove' : 'Remove build'}</button></div><p class="small muted" id="mapnote" role="status">${e(saveNote)}</p></div>` : ''}`;
  }

  /* ---------- community ---------- */
  const TABS = {
    teams:{ name:'Project teams', intro:'Find people to build with.', empty:'No teams are open yet. Start the first one.', make:'Start a team', action:'Ask to join' },
    opportunities:{ name:'Opportunities', intro:'Internships, SIWES placements, hackathons and events.', empty:'No opportunities have been posted yet.' },
    mentors:{ name:'Mentors', intro:'Learn from graduates and working professionals.', empty:'No mentors are listed yet.', action:'Request guidance' },
    showcase:{ name:'Showcase', intro:'See what students are building.', empty:'No projects have been shared yet.', make:'Share your project' }
  };
  async function load(tab) {
    com.tab = tab; com.loading = true; com.error = ''; com.items = []; com.note = ''; h.render();
    try { const d = await window.API.community(tab); if (com.tab !== tab) return; com.items = Array.isArray(d.items) ? d.items : []; }
    catch (x) { if (com.tab !== tab) return; com.error = x.message; }
    com.loading = false; h.render();
  }
  function communityView() {
    const e = E(), t = TABS[com.tab] || TABS.teams, f = com.form;
    const field = (k, l, area) => `<label for="f-${k}"><b>${l}</b></label><p>${area ? `<textarea class="field" id="f-${k}" data-f="${k}" rows="3" maxlength="1000" style="width:100%">${e(f[k])}</textarea>` : `<input class="field" id="f-${k}" data-f="${k}" maxlength="200" style="width:100%" value="${e(f[k])}">`}</p>`;
    const items = com.items.map(x => `<article class="card"><h3>${e(x.title || x.name)}</h3><p class="small muted">${[x.author, x.organisation, x.headline, x.type, x.location, x.deadline && 'Closes ' + x.deadline].filter(Boolean).map(e).join(', ')}</p><p class="pre">${e(x.description || x.summary)}</p>${(x.tags || []).length ? `<p>${x.tags.map(g => `<span class="tag">${e(g)}</span> `).join('')}</p>` : ''}
      <div class="row">${x.url ? h.link(x.url, 'Open link') : ''}${x.own ? `<span class="small muted">Your post</span><button data-a="eunpost" data-v="${e(x.id)}">Remove</button>` : `${t.action ? `<button class="go" data-a="ejoin" data-v="${e(x.id)}" ${x.requested || com.busy ? 'disabled' : ''}>${x.requested ? 'Request sent' : t.action}</button>` : ''}<button data-a="ereport" data-v="${e(x.id)}" ${x.reported || com.busy ? 'disabled' : ''}>${x.reported ? 'Reported' : 'Report'}</button>`}</div></article>`).join('');
    return `<h1>Student community</h1><div class="choices" role="group" aria-label="Community sections">${Object.entries(TABS).map(([k, v]) => `<button data-a="etab" data-v="${k}" aria-pressed="${com.tab === k}">${v.name}</button>`).join('')}</div><p class="muted">${t.intro}</p>${window.CONFIG.mode === 'local' ? '<p class="small muted">Preview: your posts stay on this device. Other students’ posts, mentors and opportunities appear when your backend is connected.</p>' : ''}
      ${com.note ? h.state(com.note) : ''}${com.loading ? h.state('Loading…') : com.error ? h.state(com.error, 'eretry') : items ? `<div class="grid">${items}</div>` : h.state(t.empty)}
      ${t.make ? `<div class="card"><h2>${t.make}</h2>${field('title','Title')}${field('description', com.tab === 'teams' ? 'What are you building?' : 'What did you build?', true)}${com.tab === 'teams' ? field('roles','Skills you need, separated by commas') : field('url','Project link (https://)')}<button class="go" data-a="epost" ${com.busy ? 'disabled' : ''}>${com.busy ? 'Posting…' : 'Post'}</button></div>` : ''}
      <p class="small muted">Stay safe: do not share passwords, payment details or your home address. Report anything suspicious.</p>`;
  }
  async function act(fn, after) {
    if (com.busy) return; com.busy = true; com.note = ''; h.render(); const tab = com.tab;
    try { await fn(); if (com.tab === tab) after(); } catch (x) { com.note = x.message; }
    com.busy = false; h.render();
  }

  /* ---------- wiring ---------- */
  function draw() {
    const g = document.getElementById('graph'), svg = document.getElementById('wires'); if (!g || !svg) return;
    const box = g.getBoundingClientRect(), at = k => g.querySelector(`[data-node="${k}"]`);
    const links = [];
    projectsFor().forEach(p => { mine().filter(n => n.covers.some(c => needs(p).includes(c))).forEach(n => links.push([`course:${n.key}`, `project:${p.id}`])); p.careers.forEach(k => links.push([`project:${p.id}`, `career:${k}`])); });
    /* trace the selected node: a course or career lights the projects between them */
    const [kind, id] = focus.split(':');
    const lit = new Set(G.projects.filter(p => kind === 'project' ? p.id === id : kind === 'course' ? !!mine().find(n => n.key === id)?.covers.some(c => needs(p).includes(c)) : kind === 'career' ? p.careers.includes(id) : false).map(p => p.id));
    const on = ([a, b]) => { const proj = a.startsWith('project') ? a : b, other = proj === a ? b : a; return lit.has(proj.split(':')[1]) && (kind === 'project' || other.startsWith(kind === 'course' ? 'career' : 'course') || other === focus); };
    const near = new Set([focus]); links.filter(on).forEach(l => l.forEach(k => near.add(k)));
    g.classList.toggle('tracing', !!lit.size); g.querySelectorAll('[data-node]').forEach(n => n.classList.toggle('lit', near.has(n.dataset.node)));
    svg.innerHTML = links.sort((a, b) => on(a) - on(b)).map(l => { const a = at(l[0]), b = at(l[1]); if (!a || !b) return ''; const r = a.getBoundingClientRect(), s = b.getBoundingClientRect(), x1 = r.right - box.left, y1 = r.top - box.top + r.height / 2, x2 = s.left - box.left, y2 = s.top - box.top + s.height / 2, m = (x1 + x2) / 2;
      return `<path class="${on(l) ? 'lit' : ''}" d="M${x1} ${y1}C${m} ${y1} ${m} ${y2} ${x2} ${y2}"/>`; }).join('');
  }
  window.addEventListener('resize', draw); document.fonts?.ready.then(draw);
  document.addEventListener('input', x => {
    const t = x.target;
    if (t.dataset.f) com.form[t.dataset.f] = t.value;
    if (t.dataset.build && map.builds[t.dataset.build]) { map.builds[t.dataset.build].repo = t.value.trim(); save(); paintNote(); }
  });
  const prefill = (tab, id) => { const p = G.projects.find(x => x.id === id); com.form = { title:p.title, description:p.problem, roles:'', url: tab === 'showcase' ? map.builds[id]?.repo || '' : '' }; h.go('#community/' + tab); };
  const actions = {
    elevel: v => { level = +v; h.render(); },
    emylevel: v => setLevel(v),
    echange: () => { changing = !changing; h.render(); },
    emove: () => { if (!h.confirm('move')) return; setLevel(map.level + 100); },
    ermcourse: v => { if (!h.confirm('rm' + v)) return; removeCourse(v); h.render(); },
    eall: v => { const l = +v, as = l === map.level ? 'taking' : 'done'; G.courses.filter(c => c.level === l && !map.courses[c.id]).forEach(c => map.courses[c.id] = as); save(); h.render(); },
    eunpost: v => act(() => window.API.removePost(com.tab, v), () => { com.items = com.items.filter(x => String(x.id) !== v); }),
    ecourse: v => { const s = map.courses[v], past = course(v).level < map.level, order = past ? ['', 'done', 'taking'] : ['', 'taking', 'done'], next = order[(order.indexOf(s || '') + 1) % 3]; if (next) map.courses[v] = next; else delete map.courses[v]; if (!own(v) && focus === 'course:' + v) focus = ''; save(); h.render(); },
    eclear: () => { if (!h.confirm('clear')) return; map = { ...blank(), level:map.level }; focus = ''; save(); h.render(); },
    efocus: v => { focus = focus === v ? '' : v; h.render(); if (focus && matchMedia('(max-width:760px)').matches) document.getElementById('detail')?.scrollIntoView({ block:'nearest' }); },
    ebuild: v => h.go('#build/' + v),
    estart: v => { map.builds[v] = { done:[], repo:'' }; save(); h.render(); },
    estep: v => { const [id, i] = v.split(':'), d = map.builds[id].done, n = d.indexOf(+i); n < 0 ? d.push(+i) : d.splice(n, 1); save(); h.render(); },
    edrop: v => { if (!h.confirm('drop')) return; delete map.builds[v]; save(); h.render(); },
    eask: v => { const [kind, id] = v.split(':'); const name = kind === 'course' ? mine().find(c => c.key === id)?.title : (kind === 'project' ? G.projects : G.careers).find(x => x.id === id)?.title;
      h.ask(kind === 'course' ? `How can I apply ${name} to something real?` : kind === 'project' ? `Help me plan and build a ${name.toLowerCase()}.` : `How do my courses relate to ${name.toLowerCase()}?`); },
    eteam: v => prefill('teams', v), eshow: v => prefill('showcase', v),
    etab: v => h.go('#community/' + v), eretry: () => load(com.tab),
    ejoin: v => act(() => window.API.joinCommunity(com.tab, v), () => { com.items.find(x => String(x.id) === v).requested = true; }),
    ereport: v => act(() => window.API.report(com.tab, v), () => { com.items.find(x => String(x.id) === v).reported = true; }),
    epost: () => { const f = com.form, tab = com.tab;
      com.note = !f.title.trim() || !f.description.trim() ? 'Add a title and description.' : tab === 'showcase' && !/^https?:\/\//i.test(f.url.trim()) ? 'Add a project link that starts with https://.' : '';
      if (com.note) return h.render();
      const data = { title:f.title.trim(), description:f.description.trim(), ...(tab === 'teams' ? { roles:f.roles.split(',').map(r => r.trim()).filter(Boolean) } : { url:f.url.trim() }) };
      act(() => window.API.postCommunity(tab, data), () => { com.form = { title:'', description:'', roles:'', url:'' }; load(tab).then(() => { com.note = 'Posted.'; h.render(); }); }); }
  };
  function setAi(key, ai) { map.ai = { ...map.ai, [key]:ai }; save(); }
  function removeCourse(id) { map.custom = map.custom.filter(c => c.id !== id); if (map.ai) delete map.ai[id]; focus = ''; save(); }
  /* stores what was found in uploaded or described material; returns the course key */
  function saveMaterial(key, m) {
    const found = { topics:m.topics, headings:m.headings, source:m.source };
    if (course(key)) { map.material[key] = found; if (!own(key) && course(key).level <= top()) map.courses[key] = 'taking'; }
    else {
      const old = map.custom.find(c => c.id === key);
      if (old) Object.assign(old, found, { links:m.links });
      else { key = `u${Date.now().toString(36)}`; map.custom.push({ id:key, title:m.title, code:m.code, status:'taking', links:m.links, ...found }); }
    }
    save(); return key;
  }
  const flush = () => { clearTimeout(timer); return window.API.saveMap(map).catch(() => {}); };
  return {
    actions, draw, setLevel, saveMaterial, removeCourse, flush, setAi,
    title: id => course(id)?.title ?? map.custom.find(c => c.id === id)?.title,
    level: () => map.level,
    enter(view, arg) { if (view === 'community') load(TABS[arg] ? arg : 'teams'); else { focus = view === 'map' ? focus : ''; pull(); } },
    render: (view, arg) => view === 'map' ? mapView() : view === 'build' ? buildView(arg) : communityView(),
    context: () => ({ level: map.level, courses: map.courses, customCourses: map.custom, material: map.material, builds: Object.keys(map.builds) })
  };
});
