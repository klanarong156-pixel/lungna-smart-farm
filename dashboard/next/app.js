(() => {
  'use strict';

  const pageLabels = {
    overview: 'ภาพรวมฟาร์ม', farm: 'แปลงและพืช', water: 'การให้น้ำ', environment: 'สภาพแวดล้อม',
    crops: 'สุขภาพพืช', tasks: 'งานและทีม', analytics: 'การวิเคราะห์'
  };
  const state = {
    route: 'overview', overviewScope:'all', waterPlanAccepted:false, farmFilter: 'ทั้งหมด', fieldCropFilter: 'ทั้งหมด', environmentZone: 'all', taskFilter: 'ทั้งหมด', analyticsRange: '7 วัน', chartTab: 'ผลผลิต', scanText: 'ยังไม่มีผลตรวจจริง · ฟังก์ชันนี้จำลองจากข้อมูลตัวอย่างและไม่ได้วิเคราะห์ภาพ',
    selectedZone: 'A', toastTimer: null,
    zones: {
      A: { name: 'โรงเรือนแตงกวา', crop: 'แตงกวาญี่ปุ่น', moisture: 68, target: '60–75%', on: true, runtime: 'กำลังให้น้ำ', color: '#b9e9a8' },
      B: { name: 'แปลงผักสลัด', crop: 'กรีนโอ๊ก', moisture: 54, target: '55–70%', on: false, runtime: 'รอบถัดไป 10:30', color: '#8ed5be' },
      C: { name: 'แปลงพริก', crop: 'พริกขี้หนู', moisture: 42, target: '50–65%', on: false, runtime: 'เฝ้าระวังความชื้นต่ำ', color: '#ffd080' },
      D: { name: 'แปลงสมุนไพร', crop: 'โหระพา / กะเพรา', moisture: 73, target: '55–75%', on: false, runtime: 'รอบถัดไป 14:00', color: '#b1a0ed' }
    },
    tasks: [
      { title: 'ตรวจใบแตงกวาโซน A', detail: 'พบจุดเหลือง 2 ต้น · ด่วน', column: 'todo', priority: 'สูง', assignee: 'นัท', due: 'วันนี้ 09:30' },
      { title: 'เติมสารอาหารแปลงสลัด', detail: 'สูตรผักใบ รอบที่ 4', column: 'todo', priority: 'กลาง', assignee: 'ป้าอ้อย', due: 'วันนี้ 11:00' },
      { title: 'ล้างไส้กรองปั๊มน้ำ', detail: 'รอบบำรุงรักษาประจำสัปดาห์', column: 'progressing', priority: 'กลาง', assignee: 'ลุงนะ', due: 'กำลังทำ' },
      { title: 'เก็บผลผลิตกรีนโอ๊ก', detail: 'คาดการณ์ 32 กก.', column: 'progressing', priority: 'สูง', assignee: 'นัท', due: 'วันนี้ 15:30' },
      { title: 'บันทึกต้นทุนเมล็ดพันธุ์', detail: 'เอกสารเดือนพฤศจิกายน', column: 'done', priority: 'ต่ำ', assignee: 'ป้าอ้อย', due: 'เสร็จแล้ว' },
      { title: 'ปรับหัวสปริงเกลอร์โซน D', detail: 'แรงดันน้ำกลับมาปกติ', column: 'done', priority: 'กลาง', assignee: 'ลุงนะ', due: 'เสร็จแล้ว' }
    ]
  };

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const esc = (value) => String(value).replace(/[&<>"']/g, (char) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[char]));
  const money = (value) => new Intl.NumberFormat('th-TH', { style: 'currency', currency: 'THB', maximumFractionDigits: 0 }).format(value);
  const pct = (value) => `${Math.round(value)}%`;

  const fields = [
    { id:'A', name:'โรงเรือนแตงกวา', crop:'แตงกวาญี่ปุ่น', icon:'🥒', area:'1.2 ไร่', stage:'ติดดอก', health:92, moisture:68, risk:'ปกติ', riskType:'success', harvest:'อีก 18 วัน' },
    { id:'B', name:'แปลงผักสลัด', crop:'กรีนโอ๊ก', icon:'🥬', area:'0.8 ไร่', stage:'เก็บเกี่ยว', health:86, moisture:54, risk:'เฝ้าระวัง', riskType:'warning', harvest:'อีก 4 วัน' },
    { id:'C', name:'แปลงพริก', crop:'พริกขี้หนู', icon:'🌶️', area:'0.6 ไร่', stage:'ขยายผล', health:71, moisture:42, risk:'น้ำต่ำ', riskType:'danger', harvest:'อีก 31 วัน' },
    { id:'D', name:'แปลงสมุนไพร', crop:'โหระพา / กะเพรา', icon:'🌿', area:'0.5 ไร่', stage:'เก็บใบ', health:94, moisture:73, risk:'ปกติ', riskType:'success', harvest:'เก็บได้วันนี้' }
  ];
  const activities = [
    { icon:'◌', tone:'green', title:'เปิดน้ำโรงเรือนแตงกวา', detail:'โซน A · ทำงานตามรอบ 08:00', time:'8 นาทีที่แล้ว' },
    { icon:'!', tone:'coral', title:'ความชื้นแปลงพริกต่ำกว่าเป้า', detail:'42% · ต่ำกว่าเกณฑ์ 8%', time:'22 นาทีที่แล้ว' },
    { icon:'✓', tone:'blue', title:'ล้างไส้กรองปั๊มน้ำเสร็จแล้ว', detail:'โดย ลุงนะ · ใช้เวลา 18 นาที', time:'1 ชม.ที่แล้ว' },
    { icon:'✦', tone:'green', title:'บันทึกตัวอย่างสุขภาพพืช', detail:'4 แปลง · พบ 1 จุดควรตรวจ', time:'2 ชม.ที่แล้ว' }
  ];

  const DEMO_STORAGE_KEY = 'suanlungna.dashboard-next.demo.v1';
  const environmentSamples = {
    all: { label:'ทุกโซน · ค่าเฉลี่ย', temperature:29, humidity:63, light:48000, rain:18, wind:11, direction:'ตะวันออก', series:[[27,76],[28,72],[29,67],[31,61],[32,55],[30,59],[29,63],[28,68]], comparisons:[['โรงเรือนแตงกวา','+2.1°C','coral'],['แปลงผักสลัด','+8% RH','blue'],['แปลงพริก','แสงสูง','yellow']] },
    A: { label:'โซน A · โรงเรือนแตงกวา', temperature:31, humidity:58, light:52000, rain:18, wind:10, direction:'ตะวันออก', series:[[28,72],[29,68],[30,64],[32,58],[33,52],[32,55],[31,58],[30,61]], comparisons:[['เทียบค่าเฉลี่ยฟาร์ม','+2.0°C','coral'],['ความชื้นอากาศ','−5% RH','blue'],['แสง','สูงกว่าค่าเฉลี่ย','yellow']] },
    B: { label:'โซน B · แปลงผักสลัด', temperature:28, humidity:71, light:43000, rain:18, wind:11, direction:'ตะวันออก', series:[[26,80],[27,77],[28,74],[29,70],[30,66],[29,68],[28,71],[27,73]], comparisons:[['เทียบค่าเฉลี่ยฟาร์ม','−1.0°C','blue'],['ความชื้นอากาศ','+8% RH','blue'],['แสง','ใกล้ค่าเฉลี่ย','green']] },
    C: { label:'โซน C · แปลงพริก', temperature:30, humidity:56, light:56000, rain:18, wind:12, direction:'ตะวันออกเฉียงใต้', series:[[27,68],[28,64],[29,60],[31,54],[32,50],[31,53],[30,56],[29,59]], comparisons:[['เทียบค่าเฉลี่ยฟาร์ม','+1.0°C','coral'],['ความชื้นอากาศ','−7% RH','blue'],['แสง','สูงกว่าค่าเฉลี่ย','yellow']] },
    D: { label:'โซน D · แปลงสมุนไพร', temperature:28, humidity:66, light:46000, rain:18, wind:10, direction:'ตะวันออก', series:[[26,73],[27,70],[28,68],[29,64],[30,61],[29,63],[28,66],[27,69]], comparisons:[['เทียบค่าเฉลี่ยฟาร์ม','−1.0°C','blue'],['ความชื้นอากาศ','+3% RH','blue'],['แสง','ใกล้ค่าเฉลี่ย','green']] }
  };
  const analyticsSamples = {
    '7 วัน': { yield:82, labels:['จ.','อ.','พ.','พฤ.','ศ.','ส.','อา.'], actual:[32,38,43,41,56,70,82], target:[36,42,49,55,61,70,78], water:[68,64,62,61,58,55,54] },
    '30 วัน': { yield:76, labels:['1–5','6–10','11–15','16–20','21–25','26–30'], actual:[18,29,41,52,64,76], target:[20,32,45,58,70,80], water:[75,72,68,64,61,58] },
    'ฤดูนี้': { yield:82, labels:['เดือน 1','เดือน 2','เดือน 3','เดือน 4','เดือน 5','เดือน 6'], actual:[12,24,39,53,69,82], target:[15,28,42,57,72,85], water:[78,72,69,63,59,54] }
  };
  const safeText = (value, fallback = '', max = 140) => String(value ?? fallback).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);
  function restoreDemoState() {
    try {
      const saved = JSON.parse(localStorage.getItem(DEMO_STORAGE_KEY) || 'null');
      if (!saved || typeof saved !== 'object') return;
      if (Array.isArray(saved.tasks)) {
        state.tasks = saved.tasks.filter(task => task && typeof task === 'object').slice(0, 200).map(task => ({
          title:safeText(task.title, 'งานตัวอย่าง', 100) || 'งานตัวอย่าง', detail:safeText(task.detail, '', 180),
          column:['todo','progressing','done'].includes(task.column) ? task.column : 'todo',
          priority:['สูง','กลาง','ต่ำ'].includes(task.priority) ? task.priority : 'กลาง',
          assignee:['ลุงนะ','ป้าอ้อย','นัท'].includes(task.assignee) ? task.assignee : 'ลุงนะ', due:safeText(task.due, 'วันนี้', 40)
        }));
      }
      if (typeof saved.waterPlanAccepted === 'boolean') state.waterPlanAccepted = saved.waterPlanAccepted;
      if (saved.zoneStates && typeof saved.zoneStates === 'object') {
        for (const id of Object.keys(state.zones)) if (typeof saved.zoneStates[id] === 'boolean') state.zones[id].on = saved.zoneStates[id];
      }
    } catch (_) { /* Private browsing or invalid local data: keep safe defaults. */ }
  }
  function persistDemoState() {
    try {
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify({
        tasks:state.tasks,
        waterPlanAccepted:state.waterPlanAccepted,
        zoneStates:Object.fromEntries(Object.entries(state.zones).map(([id, zone]) => [id, Boolean(zone.on)]))
      }));
      return true;
    } catch (_) { return false; }
  }
  restoreDemoState();

  function chartPath(values, width, height, padding, min = 0, max = 100) {
    const span = Math.max(1, values.length - 1);
    return values.map((value, index) => {
      const x = padding + (width - 2 * padding) * index / span;
      const y = height - padding - (Math.max(min, Math.min(max, value)) - min) / (max - min) * (height - 2 * padding);
      return `${index ? 'L' : 'M'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    }).join(' ');
  }
  function chartArea(values, width, height, padding, min = 0, max = 100) {
    const firstX = padding;
    const lastX = width - padding;
    const baseY = height - padding;
    return `${chartPath(values, width, height, padding, min, max)} L ${lastX.toFixed(1)} ${baseY.toFixed(1)} L ${firstX.toFixed(1)} ${baseY.toFixed(1)} Z`;
  }
  function overviewChartSvg() {
    const isYield = state.chartTab === 'ผลผลิต';
    const values = isYield ? [32,38,43,41,56,70,82] : [75,70,68,64,61,57,54];
    const color = isYield ? '#8d6ad9' : '#5aa9e6';
    const path = chartPath(values, 470, 220, 28, 0, 100);
    const area = chartArea(values, 470, 220, 28, 0, 100);
    const labels = ['จ.','อ.','พ.','พฤ.','ศ.','ส.','อา.'];
    const dots = values.map((value,i)=>`<circle class="chart-point" cx="${(28+(414*i/6)).toFixed(1)}" cy="${(192-(value/100*164)).toFixed(1)}" r="4"></circle>`).join('');
    const axis = labels.map((label,i)=>`<text class="axis-label" x="${20+(68*i)}" y="210">${label}</text>`).join('');
    return `<svg viewBox="0 0 470 220" role="img" aria-label="กราฟ${isYield ? 'ผลผลิต' : 'การใช้น้ำ'}ตัวอย่างย้อนหลัง 7 วัน"><defs><linearGradient id="areaFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".23"></stop><stop offset="1" stop-color="${color}" stop-opacity="0"></stop></linearGradient></defs><line class="chart-gridline" x1="26" x2="458" y1="43" y2="43"></line><line class="chart-gridline" x1="26" x2="458" y1="95" y2="95"></line><line class="chart-gridline" x1="26" x2="458" y1="147" y2="147"></line><path class="chart-area" d="${area}"></path><path class="chart-line" d="${path}" style="stroke:${color}"></path>${dots}${axis}</svg>`;
  }

  function pageHeader(kicker, title, description, actions = '') {
    return `<div class="page-heading"><div><p class="eyebrow">${kicker}</p><h1>${title}</h1><p>${description}</p></div><div class="heading-actions">${actions}</div></div>`;
  }
  function kpi(label, value, suffix, delta, icon, tone) {
    return `<article class="card kpi-card ${tone}"><div class="kpi-top"><span class="kpi-label">${label}</span><span class="kpi-icon">${icon}</span></div><strong class="kpi-value">${value}<small>${suffix || ''}</small></strong><span class="kpi-delta"><strong>${delta}</strong> จากสัปดาห์ก่อน</span></article>`;
  }
  function feature(title, copy, actionLabel, action) {
    return `<section class="feature-strip"><span class="feature-icon">✦</span><div><h3>${title}</h3><p>${copy}</p></div><button class="button small green" type="button" data-action="${action}">${actionLabel} →</button></section>`;
  }
  function overviewPage() {
    const zone = state.zones[state.selectedZone];
    const overviewFields = fields.filter(field => state.overviewScope === 'all' || field.id !== 'D');
    const healthAverage = Math.round(overviewFields.reduce((sum, field) => sum + field.health, 0) / overviewFields.length);
    const moistureAverage = Math.round(overviewFields.reduce((sum, field) => sum + field.moisture, 0) / overviewFields.length);
    return `<section class="page" data-page="overview">
      ${pageHeader('FARM COMMAND CENTER', 'ภาพรวมฟาร์ม', 'ภาพรวมข้อมูลตัวอย่าง · เลือกขอบเขตแปลงเพื่อกรองตัวเลข', `<label class="sr-only" for="overviewScope">ขอบเขตแปลง</label><select id="overviewScope" class="select-control" data-action="farm-select"><option value="all" ${state.overviewScope==='all'?'selected':''}>ทุกแปลงตัวอย่าง · 4 แปลง</option><option value="production" ${state.overviewScope==='production'?'selected':''}>โซนผลิตตัวอย่าง · 3 แปลง</option></select>`)}
      <div class="overview-hero"><section class="hero-banner"><div class="hero-copy"><p class="eyebrow">ข้อมูลจำลอง · ตัวอย่างวันทำงาน</p><h2>ฟาร์มกำลังไปได้ดี<br><span>แต่แปลงพริกควรดูตอนนี้</span></h2><p>มุมมองตัวอย่างจาก 4 แปลงและชุดข้อมูลสาธิต · ยังไม่มีข้อมูลจากอุปกรณ์จริง</p><div class="hero-meta"><span class="chip">● ชุดข้อมูลสาธิต 12 จุด</span><span class="chip">☀ อากาศเหมาะทำงาน</span></div></div></section><aside class="card focus-card"><div class="section-head"><div><p class="eyebrow">FOCUS QUEUE</p><h2>ลำดับที่ควรทำ</h2></div><span class="chip warning">3 รายการ</span></div><div class="focus-list"><div class="focus-item"><span class="focus-mark">!</span><div><b>เพิ่มน้ำแปลงพริก</b><small>ความชื้น 42% · เร่งด่วน</small></div><button data-route="water">ดู</button></div><div class="focus-item"><span class="focus-mark">✦</span><div><b>ตรวจใบแตงกวา</b><small>พบจุดเหลือง 2 ต้น</small></div><button data-route="crops">ดู</button></div><div class="focus-item"><span class="focus-mark">✓</span><div><b>เก็บผักสลัด</b><small>พร้อมเก็บใน 4 วัน</small></div><button data-route="tasks">ดู</button></div></div></aside></div>
      <div class="kpi-grid">${kpi('สุขภาพแปลงตัวอย่าง',String(healthAverage),'/ 100','คะแนนเฉลี่ย','✦','green')}${kpi('ความชื้นดินตัวอย่าง',String(moistureAverage),'%','ค่าเฉลี่ยชุดจำลอง','◌','blue')}${kpi('ปริมาณน้ำตัวอย่างวันนี้','1,240','L','ค่าจำลอง','♒','yellow')}${kpi('ผลผลิตคาดการณ์ตัวอย่าง','82','% ของเป้า','ค่าจำลอง','⌁','purple')}</div>
      <div class="overview-grid"><section class="card map-card"><div class="section-head"><div><p class="eyebrow">FIELD SNAPSHOT</p><h2>แผนที่โซนการผลิต</h2><p>แตะโซนเพื่อดูข้อมูลย่อ · เลือกอยู่ที่ ${esc(zone.name)} · ${overviewFields.length} แปลงในตัวกรอง</p></div><button class="text-link" data-route="farm">ดูทุกแปลง →</button></div><div class="map-stage"><svg viewBox="0 0 540 250" role="img" aria-label="แผนที่โซนการผลิต"><path class="map-zone ${state.selectedZone === 'A' ? 'selected' : ''}" data-map-zone="A" tabindex="0" role="button" aria-label="เลือกโซน A โรงเรือนแตงกวา" fill="#b9e9a8" d="M32 30 190 15 222 103 160 130 42 109Z"></path><path class="map-zone ${state.selectedZone === 'B' ? 'selected' : ''}" data-map-zone="B" tabindex="0" role="button" aria-label="เลือกโซน B แปลงผักสลัด" fill="#8ed5be" d="M228 19 380 35 355 116 238 105Z"></path><path class="map-zone ${state.selectedZone === 'C' ? 'selected' : ''}" data-map-zone="C" tabindex="0" role="button" aria-label="เลือกโซน C แปลงพริก" fill="#ffd080" d="M42 126 162 142 222 220 54 232Z"></path><path class="map-zone ${state.selectedZone === 'D' ? 'selected' : ''}" data-map-zone="D" tabindex="0" role="button" aria-label="เลือกโซน D แปลงสมุนไพร" fill="#b1a0ed" d="M240 124 354 130 480 205 300 226Z"></path><path class="map-zone" fill="#d6e5d6" d="M389 44 503 69 488 175 421 157Z"></path><text class="map-label" x="104" y="73">A · แตงกวา</text><text class="map-label" x="281" y="72">B · ผักสลัด</text><text class="map-label" x="104" y="183">C · พริก</text><text class="map-label" x="329" y="176">D · สมุนไพร</text><text class="map-label" x="423" y="110">บ่อพักน้ำ</text></svg></div><div class="map-legend"><span class="legend-item"><i class="legend-dot" style="background:#b9e9a8"></i>ปกติ</span><span class="legend-item"><i class="legend-dot" style="background:#ffd080"></i>เฝ้าระวัง</span><span class="legend-item"><i class="legend-dot" style="background:#ff9c91"></i>ต้องลงมือ</span></div></section><section class="card trend-card"><div class="section-head"><div><p class="eyebrow">7-DAY TREND</p><h2>แนวโน้มผลผลิต</h2></div><div class="chart-tabs"><button class="chart-tab ${state.chartTab === 'ผลผลิต' ? 'active' : ''}" data-chart-tab="ผลผลิต">ผลผลิต</button><button class="chart-tab ${state.chartTab === 'น้ำ' ? 'active' : ''}" data-chart-tab="น้ำ">น้ำ</button></div></div><div class="line-chart">${overviewChartSvg()}</div><div class="chart-foot"><span>เป้าหมายตัวอย่าง 78%</span><strong style="color:var(--purple)">82% · สูงกว่าเป้าตัวอย่าง 4%</strong></div></section></div>
      <section class="card activity-card"><div class="section-head"><div><p class="eyebrow">SAMPLE ACTIVITY</p><h2>เหตุการณ์ล่าสุด</h2></div><button class="text-link" data-route="environment">ดูสภาพแวดล้อมตัวอย่าง →</button></div><div class="activity-list">${activities.map(item => `<div class="activity-row"><span class="activity-icon ${item.tone}">${item.icon}</span><div><b>${item.title}</b><small>${item.detail}</small></div><span class="activity-time">${item.time}</span></div>`).join('')}</div></section>
      ${feature('Focus Queue · ฟังก์ชันใหม่','ระบบจัดลำดับสิ่งที่ควรทำจากความเสี่ยงของแปลงและงานที่ใกล้ถึงเวลา เพื่อให้ทีมเริ่มจากสิ่งที่กระทบผลผลิตมากที่สุด','เปิดมุมมองงาน','tasks')}
    </section>`;
  }
  function farmPage() {
    const filter = state.farmFilter;
    const visible = fields.filter((field) => (filter === 'ทั้งหมด' || field.risk === filter || field.crop.includes(filter)) && (state.fieldCropFilter === 'ทั้งหมด' || field.crop === state.fieldCropFilter));
    return `<section class="page" data-page="farm">${pageHeader('FARM & FIELDS','แปลงและพืช','ดูภาพเดียวว่าแต่ละแปลงปลูกอะไร อยู่ระยะไหน และแปลงใดต้องการความช่วยเหลือ','<button class="button soft" data-action="field-snapshot">▦ Field Snapshot</button>')}
      <div class="toolbar"><div class="toolbar-left"><span class="muted" style="font-size:11px">แสดง ${visible.length} จาก ${fields.length} แปลง</span><label class="sr-only" for="fieldCropFilter">กรองตามชนิดพืช</label><select id="fieldCropFilter" class="select-control" data-action="field-crop-filter"><option ${state.fieldCropFilter === 'ทั้งหมด' ? 'selected' : ''}>ทั้งหมด</option>${[...new Set(fields.map(field=>field.crop))].map(crop=>`<option ${state.fieldCropFilter === crop ? 'selected' : ''}>${esc(crop)}</option>`).join('')}</select></div><div class="toolbar-right"><button class="filter-button ${filter === 'ทั้งหมด' ? 'active' : ''}" data-filter-field="ทั้งหมด">ทั้งหมด</button><button class="filter-button ${filter === 'ปกติ' ? 'active' : ''}" data-filter-field="ปกติ">ปกติ</button><button class="filter-button ${filter === 'เฝ้าระวัง' ? 'active' : ''}" data-filter-field="เฝ้าระวัง">เฝ้าระวัง</button><button class="filter-button ${filter === 'น้ำต่ำ' ? 'active' : ''}" data-filter-field="น้ำต่ำ">ต้องลงมือ</button></div></div>
      <div class="page-grid"><div class="field-grid">${visible.map(field => `<article class="card field-card"><div class="field-top"><div class="field-name"><span class="field-thumb">${field.icon}</span><div><b>${field.name}</b><small>${field.crop} · ${field.area}</small></div></div><span class="chip ${field.riskType}">${field.risk}</span></div><div class="field-body"><div class="field-stat"><span>ระยะการเติบโต</span><b>${field.stage}</b></div><div class="field-stat"><span>เก็บเกี่ยว</span><b>${field.harvest}</b></div></div><div class="progress-label"><span>สุขภาพพืช</span><b>${field.health}/100</b></div><div class="progress"><i class="${field.health < 75 ? 'danger' : field.health < 85 ? 'warn' : ''}" style="width:${field.health}%"></i></div><div class="progress-label" style="margin-top:10px"><span>ความชื้นดิน</span><b>${field.moisture}%</b></div><div class="progress"><i class="${field.moisture < 50 ? 'danger' : field.moisture < 58 ? 'warn' : ''}" style="width:${field.moisture}%"></i></div></article>`).join('') || '<div class="empty-state">ยังไม่มีแปลงในตัวกรองนี้</div>'}</div><aside class="right-rail"><section class="card side-card"><p class="eyebrow">FIELD SNAPSHOT</p><h2>สรุปทั้งฟาร์ม</h2><div class="side-list"><div class="side-row"><span>พื้นที่ใช้งาน</span><b>3.1 / 4.8 ไร่</b></div><div class="side-row"><span>พืชที่กำลังผลิต</span><b>4 ชนิด</b></div><div class="side-row"><span>พร้อมเก็บใน 7 วัน</span><b style="color:var(--green)">1 แปลง</b></div><div class="side-row"><span>ต้องตรวจวันนี้</span><b style="color:var(--coral)">2 แปลง</b></div></div></section><section class="card side-card"><p class="eyebrow">NEW FUNCTION</p><h2>เปรียบเทียบแปลง</h2><p class="muted" style="font-size:10px;line-height:1.6">เลือกสถานะด้านบนเพื่อกรองโซน แล้วใช้ snapshot เทียบสุขภาพกับความชื้นในมุมเดียว</p><button class="button small soft" data-action="field-snapshot">เปิด Field Snapshot</button></section></aside></div></section>`;
  }
  function waterPage() {
    const running = Object.values(state.zones).filter(zone => zone.on).reduce((sum, zone) => sum + (zone.on ? 180 : 0), 0);
    return `<section class="page" data-page="water">${pageHeader('IRRIGATION CONTROL','การให้น้ำ','จัดการโซน วาล์ว ปั๊ม และตารางให้น้ำจากหน้าเดียว','<button class="button soft" data-action="water-guard">✦ Water Guard</button>')}
      <section class="water-hero"><div><p class="eyebrow">TODAY’S WATER PLAN</p><h2>แผนให้น้ำตัวอย่าง${state.waterPlanAccepted ? ' · บันทึกไว้ในเบราว์เซอร์นี้' : ''}</h2><p>ระบบลดรอบน้ำเมื่อความชื้นสูง และเพิ่มรอบให้โซนที่ต่ำกว่าเป้าหมาย</p></div><div class="water-big" id="waterUsage">${(1240 + running).toLocaleString()}<small>ลิตรตัวอย่างวันนี้</small></div></section>
      <div class="page-grid"><div><div class="zone-grid">${Object.entries(state.zones).map(([id, zone]) => `<article class="card zone-card"><div class="zone-top"><div class="zone-name"><span class="zone-number">${id}</span><div><b>${zone.name}</b><small>${zone.crop}</small></div></div><button class="switch ${zone.on ? 'on' : ''}" data-zone-toggle="${id}" aria-label="${zone.on ? 'ปิด' : 'เปิด'}น้ำ${zone.name}" aria-pressed="${zone.on}"><i></i></button></div><div class="zone-moisture"><strong>${zone.moisture}%</strong><span>ความชื้นตัวอย่าง · เป้าหมาย ${zone.target}</span></div><div class="progress"><i class="${zone.moisture < 50 ? 'danger' : zone.moisture < 58 ? 'warn' : ''}" style="width:${zone.moisture}%"></i></div><div class="zone-bottom"><small>${zone.on ? '● เปิด · จำลอง' : `◷ ${zone.runtime} · จำลอง`}</small><span class="chip ${zone.on ? 'info' : zone.moisture < 50 ? 'danger' : 'neutral'}">${zone.on ? 'เปิด · จำลอง' : 'พร้อม · จำลอง'}</span></div></article>`).join('')}</div>${feature('Water Guard · ฟังก์ชันใหม่','จำลองข้อเสนอจากความชื้นและฝนตัวอย่าง · ไม่มีการส่งคำสั่งให้อุปกรณ์','ตรวจแผนน้ำ','water-guard')}</div><aside class="right-rail"><section class="card side-card"><div class="section-head"><div><p class="eyebrow">NEXT SCHEDULE</p><h2>รอบถัดไป</h2></div><span class="chip success">AUTO</span></div><table class="schedule-table"><thead><tr><th>เวลา</th><th>โซน</th><th>ระยะเวลา</th></tr></thead><tbody><tr><td>10:30</td><td>โซน B</td><td>18 นาที</td></tr><tr><td>12:00</td><td>โซน C</td><td>24 นาที</td></tr><tr><td>14:00</td><td>โซน D</td><td>12 นาที</td></tr></tbody></table></section><section class="card side-card"><p class="eyebrow">PUMP SAMPLE · DEMO</p><h2>สถานะอุปกรณ์ตัวอย่าง</h2><div class="metric-row"><div class="metric-mini"><span>แรงดันตัวอย่าง</span><b>2.4 bar</b></div><div class="metric-mini"><span>ปั๊มตัวอย่าง</span><b style="color:var(--green)">ปกติ</b></div><div class="metric-mini"><span>ไส้กรองตัวอย่าง</span><b>82%</b></div></div></section></aside></div></section>`;
  }
  function environmentPage() {
    const key = environmentSamples[state.environmentZone] ? state.environmentZone : 'all';
    const reading = environmentSamples[key];
    return `<section class="page" data-page="environment">${pageHeader('ENVIRONMENT MONITOR','สภาพแวดล้อม','ตัวอย่างค่าบรรยากาศตามโซน · ไม่มีการเชื่อมเซนเซอร์จริง',`<label class="sr-only" for="environmentZone">เลือกโซน</label><select id="environmentZone" class="select-control" data-action="environment-zone"><option value="all" ${key==='all'?'selected':''}>ทุกโซน · ค่าเฉลี่ย</option>${['A','B','C','D'].map(id=>`<option value="${id}" ${key===id?'selected':''}>${esc(environmentSamples[id].label)}</option>`).join('')}</select>`)}
      <div class="environment-hero"><section class="card env-current"><p class="eyebrow">ตัวอย่างสภาพอากาศ · ${esc(reading.label)}</p><h2>${key==='all'?'เช้านี้อากาศตัวอย่าง':'สภาพแวดล้อมตัวอย่างของโซน'}</h2><div class="temp">${reading.temperature}<small>°C</small></div><p>ความชื้นอากาศ ${reading.humidity}% · ลม${reading.direction} ${reading.wind} km/h</p></section><div class="env-stats"><article class="card env-tile"><span>ความชื้นอากาศตัวอย่าง</span><b style="color:var(--blue)">${reading.humidity}%</b><small>ค่าจำลองเพื่อทดลองหน้าจอ</small></article><article class="card env-tile"><span>แสงตัวอย่าง</span><b style="color:#c58b1d">${(reading.light/1000).toFixed(0)}k</b><small>lux · ไม่ใช่ค่าจากเซนเซอร์</small></article><article class="card env-tile"><span>โอกาสฝนตัวอย่าง 6 ชม.</span><b style="color:var(--mint)">${reading.rain}%</b><small>ใช้ประกอบการทดลองเท่านั้น</small></article><article class="card env-tile"><span>ลมตัวอย่าง</span><b style="color:var(--purple)">${reading.wind}</b><small>km/h · ทิศ${reading.direction}</small></article></div></div>
      <div class="page-grid"><section class="card env-chart-card"><div class="section-head"><div><p class="eyebrow">SAMPLE · 24-HOUR SENSOR TREND</p><h2>อุณหภูมิเทียบความชื้น</h2><p>${esc(reading.label)} · ชุดข้อมูลจำลอง</p></div><span class="chip info">ไม่ใช่ข้อมูลเรียลไทม์</span></div><div class="bar-chart">${reading.series.map(pair => `<div class="bar-group"><i class="bar temp" style="height:${pair[0] * 3.5}px"></i><i class="bar hum" style="height:${pair[1] * 1.8}px"></i></div>`).join('')}</div><div class="bar-labels">${['00:00','03:00','06:00','09:00','12:00','15:00','18:00','21:00'].map(label => `<span>${label}</span>`).join('')}</div><div class="chart-legend"><span><i style="background:var(--coral)"></i>อุณหภูมิ °C</span><span><i style="background:var(--blue)"></i>ความชื้น % RH</span></div></section><aside class="right-rail"><section class="card side-card"><p class="eyebrow">ZONE COMPARE · SAMPLE</p><h2>เทียบกับค่าเฉลี่ยตัวอย่าง</h2><div class="side-list">${reading.comparisons.map(([label,value,tone])=>`<div class="side-row"><span>${esc(label)}</span><b class="tone-${esc(tone)}">${esc(value)}</b></div>`).join('')}</div></section><section class="card side-card"><p class="eyebrow">NEW FUNCTION</p><h2>Zone Compare</h2><p class="muted" style="font-size:10px;line-height:1.6">เปลี่ยนโซนด้านบนเพื่อดูชุดข้อมูลตัวอย่างของแต่ละพื้นที่ ข้อมูลไม่ส่งผลต่อการให้น้ำ</p></section></aside></div></section>`;
  }
  function cropsPage() {
    const crops = [{icon:'🥒',name:'แตงกวาญี่ปุ่น',score:92,detail:'ใบเขียวสม่ำเสมอ · ติดดอกดี'},{icon:'🥬',name:'กรีนโอ๊ก',score:86,detail:'ทรงพุ่มแน่น · พร้อมเก็บ'},{icon:'🌶️',name:'พริกขี้หนู',score:71,detail:'ใบล่างเริ่มเหลือง · ควรตรวจ'},{icon:'🌿',name:'โหระพา / กะเพรา',score:94,detail:'เติบโตสม่ำเสมอ · ปกติ'}];
    return `<section class="page" data-page="crops">${pageHeader('CROP HEALTH','สุขภาพพืช','รวมคะแนนสุขภาพ ความเสี่ยง และคำแนะนำที่ทีมทำตามได้ในวันนี้','<button class="button green" data-action="scan-crop">✦ ทดลองผลตรวจ</button>')}
      <div class="crop-health-grid">${crops.map(crop => `<article class="card crop-score"><div class="crop-score-top"><span class="crop-emoji">${crop.icon}</span><span class="score-ring" style="--score:${crop.score}"><strong>${crop.score}</strong></span></div><h3>${crop.name}</h3><p>${crop.detail}</p></article>`).join('')}</div><div class="page-grid"><section class="card card-pad"><div class="section-head"><div><p class="eyebrow">RISK RADAR</p><h2>สัญญาณที่ควรตรวจ</h2></div><span class="chip warning">2 จุดเฝ้าระวัง</span></div><div class="risk-list"><div class="risk-row"><span class="risk-icon danger">!</span><div><b>ใบเหลืองในแปลงพริก</b><small>โซน C · 2 จุด · อาจเกี่ยวกับน้ำต่ำ</small></div><span class="chip danger">เร่งด่วน</span></div><div class="risk-row"><span class="risk-icon warn">⌁</span><div><b>จุดเหลืองบนใบแตงกวา</b><small>โซน A · 2 ต้น · ตัวอย่างเพื่อทดลองหน้าจอ</small></div><span class="chip warning">ตรวจวันนี้</span></div><div class="risk-row"><span class="risk-icon safe">✓</span><div><b>ผักสลัดพร้อมเก็บ</b><small>โซน B · ขนาดใบถึงเกณฑ์แล้ว</small></div><span class="chip success">ปกติ</span></div></div></section><aside class="right-rail"><section class="card scan-card"><p class="eyebrow">CROP SCAN · NEW</p><h2>ตรวจภาพพืชแบบมีบริบท</h2><p>${esc(state.scanText)}</p><button class="button small" style="background:var(--purple);color:#fff" data-action="scan-crop">สร้างผลตรวจตัวอย่าง</button></section><section class="card side-card"><p class="eyebrow">CARE PLAN</p><h2>คำแนะนำวันนี้</h2><div class="side-list"><div class="side-row"><span>ให้น้ำโซน C</span><b>ก่อน 12:00</b></div><div class="side-row"><span>เด็ดใบเหลือง</span><b>2 ต้น</b></div><div class="side-row"><span>เก็บผักสลัด</span><b>วันจันทร์</b></div></div></section></aside></div>${feature('Crop Scan · ฟังก์ชันใหม่','จำลองการอ่านภาพพืชพร้อมเชื่อมกับโซนและความชื้น เพื่อให้คำแนะนำไม่หลุดบริบทของแปลง','สร้างผลตัวอย่าง','scan-crop')}</section>`;
  }
  function taskCard(task) {
    const priority = task.priority === 'สูง' ? 'danger' : task.priority === 'กลาง' ? 'warning' : 'neutral';
    const index = state.tasks.indexOf(task);
    const next = task.column === 'todo' ? {column:'progressing',label:'เริ่มงาน'} : task.column === 'progressing' ? {column:'done',label:'ทำเสร็จ'} : {column:'todo',label:'เปิดงานอีกครั้ง'};
    return `<article class="task-card"><b>${esc(task.title)}</b><p>${esc(task.detail)}</p><div class="task-card-footer"><span class="chip ${priority}">${esc(task.priority)}</span><small>${esc(task.due)}</small><span class="assignee" aria-label="ผู้รับผิดชอบ ${esc(task.assignee)}">${esc(task.assignee.slice(0,2))}</span></div><button class="task-advance" type="button" data-task-advance="${index}" aria-label="${next.label}: ${esc(task.title)}">${next.label} →</button></article>`;
  }
  function tasksPage() {
    const columns = [{id:'todo',title:'ต้องทำ',tone:'todo'},{id:'progressing',title:'กำลังทำ',tone:'progressing'},{id:'done',title:'เสร็จแล้ว',tone:'done'}];
    const filtered = state.tasks.filter(task => state.taskFilter === 'ทั้งหมด' || task.priority === state.taskFilter);
    return `<section class="page" data-page="tasks">${pageHeader('TEAM OPERATIONS','งานและทีม','เปลี่ยนสัญญาณจากฟาร์มให้เป็นงานที่มีคนรับผิดชอบและเวลาชัดเจน','<button class="button primary" data-action="add-task">＋ เพิ่มงาน</button>')}
      <div class="toolbar"><div class="toolbar-left"><span class="muted" style="font-size:11px">${filtered.length} งานในมุมมองนี้</span></div><div class="toolbar-right"><button class="task-filter ${state.taskFilter === 'ทั้งหมด' ? 'active' : ''}" data-task-filter="ทั้งหมด">ทั้งหมด</button><button class="task-filter ${state.taskFilter === 'สูง' ? 'active' : ''}" data-task-filter="สูง">เร่งด่วน</button><button class="task-filter ${state.taskFilter === 'กลาง' ? 'active' : ''}" data-task-filter="กลาง">ปกติ</button></div></div><div class="page-grid"><div class="task-board">${columns.map(column => { const items = filtered.filter(task => task.column === column.id); return `<section class="task-column ${column.tone}"><div class="task-column-head"><b>${column.title}</b><span>${items.length} งาน</span></div><div class="task-list">${items.length ? items.map(taskCard).join('') : '<div class="empty-state">ยังไม่มีงาน</div>'}</div></section>`; }).join('')}</div><aside class="right-rail"><section class="card side-card"><p class="eyebrow">WORKLOAD LENS</p><h2>ภาระงานทีม</h2><div class="workload-grid"><div class="workload-row"><span>ลุงนะ</span><div class="workload-bar"><i style="width:76%"></i></div><strong>76%</strong></div><div class="workload-row"><span>ป้าอ้อย</span><div class="workload-bar"><i style="width:53%;background:var(--blue)"></i></div><strong>53%</strong></div><div class="workload-row"><span>นัท</span><div class="workload-bar"><i style="width:88%;background:var(--coral)"></i></div><strong>88%</strong></div></div></section><section class="card side-card"><p class="eyebrow">NEW FUNCTION</p><h2>Workload Lens</h2><p class="muted" style="font-size:10px;line-height:1.6">เห็นงานกระจุกตัวก่อนมอบหมาย เพื่อไม่ให้เรื่องเร่งด่วนไปกองอยู่ที่คนเดียว</p><button class="button small soft" data-action="workload">ดูภาระงาน</button></section></aside></div></section>`;
  }
  function analyticsPage() {
    const range = state.analyticsRange;
    const data = analyticsSamples[range] || analyticsSamples['7 วัน'];
    const width = 620, height = 280, pad = 42;
    const yieldPath = chartPath(data.actual,width,height,pad);
    const goalPath = chartPath(data.target,width,height,pad);
    const waterPath = chartPath(data.water,width,height,pad);
    const area = chartArea(data.actual,width,height,pad);
    const labels = data.labels.map((label,index)=>`<text class="axis-label" x="${(pad + (width-2*pad)*index/Math.max(1,data.labels.length-1)).toFixed(1)}" y="270" text-anchor="middle">${esc(label)}</text>`).join('');
    return `<section class="page" data-page="analytics">${pageHeader('FARM ANALYTICS','การวิเคราะห์','เทียบแนวโน้มตัวอย่างเพื่อวางแผนรอบถัดไป · ตัวเลขไม่ใช่ผลประกอบการจริง','<button class="button soft" data-action="export-csv">⇩ ส่งออก CSV</button>')}
      <div class="toolbar"><div class="toolbar-left"><span class="muted" style="font-size:11px">ช่วงเวลา</span><button class="filter-button ${range === '7 วัน' ? 'active' : ''}" data-range="7 วัน" aria-pressed="${range==='7 วัน'}">7 วัน</button><button class="filter-button ${range === '30 วัน' ? 'active' : ''}" data-range="30 วัน" aria-pressed="${range==='30 วัน'}">30 วัน</button><button class="filter-button ${range === 'ฤดูนี้' ? 'active' : ''}" data-range="ฤดูนี้" aria-pressed="${range==='ฤดูนี้'}">ฤดูนี้</button></div><div class="toolbar-right"><span class="chip purple">ข้อมูลตัวอย่าง · ${esc(range)}</span></div></div><div class="analytics-layout"><section class="card analytics-chart-card"><div class="section-head"><div><p class="eyebrow">SAMPLE PERFORMANCE TREND · ${esc(range)}</p><h2>ผลผลิตสะสมเทียบเป้าหมายตัวอย่าง</h2></div><span class="chip purple">${data.yield}% ของเป้าตัวอย่าง</span></div><div class="analytics-chart"><svg viewBox="0 0 620 280" preserveAspectRatio="none" role="img" aria-label="กราฟข้อมูลตัวอย่างช่วง${esc(range)}"><defs><linearGradient id="analyticsFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#8d6ad9" stop-opacity=".24"></stop><stop offset="1" stop-color="#8d6ad9" stop-opacity="0"></stop></linearGradient></defs><line class="chart-gridline" x1="42" x2="606" y1="44" y2="44"></line><line class="chart-gridline" x1="42" x2="606" y1="99" y2="99"></line><line class="chart-gridline" x1="42" x2="606" y1="154" y2="154"></line><line class="chart-gridline" x1="42" x2="606" y1="209" y2="209"></line><path class="analytics-area" d="${area}"></path><path class="analytics-line" d="${yieldPath}"></path><path class="analytics-line water" d="${goalPath}"></path><path class="analytics-line sample-water" d="${waterPath}"></path>${labels}</svg></div><div class="chart-legend"><span><i style="background:var(--purple)"></i>ผลผลิตตัวอย่าง</span><span><i style="background:var(--blue)"></i>เป้าหมาย</span><span><i style="background:var(--mint)"></i>ดัชนีน้ำตัวอย่าง</span></div></section><aside class="card scenario-card"><p class="eyebrow">WHAT-IF · SIMULATION</p><h2>ถ้าลดการใช้น้ำ 10%?</h2><p>ลองเปลี่ยนสมมติฐานเพื่อดูผลคำนวณตัวอย่าง ไม่แก้ข้อมูลจริง</p><div class="scenario-control"><label for="scenarioSlider"><span>ลดน้ำ</span><strong id="scenarioValue">10%</strong></label><input id="scenarioSlider" type="range" min="0" max="30" value="10" data-action="scenario-slider" aria-label="เปอร์เซ็นต์การลดน้ำ"></div><div class="scenario-result" id="scenarioResult" aria-live="polite">ประหยัดค่าน้ำตัวอย่างได้ประมาณ <b>฿420 / เดือน</b><br>ผลผลิตจำลองยังอยู่ที่ <b>80%</b> ของเป้าตัวอย่าง</div></aside></div><div class="insight-grid"><article class="card insight-card"><span>ผลผลิตตัวอย่างต่อไร่</span><b>112 kg</b><small style="color:var(--green)">↑ 8.4% จากรอบตัวอย่างก่อน</small></article><article class="card insight-card"><span>ต้นทุนน้ำตัวอย่าง / kg</span><b>฿3.80</b><small style="color:var(--green)">↓ 12% จากชุดจำลองก่อน</small></article><article class="card insight-card"><span>ประสิทธิภาพตัวอย่าง</span><b>89/100</b><small style="color:var(--purple)">ดัชนีตัวอย่าง ไม่ใช่ benchmark จริง</small></article></div><section class="card card-pad" style="margin-top:16px"><div class="section-head"><div><p class="eyebrow">FIELD COMPARISON · SAMPLE</p><h2>เปรียบเทียบประสิทธิภาพตัวอย่างแต่ละแปลง</h2></div><span class="muted" style="font-size:10px">คะแนนสาธิตเพื่อทดสอบหน้าจอ</span></div><div class="comparison-list">${fields.map(field=>`<div class="comparison-row"><div class="comparison-label"><span>โซน ${esc(field.id)} · ${esc(field.crop)}</span><b>${field.health}</b></div><div class="comparison-bar"><i style="width:${field.health}%"></i></div></div>`).join('')}</div></section></section>`;
  }

  const pages = { overview: overviewPage, farm: farmPage, water: waterPage, environment: environmentPage, crops: cropsPage, tasks: tasksPage, analytics: analyticsPage };
  function currentRoute() { const route = location.hash.replace('#',''); return pages[route] ? route : 'overview'; }
  function render() {
    const nextRoute = currentRoute();
    const routeChanged = nextRoute !== state.route;
    state.route = nextRoute;
    $('#page-root').innerHTML = pages[state.route]();
    $('#breadcrumbCurrent').textContent = pageLabels[state.route];
    $$('.nav-item').forEach((item) => { const active = item.dataset.route === state.route; item.classList.toggle('active', active); if (active) item.setAttribute('aria-current', 'page'); else item.removeAttribute('aria-current'); });
    if (routeChanged) $('#app').focus({ preventScroll: true });
  }
  function showToast(message) {
    const toast = $('#toast'); toast.textContent = message; toast.classList.add('show');
    clearTimeout(state.toastTimer); state.toastTimer = setTimeout(() => toast.classList.remove('show'), 2800);
  }
  let modalReturnFocus = null;
  function openModal(content) { modalReturnFocus = document.activeElement; $('#modal-root').innerHTML = `<div class="modal-backdrop" data-action="close-modal"><div class="modal" role="dialog" aria-modal="true" aria-label="หน้าต่างข้อมูล" >${content}</div></div>`; const first = $('#modal-root').querySelector('button, input, select, [tabindex="0"]'); if (first) first.focus(); }
  function closeModal() { $('#modal-root').innerHTML = ''; if (modalReturnFocus && modalReturnFocus.isConnected) modalReturnFocus.focus(); modalReturnFocus = null; }
  function showNotifications() {
    openModal(`<div class="modal-head"><div><p class="eyebrow">NOTIFICATIONS</p><h2>แจ้งเตือนที่ยังไม่ได้อ่าน</h2><p>รายการสำคัญจากฟาร์มวันนี้</p></div><button class="modal-close" data-action="close-modal">×</button></div><div class="risk-list" style="margin:15px 0 5px"><div class="risk-row"><span class="risk-icon danger">!</span><div><b>ความชื้นแปลงพริกต่ำกว่าเป้า</b><small>42% · 22 นาทีที่แล้ว</small></div></div><div class="risk-row"><span class="risk-icon warn">◷</span><div><b>รอบน้ำโซน C กำลังจะเริ่ม</b><small>อีก 1 ชั่วโมง 18 นาที</small></div></div><div class="risk-row"><span class="risk-icon safe">✓</span><div><b>ปั๊มน้ำทำงานปกติ</b><small>ตรวจเมื่อ 08:30</small></div></div></div>`);
  }
  function addTaskModal() {
    openModal(`<div class="modal-head"><div><p class="eyebrow">TEAM OPERATIONS</p><h2>เพิ่มงานใหม่</h2><p>งานจะถูกเพิ่มเข้า column “ต้องทำ” ทันที</p></div><button class="modal-close" data-action="close-modal">×</button></div><form id="newTaskForm"><div class="form-grid"><label>ชื่องาน<input name="title" required placeholder="เช่น ตรวจใบโซน A"></label><label>รายละเอียด<input name="detail" placeholder="สิ่งที่ทีมต้องรู้เพิ่มเติม"></label><label>ความสำคัญ<select name="priority"><option>กลาง</option><option>สูง</option><option>ต่ำ</option></select></label><label>ผู้รับผิดชอบ<select name="assignee"><option>ลุงนะ</option><option>ป้าอ้อย</option><option>นัท</option></select></label></div><div class="modal-actions"><button class="button soft" type="button" data-action="close-modal">ยกเลิก</button><button class="button primary" type="submit">เพิ่มงาน</button></div></form>`);
  }
  function exportCsv() {
    const rows = [['รายงานตัวอย่างสวนลุงนะ','ช่วงเวลา',state.analyticsRange],['หมายเหตุ','ข้อมูลทั้งหมดเป็นข้อมูลสาธิต ไม่ใช่ข้อมูลจากเซนเซอร์หรือผลผลิตจริง'],[],['แปลง','พืช','สุขภาพตัวอย่าง','ความชื้นตัวอย่าง','สถานะตัวอย่าง'], ...fields.map(field => [field.name, field.crop, field.health, field.moisture, field.risk]),[],['งาน','ผู้รับผิดชอบ','ความสำคัญ','สถานะงาน'], ...state.tasks.map(task=>[task.title,task.assignee,task.priority,task.column])];
    const safeCell = value => { let text = String(value ?? ''); if (/^[\s]*[=+@\-]/.test(text)) text = `'${text}`; return `"${text.replace(/"/g, '""')}"`; };
    const csv = '\ufeff' + rows.map(row => row.map(safeCell).join(',')).join('\n');
    const blob = new Blob([csv], { type:'text/csv;charset=utf-8;' }); const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = `suanlungna-dashboard-sample-${state.analyticsRange.replace(/\s/g,'-')}.csv`; link.click(); setTimeout(()=>URL.revokeObjectURL(link.href),1000); showToast('ส่งออก CSV ตัวอย่างเรียบร้อย · มีหมายเหตุข้อมูลจำลอง');
  }
  function handleAction(action, target) {
    if (action === 'show-notifications') return showNotifications();
    if (action === 'show-profile') return openModal(`<div class="modal-head"><div><p class="eyebrow">FARM PROFILE</p><h2>สวนลุงนะ</h2><p>นครปฐม · 4.8 ไร่ · อัปเดตข้อมูล 08:42</p></div><button class="modal-close" data-action="close-modal">×</button></div><div class="side-list" style="margin-top:18px"><div class="side-row"><span>รูปแบบข้อมูล</span><b>ข้อมูลตัวอย่าง</b></div><div class="side-row"><span>จุดข้อมูลตัวอย่าง</span><b style="color:var(--green)">12 จุด</b></div><div class="side-row"><span>เวอร์ชัน</span><b>Dashboard Next</b></div></div>`);
    if (action === 'close-modal') return closeModal();
    if (action === 'add-task') return addTaskModal();
    if (action === 'scan-crop') { state.scanText = 'ผลจำลองจากชุดข้อมูลตัวอย่าง · พบจุดเฝ้าระวังในโซน C · ไม่ได้วิเคราะห์ภาพหรือวินิจฉัยพืชจริง'; showToast('สร้างผลตรวจตัวอย่างแล้ว · ไม่ได้วิเคราะห์ภาพจริง'); return render(); }
    if (action === 'water-guard') return openModal(`<div class="modal-head"><div><p class="eyebrow">WATER GUARD</p><h2>ข้อเสนอแผนน้ำวันนี้</h2><p>คำนวณจากความชื้นปัจจุบันและโอกาสฝนตัวอย่าง</p></div><button class="modal-close" data-action="close-modal">×</button></div><div class="feature-strip" style="margin:18px 0 0"><span class="feature-icon">♒</span><div><h3>ลดน้ำโซน B ลง 1 รอบ</h3><p>ความชื้น 54% และมีฝน 18% ใน 6 ชั่วโมง · ประหยัดประมาณ 120 ลิตร</p></div></div><div class="modal-actions" style="margin-top:18px"><button class="button soft" data-action="close-modal">ไว้ทีหลัง</button><button class="button green" data-action="accept-water-plan">บันทึกแผนตัวอย่าง</button></div>`);
    if (action === 'field-snapshot') return openModal(`<div class="modal-head"><div><p class="eyebrow">FIELD SNAPSHOT · SAMPLE</p><h2>สรุปแปลงตัวอย่าง</h2><p>ค่าทั้งหมดเป็นชุดข้อมูลสาธิต ไม่ใช่เซนเซอร์จริง</p></div><button class="modal-close" data-action="close-modal" aria-label="ปิด">×</button></div><div class="snapshot-table"><div class="snapshot-row snapshot-head"><b>แปลง</b><b>สุขภาพ</b><b>ความชื้นตัวอย่าง</b><b>สถานะ</b></div>${fields.map(field=>`<div class="snapshot-row"><span>${esc(field.name)}</span><b>${field.health}/100</b><b>${field.moisture}%</b><span>${esc(field.risk)}</span></div>`).join('')}</div>`);
    if (action === 'workload') return openModal(`<div class="modal-head"><div><p class="eyebrow">WORKLOAD LENS · SAMPLE</p><h2>ภาระงานทีมตัวอย่าง</h2><p>ตัวเลขจำลองเพื่อช่วยทดลองขั้นตอนมอบหมายงาน</p></div><button class="modal-close" data-action="close-modal" aria-label="ปิด">×</button></div><div class="side-list" style="margin-top:18px"><div class="side-row"><span>ลุงนะ</span><b>76% · ตัวอย่าง</b></div><div class="side-row"><span>ป้าอ้อย</span><b>53% · ตัวอย่าง</b></div><div class="side-row"><span>นัท</span><b>88% · ตัวอย่าง</b></div></div>`);
    if (action === 'accept-water-plan') { state.waterPlanAccepted = true; persistDemoState(); closeModal(); render(); return showToast('บันทึกแผนตัวอย่างในเบราว์เซอร์นี้แล้ว · ไม่มีคำสั่งอุปกรณ์'); }
    if (action === 'reset-demo') { try { localStorage.removeItem(DEMO_STORAGE_KEY); } catch (_) {} location.reload(); return; }
    if (action === 'export-csv') return exportCsv();
  }

  document.addEventListener('click', (event) => {
    const advance = event.target.closest('[data-task-advance]');
    if (advance) { const task = state.tasks[Number(advance.dataset.taskAdvance)]; if (!task) return; const next = {todo:'progressing',progressing:'done',done:'todo'}[task.column]; task.column = next; task.due = next === 'done' ? 'เสร็จแล้ว' : next === 'progressing' ? 'กำลังทำ' : 'วันนี้'; persistDemoState(); render(); showToast(`ย้ายงาน “${safeText(task.title, 'งาน', 60)}” ไปยัง${next==='todo'?'ต้องทำ':next==='progressing'?'กำลังทำ':'เสร็จแล้ว'}`); return; }
    const route = event.target.closest('[data-route]');
    if (route) { location.hash = route.dataset.route; return; }
    const actionTarget = event.target.closest('[data-action]');
    if (actionTarget && actionTarget.classList.contains('modal-backdrop') && event.target.closest('.modal')) return;
    if (actionTarget && actionTarget.dataset.action !== 'farm-select' && actionTarget.dataset.action !== 'environment-zone' && actionTarget.dataset.action !== 'scenario-slider') { handleAction(actionTarget.dataset.action, actionTarget); return; }
    const fieldFilter = event.target.closest('[data-filter-field]');
    if (fieldFilter) { state.farmFilter = fieldFilter.dataset.filterField; render(); return; }
    const taskFilter = event.target.closest('[data-task-filter]');
    if (taskFilter) { state.taskFilter = taskFilter.dataset.taskFilter; render(); return; }
    const range = event.target.closest('[data-range]');
    if (range) { state.analyticsRange = range.dataset.range; render(); return; }
    const tab = event.target.closest('[data-chart-tab]');
    if (tab) { state.chartTab = tab.dataset.chartTab; render(); return; }
    const mapZone = event.target.closest('[data-map-zone]');
    if (mapZone) { state.selectedZone = mapZone.dataset.mapZone; render(); return; }
    const zoneToggle = event.target.closest('[data-zone-toggle]');
    if (zoneToggle) { const id = zoneToggle.dataset.zoneToggle; state.zones[id].on = !state.zones[id].on; persistDemoState(); showToast(`${state.zones[id].name} · เปลี่ยนสถานะตัวอย่างแล้ว (ไม่ส่งคำสั่งอุปกรณ์)`); render(); return; }
  });
  document.addEventListener('input', (event) => {
    if (event.target.matches('[data-action="scenario-slider"]')) {
      const value = Number(event.target.value); $('#scenarioValue').textContent = `${value}%`; $('#scenarioResult').innerHTML = `ประหยัดค่าน้ำตัวอย่างได้ประมาณ <b>${money(value * 42)} / เดือน</b><br>ผลผลิตจำลองยังอยู่ที่ <b>${Math.max(72, 82 - Math.round(value / 3))}%</b> ของเป้าตัวอย่าง`;
    }
  });
  document.addEventListener('change', (event) => {
    if (event.target.matches('[data-action="farm-select"]')) { state.overviewScope = event.target.value === 'production' ? 'production' : 'all'; render(); showToast(`กรองภาพรวมเหลือ ${state.overviewScope === 'all' ? '4' : '3'} แปลงตัวอย่าง`); }
    if (event.target.matches('[data-action="field-crop-filter"]')) { state.fieldCropFilter = event.target.value; render(); showToast(`กรองตามชนิดพืช: ${state.fieldCropFilter}`); }
    if (event.target.matches('[data-action="environment-zone"]')) { state.environmentZone = event.target.value; render(); showToast(`แสดงข้อมูลตัวอย่าง: ${environmentSamples[state.environmentZone]?.label || environmentSamples.all.label}`); }
  });
  document.addEventListener('submit', (event) => {
    if (event.target.id !== 'newTaskForm') return;
    event.preventDefault(); const form = new FormData(event.target); state.tasks.unshift({ title:safeText(form.get('title'), 'งานใหม่', 100), detail:safeText(form.get('detail'), 'เพิ่มจากผู้ดูแลฟาร์ม', 180), column:'todo', priority:['สูง','กลาง','ต่ำ'].includes(form.get('priority')) ? form.get('priority') : 'กลาง', assignee:['ลุงนะ','ป้าอ้อย','นัท'].includes(form.get('assignee')) ? form.get('assignee') : 'ลุงนะ', due:'วันนี้' }); persistDemoState(); closeModal(); state.taskFilter = 'ทั้งหมด'; location.hash = 'tasks'; showToast('เพิ่มงานตัวอย่างแล้ว · เก็บไว้ในเบราว์เซอร์นี้'); render();
  });
  window.addEventListener('hashchange', render);
  window.addEventListener('keydown', (event) => {
    const dialog = $('#modal-root .modal');
    if (dialog && event.key === 'Escape') { closeModal(); return; }
    if (dialog && event.key === 'Tab') { const items = [...dialog.querySelectorAll('button,input,select,textarea,[tabindex]:not([tabindex="-1"])')].filter(item=>!item.disabled); if (!items.length) return; const first=items[0], last=items[items.length-1]; if (event.shiftKey && document.activeElement===first) { event.preventDefault(); last.focus(); } else if (!event.shiftKey && document.activeElement===last) { event.preventDefault(); first.focus(); } return; }
    if (event.target.matches('[data-map-zone]') && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); state.selectedZone = event.target.dataset.mapZone; render(); return; }
    if (event.key >= '1' && event.key <= '7' && !event.target.matches('input,select,textarea') && !dialog) { const routes = Object.keys(pageLabels); location.hash = routes[Number(event.key) - 1]; }
  });
  render();
})();
