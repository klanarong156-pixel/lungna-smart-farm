# Dashboard Next

แดชบอร์ดรุ่นถัดไปของสวนลุงนะ เป็น static functional prototype ที่เพิ่มไว้แยกจากระบบ MQTT เดิม เพื่อให้ทดลอง UX ใหม่ได้โดยไม่กระทบการควบคุมอุปกรณ์จริง

## เปิดใช้งาน

เปิด `dashboard/next/index.html` โดยตรง หรือใช้ static server จาก root ของ `dashboard/`:

```bash
python3 -m http.server 4173 --bind 0.0.0.0 --directory dashboard
```

แล้วเปิด `http://localhost:4173/next/` หรือ GitHub Pages ที่ `https://klanarong156-pixel.github.io/lungna-smart-farm/next/` (GitHub Pages เผยแพร่เนื้อหาใน `dashboard/` เป็น root; Firebase Hosting ใช้ `/next/` เช่นกัน)

## หน้าในรุ่นนี้

ใช้เมนูด้านซ้ายหรือ hash route เพื่อเปลี่ยนหน้า: `#overview`, `#farm`, `#water`, `#environment`, `#crops`, `#tasks`, `#analytics`

ข้อมูลทั้งหมดในหน้านี้เป็นข้อมูลตัวอย่างที่ฝังใน `app.js` เพื่อให้ทดสอบ UX ได้ทันที Dashboard Next ไม่เชื่อม MQTT, Firebase หรือเซนเซอร์จริง และไม่มีปุ่มใดสั่งปั๊มหรือรีเลย์ ป้ายเตือนโหมดทดลองจะแสดงทุกหน้า

ฟังก์ชันในเบราว์เซอร์ประกอบด้วยตัวกรองขอบเขตฟาร์ม/แปลง/ชนิดพืช/งาน/ช่วงเวลา, การเลือกชุดข้อมูลสภาพแวดล้อม, การเปลี่ยนสถานะงาน, การเปิด–ปิดสถานะโซนจำลอง, การบันทึกแผนน้ำตัวอย่าง, การสร้างผลตรวจพืชตัวอย่าง, การเพิ่มงาน, what-if และการส่งออก CSV ข้อมูลตัวอย่างและสถานะงาน/โซน/แผนน้ำที่เปลี่ยนจะเก็บไว้ใน `localStorage` ของเบราว์เซอร์เครื่องนี้เท่านั้น; กด “คืนค่าเริ่มต้น” เพื่อล้างข้อมูลเดโม

Crop Scan เป็นผลจำลองจาก fixture ไม่ได้อ่านภาพและไม่ใช่คำวินิจฉัย; ข้อมูลความชื้นดิน แสง ปริมาณน้ำ สุขภาพพืช และผลผลิตก็เป็นค่าตัวอย่าง ไม่ใช่ telemetry ที่ firmware ปัจจุบันรายงาน

การเชื่อมต่อ MQTT และ safety logic เดิมยังอยู่ใน `dashboard/` ระดับบน ไม่ได้ถูกแก้ทับโดย Dashboard Next การ deploy นี้ยังไม่เปิดให้ใช้งานควบคุมอุปกรณ์จริง

## ข้อจำกัด offline/PWA

Dashboard Next ยังไม่ประกาศ manifest หรือ cache shell ของตัวเอง และไม่ควรถือว่ารองรับ offline หากเปิดจาก PWA เดิมที่ลงทะเบียน Service Worker ที่ root การนำทาง offline อาจใช้ fallback ของแอปเดิมแทนหน้า Next; ควรเพิ่ม route-specific offline behavior และ browser regression ก่อนประกาศรองรับ PWA/offline
