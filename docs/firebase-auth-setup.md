# Firebase Auth and membership setup

โปรเจกต์ Firebase `lungna-smart-farm` มี Email/Password และ RTDB membership rules ที่กำหนดไว้แล้ว แต่หน้า Dashboard ปัจจุบัน **พักหน้า Login ชั่วคราว** และเปิดเป็น guest operator โดยไม่เรียก Firebase Auth หรืออ่าน `/members/{uid}`. ไฟล์ Auth gate, policy และ rules ยังคงอยู่ใน repository สำหรับเปิดใช้ใหม่ภายหลัง. ไม่มีการสร้าง account หรือ membership record เพิ่มจากการเปลี่ยนโหมด guest นี้

## เตรียมบัญชีสำหรับวันที่เปิด Login กลับ

1. ใน Firebase Console ไปที่ **Authentication → Users → Add user** และสร้าง Email/Password ให้สมาชิกที่เชิญเท่านั้น ห้ามเพิ่ม public signup form หรือเก็บ password ใน repository
2. คัดลอก UID ของบัญชี
3. ใน **Realtime Database → Data** สร้าง `members/{UID}` โดยมี field ตามตัวอย่าง:

   ```json
   {
     "active": true,
     "role": "owner"
   }
   ```

   ใช้ `operator` หรือ `viewer` สำหรับสมาชิกอื่น สมาชิกคนแรกที่เป็นผู้ดูแลควรได้รับ `owner`. อัปเดต membership ผ่าน Firebase Console หรือ trusted admin environment; client เขียน membership ไม่ได้
4. เมื่อต้องการเปิด Login กลับ ต้อง restoreหน้าเข้าสู่ระบบและเปลี่ยน entrypoint ให้ใช้ `dashboard/js/auth-gate.js`; ค่อย deploy แยกต่างหากหลังทดสอบว่า unauthorized/disabled membership fail closed และ role guards ทำงานครบ

## สร้างบัญชีและ membership อัตโนมัติ

ผู้ดูแลที่ทำงานใน environment ที่เชื่อถือได้สามารถใช้ [`firebase-admin-provisioning.md`](firebase-admin-provisioning.md) และ `scripts/admin/provision-member.mjs`. สคริปต์สร้าง Auth account แล้วเขียน `/members/{uid}` ตามลำดับ ไม่ใช่ public signup endpoint. ห้าม deploy Admin SDK credentials ไปที่ Dashboard หรือ commit service-account key

## Role matrix ที่เตรียมไว้

| Role | Dashboard telemetry | Relay/mode/schedule actions | System settings and MQTT connection | Local finance view/edit/export |
|---|---:|---:|---:|---:|
| `owner` | Yes | Yes, subject to ESP heartbeat, safety, confirmation and ACK checks | Yes | Yes |
| `operator` | Yes | Yes, subject to ESP heartbeat, safety, confirmation and ACK checks | No | No |
| `viewer` | Yes, read-only | No | No | No |

ขณะ Guest Control ทุกคนถูกกำหนดเป็น `operator` โดยไม่ตรวจ Auth: สั่ง relay/mode/schedule ได้เมื่อ MQTT/ESP พร้อม; System settings และ Finance ยังถูกปิดโดย UI.

## Firebase rules and checks

RTDB rules ปฏิเสธ root reads/writes, อนุญาตให้ authenticated account อ่านเฉพาะ `/members/{uid}` ของตัวเอง และปฏิเสธ client writes สำหรับ membership. ตรวจสำเนาที่อยู่ใน repository ได้ด้วย:

```sh
python3 -m json.tool database.rules.json >/dev/null
node --test tests/auth-policy.test.cjs
```

`firebase.json` และ `.firebaserc` ชี้ไปยัง Firebase project เดิม; การเปลี่ยนโหมด guest ไม่ได้ deploy หรือแก้ RTDB Rules

## ข้อจำกัดด้านความปลอดภัย

Guest Control เปิดหน้าเว็บต่อสาธารณะและตั้ง role ฝั่ง browser เป็น `operator`; ผู้เข้าชมที่มี MQTT password ซึ่งใช้ใน browser และมี publish permission สามารถสั่งอุปกรณ์ได้. Role guards จำกัดเฉพาะ UX และแก้ไขได้จาก DevTools จึงไม่ใช่ security boundary; EMQX ACL เป็นตัวบังคับสิทธิ์จริง. อย่าฝัง MQTT password ใน source หรือแจก credential กลางที่มีสิทธิ์ publish ให้ผู้เข้าชมทั่วไป. ผู้ใช้ที่ไม่มี credential ที่ถูกต้องจะเชื่อม broker/สั่งงานไม่ได้. System/Finance ยังถูกจำกัดใน UI แต่เป็น static client-side controls ไม่ใช่การคุ้มครองข้อมูลฝั่ง server; GitHub Pages และ Firebase Hosting เผยแพร่ static files ต่อสาธารณะ.
