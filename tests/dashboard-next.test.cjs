const assert = require('node:assert/strict');
const fs = require('node:fs');

const html = fs.readFileSync('dashboard/next/index.html', 'utf8');
const app = fs.readFileSync('dashboard/next/app.js', 'utf8');
const css = fs.readFileSync('dashboard/next/styles.css', 'utf8');
const readme = fs.readFileSync('dashboard/next/README.md', 'utf8');
const deploy = fs.readFileSync('scripts/pre-deploy-check.sh', 'utf8');

const routes = ['overview', 'farm', 'water', 'environment', 'crops', 'tasks', 'analytics'];
for (const route of routes) {
  assert.match(app, new RegExp(`${route}:\\s*'[^']+'`), `page label exists for ${route}`);
  assert.match(app, new RegExp(`${route}:\\s*[A-Za-z]+Page`), `renderer exists for ${route}`);
  assert.match(html, new RegExp(`data-route="${route}"`), `navigation exposes ${route}`);
}
assert.match(app, /function currentRoute\(\)[\s\S]*pages\[route\] \? route : 'overview'/, 'unknown hashes safely fall back to Overview');
assert.match(html, /href="\.\/styles\.css"[\s\S]*src="\.\/app\.js"/);
assert.match(html, /src="\.\.\/assets\/logo\/suanlungna-icon\.svg"/);
assert.match(readme, /lungna-smart-farm\/next\//, 'Pages URL reflects dashboard/ as the artifact root');

assert.match(html, /demo-notice[\s\S]*ไม่มีการเชื่อม MQTT\/เซนเซอร์จริง[\s\S]*ไม่ได้สั่งปั๊มหรือรีเลย์/, 'persistent disclosure describes the demo boundary');
assert.match(html, /โหมดตัวอย่าง · ไม่เชื่อมอุปกรณ์/);
assert.match(app, /ข้อมูลจำลอง · ตัวอย่างวันทำงาน/);
assert.doesNotMatch(app, /FarmMqtt|\.publish\s*\(|commandRelay/, 'the prototype has no MQTT actuator write path');
assert.match(app, /เปลี่ยนสถานะตัวอย่างแล้ว \(ไม่ส่งคำสั่งอุปกรณ์\)/);
assert.match(app, /ข้อมูลทั้งหมดเป็นข้อมูลสาธิต ไม่ใช่ข้อมูลจากเซนเซอร์หรือผลผลิตจริง/);

assert.match(app, /const overviewFields = fields\.filter\([\s\S]*state\.overviewScope/);
assert.match(app, /state\.overviewScope = event\.target\.value === 'production'/);
assert.match(app, /const visible = fields\.filter\([\s\S]*state\.fieldCropFilter/);
assert.match(app, /data-action="field-crop-filter"/);
assert.match(app, /data-action="environment-zone"[\s\S]*environmentSamples\[state.environmentZone\]/);
assert.match(app, /overviewChartSvg\(\)[\s\S]*state\.chartTab === 'ผลผลิต'/);
assert.match(app, /analyticsSamples = \{[\s\S]*'7 วัน'[\s\S]*'30 วัน'[\s\S]*'ฤดูนี้'/);
assert.match(app, /data-task-advance/);
assert.match(app, /const next = task\.column === 'todo'[\s\S]*progressing:'done'/);
assert.match(app, /data-zone-toggle/);
assert.match(app, /state\.waterPlanAccepted = true; persistDemoState\(\)/);
assert.match(app, /state\.waterPlanAccepted \? ' · บันทึกไว้ในเบราว์เซอร์นี้' : ''/);
assert.match(app, /persistDemoState\(\)/);

assert.match(app, /function taskCard\(task\)[\s\S]*esc\(task\.title\)[\s\S]*esc\(task\.detail\)[\s\S]*esc\(task\.assignee\)/, 'user-entered content is HTML-escaped before rendering');
assert.match(app, /safeText\(form\.get\('title'\)/);
assert.match(app, /const safeText = \(value,[\s\S]*slice\(0, max\)/);
assert.match(app, /restoreDemoState\(\)[\s\S]*localStorage\.getItem\(DEMO_STORAGE_KEY\)/);
assert.match(html, /data-action="reset-demo"/);
assert.match(app, /localStorage\.removeItem\(DEMO_STORAGE_KEY\)/);
assert.match(app, /const safeCell = value =>[\s\S]*\[=\+@\\-\]/, 'CSV formula-leading content is neutralized');
assert.match(app, /ข้อมูลทั้งหมดเป็นข้อมูลสาธิต/);

assert.match(app, /data-map-zone="A" tabindex="0" role="button" aria-label=/);
assert.match(app, /setAttribute\('aria-current', 'page'\)/);
assert.match(app, /event\.key === 'Escape'/);
assert.match(app, /event\.shiftKey && document\.activeElement===first/);
assert.match(app, /modalReturnFocus[\s\S]*modalReturnFocus\.focus\(\)/);
assert.doesNotMatch(app, /onclick=\"event\.stopPropagation\(\)\"/, 'modal controls must bubble to delegated handlers');
assert.match(css, /:focus-visible/);
assert.match(app, /actionTarget && actionTarget\.classList\.contains\('modal-backdrop'\) && event\.target\.closest\('\.modal'\)\) return/, 'clicks inside a modal do not trigger the backdrop close action');
assert.match(css, /\.task-advance[^}]*min-height:44px/);
assert.match(css, /prefers-reduced-motion:reduce/);
assert.match(deploy, /find dashboard\/js dashboard\/next/);
console.log('PASS dashboard next: routes, sample-data boundary, interactive filters/workflow, safe rendering, local-only state, CSV, accessibility, and deploy syntax coverage');
