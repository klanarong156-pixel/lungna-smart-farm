const assert = require('node:assert/strict');
const fs = require('node:fs');

(async () => {
  const { normalizeMembership, canOperate, canViewFinance, canManageSettings, mayAccessPage, roleLabel } = await import('../dashboard/js/auth-policy.mjs');
  assert.equal(normalizeMembership(null), null);
  assert.equal(normalizeMembership({ role: 'owner' }), null, 'membership must be explicitly active');
  assert.equal(normalizeMembership({ active: false, role: 'owner' }), null);
  assert.equal(normalizeMembership({ active: true, role: 'admin' }), null, 'unknown roles fail closed');
  assert.equal(normalizeMembership({ active: true, role: 'viewer', extra: 'ignored' }), 'viewer');

  for (const role of ['owner', 'operator', 'viewer']) assert.equal(canManageSettings(role), role === 'owner');
  for (const role of ['owner', 'operator', 'viewer']) assert.equal(canViewFinance(role), role === 'owner');
  for (const role of ['owner', 'operator', 'viewer']) assert.equal(canOperate(role), role !== 'viewer');
  assert.equal(mayAccessPage(null, 'home'), false);
  assert.equal(mayAccessPage('operator', 'system'), false);
  assert.equal(mayAccessPage('viewer', 'system'), false, 'guest viewer cannot open MQTT/system settings');
  assert.equal(mayAccessPage('viewer', 'finance'), false);
  assert.equal(mayAccessPage('viewer', 'records'), true, 'guest viewer can inspect non-finance records');
  assert.equal(mayAccessPage('viewer', 'water'), true, 'viewer may inspect telemetry page; controls are separately read-only');
  assert.equal(mayAccessPage('owner', 'settings'), true);
  assert.equal(roleLabel('operator'), 'Operator · ผู้ปฏิบัติงาน');

  const app = fs.readFileSync('dashboard/js/app.js', 'utf8');
  const gate = fs.readFileSync('dashboard/js/auth-gate.js', 'utf8');
  const guestMode = fs.readFileSync('dashboard/js/guest-mode.js', 'utf8');
  const html = fs.readFileSync('dashboard/index.html', 'utf8');
  const mqtt = fs.readFileSync('dashboard/js/mqtt.js', 'utf8');
  const rules = JSON.parse(fs.readFileSync('database.rules.json', 'utf8')).rules;
  const firebaseCli = JSON.parse(fs.readFileSync('firebase.json', 'utf8'));
  const firebaseProject = JSON.parse(fs.readFileSync('.firebaserc', 'utf8')).projects.default;
  assert.equal(rules['.read'], false, 'database root must deny reads by default');
  assert.equal(rules['.write'], false, 'database root must deny writes by default');
  assert.equal(rules.members.$uid['.read'], 'auth != null && auth.uid === $uid');
  assert.equal(rules.members.$uid['.write'], false, 'clients may not modify memberships');
  assert.equal(firebaseCli.database.rules, 'database.rules.json');
  assert.equal(firebaseProject, 'lungna-smart-farm', 'Firebase CLI target must remain the existing project');
  assert.match(html, /data-auth-state="guest" data-access-mode="guest" data-user-role="viewer"/);
  assert.doesNotMatch(html, /id="authGate"|id="authForm"|auth-gate\.js/);
  assert.match(html, /guest-mode\.js\?v=1\.0\.0/);
  assert.match(guestMode, /window\.SmartFarmAccessPolicy = accessPolicy/);
  assert.match(guestMode, /dataset\.userRole = 'viewer'/);
  assert.doesNotMatch(guestMode, /firebase-auth|signInWithEmailAndPassword|members\//);
  assert.match(mqtt, /if \(!canOperate\(\)\) return readOnlyRejection\(\)/, 'MQTT command APIs independently deny viewers');
  const firebaseClientConfig = fs.readFileSync('dashboard/js/firebase-config.mjs', 'utf8');
  assert.match(firebaseClientConfig, /public browser configuration, not a service-account secret/);
  assert.doesNotMatch(firebaseClientConfig, /-----BEGIN (?:RSA )?PRIVATE KEY-----|client_email\s*:/, 'never include service-account credentials in browser config');
  assert.match(app, /accessPolicy\(\)\?\.mayAccessPage\(currentRole\(\), requestedPage\)/, 'navigation must apply role policy');
  assert.match(app, /if \(!requireRole\(mayOperate, 'Viewer ไม่มีสิทธิ์สั่งงานรีเลย์'\)\) return/);
  assert.match(app, /if \(!requireRole\(mayOperate, 'Viewer ไม่มีสิทธิ์เปลี่ยนโหมด'\)\) return/);
  assert.match(app, /if \(!requireRole\(mayOperate, 'Viewer ไม่มีสิทธิ์สั่งงานหรือตั้งตาราง'\)\) return/);
  assert.match(app, /if \(!mayViewFinance\(\)\) return;/, 'non-owner does not paint local finance values into the view');
  assert.match(app, /requireRole\(mayManageSettings/);
  assert.match(gate, /onValue\(ref\(database, `members\/\$\{user\.uid\}`\)/, 'membership changes are monitored during the session');
  assert.match(gate, /if \(liveRole !== role\) void denyAccess/);

  console.log('PASS auth policy: invalid memberships fail closed; route, operation, settings and finance UI guards are wired');
})().catch(error => { console.error(error); process.exitCode = 1; });
