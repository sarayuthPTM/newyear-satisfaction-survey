# ระบบแบบประเมินความพึงพอใจกิจกรรมปีใหม่

เว็บแอปพลิเคชันแบบประเมินความพึงพอใจกิจกรรมปีใหม่ พร้อม **Dashboard สรุปผล** **รายงานราชการขนาด A4 พร้อมสั่งพิมพ์** **Export CSV สำหรับ Excel** และ **โปสเตอร์ QR Code** เชื่อมต่อ **Google Sheets** ผ่าน **Google Apps Script** และพร้อม Deploy ขึ้น **GitHub + Vercel**

- **Google Sheet ฐานข้อมูล:** `https://docs.google.com/spreadsheets/d/1rb1G4B5qdaJn51lHlFs1j78xI_REjnRRcMTWxB7bITo/edit?gid=0#gid=0`
- **บัญชี Google ที่ใช้เชื่อมและ Deploy Apps Script:** `sarayuth5084@gmail.com`
- **รหัส PIN เริ่มต้นสำหรับหน้ารายงานผล/หลังบ้าน:** `1234` (เปลี่ยนได้ในหน้าตั้งค่าหลังเข้าสู่ระบบ)

---

## โครงสร้างไฟล์

```text
แบบประเมินความพึงพอใจกิจกรรมปีใหม่/
├── index.html              # หน้าแบบประเมิน (Mobile-First)
├── report.html             # หน้ารายงานผล, กราฟ, ตั้งค่า และพิมพ์รายงาน A4
├── qr.html                 # หน้าสร้าง/ดาวน์โหลด PNG และพิมพ์โปสเตอร์ QR Code
├── css/style.css           # สไตล์ธีมกรมท่า–ทอง และ @media print ขนาด A4
├── js/
│   ├── config.js           # ตั้งค่า URL Apps Script, หัวงาน และรายการข้อคำถาม
│   ├── stats.js            # คำนวณ x̄, S.D., ร้อยละ และเกณฑ์แปลผล 5 ระดับ
│   ├── api.js              # เชื่อมต่อ Google Apps Script + โหมดตัวอย่าง + Export CSV
│   ├── survey.js           # ลอจิกหน้าแบบประเมิน + บันทึกร่าง + กันกดส่งซ้ำ
│   ├── report.js           # ลอจิก Dashboard, กราฟ Chart.js, Snapshot พิมพ์ A4
│   └── qr.js               # ลอจิกสร้าง/ดาวน์โหลด/พิมพ์โปสเตอร์ QR Code
├── apps-script/Code.gs     # โค้ด Backend วางใน Google Apps Script ของ Sheet
├── manifest.json           # ข้อมูล PWA เบื้องต้น
└── vercel.json             # ตั้งค่า Clean URLs & Security Headers บน Vercel
```

---

## ขั้นตอนที่ 1: เชื่อมต่อ Google Sheet ด้วยบัญชี `sarayuth5084@gmail.com`

1. ล็อกอิน Google ด้วยบัญชี **`sarayuth5084@gmail.com`** แล้วเปิดลิงก์ Google Sheet ด้านบน
2. ไปที่เมนู **ส่วนขยาย (Extensions) → Apps Script**
3. ลบโค้ดเดิมใน `Code.gs` ออกทั้งหมด แล้วคัดลอกเนื้อหาจากไฟล์ `apps-script/Code.gs` ไปวางแทน จากนั้นกด **บันทึก (Save)**
4. ด้านบนเลือกฟังก์ชัน **`setupDatabase`** แล้วกด **Run (เรียกใช้)**
   - ครั้งแรก Google จะถามสิทธิ์ → กด **Review permissions** → เลือก `sarayuth5084@gmail.com` → **Advanced** → **Go to ... (unsafe)** → **Allow**
   - ระบบจะสร้างแท็บใน Google Sheet ให้อัตโนมัติ 3 แท็บ:
     - `Responses` — เก็บคำตอบรายบุคคล (`Q1`–`Q16`, ค่าเฉลี่ย, ข้อเสนอแนะ)
     - `Summary` — ตารางสรุปสูตร Google Sheets อัตโนมัติ (`n`, `x̄`, `S.D.`, ร้อยละ, ระดับความพึงพอใจ)
     - `Settings` — เก็บข้อมูลหัวงาน, สถานะเปิด-ปิด และชื่อผู้ลงนาม
5. กด **Deploy (ทำให้ใช้งานได้) → New deployment (การทำให้ใช้งานได้รายการใหม่)**
   - เลือกประเภท (Select type): **Web app (เว็บแอป)**
   - **Execute as (ดำเนินการในฐานะ):** `Me (sarayuth5084@gmail.com)`
   - **Who has access (ผู้ที่มีสิทธิ์เข้าถึง):** `Anyone (ทุกคน)`
   - กด **Deploy** แล้วคัดลอก **Web app URL** (ลงท้ายด้วย `/exec`)
6. เปิดไฟล์ `js/config.js` แล้วนำ URL ไปวางในบรรทัด:
   ```js
   APPS_SCRIPT_URL: 'https://script.google.com/macros/s/XXXXXXXX/exec',
   ```

> **หมายเหตุ:** หากยังไม่ได้วาง `APPS_SCRIPT_URL` ระบบจะทำงานใน **โหมดตัวอย่าง (Demo Mode)** อัตโนมัติ เพื่อให้ทดลองกรอก ดูกราฟ Export CSV และทดสอบสั่งพิมพ์รายงาน A4 ได้ทันที (PIN โหมดตัวอย่าง: `1234`)

---

## ขั้นตอนที่ 2: นำขึ้น GitHub และ Deploy บน Vercel

1. สร้าง Repository ใหม่บน GitHub (เช่น `newyear-satisfaction-survey`)
2. เปิด Terminal ในโฟลเดอร์นี้แล้วรันคำสั่ง:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: New Year satisfaction survey web app"
   git branch -M main
   git remote add origin https://github.com/<USERNAME>/<REPO_NAME>.git
   git push -u origin main
   ```
3. เข้า [Vercel](https://vercel.com) → ล็อกอินด้วย GitHub → กด **Add New Project** → เลือก Repository นี้
4. ค่า **Framework Preset** เลือก `Other` (ไม่ต้องใส่ Build Command / Output Directory) → กด **Deploy**
5. หลัง Deploy เสร็จ จะได้ลิงก์ `https://<ชื่อโปรเจกต์>.vercel.app` สำหรับแชร์และนำไปเปิดหน้า `qr.html` เพื่อพิมพ์โปสเตอร์ QR Code ได้ทันที

---

## การใช้งานหน้ารายงานและพิมพ์ A4

- เปิดหน้า **`/report`** → กรอกรหัส **PIN** (ค่าเริ่มต้น `1234`)
- **พิมพ์รายงาน A4:** กดปุ่ม **พิมพ์รายงาน A4** → ระบบจะแปลงกราฟเป็นภาพความละเอียดสูงอัตโนมัติ และจัดหน้ากระดาษแนวตั้ง A4 (หัวรายงานทางการ, ตาราง KPI, กราฟ, ตารางสถิติ `n / x̄ / S.D. / ร้อยละ / ระดับ`, ข้อเสนอแนะ และช่องลงนามผู้สรุปผล–ผู้อำนวยการ)
  - แนะนำในหน้าตั้งค่าพิมพ์ของเบราว์เซอร์: **Paper size: A4**, **Margins: Default**, และติ๊กถูก **Background graphics** เพื่อให้สีหัวตารางคมชัดสวยงาม
- **เปลี่ยนชื่อโรงเรียน/งาน/ผู้ลงนาม/PIN:** ไปที่แท็บ **ตั้งค่าหัวรายงาน / ผู้ลงนาม / PIN** กดบันทึกครั้งเดียวจะมีผลทั้งหน้าแบบประเมิน หน้า QR Code และหัว-ท้ายรายงาน A4
- **ส่งออก Excel:** กดปุ่ม **Export CSV** (เข้ารหัส UTF-8 BOM เปิดภาษาไทยใน Excel ได้ถูกต้องทันที)
