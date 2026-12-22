/**
 * ลอจิกหน้าแบบประเมินความพึงพอใจ (index.html)
 */
(function () {
  var state = {
    isSubmitting: false,
    isOpen: true,
    submissionId: generateSubmissionId(),
    questions: window.getAllQuestions()
  };

  function generateSubmissionId() {
    if (window.crypto && window.crypto.randomUUID) {
      return window.crypto.randomUUID();
    }
    return 'sub-' + Date.now() + '-' + Math.random().toString(36).slice(2, 10);
  }

  function renderModeBadge() {
    var banner = document.getElementById('modeBanner');
    if (!banner) return;
    if (!window.SurveyAPI.isLiveMode()) {
      banner.classList.remove('hidden');
      banner.innerHTML =
        '<div class="flex items-start gap-2.5 text-xs sm:text-sm">' +
        '<svg class="w-5 h-5 text-amber-600 shrink-0 mt-0.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"/></svg>' +
        '<div><span class="font-semibold text-amber-900">โหมดทดลองใช้งาน (Demo Mode):</span> ' +
        'ข้อมูลที่กดส่งจะถูกจำลองเก็บไว้ในเบราว์เซอร์นี้เพื่อทดสอบหน้ารายงานและการปริ้น A4 เมื่อนำ Web App URL จาก Google Apps Script มาใส่ใน <code class="px-1 py-0.5 bg-amber-100 rounded text-amber-900">js/config.js</code> ระบบจะเชื่อม Google Sheet จริงทันที</div>' +
        '</div>';
    } else {
      banner.classList.add('hidden');
    }
  }

  function applySettingsToHeader(settings) {
    if (!settings) return;
    var elOrg = document.getElementById('heroOrgName');
    var elEvent = document.getElementById('heroEventName');
    var elSub = document.getElementById('heroEventSubtitle');
    var elMeta = document.getElementById('heroEventMeta');
    var closedCard = document.getElementById('surveyClosedCard');
    var formEl = document.getElementById('surveyForm');

    if (elOrg) elOrg.textContent = settings.orgName || window.APP_CONFIG.DEFAULTS.orgName;
    if (elEvent) elEvent.textContent = settings.eventName || window.APP_CONFIG.DEFAULTS.eventName;
    if (elSub) elSub.textContent = settings.eventSubtitle || window.APP_CONFIG.DEFAULTS.eventSubtitle;
    if (elMeta) {
      var parts = [];
      if (settings.eventDate) parts.push('วันที่: ' + settings.eventDate);
      if (settings.eventLocation) parts.push('สถานที่: ' + settings.eventLocation);
      elMeta.textContent = parts.join('  •  ');
    }

    state.isOpen = settings.isOpen !== false;
    if (!state.isOpen) {
      if (closedCard) closedCard.classList.remove('hidden');
      if (formEl) formEl.classList.add('hidden');
    } else {
      if (closedCard) closedCard.classList.add('hidden');
      if (formEl) formEl.classList.remove('hidden');
    }
  }

  function renderChipGroup(containerId, fieldName, options) {
    var container = document.getElementById(containerId);
    if (!container) return;
    var html = options.map(function (opt, idx) {
      var inputId = fieldName + '_' + idx;
      var safeOpt = window.escapeHtml(opt);
      return (
        '<label for="' + inputId + '" class="cursor-pointer">' +
          '<input type="radio" id="' + inputId + '" name="' + fieldName + '" value="' + safeOpt + '" class="sr-only chip-input" />' +
          '<span class="chip-label inline-flex items-center justify-center w-full sm:w-auto px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-sm font-medium hover:border-blue-400 hover:bg-blue-50/50 transition-all">' +
            safeOpt +
          '</span>' +
        '</label>'
      );
    }).join('');
    container.innerHTML = html;
  }

  function renderDepartmentSelect() {
    var select = document.getElementById('departmentSelect');
    if (!select) return;
    var opts = '<option value="">-- กรุณาเลือกฝ่าย / กลุ่มสาระการเรียนรู้ --</option>';
    window.APP_CONFIG.DEMOGRAPHICS.department.forEach(function (dept) {
      var safe = window.escapeHtml(dept);
      opts += '<option value="' + safe + '">' + safe + '</option>';
    });
    select.innerHTML = opts;
  }

  function renderQuestions() {
    var container = document.getElementById('questionsContainer');
    if (!container) return;

    var scale = window.APP_CONFIG.RATING_SCALE;
    var html = '';
    var runningIndex = 1;

    window.APP_CONFIG.CATEGORIES.forEach(function (cat, catIdx) {
      html +=
        '<div class="rounded-2xl border border-slate-200/90 bg-white shadow-sm overflow-hidden">' +
          '<div class="bg-gradient-to-r from-blue-950 via-blue-900 to-blue-800 px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3">' +
            '<div class="flex items-center gap-2.5">' +
              '<span class="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-amber-400 text-blue-950 font-display font-bold text-sm shrink-0">' + (catIdx + 1) + '</span>' +
              '<h3 class="font-display font-semibold text-white text-sm sm:text-base">' + window.escapeHtml(cat.title.replace(/^ด้านที่\s*\d+:\s*/, '')) + '</h3>' +
            '</div>' +
            '<span class="text-[11px] sm:text-xs font-medium text-amber-200 bg-white/10 px-2.5 py-1 rounded-full shrink-0">' + cat.items.length + ' ข้อ</span>' +
          '</div>' +
          '<div class="divide-y divide-slate-100">';

      cat.items.forEach(function (item) {
        var cardId = 'card_' + item.id;
        html +=
          '<div id="' + cardId + '" class="question-card p-4 sm:p-5 transition-all border-l-4 border-transparent">' +
            '<div class="flex items-start gap-2.5 mb-3.5">' +
              '<span class="inline-flex items-center justify-center min-w-[2rem] h-6 px-1.5 rounded-md bg-blue-50 text-blue-900 font-display font-semibold text-xs mt-0.5 tabular-nums">' + runningIndex + '</span>' +
              '<p class="text-slate-800 text-sm sm:text-[15px] font-medium leading-relaxed">' + window.escapeHtml(item.text) + ' <span class="text-red-500">*</span></p>' +
            '</div>' +
            '<div class="grid grid-cols-5 gap-1.5 sm:gap-2.5" role="radiogroup" aria-label="' + window.escapeHtml(item.text) + '">';

        scale.forEach(function (s) {
          var rid = item.id + '_score_' + s.value;
          html +=
            '<label for="' + rid + '" class="cursor-pointer block">' +
              '<input type="radio" id="' + rid + '" name="' + item.id + '" value="' + s.value + '" class="sr-only rating-input" />' +
              '<div data-score="' + s.value + '" class="rating-btn rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-white hover:border-blue-300 py-2 sm:py-2.5 px-1 text-center h-full flex flex-col items-center justify-center">' +
                '<span class="text-lg sm:text-xl leading-none mb-1" aria-hidden="true">' + s.emoji + '</span>' +
                '<span class="font-display font-bold text-sm sm:text-base leading-none tabular-nums">' + s.value + '</span>' +
                '<span class="text-[10px] sm:text-[11px] leading-tight mt-1 opacity-85">' + window.escapeHtml(s.label) + '</span>' +
              '</div>' +
            '</label>';
        });

        html +=
            '</div>' +
          '</div>';
        runningIndex++;
      });

      html += '</div></div>';
    });

    container.innerHTML = html;
  }

  function readFormValues() {
    var getRadio = function (name) {
      var el = document.querySelector('input[name="' + name + '"]:checked');
      return el ? el.value : '';
    };
    var deptEl = document.getElementById('departmentSelect');
    var hlEl = document.getElementById('commentHighlight');
    var impEl = document.getElementById('commentImprove');

    var scores = {};
    state.questions.forEach(function (q) {
      var val = getRadio(q.id);
      if (val) scores[q.id] = Number(val);
    });

    return {
      gender: getRadio('gender'),
      role: getRadio('role'),
      department: deptEl ? deptEl.value : '',
      ageGroup: getRadio('ageGroup'),
      scores: scores,
      commentHighlight: hlEl ? hlEl.value.trim() : '',
      commentImprove: impEl ? impEl.value.trim() : ''
    };
  }

  function updateProgress() {
    var values = readFormValues();
    var totalRequired = 4 + state.questions.length; // 4 ข้อมูลทั่วไป + 16 ข้อคำถาม
    var completed = 0;

    if (values.gender) completed++;
    if (values.role) completed++;
    if (values.department) completed++;
    if (values.ageGroup) completed++;

    state.questions.forEach(function (q) {
      if (values.scores[q.id] >= 1 && values.scores[q.id] <= 5) {
        completed++;
      }
    });

    var percent = Math.round((completed / totalRequired) * 100);
    var bar = document.getElementById('progressBar');
    var text = document.getElementById('progressText');
    var count = document.getElementById('progressCount');

    if (bar) bar.style.width = percent + '%';
    if (text) text.textContent = percent + '%';
    if (count) count.textContent = completed + ' / ' + totalRequired + ' ข้อ';

    // บันทึกแบบร่างลง localStorage ชั่วคราว
    saveDraft(values);
  }

  function saveDraft(values) {
    try {
      localStorage.setItem(window.APP_CONFIG.STORAGE_KEYS.DRAFT, JSON.stringify(values));
    } catch (e) {}
  }

  function restoreDraft() {
    try {
      var raw = localStorage.getItem(window.APP_CONFIG.STORAGE_KEYS.DRAFT);
      if (!raw) return;
      var draft = JSON.parse(raw);
      if (!draft) return;

      ['gender', 'role', 'ageGroup'].forEach(function (name) {
        if (draft[name]) {
          var radios = document.querySelectorAll('input[name="' + name + '"]');
          radios.forEach(function (r) {
            if (r.value === draft[name]) r.checked = true;
          });
        }
      });

      if (draft.department) {
        var deptEl = document.getElementById('departmentSelect');
        if (deptEl) deptEl.value = draft.department;
      }

      if (draft.scores) {
        Object.keys(draft.scores).forEach(function (qId) {
          var val = String(draft.scores[qId]);
          var input = document.querySelector('input[name="' + qId + '"][value="' + val + '"]');
          if (input) input.checked = true;
        });
      }

      if (draft.commentHighlight) {
        var hl = document.getElementById('commentHighlight');
        if (hl) hl.value = draft.commentHighlight;
      }
      if (draft.commentImprove) {
        var imp = document.getElementById('commentImprove');
        if (imp) imp.value = draft.commentImprove;
      }
    } catch (e) {}
  }

  function clearDraft() {
    try {
      localStorage.removeItem(window.APP_CONFIG.STORAGE_KEYS.DRAFT);
    } catch (e) {}
  }

  function clearMissingHighlights() {
    document.querySelectorAll('.question-missing').forEach(function (el) {
      el.classList.remove('question-missing');
    });
  }

  function showError(msg) {
    var box = document.getElementById('formErrorAlert');
    var txt = document.getElementById('formErrorText');
    if (!box || !txt) return;
    if (!msg) {
      box.classList.add('hidden');
      txt.textContent = '';
      return;
    }
    txt.textContent = msg;
    box.classList.remove('hidden');
  }

  function setSubmitLoading(isLoading) {
    state.isSubmitting = isLoading;
    var btn = document.getElementById('submitBtn');
    var btnText = document.getElementById('submitBtnText');
    var btnSpinner = document.getElementById('submitBtnSpinner');
    var btnIcon = document.getElementById('submitBtnIcon');

    if (!btn) return;
    btn.disabled = isLoading;
    if (isLoading) {
      btn.classList.add('opacity-75', 'cursor-not-allowed');
      if (btnSpinner) btnSpinner.classList.remove('hidden');
      if (btnIcon) btnIcon.classList.add('hidden');
      if (btnText) btnText.textContent = 'กำลังบันทึกข้อมูล...';
    } else {
      btn.classList.remove('opacity-75', 'cursor-not-allowed');
      if (btnSpinner) btnSpinner.classList.add('hidden');
      if (btnIcon) btnIcon.classList.remove('hidden');
      if (btnText) btnText.textContent = 'ส่งแบบประเมินความพึงพอใจ';
    }
  }

  function launchConfetti() {
    var wrap = document.getElementById('confettiContainer');
    if (!wrap) return;
    wrap.innerHTML = '';
    var colors = ['#fbbf24', '#f59e0b', '#1e3a8a', '#3b82f6', '#10b981', '#fef08a'];
    for (var i = 0; i < 28; i++) {
      var piece = document.createElement('span');
      piece.className = 'confetti-piece';
      piece.style.left = Math.random() * 100 + '%';
      piece.style.top = '-10px';
      piece.style.backgroundColor = colors[i % colors.length];
      piece.style.animationDelay = (Math.random() * 0.5) + 's';
      piece.style.transform = 'rotate(' + Math.floor(Math.random() * 360) + 'deg)';
      wrap.appendChild(piece);
    }
  }

  function showSuccessModal(result) {
    var modal = document.getElementById('successModal');
    var desc = document.getElementById('successMessage');
    var timeEl = document.getElementById('successTimestamp');
    if (desc) {
      desc.textContent = result.message || 'ระบบได้รับความคิดเห็นของคุณเรียบร้อยแล้ว ขอขอบพระคุณที่ร่วมประเมินกิจกรรมปีใหม่';
    }
    if (timeEl) {
      timeEl.textContent = 'เวลาที่บันทึก: ' + window.formatThaiDateTime(new Date());
    }
    if (modal) {
      modal.classList.remove('hidden');
      document.body.classList.add('overflow-hidden');
      launchConfetti();
    }
  }

  function hideSuccessModalAndReset() {
    var modal = document.getElementById('successModal');
    if (modal) modal.classList.add('hidden');
    document.body.classList.remove('overflow-hidden');
    var form = document.getElementById('surveyForm');
    if (form) form.reset();
    clearDraft();
    clearMissingHighlights();
    showError('');
    state.submissionId = generateSubmissionId();
    updateProgress();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function validateForm(values) {
    clearMissingHighlights();
    var missing = [];

    if (!values.gender) missing.push({ el: 'block_gender', label: 'เพศ' });
    if (!values.role) missing.push({ el: 'block_role', label: 'สถานะ' });
    if (!values.department) missing.push({ el: 'block_department', label: 'ฝ่าย / กลุ่มสาระการเรียนรู้' });
    if (!values.ageGroup) missing.push({ el: 'block_ageGroup', label: 'ช่วงอายุ' });

    state.questions.forEach(function (q, idx) {
      var val = values.scores[q.id];
      if (!val || val < 1 || val > 5) {
        missing.push({ el: 'card_' + q.id, label: 'ข้อ ' + (idx + 1) });
      }
    });

    if (missing.length > 0) {
      missing.forEach(function (m) {
        var el = document.getElementById(m.el);
        if (el) el.classList.add('question-missing');
      });
      var firstEl = document.getElementById(missing[0].el);
      if (firstEl) {
        firstEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      var preview = missing.slice(0, 4).map(function (m) { return m.label; }).join(', ');
      var suffix = missing.length > 4 ? ' และอีก ' + (missing.length - 4) + ' ข้อ' : '';
      showError('กรุณาตอบให้ครบถ้วนก่อนส่งแบบประเมิน (ยังขาด: ' + preview + suffix + ')');
      return false;
    }

    showError('');
    return true;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (state.isSubmitting) return;
    if (!state.isOpen) {
      showError('ขณะนี้ปิดรับแบบประเมินความพึงพอใจแล้ว');
      return;
    }

    var values = readFormValues();
    if (!validateForm(values)) return;

    setSubmitLoading(true);
    showError('');

    try {
      var payload = Object.assign({ submissionId: state.submissionId }, values);
      var result = await window.SurveyAPI.submitSurvey(payload);
      clearDraft();
      try {
        localStorage.setItem(window.APP_CONFIG.STORAGE_KEYS.SUBMITTED_FLAG, new Date().toISOString());
      } catch (err) {}
      showSuccessModal(result);
    } catch (err) {
      showError(err.message || 'เกิดข้อผิดพลาดในการส่งข้อมูล กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองใหม่อีกครั้ง');
      var errBox = document.getElementById('formErrorAlert');
      if (errBox) errBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } finally {
      setSubmitLoading(false);
    }
  }

  function bindEvents() {
    var form = document.getElementById('surveyForm');
    if (form) {
      form.addEventListener('submit', handleSubmit);
      form.addEventListener('change', function (e) {
        var target = e.target;
        var card = target.closest('.question-card, .demo-block');
        if (card) card.classList.remove('question-missing');
        updateProgress();
      });
      form.addEventListener('input', function () {
        updateProgress();
      });
    }

    var newBtn = document.getElementById('btnSubmitAnother');
    if (newBtn) {
      newBtn.addEventListener('click', hideSuccessModalAndReset);
    }

    var resetBtn = document.getElementById('btnResetForm');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        if (!confirm('ต้องการล้างคำตอบที่กรอกไว้ทั้งหมดใช่หรือไม่?')) return;
        if (form) form.reset();
        clearDraft();
        clearMissingHighlights();
        showError('');
        updateProgress();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }

    // ตัวนับตัวอักษรข้อเสนอแนะ
    [
      { inputId: 'commentHighlight', countId: 'highlightCharCount' },
      { inputId: 'commentImprove', countId: 'improveCharCount' }
    ].forEach(function (pair) {
      var input = document.getElementById(pair.inputId);
      var counter = document.getElementById(pair.countId);
      if (input && counter) {
        var updateCount = function () {
          counter.textContent = input.value.length + ' / 1500';
        };
        input.addEventListener('input', updateCount);
        updateCount();
      }
    });
  }

  async function init() {
    renderModeBadge();
    applySettingsToHeader(window.APP_CONFIG.DEFAULTS);

    renderChipGroup('genderOptions', 'gender', window.APP_CONFIG.DEMOGRAPHICS.gender);
    renderChipGroup('roleOptions', 'role', window.APP_CONFIG.DEMOGRAPHICS.role);
    renderDepartmentSelect();
    renderChipGroup('ageOptions', 'ageGroup', window.APP_CONFIG.DEMOGRAPHICS.ageGroup);
    renderQuestions();

    restoreDraft();
    bindEvents();
    updateProgress();

    // ดึงข้อมูลหัวงานล่าสุดและสถานะเปิด-ปิดจาก Google Sheet (ถ้าเชื่อมต่อแล้ว)
    var configRes = await window.SurveyAPI.fetchPublicConfig();
    if (configRes && configRes.settings) {
      applySettingsToHeader(configRes.settings);
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
