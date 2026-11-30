/* The agent's brains, through Firebase AI Logic hybrid inference.
   Local brain: Gemini Nano in Chrome (works offline once downloaded). Cloud brain: Gemini online.
   If neither is available, the built-in rules in local.js keep the app working. */
(() => {
  const C = window.CONFIG, FB = window.FB;
  if (C.mode !== 'local') return;
  const configured = () => !!(FB && C.firebase?.apiKey && C.firebase?.projectId && C.firebase?.appId);
  const LIMIT = 9000; /* keeps prompts inside the on-device model's window */
  let ai = null;

  function service() {
    if (ai) return ai;
    if (!configured()) throw new Error('The AI brains are not set up yet. Add your Firebase settings to config.js.');
    const app = FB.initializeApp(C.firebase);
    const debug = C.appCheckDebugToken || C.appCheckDebug;
    if (debug) self.FIREBASE_APPCHECK_DEBUG_TOKEN = debug;
    if (C.recaptchaSiteKey || debug) FB.initializeAppCheck(app, { provider:new FB.ReCaptchaEnterpriseProvider(C.recaptchaSiteKey || 'debug-token'), isTokenAutoRefreshEnabled:true });
    ai = FB.getAI(app, { backend:new FB.GoogleAIBackend() });
    return ai;
  }
  const pref = v => { try { if (v) localStorage.setItem('pd-brain', v); return localStorage.getItem('pd-brain') || 'auto'; } catch { return 'auto'; } };

  async function localState() {
    if (!('LanguageModel' in self)) return 'unsupported';
    try {
      const a = await Promise.race([self.LanguageModel.availability(), new Promise(r => setTimeout(() => r('unavailable'), 3000))]);
      return { available:'ready', downloadable:'download', downloading:'downloading' }[a] || 'unsupported';
    } catch { return 'unsupported'; }
  }
  async function status() {
    const ok = configured();
    return { configured:ok, local:await localState(), cloud:!ok ? 'setup' : navigator.onLine ? 'ready' : 'offline' };
  }
  async function download(onProgress) {
    const model = FB.getGenerativeModel(service(), { mode:FB.InferenceMode.ONLY_ON_DEVICE });
    await model.initializeDeviceModel(onProgress);
  }

  /* size: 'small' prefers this device, 'big' prefers the cloud */
  async function route(size) {
    const p = pref(), local = (await localState()) === 'ready', online = navigator.onLine, M = FB.InferenceMode;
    if (p === 'device' || !online) { if (!local) throw new Error(online ? 'The local brain is not ready on this computer.' : 'You are offline and the local brain is not ready.'); return M.ONLY_ON_DEVICE; }
    if (!local) return M.ONLY_IN_CLOUD;
    return p === 'cloud' || size === 'big' ? M.PREFER_IN_CLOUD : M.PREFER_ON_DEVICE;
  }
  const parse = t => JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1));

  async function ask({ prompt, schema, size = 'small' }) {
    const service_ = service(), mode = await route(size), device = mode === FB.InferenceMode.ONLY_ON_DEVICE;
    const model = FB.getGenerativeModel(service_, { mode,
      inCloudParams:{ model:C.cloudModel, ...(schema ? { generationConfig:{ responseMimeType:'application/json', responseSchema:schema } } : {}) },
      ...(schema ? { onDeviceParams:{ promptOptions:{ responseConstraint:schema } } } : {}) });
    const text = size === 'big' && !device && mode !== FB.InferenceMode.PREFER_ON_DEVICE ? prompt.slice(0, 40000) : prompt.slice(0, LIMIT);
    let timer;
    try {
      const out = await Promise.race([model.generateContent(text), new Promise((_, no) => { timer = setTimeout(() => no(new Error('The agent took too long. Try again.')), 120000); })]);
      const reply = out.response.text(), source = out.response.inferenceSource === 'on_device' || device ? 'device' : 'cloud';
      return { text:reply, data:schema ? parse(reply) : null, source };
    } catch (e) { console.warn('Agent brain:', e); throw new Error(`The agent brain could not answer. ${String(e.message || '').slice(0, 160)}`); }
    finally { clearTimeout(timer); }
  }
  window.BRAIN = { configured, status, download, ask, pref };
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
