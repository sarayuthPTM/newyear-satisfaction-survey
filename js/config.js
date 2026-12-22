/**
 * ไฟล์ตั้งค่าระบบแบบประเมินความพึงพอใจกิจกรรมปีใหม่
 * แก้ไขเฉพาะไฟล์นี้เมื่อต้องการเปลี่ยน URL ของ Google Apps Script,
 * ชื่องาน, ชื่อหน่วยงาน หรือรายการข้อคำถาม
 */
window.APP_CONFIG = {
  // 1) รหัส Google Sheet ที่ใช้เป็นฐานข้อมูล
  SPREADSHEET_ID: '1rb1G4B5qdaJn51lHlFs1j78xI_REjnRRcMTWxB7bITo',
  SPREADSHEET_URL: 'https://docs.google.com/spreadsheets/d/1rb1G4B5qdaJn51lHlFs1j78xI_REjnRRcMTWxB7bITo/edit?gid=0#gid=0',

  // 2) URL ของ Google Apps Script Web App (Deploy จากบัญชี sarayuth5084@gmail.com)
  // เชื่อมต่อ Google Sheet จริงแล้ว (โหมด Live)
  APPS_SCRIPT_URL: 'https://script.google.com/macros/s/AKfycbx6QeuCuNaMCVIIBahX7xfoSd9RYsTTDQJFCDuY07RzzIdW4CjWuDLyL9HQlv-Sk4o85A/exec',

  // 3) รหัส PIN เริ่มต้นสำหรับ "โหมดตัวอย่าง (Demo Mode)" เท่านั้น
  // เมื่อเชื่อมต่อ Apps Script จริง ระบบจะตรวจสอบ PIN บนเซิร์ฟเวอร์ (ค่าเริ่มต้นใน Code.gs คือ 2569)
  DEMO_ADMIN_PIN: '2569',

  // 4) ข้อมูลเริ่มต้นของหัวแบบประเมินและรายงานราชการ A4 (แก้ไขได้ผ่านหน้าตั้งค่าในหน้ารายงานผล)
  DEFAULTS: {
    orgName: 'งานบุคคล',
    eventName: 'กิจกรรมส่งท้ายปีเก่า ต้อนรับปีใหม่ พ.ศ. 2570',
    eventSubtitle: 'แบบประเมินความพึงพอใจของครู บุคลากร และผู้เข้าร่วมกิจกรรม',
    eventDate: 'ธันวาคม 2569',
    eventLocation: 'หอประชุม / อาคารเอนกประสงค์',
    academicYear: '2569',
    isOpen: true,
    reporterName: '........................................................',
    reporterPosition: 'หัวหน้างานบุคคล / ผู้สรุปผล',
    directorName: '........................................................',
    directorPosition: 'ผู้อำนวยการ',
    reportDate: ''
  },

  // 5) มาตราส่วนการประเมิน 5 ระดับ
  RATING_SCALE: [
    { value: 5, label: 'มากที่สุด', short: 'ดีมาก', emoji: '🤩' },
    { value: 4, label: 'มาก', short: 'ดี', emoji: '😊' },
    { value: 3, label: 'ปานกลาง', short: 'พอใช้', emoji: '😐' },
    { value: 2, label: 'น้อย', short: 'ควรปรับปรุง', emoji: '😕' },
    { value: 1, label: 'น้อยที่สุด', short: 'ต้องแก้ไข', emoji: '😞' }
  ],

  // 6) ตัวเลือกข้อมูลทั่วไป (ส่วนที่ 1)
  DEMOGRAPHICS: {
    gender: ['ชาย', 'หญิง', 'ไม่ระบุ'],
    role: [
      'ผู้บริหาร',
      'ข้าราชการครู',
      'พนักงานราชการ',
      'ครูอัตราจ้าง',
      'บุคลากรทางการศึกษา / เจ้าหน้าที่',
      'นักเรียน',
      'แขกผู้มีเกียรติ / อื่นๆ'
    ],
    department: [
      'ฝ่ายบริหาร',
      'กลุ่มสาระฯ ภาษาไทย',
      'กลุ่มสาระฯ คณิตศาสตร์',
      'กลุ่มสาระฯ วิทยาศาสตร์และเทคโนโลยี',
      'กลุ่มสาระฯ สังคมศึกษา ศาสนา และวัฒนธรรม',
      'กลุ่มสาระฯ สุขศึกษาและพลศึกษา',
      'กลุ่มสาระฯ ศิลปะ',
      'กลุ่มสาระฯ การงานอาชีพ',
      'กลุ่มสาระฯ ภาษาต่างประเทศ',
      'งานสนับสนุน / สำนักงาน / งานบุคคล / อื่นๆ'
    ],
    ageGroup: [
      'ต่ำกว่า 25 ปี',
      '25–34 ปี',
      '35–44 ปี',
      '45–54 ปี',
      '55 ปีขึ้นไป'
    ]
  },

  // 7) ข้อคำถามประเมินความพึงพอใจ 4 ด้าน รวม 16 ข้อ (ส่วนที่ 2)
  // หมายเหตุ: หากเพิ่มหรือลดข้อคำถาม ควรอัปเดตตัวแปร QUESTIONS ใน apps-script/Code.gs ให้ตรงกันด้วย
  CATEGORIES: [
    {
      id: 'cat1',
      title: 'ด้านที่ 1: การเตรียมงาน สถานที่ และบรรยากาศ',
      shortTitle: 'สถานที่และบรรยากาศ',
      items: [
        { id: 'Q1', text: 'การประชาสัมพันธ์และการแจ้งกำหนดการล่วงหน้ามีความชัดเจน ทั่วถึง' },
        { id: 'Q2', text: 'ความเหมาะสมของสถานที่จัดงาน ขนาดพื้นที่ และการเดินทาง' },
        { id: 'Q3', text: 'การตกแต่งสถานที่ แสง สี เสียง และบรรยากาศเทศกาลปีใหม่' },
        { id: 'Q4', text: 'ความเหมาะสมของวัน เวลา และระยะเวลาในการจัดกิจกรรม' }
      ]
    },
    {
      id: 'cat2',
      title: 'ด้านที่ 2: รูปแบบกิจกรรมและความบันเทิง',
      shortTitle: 'กิจกรรมและความบันเทิง',
      items: [
        { id: 'Q5', text: 'ความหลากหลายและความน่าสนใจของรูปแบบกิจกรรมและการแสดงบนเวที' },
        { id: 'Q6', text: 'ความสนุกสนานและการมีส่วนร่วมของผู้ร่วมงานในกิจกรรม' },
        { id: 'Q7', text: 'บทบาทและการดำเนินรายการของพิธีกรสร้างความประทับใจและเป็นกันเอง' },
        { id: 'Q8', text: 'การบริหารลำดับขั้นตอนและจังหวะเวลาของกิจกรรมมีความต่อเนื่องลื่นไหล' }
      ]
    },
    {
      id: 'cat3',
      title: 'ด้านที่ 3: อาหาร เครื่องดื่ม และของรางวัล',
      shortTitle: 'อาหารและของรางวัล',
      items: [
        { id: 'Q9', text: 'คุณภาพ รสชาติ และความสะอาดของอาหารและเครื่องดื่ม' },
        { id: 'Q10', text: 'ความเพียงพอและความหลากหลายของอาหารและเครื่องดื่ม' },
        { id: 'Q11', text: 'ความเหมาะสมของรูปแบบการจับสลากและของรางวัลปีใหม่' },
        { id: 'Q12', text: 'ความโปร่งใส ความยุติธรรม และความสนุกในการลุ้นรางวัล' }
      ]
    },
    {
      id: 'cat4',
      title: 'ด้านที่ 4: ความประทับใจและภาพรวม',
      shortTitle: 'ความประทับใจภาพรวม',
      items: [
        { id: 'Q13', text: 'การต้อนรับ การดูแล และความช่วยเหลือจากทีมงานผู้จัดกิจกรรม' },
        { id: 'Q14', text: 'กิจกรรมช่วยสร้างความสัมพันธ์อันดี ความสามัคคี และกำลังใจในการทำงาน' },
        { id: 'Q15', text: 'ความปลอดภัยและความเป็นระเบียบเรียบร้อยตลอดการจัดงาน' },
        { id: 'Q16', text: 'ความพึงพอใจโดยรวมต่อการจัดกิจกรรมปีใหม่ครั้งนี้' }
      ]
    }
  ],

  // 8) LocalStorage / SessionStorage keys
  STORAGE_KEYS: {
    DRAFT: 'ny_survey_draft_v1',
    DEMO_RESPONSES: 'ny_survey_demo_responses_v1',
    DEMO_SETTINGS: 'ny_survey_demo_settings_v1',
    DEMO_PIN: 'ny_survey_demo_pin_v1',
    ADMIN_SESSION_PIN: 'ny_survey_admin_pin_session_v1',
    SUBMITTED_FLAG: 'ny_survey_last_submit_v1'
  }
};

// Helper ดึงรายการข้อคำถามทั้งหมดแบบ flat array
window.getAllQuestions = function () {
  var list = [];
  window.APP_CONFIG.CATEGORIES.forEach(function (cat) {
    cat.items.forEach(function (item) {
      list.push({
        id: item.id,
        text: item.text,
        categoryId: cat.id,
        categoryTitle: cat.title,
        categoryShort: cat.shortTitle
      });
    });
  });
  return list;
};

// Helper Escape HTML ป้องกัน XSS ทุกจุดที่แสดงข้อมูลจากผู้ใช้
window.escapeHtml = function (value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
};

// Helper แปลงวันที่เป็นรูปแบบภาษาไทย
window.formatThaiDate = function (input) {
  var date = input ? new Date(input) : new Date();
  if (isNaN(date.getTime())) return String(input || '');
  var months = [
    'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
    'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
  ];
  return date.getDate() + ' ' + months[date.getMonth()] + ' ' + (date.getFullYear() + 543);
};

window.formatThaiDateTime = function (input) {
  var date = input ? new Date(input) : new Date();
  if (isNaN(date.getTime())) return String(input || '');
  var hh = String(date.getHours()).padStart(2, '0');
  var mm = String(date.getMinutes()).padStart(2, '0');
  return window.formatThaiDate(date) + ' ' + hh + ':' + mm + ' น.';
};

// Helper แปลงค่าวันที่ที่ Google Sheets อาจแปลงอัตโนมัติเป็นสตริงภาษาอังกฤษ (เช่น "Fri Dec 01 2569 00:00:00 GMT+0700 ...")
window.cleanEventDateText = function (val) {
  var str = (val === null || val === undefined) ? '' : String(val).trim();
  if (!str) return '';
  var m = str.match(/^[A-Za-z]{3}\s+([A-Za-z]{3})\s+(\d{1,2})\s+(\d{4})\s+00:00:00/);
  if (m) {
    var monthMap = {
      Jan: 'มกราคม', Feb: 'กุมภาพันธ์', Mar: 'มีนาคม', Apr: 'เมษายน',
      May: 'พฤษภาคม', Jun: 'มิถุนายน', Jul: 'กรกฎาคม', Aug: 'สิงหาคม',
      Sep: 'กันยายน', Oct: 'ตุลาคม', Nov: 'พฤศจิกายน', Dec: 'ธันวาคม'
    };
    var thMonth = monthMap[m[1]];
    var day = parseInt(m[2], 10);
    var year = parseInt(m[3], 10);
    if (thMonth) {
      var beYear = year < 2400 ? year + 543 : year;
      return day === 1 ? (thMonth + ' ' + beYear) : (day + ' ' + thMonth + ' ' + beYear);
    }
  }
  return str;
};
