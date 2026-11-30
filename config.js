window.CONFIG = {
  appName: 'Practice Desk',
  /* 'local' runs the agent in the browser (rules plus the AI brains). 'api' uses your own backend. */
  mode: 'local',
  /* Paste the web app settings from the Firebase console. They switch on both AI brains. */
  firebase: { apiKey: 'AIzaSyCsxK8O7KdoRv8j4ktBQqMZYQi1hEa7fDw', authDomain: 'agent-765bb.firebaseapp.com', projectId: 'agent-765bb', appId: '1:354313958043:web:719b7df5972b2fad8f0c3e' },
  /* App Check. Use a reCAPTCHA Enterprise site key. On localhost, a debug token is printed in the console. */
  recaptchaSiteKey: '',
  appCheckDebug: true,
  /* Registered debug token: works on localhost without reCAPTCHA billing.
     Replace with a reCAPTCHA Enterprise site key before public launch. */
  appCheckDebugToken: '5bde5a8b-41e9-4da5-9898-588cd9b704c9',
  /* Cloud model name. Change it if the console reports that the model is not found. */
  cloudModel: 'gemini-3-flash-preview',
  apiBase: '/api',
  timeoutMs: 60000,
  /* Return a bearer token if you use token sign-in. Cookie sign-in works without this. */
  getToken: () => null,
  /* The "agent" field on each message must match one of these keys. */
  agents: {
    mentor:   { name: 'Mentor',            role: 'Plans your next step',          color: '#63e2b0' },
    reader:   { name: 'Curriculum reader', role: 'Finds skills in lessons',       color: '#7ccbff' },
    client:   { name: 'Client',            role: 'Brings realistic problems',     color: '#ffc266' },
    reviewer: { name: 'Reviewer',          role: 'Checks work and asks why',      color: '#ff8f9c' },
    scout:    { name: 'Scout',             role: 'Suggests where to learn',       color: '#b9a2ff' }
  }
};
