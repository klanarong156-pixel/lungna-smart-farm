# Firebase Auth and membership setup

โปรเจกต์ Firebase `lungna-smart-farm` มี Email/Password และ RTDB membership rules ที่กำหนดไว้แล้ว แต่หน้า Dashboard ปัจจุบัน **พักหน้า Login ชั่วคราว** และเปิดเป็น guest viewer โดยไม่เรียก Firebase Auth หรืออ่าน `/members/{uid}`. ไฟล์ Auth gate, policy และ rules ยังคงอยู่ใน repository สำหรับเปิดใช้ใหม่ภายหลัง. ไม่มีการสร้าง account หรือ membership record เพิ่มจากการเปลี่ยนโหมด guest นี้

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

ขณะ guest mode ทุกคนถูกกำหนดเป็น `viewer`; ปุ่ม/route สำหรับสั่งงาน ตั้งค่า และการเงินถูกปิดโดย UI

## Firebase rules and checks

RTDB rules ปฏิเสธ root reads/writes, อนุญาตให้ authenticated account อ่านเฉพาะ `/members/{uid}` ของตัวเอง และปฏิเสธ client writes สำหรับ membership. ตรวจสำเนาที่อยู่ใน repository ได้ด้วย:

```sh
python3 -m json.tool database.rules.json >/dev/null
node --test tests/auth-policy.test.cjs
```

`firebase.json` และ `.firebaserc` ชี้ไปยัง Firebase project เดิม; การเปลี่ยนโหมด guest ไม่ได้ deploy หรือแก้ RTDB Rules

## ข้อจำกัดด้านความปลอดภัย

Guest mode หมายถึงไฟล์ Dashboard โหลดโดยไม่ตรวจ authentication. Role guards เป็นการจำกัด UX ฝั่ง browser เท่านั้น ผู้เข้าชมสามารถตรวจ source หรือปรับ JavaScript ที่รันในเบราว์เซอร์ได้; guard เพิ่มใน MQTT client ช่วยกันการกดพลาดแต่ไม่ใช่ authorization. EMQX ต้องบังคับ topic ACL และแยก credential แบบ read-only หากต้องเผยแพร่ telemetry ให้ผู้ชมสาธารณะ. อย่าใช้ credential ที่ publish ได้กับ public guest dashboard. GitHub Pages และ Firebase Hosting ยังคงส่ง static files ต่อสาธารณะ ส่วน finance และ MQTT password อยู่ใน localStorage/sessionStorage ของแต่ละ browser
