/**
 * Google Apps Script Backend สำหรับระบบแบบประเมินความพึงพอใจกิจกรรมปีใหม่
 * บัญชีที่แนะนำสำหรับ Deploy: sarayuth5084@gmail.com
 * เชื่อมต่อ Google Sheet ID: 1rb1G4B5qdaJn51lHlFs1j78xI_REjnRRcMTWxB7bITo
 *
 * วิธีใช้งานครั้งแรก:
 * 1. เปิด Google Sheet -> ส่วนขยาย (Extensions) -> Apps Script
 * 2. ลบโค้ดเดิมออก แล้ววางโค้ดไฟล์นี้ทั้งหมดแทน กดบันทึก (Save)
 * 3. เลือกฟังก์ชัน setupDatabase แล้วกด Run (อนุญาตสิทธิ์การเข้าถึง)
 * 4. กด Deploy -> New deployment -> Web app
 *    - Execute as: Me (sarayuth5084@gmail.com)
 *    - Who has access: Anyone
 * 5. คัดลอก Web App URL ไปวางที่ APPS_SCRIPT_URL ในไฟล์ js/config.js
 *
 * รหัส PIN เริ่มต้นสำหรับเข้าหน้ารายงานผล: 1234 (เปลี่ยนได้ทันทีผ่านหน้าตั้งค่า หรือเปลี่ยนใน Script Properties)
 */

const SPREADSHEET_ID = '1rb1G4B5qdaJn51lHlFs1j78xI_REjnRRcMTWxB7bITo';
const SHEET_RESPONSES = 'Responses';
const SHEET_SUMMARY = 'Summary';
const SHEET_SETTINGS = 'Settings';
const TIMEZONE = 'Asia/Bangkok';
const DEFAULT_ADMIN_PIN = '1234';
const PIN_HASH_KEY = 'ADMIN_PIN_HASH';
const PIN_SALT_KEY = 'ADMIN_PIN_SALT';

const QUESTIONS = [
  { id: 'Q1', cat: 'ด้านที่ 1: การเตรียมงาน สถานที่ และบรรยากาศ', text: 'การประชาสัมพันธ์และการแจ้งกำหนดการล่วงหน้ามีความชัดเจน ทั่วถึง' },
  { id: 'Q2', cat: 'ด้านที่ 1: การเตรียมงาน สถานที่ และบรรยากาศ', text: 'ความเหมาะสมของสถานที่จัดงาน ขนาดพื้นที่ และการเดินทาง' },
  { id: 'Q3', cat: 'ด้านที่ 1: การเตรียมงาน สถานที่ และบรรยากาศ', text: 'การตกแต่งสถานที่ แสง สี เสียง และบรรยากาศเทศกาลปีใหม่' },
  { id: 'Q4', cat: 'ด้านที่ 1: การเตรียมงาน สถานที่ และบรรยากาศ', text: 'ความเหมาะสมของวัน เวลา และระยะเวลาในการจัดกิจกรรม' },
  { id: 'Q5', cat: 'ด้านที่ 2: รูปแบบกิจกรรมและความบันเทิง', text: 'ความหลากหลายและความน่าสนใจของรูปแบบกิจกรรมและการแสดงบนเวที' },
  { id: 'Q6', cat: 'ด้านที่ 2: รูปแบบกิจกรรมและความบันเทิง', text: 'ความสนุกสนานและการมีส่วนร่วมของผู้ร่วมงานในกิจกรรม' },
  { id: 'Q7', cat: 'ด้านที่ 2: รูปแบบกิจกรรมและความบันเทิง', text: 'บทบาทและการดำเนินรายการของพิธีกรสร้างความประทับใจและเป็นกันเอง' },
  { id: 'Q8', cat: 'ด้านที่ 2: รูปแบบกิจกรรมและความบันเทิง', text: 'การบริหารลำดับขั้นตอนและจังหวะเวลาของกิจกรรมมีความต่อเนื่องลื่นไหล' },
  { id: 'Q9', cat: 'ด้านที่ 3: อาหาร เครื่องดื่ม และของรางวัล', text: 'คุณภาพ รสชาติ และความสะอาดของอาหารและเครื่องดื่ม' },
  { id: 'Q10', cat: 'ด้านที่ 3: อาหาร เครื่องดื่ม และของรางวัล', text: 'ความเพียงพอและความหลากหลายของอาหารและเครื่องดื่ม' },
  { id: 'Q11', cat: 'ด้านที่ 3: อาหาร เครื่องดื่ม และของรางวัล', text: 'ความเหมาะสมของรูปแบบการจับสลากและของรางวัลปีใหม่' },
  { id: 'Q12', cat: 'ด้านที่ 3: อาหาร เครื่องดื่ม และของรางวัล', text: 'ความโปร่งใส ความยุติธรรม และความสนุกในการลุ้นรางวัล' },
  { id: 'Q13', cat: 'ด้านที่ 4: ความประทับใจและภาพรวม', text: 'การต้อนรับ การดูแล และความช่วยเหลือจากทีมงานผู้จัดกิจกรรม' },
  { id: 'Q14', cat: 'ด้านที่ 4: ความประทับใจและภาพรวม', text: 'กิจกรรมช่วยสร้างความสัมพันธ์อันดี ความสามัคคี และกำลังใจในการทำงาน' },
  { id: 'Q15', cat: 'ด้านที่ 4: ความประทับใจและภาพรวม', text: 'ความพึงพอใจโดยรวมต่อการจัดกิจกรรมปีใหม่ครั้งนี้' }
];

const DEFAULT_SETTINGS = {
  orgName: 'งานบุคคล',
  eventName: 'กิจกรรมส่งท้ายปีเก่า ต้อนรับปีใหม่ พ.ศ. 2570',
  eventSubtitle: 'แบบประเมินความพึงพอใจของครู บุคลากร และผู้เข้าร่วมกิจกรรม',
  eventDate: 'ธันวาคม 2569',
  eventLocation: 'หอประชุม / อาคารเอนกประสงค์',
  academicYear: '2569',
  isOpen: 'TRUE',
  reporterName: '........................................................',
  reporterPosition: 'หัวหน้างานบุคคล / ผู้สรุปผล',
  directorName: '........................................................',
  directorPosition: 'ผู้อำนวยการ',
  reportDate: ''
};

// ======================== SETUP DATABASE ========================
function setupDatabase() {
  const ss = getSpreadsheet_();
  ss.setSpreadsheetTimeZone(TIMEZONE);

  // 1) สร้างแท็บ Responses
  let respSheet = ss.getSheetByName(SHEET_RESPONSES);
  if (!respSheet) {
    respSheet = ss.insertSheet(SHEET_RESPONSES);
  }
  const respHeaders = [
    'ลำดับ',
    'วัน-เวลาที่บันทึก',
    'รหัสอ้างอิง',
    'เพศ',
    'สถานะ',
    'ฝ่าย/กลุ่มสาระฯ',
    'ช่วงอายุ'
  ].concat(QUESTIONS.map(q => q.id))
   .concat(['ค่าเฉลี่ยรายบุคคล', 'สิ่งที่ประทับใจมากที่สุด', 'ข้อเสนอแนะเพื่อพัฒนา']);

  if (respSheet.getLastRow() === 0) {
    respSheet.getRange(1, 1, 1, respHeaders.length).setValues([respHeaders]);
  } else {
    // ตรวจสอบให้หัวตารางแถวแรกตรงและล้างคอลัมน์เกินเดิม (ถ้ามีข้อมูลเก่ายังว่าง)
    respSheet.getRange(1, 1, 1, respHeaders.length).setValues([respHeaders]);
    if (respSheet.getLastColumn() > respHeaders.length && respSheet.getLastRow() <= 1) {
      respSheet.getRange(1, respHeaders.length + 1, 1, respSheet.getLastColumn() - respHeaders.length).clear();
    }
  }

  respSheet.getRange(1, 1, 1, respHeaders.length)
    .setBackground('#1E3A8A')
    .setFontColor('#FFFFFF')
    .setFontWeight('bold')
    .setHorizontalAlignment('center')
    .setVerticalAlignment('middle')
    .setWrap(true);
  respSheet.setFrozenRows(1);
  respSheet.setRowHeight(1, 38);

  respSheet.setColumnWidth(1, 60);   // ลำดับ
  respSheet.setColumnWidth(2, 160);  // วัน-เวลา
  respSheet.setColumnWidth(3, 180);  // รหัสอ้างอิง
  respSheet.setColumnWidth(4, 80);   // เพศ
  respSheet.setColumnWidth(5, 190);  // สถานะ
  respSheet.setColumnWidth(6, 220);  // ฝ่าย/กลุ่มสาระฯ
  respSheet.setColumnWidth(7, 110);  // ช่วงอายุ
  for (let i = 0; i < QUESTIONS.length; i++) {
    respSheet.setColumnWidth(8 + i, 52); // Q1..Q15
  }
  respSheet.setColumnWidth(23, 120); // ค่าเฉลี่ยรายบุคคล (W)
  respSheet.setColumnWidth(24, 280); // สิ่งที่ประทับใจ (X)
  respSheet.setColumnWidth(25, 280); // ข้อเสนอแนะ (Y)

  // 2) สร้างแท็บ Settings
  let setSheet = ss.getSheetByName(SHEET_SETTINGS);
  if (!setSheet) {
    setSheet = ss.insertSheet(SHEET_SETTINGS);
  }
  if (setSheet.getLastRow() === 0) {
    const settingRows = [
      ['key', 'value', 'คำอธิบาย'],
      ['orgName', DEFAULT_SETTINGS.orgName, 'ชื่อโรงเรียน / หน่วยงาน'],
      ['eventName', DEFAULT_SETTINGS.eventName, 'ชื่อกิจกรรม'],
      ['eventSubtitle', DEFAULT_SETTINGS.eventSubtitle, 'คำโปรยใต้ชื่องาน'],
      ['eventDate', DEFAULT_SETTINGS.eventDate, 'วันที่จัดกิจกรรม'],
      ['eventLocation', DEFAULT_SETTINGS.eventLocation, 'สถานที่จัดกิจกรรม'],
      ['academicYear', DEFAULT_SETTINGS.academicYear, 'ปีการศึกษา / ปีงบประมาณ'],
      ['isOpen', DEFAULT_SETTINGS.isOpen, 'สถานะเปิดรับแบบประเมิน (TRUE หรือ FALSE)'],
      ['reporterName', DEFAULT_SETTINGS.reporterName, 'ชื่อผู้สรุปผล / ผู้จัดทำรายงาน'],
      ['reporterPosition', DEFAULT_SETTINGS.reporterPosition, 'ตำแหน่งผู้สรุปผล'],
      ['directorName', DEFAULT_SETTINGS.directorName, 'ชื่อผู้อำนวยการ / ผู้รับรอง'],
      ['directorPosition', DEFAULT_SETTINGS.directorPosition, 'ตำแหน่งผู้รับรอง'],
      ['reportDate', DEFAULT_SETTINGS.reportDate, 'วันที่ออกรายงาน (เว้นว่างเพื่อใช้วันที่ปัจจุบัน)']
    ];
    setSheet.getRange(1, 1, settingRows.length, 3).setValues(settingRows);
  }
  setSheet.getRange(1, 1, 1, 3)
    .setBackground('#1E3A8A')
    .setFontColor('#FFFFFF')
    .setFontWeight('bold');
  setSheet.setFrozenRows(1);
  setSheet.setColumnWidth(1, 160);
  setSheet.setColumnWidth(2, 340);
  setSheet.setColumnWidth(3, 300);

  // 3) สร้างแท็บ Summary พร้อมสูตรคำนวณอัตโนมัติ
  let sumSheet = ss.getSheetByName(SHEET_SUMMARY);
  if (!sumSheet) {
    sumSheet = ss.insertSheet(SHEET_SUMMARY);
  }
  buildSummarySheet_(sumSheet);

  // 4) ตั้งค่า PIN เริ่มต้น (เก็บแบบ SHA-256 hash + salt) หากยังไม่เคยตั้ง
  ensurePinInitialized_();

  return 'ติดตั้งฐานข้อมูลเสร็จสมบูรณ์! แท็บที่พร้อมใช้งาน: Responses, Summary, Settings';
}

function buildSummarySheet_(sheet) {
  sheet.clear();

  const headerRows = [
    ['สรุปผลแบบประเมินความพึงพอใจกิจกรรมปีใหม่ (คำนวณอัตโนมัติจากแท็บ Responses)', '', '', '', '', '', '', '', '', '', ''],
    ['จำนวนผู้ตอบแบบประเมินทั้งหมด (คน)', `=COUNTA(${SHEET_RESPONSES}!C2:C)`, 'ค่าเฉลี่ยรวมทั้งฉบับ (x̄)', `=IFERROR(AVERAGE(${SHEET_RESPONSES}!W2:W), 0)`, 'ระดับรวม', '=IF(D2=0,"ไม่มีข้อมูล",IF(D2>=4.51,"มากที่สุด",IF(D2>=3.51,"มาก",IF(D2>=2.51,"ปานกลาง",IF(D2>=1.51,"น้อย","น้อยที่สุด")))))', '', '', '', '', ''],
    ['', '', '', '', '', '', '', '', '', '', ''],
    ['รหัส', 'รายการประเมิน', 'ด้าน', 'จำนวน (n)', 'ค่าเฉลี่ย (x̄)', 'S.D.', 'ร้อยละ', 'ระดับความพึงพอใจ', 'ตอบ 5', 'ตอบ 4', 'ตอบ 1-3']
  ];

  sheet.getRange(1, 1, headerRows.length, 11).setValues(headerRows);
  sheet.getRange(1, 1, 1, 11).merge()
    .setBackground('#0F1F4D')
    .setFontColor('#FBBF24')
    .setFontWeight('bold')
    .setFontSize(13)
    .setHorizontalAlignment('center')
    .setVerticalAlignment('middle');
  sheet.setRowHeight(1, 36);

  sheet.getRange(2, 1, 1, 6).setBackground('#EFF6FF').setFontWeight('bold');
  sheet.getRange(2, 4).setNumberFormat('0.00');

  sheet.getRange(4, 1, 1, 11)
    .setBackground('#1E3A8A')
    .setFontColor('#FFFFFF')
    .setFontWeight('bold')
    .setHorizontalAlignment('center');

  const dataRows = QUESTIONS.map((q, idx) => {
    const colLetter = columnToLetter_(8 + idx); // H..W
    const rowNum = 5 + idx;
    return [
      q.id,
      q.text,
      q.cat,
      `=COUNT(${SHEET_RESPONSES}!${colLetter}2:${colLetter})`,
      `=IFERROR(AVERAGE(${SHEET_RESPONSES}!${colLetter}2:${colLetter}), 0)`,
      `=IF(D${rowNum}>1, STDEV.S(${SHEET_RESPONSES}!${colLetter}2:${colLetter}), 0)`,
      `=IFERROR(E${rowNum}/5*100, 0)`,
      `=IF(D${rowNum}=0,"ไม่มีข้อมูล",IF(E${rowNum}>=4.51,"มากที่สุด",IF(E${rowNum}>=3.51,"มาก",IF(E${rowNum}>=2.51,"ปานกลาง",IF(E${rowNum}>=1.51,"น้อย","น้อยที่สุด")))))`,
      `=COUNTIF(${SHEET_RESPONSES}!${colLetter}2:${colLetter}, 5)`,
      `=COUNTIF(${SHEET_RESPONSES}!${colLetter}2:${colLetter}, 4)`,
      `=COUNTIFS(${SHEET_RESPONSES}!${colLetter}2:${colLetter}, ">=1", ${SHEET_RESPONSES}!${colLetter}2:${colLetter}, "<=3")`
    ];
  });

  sheet.getRange(5, 1, dataRows.length, 11).setValues(dataRows);
  sheet.getRange(5, 5, dataRows.length, 3).setNumberFormat('0.00');
  sheet.getRange(5, 1, dataRows.length, 1).setHorizontalAlignment('center');
  sheet.getRange(5, 4, dataRows.length, 8).setHorizontalAlignment('center');

  // แถวสรุปรวมทั้งหมด
  const totalRow = 5 + dataRows.length;
  sheet.getRange(totalRow, 1, 1, 11).setValues([[
    'รวม',
    'ภาพรวมความพึงพอใจทุกด้าน (15 ข้อ)',
    'รวมทุกด้าน',
    `=COUNTA(${SHEET_RESPONSES}!C2:C)`,
    `=IFERROR(AVERAGE(${SHEET_RESPONSES}!W2:W), 0)`,
    `=IF(D${totalRow}>1, STDEV.S(${SHEET_RESPONSES}!W2:W), 0)`,
    `=IFERROR(E${totalRow}/5*100, 0)`,
    `=IF(D${totalRow}=0,"ไม่มีข้อมูล",IF(E${totalRow}>=4.51,"มากที่สุด",IF(E${totalRow}>=3.51,"มาก",IF(E${totalRow}>=2.51,"ปานกลาง",IF(E${totalRow}>=1.51,"น้อย","น้อยที่สุด")))))`,
    `=SUM(I5:I${totalRow - 1})`,
    `=SUM(J5:J${totalRow - 1})`,
    `=SUM(K5:K${totalRow - 1})`
  ]]);
  sheet.getRange(totalRow, 1, 1, 11)
    .setBackground('#FEF3C7')
    .setFontColor('#78350F')
    .setFontWeight('bold');
  sheet.getRange(totalRow, 5, 1, 3).setNumberFormat('0.00');
  sheet.getRange(totalRow, 4, 1, 8).setHorizontalAlignment('center');

  sheet.setColumnWidth(1, 55);
  sheet.setColumnWidth(2, 360);
  sheet.setColumnWidth(3, 220);
  sheet.setColumnWidth(4, 80);
  sheet.setColumnWidth(5, 90);
  sheet.setColumnWidth(6, 70);
  sheet.setColumnWidth(7, 80);
  sheet.setColumnWidth(8, 120);
  sheet.setColumnWidth(9, 65);
  sheet.setColumnWidth(10, 65);
  sheet.setColumnWidth(11, 75);
  sheet.setFrozenRows(4);
}

// ======================== HTTP HANDLERS ========================
function doGet(e) {
  try {
    const action = (e && e.parameter && e.parameter.action) ? String(e.parameter.action) : 'ping';

    if (action === 'ping') {
      return jsonResponse_({
        ok: true,
        mode: 'live',
        spreadsheetId: SPREADSHEET_ID,
        time: new Date().toISOString()
      });
    }

    if (action === 'publicConfig') {
      const settings = readSettings_();
      return jsonResponse_({
        ok: true,
        settings: settings
      });
    }

    if (action === 'publicStats') {
      return jsonResponse_({
        ok: true,
        settings: readSettings_(),
        stats: buildPublicStats_(),
        updatedAt: new Date().toISOString()
      });
    }

    return jsonResponse_({ ok: false, error: 'Unknown action: ' + action });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err.message || err) });
  }
}

function doPost(e) {
  try {
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const body = JSON.parse(raw);
    const action = String(body.action || '');

    if (action === 'submit') {
      return handleSubmit_(body);
    }

    if (action === 'verifyPin') {
      const valid = verifyPin_(body.pin);
      return jsonResponse_({
        ok: true,
        valid: valid,
        error: valid ? '' : 'รหัส PIN ไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง'
      });
    }

    if (action === 'getReport') {
      if (!verifyPin_(body.pin)) {
        return jsonResponse_({ ok: false, unauthorized: true, error: 'รหัส PIN ไม่ถูกต้อง' });
      }
      return jsonResponse_({
        ok: true,
        settings: readSettings_(),
        responses: readResponses_()
      });
    }

    if (action === 'saveSettings') {
      if (!verifyPin_(body.pin)) {
        return jsonResponse_({ ok: false, unauthorized: true, error: 'รหัส PIN ไม่ถูกต้อง' });
      }
      const updated = writeSettings_(body.settings || {});
      return jsonResponse_({ ok: true, settings: updated });
    }

    if (action === 'changePin') {
      if (!verifyPin_(body.currentPin)) {
        return jsonResponse_({ ok: false, unauthorized: true, error: 'รหัส PIN เดิมไม่ถูกต้อง' });
      }
      const newPin = String(body.newPin || '').trim();
      if (newPin.length < 4 || newPin.length > 20) {
        return jsonResponse_({ ok: false, error: 'รหัส PIN ใหม่ควรมีความยาว 4–20 ตัวอักษร' });
      }
      setPinHash_(newPin);
      return jsonResponse_({ ok: true, message: 'เปลี่ยนรหัส PIN ผู้ดูแลเรียบร้อยแล้ว' });
    }

    return jsonResponse_({ ok: false, error: 'Unknown action: ' + action });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err.message || err) });
  }
}

// ======================== HANDLER LOGIC ========================
function handleSubmit_(body) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
  } catch (e) {
    return jsonResponse_({ ok: false, error: 'ระบบกำลังบันทึกข้อมูลจำนวนมาก กรุณากดส่งอีกครั้งในอีกสักครู่' });
  }

  try {
    const settings = readSettings_();
    if (!settings.isOpen) {
      return jsonResponse_({ ok: false, error: 'ขณะนี้ปิดรับแบบประเมินความพึงพอใจแล้ว' });
    }

    const ss = getSpreadsheet_();
    let sheet = ss.getSheetByName(SHEET_RESPONSES);
    if (!sheet) {
      setupDatabase();
      sheet = ss.getSheetByName(SHEET_RESPONSES);
    }

    const submissionId = sanitizeText_(body.submissionId || Utilities.getUuid(), 80);

    // กันการส่งซ้ำด้วย submissionId
    const lastRow = sheet.getLastRow();
    if (lastRow > 1) {
      const ids = sheet.getRange(2, 3, lastRow - 1, 1).getValues();
      for (let i = 0; i < ids.length; i++) {
        if (String(ids[i][0]) === submissionId) {
          return jsonResponse_({
            ok: true,
            duplicate: true,
            rowNumber: i + 2,
            message: 'ได้รับแบบประเมินของคุณแล้ว'
          });
        }
      }
    }

    // ตรวจสอบข้อมูลทั่วไป
    const gender = sanitizeText_(body.gender, 50);
    const role = sanitizeText_(body.role, 120);
    const department = sanitizeText_(body.department, 160);
    const ageGroup = sanitizeText_(body.ageGroup, 50);

    if (!gender || !role || !department || !ageGroup) {
      return jsonResponse_({ ok: false, error: 'กรุณากรอกข้อมูลทั่วไปให้ครบทุกข้อ' });
    }

    // ตรวจสอบคะแนนทั้ง 15 ข้อ (ต้องเป็นตัวเลข 1-5)
    const scoresObj = body.scores || {};
    const scoreValues = [];
    let sum = 0;
    for (let i = 0; i < QUESTIONS.length; i++) {
      const qId = QUESTIONS[i].id;
      const val = Number(scoresObj[qId]);
      if (!Number.isInteger(val) || val < 1 || val > 5) {
        return jsonResponse_({ ok: false, error: 'กรุณาให้คะแนนข้อ ' + qId + ' ให้ครบถ้วน (1–5)' });
      }
      scoreValues.push(val);
      sum += val;
    }

    const avg = Number((sum / QUESTIONS.length).toFixed(2));
    const highlight = sanitizeText_(body.commentHighlight || '', 1500);
    const improve = sanitizeText_(body.commentImprove || '', 1500);
    const seqNo = lastRow; // แถว 1 เป็น header ดังนั้น แถว 2 จะได้ลำดับ 1
    const timestamp = Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd HH:mm:ss');

    const newRow = [
      seqNo,
      timestamp,
      submissionId,
      gender,
      role,
      department,
      ageGroup
    ].concat(scoreValues)
     .concat([avg, protectFormulaCell_(highlight), protectFormulaCell_(improve)]);

    sheet.appendRow(newRow);

    return jsonResponse_({
      ok: true,
      duplicate: false,
      rowNumber: lastRow + 1,
      message: 'บันทึกแบบประเมินความพึงพอใจเรียบร้อยแล้ว ขอบคุณสำหรับความคิดเห็นครับ'
    });
  } finally {
    lock.releaseLock();
  }
}

function readResponses_() {
  const ss = getSpreadsheet_();
  const sheet = ss.getSheetByName(SHEET_RESPONSES);
  if (!sheet || sheet.getLastRow() <= 1) return [];

  const values = sheet.getRange(2, 1, sheet.getLastRow() - 1, 25).getValues();
  const rows = [];

  for (let i = values.length - 1; i >= 0; i--) {
    const r = values[i];
    if (!r[1] && !r[2]) continue;

    const scores = {};
    for (let q = 0; q < QUESTIONS.length; q++) {
      scores[QUESTIONS[q].id] = Number(r[7 + q]) || 0;
    }

    let isoTime = '';
    if (r[1] instanceof Date) {
      isoTime = r[1].toISOString();
    } else if (r[1]) {
      isoTime = String(r[1]).replace(' ', 'T') + '+07:00';
    }

    rows.push({
      id: String(r[2] || r[0] || (i + 1)),
      timestamp: isoTime,
      gender: String(r[3] || ''),
      role: String(r[4] || ''),
      department: String(r[5] || ''),
      ageGroup: String(r[6] || ''),
      scores: scores,
      commentHighlight: unprotectFormulaCell_(String(r[23] || '')),
      commentImprove: unprotectFormulaCell_(String(r[24] || ''))
    });
  }
  return rows;
}

// คำนวณสถิติภาพรวมแบบไม่เปิดเผยข้อมูลรายบุคคล/ข้อเสนอแนะ สำหรับหน้าแดชบอร์ดครู
function buildPublicStats_() {
  const responses = readResponses_();
  const totalRespondents = responses.length;
  const dist = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };

  const catGroups = [];
  const catMap = {};
  QUESTIONS.forEach(q => {
    if (!catMap[q.cat]) {
      const entry = { title: q.cat, shortTitle: q.cat.replace(/^ด้านที่\s*\d+:\s*/, ''), items: [] };
      catMap[q.cat] = entry;
      catGroups.push(entry);
    }
    catMap[q.cat].items.push(q);
  });

  const calcMean_ = arr => arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;
  const calcSD_ = (arr, m) => {
    if (arr.length < 2) return 0;
    const sq = arr.reduce((s, v) => s + Math.pow(v - m, 2), 0);
    return Math.sqrt(sq / (arr.length - 1));
  };
  const interp_ = m => {
    if (!m || m <= 0) return { level: 'ไม่มีข้อมูล', badgeClass: 'bg-slate-100 text-slate-600' };
    if (m >= 4.51) return { level: 'มากที่สุด', badgeClass: 'bg-blue-100 text-blue-900' };
    if (m >= 3.51) return { level: 'มาก', badgeClass: 'bg-emerald-100 text-emerald-800' };
    if (m >= 2.51) return { level: 'ปานกลาง', badgeClass: 'bg-amber-100 text-amber-800' };
    if (m >= 1.51) return { level: 'น้อย', badgeClass: 'bg-orange-100 text-orange-800' };
    return { level: 'น้อยที่สุด', badgeClass: 'bg-red-100 text-red-800' };
  };
  const countField_ = field => {
    const map = {};
    responses.forEach(r => {
      const key = String(r[field] || 'ไม่ระบุ').trim() || 'ไม่ระบุ';
      map[key] = (map[key] || 0) + 1;
    });
    return Object.keys(map).map(k => ({
      label: k,
      count: map[k],
      percent: totalRespondents > 0 ? (map[k] / totalRespondents) * 100 : 0
    }));
  };

  let totalScoreAnswers = 0;
  const itemStatsArr = QUESTIONS.map(q => {
    const vals = [];
    responses.forEach(r => {
      const v = Number(r.scores[q.id]);
      if (v >= 1 && v <= 5) {
        vals.push(v);
        dist[v] = (dist[v] || 0) + 1;
        totalScoreAnswers++;
      }
    });
    const mean = calcMean_(vals);
    const sd = calcSD_(vals, mean);
    const it = interp_(mean);
    return {
      id: q.id,
      text: q.text,
      cat: q.cat,
      n: vals.length,
      mean: mean,
      sd: sd,
      percent: (mean / 5) * 100,
      level: it.level,
      badgeClass: it.badgeClass
    };
  });

  const itemById = {};
  itemStatsArr.forEach(it => { itemById[it.id] = it; });

  const categoryStats = catGroups.map(cg => {
    const personMeans = [];
    responses.forEach(r => {
      const vals = [];
      cg.items.forEach(q => {
        const v = Number(r.scores[q.id]);
        if (v >= 1 && v <= 5) vals.push(v);
      });
      if (vals.length) personMeans.push(calcMean_(vals));
    });
    const mean = calcMean_(personMeans);
    const sd = calcSD_(personMeans, mean);
    const it = interp_(mean);
    return {
      title: cg.title,
      shortTitle: cg.shortTitle,
      n: personMeans.length,
      mean: mean,
      sd: sd,
      percent: (mean / 5) * 100,
      level: it.level,
      badgeClass: it.badgeClass,
      items: cg.items.map(q => itemById[q.id])
    };
  });

  const indMeans = [];
  responses.forEach(r => {
    const vals = [];
    QUESTIONS.forEach(q => {
      const v = Number(r.scores[q.id]);
      if (v >= 1 && v <= 5) vals.push(v);
    });
    if (vals.length) indMeans.push(calcMean_(vals));
  });

  const overallMean = calcMean_(indMeans);
  const overallSD = calcSD_(indMeans, overallMean);
  const overallIt = interp_(overallMean);
  const highSatisfactionPercent = totalScoreAnswers > 0
    ? ((dist[5] + dist[4]) / totalScoreAnswers) * 100
    : 0;

  const ranked = itemStatsArr.filter(x => x.n > 0).sort((a, b) => b.mean - a.mean);

  return {
    totalRespondents: totalRespondents,
    totalScoreAnswers: totalScoreAnswers,
    overallMean: overallMean,
    overallSD: overallSD,
    overallPercent: (overallMean / 5) * 100,
    overallLevel: overallIt.level,
    overallBadgeClass: overallIt.badgeClass,
    highSatisfactionPercent: highSatisfactionPercent,
    scoreDistribution: dist,
    categoryStats: categoryStats,
    topItem: ranked.length ? ranked[0] : null,
    bottomItem: ranked.length ? ranked[ranked.length - 1] : null,
    demographics: {
      gender: countField_('gender'),
      role: countField_('role'),
      department: countField_('department'),
      ageGroup: countField_('ageGroup')
    }
  };
}

function readSettings_() {
  const ss = getSpreadsheet_();
  const sheet = ss.getSheetByName(SHEET_SETTINGS);
  const result = Object.assign({}, DEFAULT_SETTINGS);

  if (sheet && sheet.getLastRow() > 1) {
    const data = sheet.getRange(2, 1, sheet.getLastRow() - 1, 2).getDisplayValues();
    data.forEach(row => {
      const k = String(row[0] || '').trim();
      if (k && Object.prototype.hasOwnProperty.call(DEFAULT_SETTINGS, k)) {
        result[k] = row[1] !== undefined && row[1] !== null ? String(row[1]) : '';
      }
    });
  }

  return {
    orgName: result.orgName,
    eventName: result.eventName,
    eventSubtitle: result.eventSubtitle,
    eventDate: result.eventDate,
    eventLocation: result.eventLocation,
    academicYear: result.academicYear,
    isOpen: String(result.isOpen).toUpperCase() !== 'FALSE',
    reporterName: result.reporterName,
    reporterPosition: result.reporterPosition,
    directorName: result.directorName,
    directorPosition: result.directorPosition,
    reportDate: result.reportDate
  };
}

function writeSettings_(incoming) {
  const ss = getSpreadsheet_();
  let sheet = ss.getSheetByName(SHEET_SETTINGS);
  if (!sheet) {
    setupDatabase();
    sheet = ss.getSheetByName(SHEET_SETTINGS);
  }

  const allowedKeys = Object.keys(DEFAULT_SETTINGS);
  const currentRows = sheet.getLastRow() > 1
    ? sheet.getRange(2, 1, sheet.getLastRow() - 1, 2).getValues()
    : [];
  const rowIndexMap = {};
  currentRows.forEach((r, idx) => {
    rowIndexMap[String(r[0]).trim()] = idx + 2;
  });

  allowedKeys.forEach(key => {
    if (Object.prototype.hasOwnProperty.call(incoming, key)) {
      let val = incoming[key];
      if (key === 'isOpen') {
        val = val ? 'TRUE' : 'FALSE';
      } else {
        val = protectFormulaCell_(sanitizeText_(val, 300));
      }
      if (rowIndexMap[key]) {
        sheet.getRange(rowIndexMap[key], 2).setValue(val);
      } else {
        sheet.appendRow([key, val, '']);
      }
    }
  });

  return readSettings_();
}

// ======================== SECURITY & HELPERS ========================
function ensurePinInitialized_() {
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty(PIN_HASH_KEY)) {
    setPinHash_(DEFAULT_ADMIN_PIN);
  }
}

function setPinHash_(pin) {
  const props = PropertiesService.getScriptProperties();
  const salt = Utilities.getUuid();
  const digest = hashPin_(String(pin).trim(), salt);
  props.setProperty(PIN_SALT_KEY, salt);
  props.setProperty(PIN_HASH_KEY, digest);
}

function verifyPin_(pin) {
  const candidate = String(pin || '').trim();
  if (!candidate) return false;
  ensurePinInitialized_();
  const props = PropertiesService.getScriptProperties();
  const salt = props.getProperty(PIN_SALT_KEY) || '';
  const storedHash = props.getProperty(PIN_HASH_KEY) || '';
  return hashPin_(candidate, salt) === storedHash;
}

function hashPin_(pin, salt) {
  const rawBytes = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    salt + ':' + pin,
    Utilities.Charset.UTF_8
  );
  return rawBytes.map(b => ('0' + (b & 0xff).toString(16)).slice(-2)).join('');
}

function getSpreadsheet_() {
  try {
    const active = SpreadsheetApp.getActiveSpreadsheet();
    if (active) return active;
  } catch (e) {}
  return SpreadsheetApp.openById(SPREADSHEET_ID);
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function sanitizeText_(str, maxLen) {
  return String(str || '').trim().slice(0, maxLen || 500);
}

function protectFormulaCell_(str) {
  const s = String(str || '');
  return /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
}

function unprotectFormulaCell_(str) {
  const s = String(str || '');
  return /^'[=+\-@\t\r]/.test(s) ? s.slice(1) : s;
}

function columnToLetter_(column) {
  let temp;
  let letter = '';
  let col = column;
  while (col > 0) {
    temp = (col - 1) % 26;
    letter = String.fromCharCode(temp + 65) + letter;
    col = (col - temp - 1) / 26;
  }
  return letter;
}
