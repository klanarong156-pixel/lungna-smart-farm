# Dashboard — เมนูและแนวทางใช้งาน

## เมนูใน Guest Control mode

Dashboard v3.3 ใช้ธีมเขียวพรีเมียม พร้อม sidebar บน desktop และ bottom navigation บนมือถือ 5 จุดใช้งาน: ภาพรวม, ระบบน้ำ, เซ็นเซอร์, บันทึก และเพิ่มเติม; หน้าอุปกรณ์, อากาศ, การเชื่อมต่อ/ตั้งค่า และโปรไฟล์อยู่ใน “เพิ่มเติม” เพื่อลดเมนูซ้ำ โดยคง route เดิมไว้รองรับลิงก์และ bookmark เก่า.

| เมนู | route/view | หน้าที่ |
|---|---|---|
| ภาพรวม | `#home` | สถานะ MQTT/ESP, ค่า DHT11, สถานะระบบน้ำ/ตาราง และทางลัดรีเลย์แบบอ่านสถานะ |
| ระบบน้ำ | `#water` | ควบคุมรีเลย์/โหมดและตั้งตาราง โดยรอ ESP ยืนยัน |
| เซ็นเซอร์ | `#sensors` | ค่าล่าสุด, ความสดใหม่, แนวโน้มในเบราว์เซอร์นี้ และเกณฑ์เตือน |
| บันทึก | `#events` / `#finance` | เหตุการณ์และรายงานการเงินตามสิทธิ์ |
| เพิ่มเติม | `#more` | สถานะอุปกรณ์, พยากรณ์, การเชื่อมต่อ/ตั้งค่า และโปรไฟล์ |
| รายงาน | ถูกซ่อนใน guest mode | ข้อมูลการเงินและการส่งออก CSV ไม่เปิดให้ guest |
| แจ้งเตือน | `#events` → Records/Events | ประวัติเหตุการณ์ ตัวกรองยังไม่อ่าน รายละเอียด/แนวทางตรวจสอบ และสถานะ Emergency Stop หรือ sensor threshold badge นับเหตุการณ์ที่ยังไม่อ่านจริง และซ่อนเมื่อเป็นศูนย์ |
| โปรไฟล์ | `#profile` | route เดิมยังเปิดได้จาก “เพิ่มเติม”; ไม่มีการบังคับ Firebase Login ในโหมดชั่วคราวนี้ |

แถบเมนูด้านข้างแสดงบน desktop และ bottom navigation แบบ fixed แสดงบน mobile; Reports ถูกซ่อนใน guest mode. Guest เปิด `#home`, `#water`, `#sensors`, `#records`, `#more`, `#devices`, `#weather`, `#events` และ `#profile` เพื่อดูข้อมูลและควบคุมในหน้า Water ได้; `#system`, `#settings`, `#connection-page`, `#finance` และตัวเลือก finance ถูกบล็อก/ซ่อนตาม role `operator`.

Guest mode ปัจจุบันไม่ตรวจบัญชีหรือ RTDB membership และกำหนด browser session เป็น `operator` เพื่อเปิดคำสั่ง relay/mode/schedule โดยไม่ต้องล็อกอิน. Role model ที่เตรียมไว้สำหรับอนาคตคือ `/members/{uid}` รูปแบบ `{ "active": true, "role": "owner|operator|viewer" }`; ไม่มี public sign-up. Auth gate ยังคงอยู่ใน repository แต่ไม่ได้ถูกโหลดจากหน้าเริ่มต้น. Role checks และ MQTT client guards ทำงานใน browser เท่านั้น; source/assets ยังเป็น public และไม่ได้ทดแทน broker ACL.

## ความจริงของข้อมูลและความปลอดภัย

Firmware ที่ตรวจสอบเป็น ESP8266 V7.2.1-PHYSICAL-AP-BUTTON. ค่าเซนเซอร์สิ่งแวดล้อมที่แสดงมีเฉพาะ DHT11; ไม่มีการสร้างค่าความชื้นดิน แบตเตอรี่ อายุแปลง เปอร์เซ็นต์การเติบโต หรือผลผลิตขึ้นเอง การเชื่อมต่อ MQTT กับ broker แยกจาก heartbeat ของ ESP และ retained online status เพียงอย่างเดียวไม่ถือว่าอุปกรณ์ live.

ปุ่มรีเลย์ต้องผ่านการยืนยันจากผู้ใช้ และใช้งานได้เมื่อ MQTT online, ESP มี heartbeat ล่าสุด, สถานะรีเลย์ทราบค่า และ Emergency Stop ไม่ทำงาน State machine ตรวจเงื่อนไขจาก state ล่าสุดอีกครั้งหลังปิดหน้าต่างยืนยัน เพื่อไม่ส่งคำสั่งเก่าหาก connection/heartbeat/safety/relay เปลี่ยนระหว่างผู้ใช้กำลังตัดสินใจ ระบบรอ `relay/status` ที่ตรงกับคำสั่งจาก ESP; MQTT PUBACK ไม่ใช่การยืนยันจากอุปกรณ์

ภาพเกษตรกร แตงกวา ปั๊มน้ำ และผู้ช่วย AI เป็นภาพประกอบที่สร้างขึ้น ไม่ใช่ภาพสวนหรืออุปกรณ์จริง AI วิเคราะห์สถานะเป็นฟีเจอร์ opt-in ที่ผู้ใช้กดเองและอ่าน snapshot เท่านั้น; ค่าเริ่มต้นปิดจนติดตั้ง Worker/Turnstile และตั้งค่า public endpoint/site key. ส่งเฉพาะสถานะ MQTT/ESP, heartbeat, DHT11, thresholds, relay states, mode, Emergency Stop และ firmware. ไม่ส่ง MQTT credentials, IP, finance, schedules, raw logs หรือพิกัด. AI ไม่มี MQTT client, tool/function calling หรือ actuator command path; ผลลัพธ์เป็นข้อความให้ผู้ใช้ตรวจสอบและไม่ถือเป็นคำวินิจฉัย. ดูขั้นตอนตั้งค่าและ policy ที่ [`ai-assistant.md`](ai-assistant.md).

## ระบบน้ำ การตั้งค่า และอากาศ

หน้า Water ใน guest mode แสดงสถานะรีเลย์ 4 ช่อง โหมด AUTO/MANUAL และตารางจาก ESP ตาม contract ใน [`mqtt-topics.md`](mqtt-topics.md). Guest operator สั่ง relay/mode/schedule ได้เมื่อ MQTT เชื่อมต่อ, ESP heartbeat ล่าสุด และ safety/confirmation/ACK checks ผ่าน; MQTT client ยังคงปฏิเสธ viewer ปกติ. ห้ามทดสอบ actuator กับ production โดยไม่มีแผนความปลอดภัยภาคสนาม.

หน้า System และการตั้งค่า MQTT ถูกซ่อน/บล็อกใน guest mode. Browser ที่มี MQTT password บันทึกไว้แล้วจะ auto-connect ตามพฤติกรรมเดิม; browser ใหม่จะไม่เชื่อมต่อจนกว่าจะมี credential ที่เหมาะสม (ไม่มี credential ถูกฝังใน source). Guest operator ที่เชื่อม MQTT ได้และได้รับ publish ACL จึงสั่งอุปกรณ์ได้; EMQX ACL คือการควบคุมจริง. การเปิด Firebase Email/Password กลับต้อง restore login UI/entrypoint แยกต่างหาก. Dashboard ไม่ได้อัปโหลด firmware; OTA ยังเป็นกระบวนการบนอุปกรณ์/LAN. Weather เป็นพยากรณ์ Open-Meteo ระดับภูมิภาค ไม่ใช่ค่าจาก DHT11 หรือสัญญาณเตือนภัยท้องถิ่น

## รูปแบบการแสดงผล v3.3

Dashboard ใช้ธีมเขียวพรีเมียมและพื้นหลังสว่าง: บน desktop มี sidebar, climate cards, กราฟย้อนหลัง และสถานะรีเลย์ 4 ช่อง; บน mobile ใช้ bottom navigation ที่เอื้อมถึงง่ายและจัดลำดับการ์ดใหม่. กราฟ Overview และ Sensors ใช้เฉพาะ sensor history ที่บันทึกจริงใน localStorage ของเบราว์เซอร์นี้ และต้องมีอย่างน้อย 2 จุด; ไม่มีการวาดเส้นหรือเติมค่า mock เมื่อข้อมูลไม่พอ. ประวัติยังจำกัดไว้ไม่เกิน 24 ชั่วโมง/300 จุดตามเดิม. เป็นการเปลี่ยน presentation เท่านั้น; routes, DOM hooks, MQTT, command flow, safety checks และ storage contracts คงเดิม.

## ข้อมูลในเบราว์เซอร์และการตรวจสอบ

ประวัติเหตุการณ์/แนวโน้มเซนเซอร์ เกณฑ์แจ้งเตือน และสมุดการเงินเก็บใน browser storage ตามฟังก์ชันเดิม ไม่มี cloud backup และไม่ใช่ประวัติรวมจากหลายอุปกรณ์ PWA shell ปัจจุบันใช้ cache `lungna-shell-v37`; Service Worker ลบเฉพาะ cache เก่าที่มี prefix `lungna-shell-*` และคง cache ของระบบอื่นไว้. โค้ดแอปไม่เก็บ AI snapshot เป็นประวัติ แต่การประมวลผลหรือ retention ฝั่ง AI provider ขึ้นกับ provider/account policy และต้องตรวจสอบก่อนเปิดใช้

ก่อน deploy ให้รัน `./scripts/pre-deploy-check.sh` ซึ่งตรวจ syntax, manifest, tests, firmware source contract และ static asset paths. การตรวจ MQTT hardware เป็นแบบ opt-in/read-only และไม่อยู่ใน predeploy ปกติ; การทดสอบ relay, pump, MQTT จริง และ OTA ต้องทำแยกในสถานที่อย่างปลอดภัย

## แหล่งอ้างอิง baseline

ตรวจจาก repository [klanarong156-pixel/lungna-smart-farm](https://github.com/klanarong156-pixel/lungna-smart-farm) ณ baseline commit [`78edd028cea28df31f7d1f2a4941fff79f126d94`](https://github.com/klanarong156-pixel/lungna-smart-farm/commit/78edd028cea28df31f7d1f2a4941fff79f126d94). Contract ที่อ้างอิง: [firmware/esp8266/src/main.ino](https://github.com/klanarong156-pixel/lungna-smart-farm/blob/78edd028cea28df31f7d1f2a4941fff79f126d94/firmware/esp8266/src/main.ino), [docs/mqtt-topics.md](https://github.com/klanarong156-pixel/lungna-smart-farm/blob/78edd028cea28df31f7d1f2a4941fff79f126d94/docs/mqtt-topics.md), [dashboard/js/state.js](https://github.com/klanarong156-pixel/lungna-smart-farm/blob/78edd028cea28df31f7d1f2a4941fff79f126d94/dashboard/js/state.js), [dashboard/js/mqtt.js](https://github.com/klanarong156-pixel/lungna-smart-farm/blob/78edd028cea28df31f7d1f2a4941fff79f126d94/dashboard/js/mqtt.js) และ [tests/mqtt-contract.test.cjs](https://github.com/klanarong156-pixel/lungna-smart-farm/blob/78edd028cea28df31f7d1f2a4941fff79f126d94/tests/mqtt-contract.test.cjs).
