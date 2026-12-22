/**
 * ลอจิกหน้าสร้างและพิมพ์โปสเตอร์ QR Code (qr.html)
 */
(function () {
  var qrInstance = null;

  function getDefaultSurveyUrl() {
    var href = window.location.href.split('?')[0].split('#')[0];
    if (href.endsWith('/qr.html')) {
      return href.replace(/\/qr\.html$/, '/');
    }
    if (href.endsWith('/qr')) {
      return href.replace(/\/qr$/, '/');
    }
    return href.replace(/[^/]*$/, '');
  }

  function updatePosterText() {
    var orgVal = document.getElementById('qrOrgInput').value.trim();
    var titleVal = document.getElementById('qrTitleInput').value.trim();
    var ctaVal = document.getElementById('qrCtaInput').value.trim();
    var dateVal = document.getElementById('qrDateInput').value.trim();
    var urlVal = document.getElementById('qrUrlInput').value.trim();

    document.getElementById('posterOrg').textContent = orgVal || window.APP_CONFIG.DEFAULTS.orgName;
    document.getElementById('posterTitle').textContent = titleVal || window.APP_CONFIG.DEFAULTS.eventName;
    document.getElementById('posterCta').textContent = ctaVal || 'สแกน QR Code เพื่อร่วมประเมินความพึงพอใจ';
    document.getElementById('posterDate').textContent = dateVal || '';
    document.getElementById('posterUrlText').textContent = urlVal;
  }

  function renderQr() {
    var urlInput = document.getElementById('qrUrlInput');
    var url = (urlInput.value || '').trim();
    var wrap = document.getElementById('qrCanvasWrap');
    var warn = document.getElementById('qrWarning');

    if (!url) {
      wrap.innerHTML = '<div class="py-16 text-sm text-slate-400">กรุณาระบุ URL แบบประเมิน</div>';
      if (warn) warn.classList.add('hidden');
      return;
    }

    if (warn) {
      if (/^file:\/\//i.test(url) || /localhost|127\.0\.0\.1/i.test(url)) {
        warn.classList.remove('hidden');
      } else {
        warn.classList.add('hidden');
      }
    }

    wrap.innerHTML = '';
    if (typeof window.QRCode !== 'function') {
      wrap.innerHTML = '<div class="py-10 text-sm text-red-600">ไม่สามารถโหลดไลบรารี QR Code ได้ กรุณาตรวจสอบอินเทอร์เน็ต</div>';
      return;
    }

    qrInstance = new window.QRCode(wrap, {
      text: url,
      width: 260,
      height: 260,
      colorDark: '#0f1f4d',
      colorLight: '#ffffff',
      correctLevel: window.QRCode.CorrectLevel.H
    });

    updatePosterText();
  }

  function copyLink() {
    var url = document.getElementById('qrUrlInput').value.trim();
    var btn = document.getElementById('btnCopyQrUrl');
    if (!url) return;

    var done = function () {
      var orig = btn.innerHTML;
      btn.innerHTML = '<svg class="w-4 h-4 text-emerald-300" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4.5 12.75l6 6 9-13.5"/></svg> คัดลอกแล้ว!';
      setTimeout(function () { btn.innerHTML = orig; }, 1800);
    };

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(done).catch(function () {
        fallbackCopy(url);
        done();
      });
    } else {
      fallbackCopy(url);
      done();
    }
  }

  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
  }

  function downloadPosterPng() {
    var wrap = document.getElementById('qrCanvasWrap');
    var srcCanvas = wrap.querySelector('canvas');
    var srcImg = wrap.querySelector('img');
    var qrSource = srcCanvas || srcImg;

    if (!qrSource) {
      alert('ยังไม่มี QR Code สำหรับดาวน์โหลด');
      return;
    }

    var w = 1000;
    var h = 1320;
    var canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    var ctx = canvas.getContext('2d');

    // พื้นหลังสีกรมท่าไล่เฉด
    var grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#0f1f4d');
    grad.addColorStop(0.55, '#1e3a8a');
    grad.addColorStop(1, '#172554');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // กรอบทอง
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 8;
    roundRect(ctx, 36, 36, w - 72, h - 72, 32);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
    ctx.lineWidth = 2;
    roundRect(ctx, 52, 52, w - 104, h - 104, 24);
    ctx.stroke();

    // ข้อความหัวโปสเตอร์
    var orgText = document.getElementById('posterOrg').textContent;
    var titleText = document.getElementById('posterTitle').textContent;
    var ctaText = document.getElementById('posterCta').textContent;
    var dateText = document.getElementById('posterDate').textContent;
    var urlText = document.getElementById('posterUrlText').textContent;

    ctx.textAlign = 'center';
    ctx.fillStyle = '#fde68a';
    ctx.font = '600 32px Prompt, Sarabun, sans-serif';
    ctx.fillText(orgText, w / 2, 138);

    ctx.fillStyle = '#fbbf24';
    ctx.font = '700 44px Prompt, Sarabun, sans-serif';
    drawWrappedText(ctx, titleText, w / 2, 215, 820, 56);

    ctx.fillStyle = '#ffffff';
    ctx.font = '500 30px Sarabun, sans-serif';
    drawWrappedText(ctx, ctaText, w / 2, 330, 800, 42);

    // กล่องสีขาวรอบ QR
    var boxSize = 520;
    var boxX = (w - boxSize) / 2;
    var boxY = 395;
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, boxX, boxY, boxSize, boxSize, 28);
    ctx.fill();

    // วาด QR Code
    var pad = 38;
    ctx.drawImage(qrSource, boxX + pad, boxY + pad, boxSize - pad * 2, boxSize - pad * 2);

    // ป้ายชวนสแกน
    ctx.fillStyle = '#fbbf24';
    roundRect(ctx, w / 2 - 210, 960, 420, 74, 37);
    ctx.fill();
    ctx.fillStyle = '#0f1f4d';
    ctx.font = '700 30px Prompt, Sarabun, sans-serif';
    ctx.fillText('เปิดกล้องมือถือแล้วสแกนเลย', w / 2, 1007);

    // วันที่และ URL
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '500 28px Sarabun, sans-serif';
    if (dateText) ctx.fillText(dateText, w / 2, 1110);

    ctx.fillStyle = '#93c5fd';
    ctx.font = '400 22px Sarabun, sans-serif';
    drawWrappedText(ctx, urlText, w / 2, 1170, 840, 30);

    ctx.fillStyle = 'rgba(253, 230, 138, 0.85)';
    ctx.font = '400 22px Sarabun, sans-serif';
    ctx.fillText('ขอขอบพระคุณทุกความคิดเห็นเพื่อพัฒนาการจัดกิจกรรมให้ดียิ่งขึ้น', w / 2, 1235);

    var a = document.createElement('a');
    a.download = 'qr-poster-newyear-survey.png';
    a.href = canvas.toDataURL('image/png');
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawWrappedText(ctx, text, x, y, maxWidth, lineHeight) {
    var words = String(text || '').split(' ');
    var line = '';
    var currY = y;
    for (var i = 0; i < words.length; i++) {
      var testLine = line + (line ? ' ' : '') + words[i];
      if (ctx.measureText(testLine).width > maxWidth && line) {
        ctx.fillText(line, x, currY);
        line = words[i];
        currY += lineHeight;
      } else {
        line = testLine;
      }
    }
    if (line) ctx.fillText(line, x, currY);
  }

  async function init() {
    var urlInput = document.getElementById('qrUrlInput');
    var orgInput = document.getElementById('qrOrgInput');
    var titleInput = document.getElementById('qrTitleInput');
    var ctaInput = document.getElementById('qrCtaInput');
    var dateInput = document.getElementById('qrDateInput');

    urlInput.value = getDefaultSurveyUrl();
    orgInput.value = window.APP_CONFIG.DEFAULTS.orgName;
    titleInput.value = window.APP_CONFIG.DEFAULTS.eventName;
    ctaInput.value = 'สแกน QR Code เพื่อร่วมประเมินความพึงพอใจ';
    dateInput.value = window.APP_CONFIG.DEFAULTS.eventDate + (window.APP_CONFIG.DEFAULTS.eventLocation ? ' • ' + window.APP_CONFIG.DEFAULTS.eventLocation : '');

    renderQr();

    [orgInput, titleInput, ctaInput, dateInput].forEach(function (el) {
      el.addEventListener('input', updatePosterText);
    });
    urlInput.addEventListener('input', renderQr);

    document.getElementById('btnCopyQrUrl').addEventListener('click', copyLink);
    document.getElementById('btnDownloadQrPng').addEventListener('click', downloadPosterPng);
    document.getElementById('btnPrintQrPoster').addEventListener('click', function () {
      window.print();
    });

    // ดึงข้อมูลหัวงานล่าสุดจาก Apps Script (ถ้าเชื่อมต่อแล้ว)
    var res = await window.SurveyAPI.fetchPublicConfig();
    if (res && res.settings) {
      orgInput.value = res.settings.orgName || orgInput.value;
      titleInput.value = res.settings.eventName || titleInput.value;
      var loc = res.settings.eventLocation ? ' • ' + res.settings.eventLocation : '';
      dateInput.value = (res.settings.eventDate || '') + loc;
      updatePosterText();
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
