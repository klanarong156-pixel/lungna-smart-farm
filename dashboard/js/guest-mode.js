import * as accessPolicy from './auth-policy.mjs';

const appShell = document.getElementById('appShell');
const startup = document.getElementById('guestStartup');
const startupMessage = document.getElementById('guestStartupMessage');
const retryButton = document.getElementById('guestRetry');

// Guest mode is deliberately read-only. Set the policy before any application
// component is loaded so renderers and event handlers fail closed by default.
window.SmartFarmAccessPolicy = accessPolicy;
document.body.dataset.authState = 'guest';
document.body.dataset.accessMode = 'guest';
document.body.dataset.userRole = 'viewer';

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.async = false;
    script.onload = resolve;
    script.onerror = () => reject(new Error(`โหลด Dashboard component ไม่สำเร็จ: ${src}`));
    document.head.append(script);
  });
}

const dashboardScripts = [
  'https://unpkg.com/mqtt@5.14.1/dist/mqtt.min.js',
  './js/config.js?v=2.2.0',
  './js/state.js?v=2.1.0',
  './js/mqtt.js?v=2.3.0',
  './js/command-flow.js?v=2.0.0',
  './js/sensor-alerts.js?v=2.0.0',
  './js/ai-config.js?v=2.2.0',
  './js/ai-assistant.js?v=2.1.0',
  './js/app.js?v=2.3.0'
];

async function startGuestDashboard() {
  retryButton.hidden = true;
  startupMessage.textContent = 'กำลังเริ่มโหมดผู้ชมแบบอ่านอย่างเดียว…';
  appShell.hidden = true;
  try {
    for (const src of dashboardScripts) await loadScript(src);
    document.body.dataset.authState = 'guest-ready';
    appShell.hidden = false;
    startup.hidden = true;
  } catch (error) {
    console.error('Guest dashboard initialization failed', error);
    startupMessage.textContent = 'โหลด Dashboard ไม่สำเร็จ ตรวจอินเทอร์เน็ตแล้วลองใหม่';
    retryButton.hidden = false;
  }
}

retryButton.addEventListener('click', () => window.location.reload());
void startGuestDashboard();
