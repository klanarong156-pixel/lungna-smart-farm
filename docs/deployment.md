# Deploy Dashboard สำหรับใช้งานจริง

Dashboard เป็น static site ไม่มี server-side runtime หรือ build bundler ดังนั้นค่าที่ JavaScript ใช้จะถูกส่งไปยัง browser ของผู้ใช้ทุกคน การเก็บค่าใน GitHub Actions Variables หรือ Secrets แล้วฝังลงไฟล์ frontend ตอน build ไม่ได้ทำให้ค่านั้นเป็นความลับ

## เลือกช่องทางเผยแพร่

แนะนำ GitHub Pages หากต้องการใช้ workflow ที่มีอยู่แล้ว โดยจะ deploy เมื่อ push ไป `main` และสั่ง deploy เองได้จาก GitHub Actions เมื่อเลือก branch `main` เท่านั้น อีกทางเลือกคือ Firebase Hosting ซึ่งใช้ project `lungna-smart-farm` เดิมได้ และคำสั่ง deploy ด้านล่างจำกัดเฉพาะ Hosting ไม่เผยแพร่ Realtime Database Rules

## GitHub Pages

1. ใน GitHub เปิด repository `klanarong156-pixel/lungna-smart-farm` แล้วไปที่ **Settings → Pages** เลือก Source เป็น **GitHub Actions**
2. ตรวจว่า workflow `.github/workflows/pages.yml` มีสิทธิ์ใช้งาน Pages และ deploy environment `github-pages` ตามที่ GitHub Actions กำหนด
3. บนเครื่องที่มี working copy ให้ตรวจ branch และทดสอบก่อน:

   ```sh
   git switch main
   git pull --ff-only origin main
   ./scripts/pre-deploy-check.sh
   git status --short
   ```

4. หลังการเปลี่ยนแปลงพร้อมแล้ว ให้ commit และ push ไป `main` ตามขั้นตอนปกติของผู้ดูแล จากนั้นติดตาม **Actions → Deploy dashboard to GitHub Pages** จนสำเร็จ
5. หากต้องการสั่ง manual: เปิด **Actions → Deploy dashboard to GitHub Pages → Run workflow**, เลือก `main` แล้วกด **Run workflow**
6. URL ปัจจุบันคือ `https://klanarong156-pixel.github.io/lungna-smart-farm/` หลัง workflow สำเร็จ

Pull request จะรันการตรวจสอบ แต่ไม่เผยแพร่หน้าเว็บ ส่วนการสั่ง workflow ด้วยตนเองบน branch อื่นจะไม่ deploy

## Firebase Hosting

กำหนด Hosting public root เป็น `dashboard/` ใน `firebase.json` แล้ว การตั้งค่านี้อยู่ร่วมกับ database rules ได้ แต่ให้ deploy ด้วย `--only hosting` เท่านั้น เพื่อไม่เปลี่ยน RTDB Rules โดยไม่ตั้งใจ

ติดตั้ง Node.js/npm ที่รองรับ และจาก root ของ repository รัน:

```sh
npx firebase-tools login
npx firebase-tools projects:list
npx firebase-tools use lungna-smart-farm
./scripts/pre-deploy-check.sh
npx firebase-tools deploy --only hosting --project lungna-smart-farm
```

CLI อาจถามยืนยันการติดตั้ง Firebase Tools ผ่าน `npx` ในครั้งแรก หากต้องการทดสอบ Hosting ในเครื่องก่อน สามารถใช้ `npx firebase-tools emulators:start --only hosting --project lungna-smart-farm`.

หลัง deploy สำเร็จ Firebase CLI จะแสดง URL ของ Hosting หากเปิด Email/Password Authentication ให้เพิ่ม hostname ของเว็บที่ deploy แล้วที่ **Firebase Console → Authentication → Settings → Authorized domains**:

- GitHub Pages: `klanarong156-pixel.github.io` (ไม่ใส่ path `/lungna-smart-farm/`)
- Firebase Hosting: `lungna-smart-farm.web.app` และ/หรือ `lungna-smart-farm.firebaseapp.com` ตาม URL ที่ใช้งาน
- Custom domain: เพิ่ม hostname ของโดเมนนั้นด้วย

จากนั้นตรวจว่ามีบัญชีผู้ใช้และ `/members/{uid}` ที่ `active` ตาม role/ขั้นตอนใน [`firebase-auth-setup.md`](firebase-auth-setup.md) แล้วทดสอบ sign-in, sign-out และการปฏิเสธผู้ใช้ที่ไม่มี membership

## Public configuration กับ secrets

| ประเภท | ตำแหน่ง/การจัดการ | หมายเหตุ |
| --- | --- | --- |
| Firebase Web SDK config (`apiKey`, `authDomain`, `databaseURL`, `projectId`, `storageBucket`, `messagingSenderId`, `appId`) | `dashboard/js/firebase-config.mjs` | เป็น public client configuration ที่ browser ต้องใช้ ไม่ใช่ service-account key; ปกป้องข้อมูลด้วย Firebase Auth และ RTDB Rules |
| Turnstile Site Key และ Worker URL | frontend config ที่ระบุใน `docs/ai-assistant.md` | เป็นค่าฝั่ง client ที่เปิดเผยได้; จำกัด hostname ให้ถูกต้อง |
| `AI_API_KEY` และ `TURNSTILE_SECRET` | Cloudflare Worker Secrets เท่านั้น | ห้ามใส่ใน `dashboard/`, Git, GitHub Pages, JavaScript, localStorage หรือไฟล์ที่ build แล้ว |
| Service-account JSON/private key, MQTT username/password, OTA password | ห้ามเผยแพร่ใน dashboard หรือ repository | ใช้เฉพาะ server/firmware/configuration ที่เหมาะสม และอย่าใส่ลง frontend build variables |
| Worker vars เช่น `AI_MODEL`, `ALLOWED_ORIGIN`, `TURNSTILE_HOSTNAME` | `ai-worker/wrangler.toml` | ค่ากำหนดการทำงานที่ไม่ใช่ credentials; ตรวจ origin/hostname ก่อน deploy |

Static frontend ไม่มี environment variables ลับที่ต้องตั้งใน GitHub สำหรับ deploy นี้ เพราะ Firebase Web config อยู่ใน source ในฐานะ public config และหน้าเว็บโหลด JavaScript ที่ browser อ่านได้ หากต้องย้าย public config ไป GitHub Actions Variables เพื่อสะดวกต่อการเลือก environment ก็ยังต้องถือว่าค่านั้นเปิดเผยต่อผู้เข้าชม และ workflow ต้องเขียนค่าลง artifact; อย่าใส่ private key หรือ API secret ในตัวแปรเหล่านั้น

ข้อแนะนำเพิ่มเติม: จำกัด Firebase API key ใน Google Cloud Console ให้ตรง API และเว็บไซต์ที่ใช้จริงเมื่อทำได้ และตรวจ RTDB Rules ก่อนเปิดให้ผู้ใช้ทั่วไปเข้าถึง อย่าใช้การซ่อน Web API key แทนการกำหนด Rules

## Secrets สำหรับ AI Worker (แยก deploy)

ถ้าเปิดใช้ผู้ช่วย AI ให้ตั้ง secrets ใน Cloudflare Worker จากโฟลเดอร์ `ai-worker/`:

```sh
cd ai-worker
npx wrangler login
npx wrangler secret put AI_API_KEY
npx wrangler secret put TURNSTILE_SECRET
npx wrangler deploy
```

เมื่อ CLI ถาม ให้ป้อนค่าลับใน prompt โดยตรง อย่าใส่ค่าจริงในคำสั่งที่เก็บใน shell history หรือ commit ลงไฟล์ `wrangler.toml`. ตรวจ `ALLOWED_ORIGIN`, `TURNSTILE_HOSTNAME`, model, rate limit และ public Turnstile Site Key ให้ตรงกับ origin ที่ deploy ก่อนเปิดใช้งาน ปรับ endpoint/site key ฝั่ง dashboard ตามคู่มือ [`ai-assistant.md`](ai-assistant.md) หากเปลี่ยน domain

การตั้งค่า secret และการ deploy Worker เป็นขั้นตอนแยกจาก GitHub Pages/Firebase Hosting; อย่ารันหากยังไม่ได้เตรียมบัญชีและค่าจริงที่จำเป็น

## ตรวจหลัง deploy

- เปิด URL ด้วย HTTPS และตรวจว่า CSS, JavaScript, รูปภาพ และ manifest โหลดได้โดยไม่มี 404 ใน Developer Tools
- ทดสอบเข้าสู่ระบบด้วยบัญชี active และตรวจว่าผู้ใช้ที่ไม่มี membership ถูกปฏิเสธ
- ตรวจการอ่านข้อมูลจาก RTDB ภายใต้บัญชีที่ได้รับสิทธิ์ และทดสอบว่าผู้ใช้ที่ไม่ได้รับอนุญาตอ่าน/เขียนไม่ได้
- ทดสอบ dashboard บนอุปกรณ์จริงและตรวจ MQTT connection/สถานะอุปกรณ์; Auth ไม่ได้แทน broker authorization และ static browser MQTT credentials ยังไม่เป็นความลับ
- หากเปิด AI Worker ให้ทดสอบ origin ที่อนุญาต, Turnstile และ rate limit แยกต่างหาก โดยตั้ง usage budget ที่ผู้ให้บริการ AI ด้วย
- อย่าสรุปว่าการ deploy สำเร็จหมายถึงระบบฮาร์ดแวร์, broker หรือ Firebase Auth ได้ผ่านการทดสอบ end-to-end แล้ว

## อ้างอิง

- [GitHub Pages: publishing with GitHub Actions](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
- [Firebase Hosting quickstart](https://firebase.google.com/docs/hosting/quickstart)
- [GitHub Actions variables](https://docs.github.com/actions/learn-github-actions/variables)
- [GitHub Actions secrets](https://docs.github.com/actions/security-guides/using-secrets-in-github-actions)
- [Cloudflare Workers secrets](https://developers.cloudflare.com/workers/configuration/secrets/)
