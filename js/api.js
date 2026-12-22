/**
 * โมดูลเชื่อมต่อระหว่างหน้าเว็บและ Google Apps Script Web App
 * รองรับทั้งโหมดเชื่อมต่อ Google Sheet จริง (Live) และโหมดตัวอย่าง (Demo Mode)
 */
window.SurveyAPI = (function () {
  function getScriptUrl() {
    return (window.APP_CONFIG.APPS_SCRIPT_URL || '').trim();
  }

  function isLiveMode() {
    return getScriptUrl().length > 0;
  }

  function getStoredDemoSettings() {
    try {
      var raw = localStorage.getItem(window.APP_CONFIG.STORAGE_KEYS.DEMO_SETTINGS);
      if (raw) {
        return Object.assign({}, window.APP_CONFIG.DEFAULTS, JSON.parse(raw));
      }
    } catch (e) {}
    return Object.assign({}, window.APP_CONFIG.DEFAULTS);
  }

  function saveStoredDemoSettings(settings) {
    var merged = Object.assign({}, window.APP_CONFIG.DEFAULTS, settings);
    try {
      localStorage.setItem(window.APP_CONFIG.STORAGE_KEYS.DEMO_SETTINGS, JSON.stringify(merged));
    } catch (e) {}
    return merged;
  }

  function getStoredDemoPin() {
    try {
      return localStorage.getItem(window.APP_CONFIG.STORAGE_KEYS.DEMO_PIN) || window.APP_CONFIG.DEMO_ADMIN_PIN;
    } catch (e) {
      return window.APP_CONFIG.DEMO_ADMIN_PIN;
    }
  }

  function getDemoResponses() {
    var base = window.SurveyStats.generateDemoResponses();
    var userAdded = [];
    try {
      var raw = localStorage.getItem(window.APP_CONFIG.STORAGE_KEYS.DEMO_RESPONSES);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) userAdded = parsed;
      }
    } catch (e) {}
    return userAdded.concat(base);
  }

  async function postToAppsScript(payload) {
    var url = getScriptUrl();
    if (!url) throw new Error('ยังไม่ได้ตั้งค่า APPS_SCRIPT_URL');

    var controller = new AbortController();
    var timeoutId = setTimeout(function () { controller.abort(); }, 25000);

    try {
      // ใช้ text/plain เพื่อหลีกเลี่ยง CORS Preflight (OPTIONS) ของ Google Apps Script
      var res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload),
        signal: controller.signal,
        redirect: 'follow'
      });

      if (!res.ok) {
        throw new Error('เซิร์ฟเวอร์ตอบกลับผิดพลาด (HTTP ' + res.status + ')');
      }

      var text = await res.text();
      var data;
      try {
        data = JSON.parse(text);
      } catch (parseErr) {
        throw new Error('ไม่สามารถอ่านข้อมูลจาก Google Apps Script ได้ กรุณาตรวจสอบว่าตั้งสิทธิ์ Deploy เป็น Anyone แล้ว');
      }

      return data;
    } catch (err) {
      if (err.name === 'AbortError') {
        throw new Error('การเชื่อมต่อหมดเวลา กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองใหม่อีกครั้ง');
      }
      throw err;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  async function getFromAppsScript(action) {
    var url = getScriptUrl();
    if (!url) throw new Error('ยังไม่ได้ตั้งค่า APPS_SCRIPT_URL');

    var separator = url.indexOf('?') === -1 ? '?' : '&';
    var fullUrl = url + separator + 'action=' + encodeURIComponent(action) + '&t=' + Date.now();

    var controller = new AbortController();
    var timeoutId = setTimeout(function () { controller.abort(); }, 20000);

    try {
      var res = await fetch(fullUrl, {
        method: 'GET',
        signal: controller.signal,
        redirect: 'follow'
      });
      if (!res.ok) {
        throw new Error('HTTP ' + res.status);
      }
      return await res.json();
    } finally {
      clearTimeout(timeoutId);
    }
  }

  function normalizeSettings(raw) {
    var merged = Object.assign({}, window.APP_CONFIG.DEFAULTS, raw || {});
    if (typeof window.cleanEventDateText === 'function') {
      merged.eventDate = window.cleanEventDateText(merged.eventDate);
      merged.reportDate = window.cleanEventDateText(merged.reportDate);
    }
    return merged;
  }

  // ดึงการตั้งค่าสาธารณะสำหรับหัวแบบประเมินและหน้า QR
  async function fetchPublicConfig() {
    if (!isLiveMode()) {
      return { ok: true, mode: 'demo', settings: normalizeSettings(getStoredDemoSettings()) };
    }
    try {
      var data = await getFromAppsScript('publicConfig');
      if (data && data.ok && data.settings) {
        return {
          ok: true,
          mode: 'live',
          settings: normalizeSettings(data.settings)
        };
      }
      return { ok: false, mode: 'live', settings: normalizeSettings() };
    } catch (err) {
      return {
        ok: false,
        mode: 'live',
        error: err.message,
        settings: normalizeSettings()
      };
    }
  }

  // ดึงสถิติสรุปภาพรวมสำหรับหน้าแดชบอร์ดครู (ไม่ต้องใช้ PIN และไม่เปิดเผยข้อมูลรายบุคคล/ความคิดเห็น)
  async function fetchPublicStats() {
    if (!isLiveMode()) {
      var demoRows = getDemoResponses();
      return {
        ok: true,
        mode: 'demo',
        settings: normalizeSettings(getStoredDemoSettings()),
        stats: window.SurveyStats.analyze(demoRows)
      };
    }

    var res = await getFromAppsScript('publicStats');
    if (!res || !res.ok) {
      throw new Error((res && res.error) || 'ไม่สามารถโหลดข้อมูลแดชบอร์ดได้');
    }
    return {
      ok: true,
      mode: 'live',
      settings: normalizeSettings(res.settings),
      stats: res.stats || null,
      updatedAt: res.updatedAt || new Date().toISOString()
    };
  }

  // ส่งคำตอบแบบประเมิน
  async function submitSurvey(payload) {
    if (!isLiveMode()) {
      // จำลองการบันทึกในโหมดตัวอย่าง
      await new Promise(function (resolve) { setTimeout(resolve, 650); });
      var saved = [];
      try {
        var raw = localStorage.getItem(window.APP_CONFIG.STORAGE_KEYS.DEMO_RESPONSES);
        if (raw) saved = JSON.parse(raw) || [];
      } catch (e) {}

      var exists = saved.some(function (r) { return r.submissionId === payload.submissionId; });
      if (!exists) {
        saved.unshift({
          id: 'TEST-' + (saved.length + 1),
          submissionId: payload.submissionId,
          timestamp: new Date().toISOString(),
          gender: payload.gender,
          role: payload.role,
          department: payload.department,
          ageGroup: payload.ageGroup,
          scores: payload.scores,
          commentHighlight: payload.commentHighlight,
          commentImprove: payload.commentImprove,
          isDemo: true
        });
        try {
          localStorage.setItem(window.APP_CONFIG.STORAGE_KEYS.DEMO_RESPONSES, JSON.stringify(saved));
        } catch (e) {}
      }
      return {
        ok: true,
        mode: 'demo',
        duplicate: exists,
        message: 'บันทึกข้อมูลทดสอบในเครื่องเรียบร้อยแล้ว (โหมดตัวอย่าง)'
      };
    }

    var res = await postToAppsScript(Object.assign({ action: 'submit' }, payload));
    if (!res || !res.ok) {
      throw new Error((res && res.error) || 'ไม่สามารถบันทึกข้อมูลได้ กรุณาลองใหม่อีกครั้ง');
    }
    return Object.assign({ mode: 'live' }, res);
  }

  // ตรวจสอบ PIN ผู้ดูแล
  async function verifyPin(pin) {
    var cleanPin = String(pin || '').trim();
    if (!cleanPin) {
      return { ok: false, valid: false, error: 'กรุณากรอกรหัส PIN' };
    }
    if (!isLiveMode()) {
      await new Promise(function (resolve) { setTimeout(resolve, 300); });
      var expected = getStoredDemoPin();
      if (cleanPin === expected) {
        return { ok: true, valid: true, mode: 'demo' };
      }
      return { ok: true, valid: false, mode: 'demo', error: 'รหัส PIN ไม่ถูกต้อง (โหมดตัวอย่างใช้ค่าเริ่มต้น: 1234)' };
    }

    var res = await postToAppsScript({ action: 'verifyPin', pin: cleanPin });
    return Object.assign({ mode: 'live' }, res);
  }

  // ดึงข้อมูลรายงานผลทั้งหมด (ต้องใช้ PIN)
  async function fetchReport(pin) {
    var cleanPin = String(pin || '').trim();
    if (!isLiveMode()) {
      await new Promise(function (resolve) { setTimeout(resolve, 350); });
      if (cleanPin !== getStoredDemoPin()) {
        return { ok: false, unauthorized: true, error: 'รหัส PIN ไม่ถูกต้อง' };
      }
      return {
        ok: true,
        mode: 'demo',
        settings: getStoredDemoSettings(),
        responses: getDemoResponses()
      };
    }

    var res = await postToAppsScript({ action: 'getReport', pin: cleanPin });
    if (!res || !res.ok) {
      return {
        ok: false,
        unauthorized: !!(res && res.unauthorized),
        error: (res && res.error) || 'ไม่สามารถดึงข้อมูลรายงานได้'
      };
    }
    return {
      ok: true,
      mode: 'live',
      settings: normalizeSettings(res.settings),
      responses: Array.isArray(res.responses) ? res.responses : []
    };
  }

  // บันทึกการตั้งค่าหัวรายงานและผู้ลงนาม
  async function saveSettings(pin, settings) {
    if (!isLiveMode()) {
      await new Promise(function (resolve) { setTimeout(resolve, 300); });
      if (String(pin || '').trim() !== getStoredDemoPin()) {
        return { ok: false, unauthorized: true, error: 'รหัส PIN ไม่ถูกต้อง' };
      }
      var merged = saveStoredDemoSettings(settings);
      return { ok: true, mode: 'demo', settings: merged };
    }

    var res = await postToAppsScript({
      action: 'saveSettings',
      pin: String(pin || '').trim(),
      settings: settings
    });
    if (!res || !res.ok) {
      throw new Error((res && res.error) || 'ไม่สามารถบันทึกการตั้งค่าได้');
    }
    return {
      ok: true,
      mode: 'live',
      settings: normalizeSettings(res.settings || settings)
    };
  }

  // เปลี่ยนรหัส PIN ผู้ดูแล
  async function changePin(currentPin, newPin) {
    if (!isLiveMode()) {
      if (String(currentPin || '').trim() !== getStoredDemoPin()) {
        return { ok: false, error: 'รหัส PIN เดิมไม่ถูกต้อง' };
      }
      try {
        localStorage.setItem(window.APP_CONFIG.STORAGE_KEYS.DEMO_PIN, String(newPin).trim());
      } catch (e) {}
      return { ok: true, mode: 'demo', message: 'เปลี่ยนรหัส PIN สำหรับโหมดตัวอย่างเรียบร้อยแล้ว' };
    }

    var res = await postToAppsScript({
      action: 'changePin',
      currentPin: String(currentPin || '').trim(),
      newPin: String(newPin || '').trim()
    });
    if (!res || !res.ok) {
      throw new Error((res && res.error) || 'ไม่สามารถเปลี่ยนรหัส PIN ได้');
    }
    return res;
  }

  // ป้องกัน CSV Formula Injection และสร้าง CSV ภาษาไทยพร้อม UTF-8 BOM
  function csvCell(value) {
    var str = value === null || value === undefined ? '' : String(value);
    if (/^[=+\-@\t\r]/.test(str)) {
      str = "'" + str;
    }
    return '"' + str.replace(/"/g, '""') + '"';
  }

  function exportResponsesCsv(responses, filename) {
    var questions = window.getAllQuestions();
    var headers = ['ลำดับ', 'วัน-เวลาที่ส่ง', 'เพศ', 'สถานะ', 'ฝ่าย/กลุ่มสาระฯ', 'ช่วงอายุ'];
    questions.forEach(function (q) {
      headers.push(q.id + ' ' + q.text);
    });
    headers.push('ค่าเฉลี่ยรายบุคคล', 'สิ่งที่ประทับใจมากที่สุด', 'ข้อเสนอแนะเพื่อพัฒนา');

    var rows = [headers.map(csvCell).join(',')];

    responses.forEach(function (r, idx) {
      var vals = [];
      var line = [
        idx + 1,
        window.formatThaiDateTime(r.timestamp),
        r.gender || '',
        r.role || '',
        r.department || '',
        r.ageGroup || ''
      ];
      questions.forEach(function (q) {
        var v = r.scores ? r.scores[q.id] : r[q.id];
        var n = Number(v);
        if (n >= 1 && n <= 5) vals.push(n);
        line.push(v !== undefined && v !== null ? v : '');
      });
      var avg = vals.length ? (vals.reduce(function (a, b) { return a + b; }, 0) / vals.length).toFixed(2) : '';
      line.push(avg, r.commentHighlight || '', r.commentImprove || '');
      rows.push(line.map(csvCell).join(','));
    });

    // UTF-8 BOM เพื่อให้ Microsoft Excel แสดงภาษาไทยถูกต้องทันที
    var csvContent = '\uFEFF' + rows.join('\r\n');
    var blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    var link = document.createElement('a');
    var url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename || 'newyear-survey-responses.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  return {
    isLiveMode: isLiveMode,
    getScriptUrl: getScriptUrl,
    fetchPublicConfig: fetchPublicConfig,
    fetchPublicStats: fetchPublicStats,
    submitSurvey: submitSurvey,
    verifyPin: verifyPin,
    fetchReport: fetchReport,
    saveSettings: saveSettings,
    changePin: changePin,
    exportResponsesCsv: exportResponsesCsv
  };
})();
