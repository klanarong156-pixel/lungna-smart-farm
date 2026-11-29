# คู่มือ Deploy Dashboard

Dashboard เป็นเว็บ static ไฟล์ที่ส่งไปยัง browser โดยตรง ดังนั้นค่าที่อยู่ใน JavaScript หรือไฟล์ build สามารถมองเห็นได้จากผู้เข้าชม ห้ามใส่ API secret, รหัสผ่าน หรือ private key ลงใน frontend

## เลือกที่เผยแพร่

- **GitHub Pages** — ใช้ workflow ที่เตรียมไว้แล้ว เหมาะกับการเผยแพร่ผ่าน repository; push ไป `main` แล้ว workflow จะ deploy อัตโนมัติ
- **Firebase Hosting** — เผยแพร่ไฟล์จาก `dashboard/` ไปยัง Firebase project `lungna-smart-farm`

ทั้งสองช่องทางเผยแพร่หน้าเว็บต่อสาธารณะ และใช้ dashboard ชุดเดียวกัน ปัจจุบัน deploy ไปแล้วที่ [GitHub Pages](https://klanarong156-pixel.github.io/lungna-smart-farm/) และ [Firebase Hosting](https://lungna-smart-farm.web.app/)

## ก่อน deploy

ใช้ Node.js และ npm จาก root ของ repository แล้วตรวจสถานะไฟล์และรันทดสอบ:

```sh
git status --short
./scripts/pre-deploy-check.sh
```

การตรวจนี้ครอบคลุม JavaScript, config, Auth policy, dashboard, MQTT/state contract และ firmware contract ส่วน MQTT hardware check จะข้ามโดยปริยาย หากต้องการให้เชื่อม broker จริง ให้อ่านหัวข้อ “MQTT hardware check” ด้านล่าง

## เผยแพร่ผ่าน GitHub Pages

1. ใน GitHub เปิด **Settings → Pages** แล้วเลือก Source เป็น **GitHub Actions**
2. push commit ไป branch `main`; workflow `.github/workflows/pages.yml` จะ build ตรวจ และ deploy หน้าเว็บ
3. ติดตามผลที่ **Actions → Deploy dashboard to GitHub Pages**

ต้องการสั่ง deploy ด้วยตนเอง ให้เปิด workflow เดียวกันใน **Actions → Run workflow** แล้วเลือก `main` เท่านั้น Pull request จะรันการตรวจสอบแต่ไม่เผยแพร่

## เผยแพร่ผ่าน Firebase Hosting

ใน `firebase.json` ตั้ง Hosting public directory เป็น `dashboard/` ไว้แล้ว หากต้องการ deploy จากเครื่องที่ล็อกอินบัญชี Google ซึ่งมีสิทธิ์ใน Firebase project ให้รันจาก root repository:

```sh
npx firebase-tools login
npx firebase-tools projects:list
./scripts/pre-deploy-check.sh
npx firebase-tools deploy --only hosting --project lungna-smart-farm
```

คำสั่ง `--only hosting` เผยแพร่เฉพาะเว็บ ไม่ deploy หรือแก้ Realtime Database Rules URL หลัง deploy คือ `https://lungna-smart-farm.web.app/` คำสั่งจำลอง Hosting ในเครื่องคือ:

```sh
npx firebase-tools emulators:start --only hosting --project lungna-smart-farm
```

## Firebase Auth (พักการบังคับ Login ชั่วคราว)

Dashboard รุ่นปัจจุบันเปิดหน้าเว็บเป็น guest operator โดยไม่ตรวจ Firebase Auth และไม่อ่าน `/members/{uid}`. ไฟล์ Firebase Auth gate, role policy และ RTDB rules ยังเก็บไว้สำหรับเปิดระบบบัญชีกลับภายหลัง; การ push/deploy รุ่น guest ไม่สร้าง account หรือ membership และไม่ deploy Database Rules

ใน Firebase Console เปิด **Authentication → Sign-in method → Email/Password** แล้วเพิ่ม hostname ของเว็บที่ใช้ใน **Authentication → Settings → Authorized domains**:

- GitHub Pages: `klanarong156-pixel.github.io` — ใส่เฉพาะ hostname ไม่ใส่ `/lungna-smart-farm/`
- Firebase Hosting: `lungna-smart-farm.web.app` และ/หรือ `lungna-smart-farm.firebaseapp.com`
- Custom domain: เพิ่ม hostname ของโดเมนนั้น

หากต้องเตรียมบัญชีสำหรับการเปิด Login กลับ ให้สร้าง Auth user และ membership `/members/{uid}` ที่ active ตาม role ที่ต้องการ; ดู [`firebase-auth-setup.md`](firebase-auth-setup.md). ขณะ guest mode ไม่จำเป็นต้องใช้บัญชีเหล่านี้

## ตั้งค่า public config และ secrets

ขณะ guest mode ไม่โหลด Firebase Web SDK. ค่าใน `dashboard/js/firebase-config.mjs` เช่น `apiKey`, `authDomain`, `databaseURL`, `projectId` และ `appId` เป็น public client config ไม่ใช่ service-account key; ห้ามนำ Admin SDK credential มาใส่ frontend

- Turnstile Site Key และ Worker URL เป็นค่าที่เปิดเผยใน browser ได้ แต่ต้องกำหนด hostname/origin ให้ตรงกับเว็บ
- `AI_API_KEY` และ `TURNSTILE_SECRET` ต้องอยู่ใน Cloudflare Worker Secrets เท่านั้น
- ห้ามเผยแพร่ service-account JSON/private key, MQTT password หรือ OTA password ใน Git, frontend, GitHub Pages หรือไฟล์ build
- Worker vars เช่น `AI_MODEL`, `ALLOWED_ORIGIN` และ `TURNSTILE_HOSTNAME` เป็นค่ากำหนดการทำงานที่ไม่ใช่ credentials

หากต้องเปิดหรือ deploy AI Worker ให้ดำเนินการแยกจากการ deploy dashboard:

```sh
cd ai-worker
npx wrangler login
npx wrangler secret put AI_API_KEY
npx wrangler secret put TURNSTILE_SECRET
npx wrangler deploy
```

ป้อน secret ใน prompt ของ CLI อย่าใส่ค่าจริงในคำสั่งหรือ `wrangler.toml`; ตรวจ URL, origin, hostname, model และ usage budget ก่อนเปิดให้ผู้ใช้

## MQTT hardware check แบบอ่านอย่างเดียว

การตรวจนี้เชื่อม broker และ subscribe สถานะเท่านั้น ไม่ publish relay, mode หรือ schedule command ระบบเช็ก heartbeat จริง, firmware version, RSSI, heap, clock/RTC, ค่า DHT11 และสถานะ relay 4 ช่อง

ต้องมี `MQTT_URL`, `MQTT_USERNAME` และ `MQTT_PASSWORD` ที่ใช้กับ broker จริงก่อน สคริปต์รองรับ `mqtts://` หรือ `wss://` เท่านั้น ใช้บัญชีที่มีสิทธิ์อ่าน status topics ที่จำเป็น และไม่ควรนำ credential ควบคุมอุปกรณ์มาใช้ซ้ำ หากยังไม่มี `node_modules/mqtt` ให้ติดตั้ง dependency ก่อนด้วย `npm ci`

ตัวอย่าง Bash (Linux, macOS, WSL หรือ Git Bash) ให้ป้อนรหัสผ่านแบบไม่แสดงบนหน้าจอและไม่ใส่ไว้ในคำสั่ง:

```sh
export MQTT_HEALTHCHECK=1
read -rp 'MQTT URL (mqtts://host:8883 หรือ wss://host:8084/mqtt): ' MQTT_URL
read -rp 'MQTT username: ' MQTT_USERNAME
read -rsp 'MQTT password: ' MQTT_PASSWORD; printf '\n'
export MQTT_URL MQTT_USERNAME MQTT_PASSWORD
export EXPECTED_FIRMWARE='V7.2.1-PHYSICAL-AP-BUTTON'
./scripts/pre-deploy-check.sh
unset MQTT_HEALTHCHECK MQTT_URL MQTT_USERNAME MQTT_PASSWORD EXPECTED_FIRMWARE
```

เมื่อทุกอย่างพร้อม สคริปต์จะแสดง `connected; subscribed read-only ...` แล้วรายงาน `PASS` หรือสาเหตุที่ตรวจไม่ผ่าน หากขาด URL หรือ credential จะหยุดก่อนเชื่อมต่อ broker; หากเชื่อมไม่ได้หรือไม่ได้รับ live heartbeat/telemetry ภายในเวลาที่กำหนด จะรายงาน `FAILED` โดยไม่ส่งคำสั่งควบคุม

## ตรวจหลัง deploy

1. เปิด URL ผ่าน HTTPS แล้วตรวจว่า Dashboard เริ่มที่ Guest Control โดยไม่แสดงหน้า Login และ HTML/CSS/JavaScript/รูปภาพ/manifest โหลดได้โดยไม่มี 404
2. ยืนยันว่า guest operator เปิดดูสถานะและสั่ง relay/mode/schedule ได้เมื่อ MQTT/ESP พร้อม; System settings และ Finance ยังถูกปิด และการ์ดแสดงสถานะตามข้อมูลจริง
3. browser ที่ไม่มี MQTT password ที่ถูกต้องจะเชื่อม broker/สั่งงานไม่ได้; ห้ามฝังหรือแจก credential ที่มีสิทธิ์ publish ในเว็บไซต์สาธารณะ และต้องใช้ EMQX ACL จำกัด topic
4. ถ้าต้องตรวจฮาร์ดแวร์ ให้รัน MQTT hardware check ตามด้านบน; การ deploy ไม่ได้ยืนยันว่า broker หรือ ESP เชื่อมต่อปกติ
5. หากเปิด AI ให้ทดสอบ Turnstile, origin และ rate limit พร้อมกำหนด usage budget ที่ผู้ให้บริการ AI

## เอกสารทางการ

- [GitHub Pages with GitHub Actions](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
- [Firebase Hosting quickstart](https://firebase.google.com/docs/hosting/quickstart)
- [GitHub Actions variables](https://docs.github.com/actions/learn-github-actions/variables)
- [GitHub Actions secrets](https://docs.github.com/actions/security-guides/using-secrets-in-github-actions)
- [Cloudflare Workers secrets](https://developers.cloudflare.com/workers/configuration/secrets/)
