/* Fill in after deploying apps-script/Code.gs (see README.md).
   ENDPOINT = the Apps Script web app URL ending in /exec.  KEY must match KEY in Code.gs.

   CLASS_ENDPOINT / CLASS_KEY = the main app's class-progress server (teacher-dashboard.gs). They are the
   same values as ENDPOINT / SUBMIT_KEY in the main app's progress.html. Quiz results are sent there so the
   teacher dashboard and the student's My Progress page can show them. Leave CLASS_ENDPOINT empty to switch it off. */
window.GQ_CONFIG = {
  /* MAIN_APP_URL = the address of the main Math Reinforcement app (for example 'https://your-site.netlify.app/').
     With it, My profile > My coins has a button that opens the main app and adds the student's coins for them.
     Leave it empty to show only the coin code, which the student pastes into the main app. */
  MAIN_APP_URL: '',
  /* WORLD_SERVER = the wss:// address of tools/world-relay.cjs for the 3D world's multiplayer. Empty = local test mode (tabs on one device). */
  WORLD_SERVER: 'wss://gym-quest-relay.gym-quest-world.workers.dev',
  ENDPOINT: '',
  KEY: 'gq-change-me',
  CLASS_ENDPOINT: 'https://script.google.com/macros/s/AKfycbw8Dt3F9oG2PXg3pxHV4tdHS6VeNDLPiqYfS_Olt3QNjIKIn3tKrfno3MWC5MiKtr-I/exec',
  CLASS_KEY: 'mathreinf-7Kp29xQ'
};
