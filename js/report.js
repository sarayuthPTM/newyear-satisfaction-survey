/**
 * ลอจิกหน้ารายงานผลและสั่งพิมพ์รายงาน A4 (report.html)
 */
(function () {
  var state = {
    pin: '',
    mode: 'demo',
    settings: Object.assign({}, window.APP_CONFIG.DEFAULTS),
    allResponses: [],
    filteredResponses: [],
    charts: {}
  };

  function getSessionPin() {
    try {
      return sessionStorage.getItem(window.APP_CONFIG.STORAGE_KEYS.ADMIN_SESSION_PIN) || '';
    } catch (e) {
      return '';
    }
  }

  function setSessionPin(pin) {
    try {
      if (pin) {
        sessionStorage.setItem(window.APP_CONFIG.STORAGE_KEYS.ADMIN_SESSION_PIN, pin);
      } else {
        sessionStorage.removeItem(window.APP_CONFIG.STORAGE_KEYS.ADMIN_SESSION_PIN);
      }
    } catch (e) {}
  }

  function setButtonLoading(btnId, spinnerId, labelId, isLoading, loadingText, defaultText) {
    var btn = document.getElementById(btnId);
    var sp = document.getElementById(spinnerId);
    var lbl = document.getElementById(labelId);
    if (btn) btn.disabled = isLoading;
    if (sp) sp.classList.toggle('hidden', !isLoading);
    if (lbl) lbl.textContent = isLoading ? loadingText : defaultText;
  }

  function showToast(message, type) {
    var toast = document.getElementById('toastBox');
    if (!toast) return;
    var color = type === 'error'
      ? 'bg-red-700 text-white border-red-500'
      : 'bg-blue-950 text-amber-200 border-amber-400';
    toast.className = 'no-print fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl border shadow-xl text-sm font-medium animate-fade-up ' + color;
    toast.textContent = message;
    toast.classList.remove('hidden');
    clearTimeout(toast._timer);
    toast._timer = setTimeout(function () {
      toast.classList.add('hidden');
    }, 3200);
  }

  function updateModeIndicator() {
    var badge = document.getElementById('reportModeBadge');
    var demoHint = document.getElementById('loginDemoHint');
    var loginMode = document.getElementById('loginModeBadge');
    var sheetLink = document.getElementById('openSheetLink');

    if (sheetLink) {
      sheetLink.href = window.APP_CONFIG.SPREADSHEET_URL;
    }

    var live = window.SurveyAPI.isLiveMode();
    if (demoHint) demoHint.classList.toggle('hidden', live);
    if (loginMode) {
      loginMode.textContent = live ? 'เชื่อมต่อ Google Sheets แล้ว' : 'โหมดตัวอย่าง (Demo Mode)';
      loginMode.className = live
        ? 'inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1 rounded-full bg-emerald-100 text-emerald-800'
        : 'inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1 rounded-full bg-amber-100 text-amber-900';
    }
    if (badge) {
      badge.textContent = live ? 'ข้อมูลจริงจาก Google Sheet' : 'โหมดตัวอย่าง (ข้อมูลจำลอง)';
      badge.className = live
        ? 'inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-100 border border-emerald-400/30'
        : 'inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-400/20 text-amber-200 border border-amber-300/40';
    }
  }

  function populateFilterDropdowns() {
    var roleSel = document.getElementById('filterRole');
    var deptSel = document.getElementById('filterDepartment');
    if (roleSel && roleSel.options.length <= 1) {
      window.APP_CONFIG.DEMOGRAPHICS.role.forEach(function (r) {
        var opt = document.createElement('option');
        opt.value = r;
        opt.textContent = r;
        roleSel.appendChild(opt);
      });
    }
    if (deptSel && deptSel.options.length <= 1) {
      window.APP_CONFIG.DEMOGRAPHICS.department.forEach(function (d) {
        var opt = document.createElement('option');
        opt.value = d;
        opt.textContent = d;
        deptSel.appendChild(opt);
      });
    }
  }

  function getFilteredResponses() {
    var roleVal = (document.getElementById('filterRole') || {}).value || '';
    var deptVal = (document.getElementById('filterDepartment') || {}).value || '';
    var searchVal = ((document.getElementById('searchCommentInput') || {}).value || '').trim().toLowerCase();

    return state.allResponses.filter(function (row) {
      if (roleVal && row.role !== roleVal) return false;
      if (deptVal && row.department !== deptVal) return false;
      return true;
    }).map(function (row) {
      return { row: row, searchVal: searchVal };
    }).map(function (x) { return x.row; });
  }

  function applySettingsToReport() {
    var s = state.settings;
    var reportDateStr = s.reportDate ? s.reportDate : window.formatThaiDate(new Date());

    var setText = function (id, val) {
      var el = document.getElementById(id);
      if (el) el.textContent = val;
    };

    setText('dashOrgName', s.orgName || window.APP_CONFIG.DEFAULTS.orgName);
    setText('dashEventName', s.eventName || window.APP_CONFIG.DEFAULTS.eventName);
    setText('dashEventMeta', (s.eventDate ? 'วันที่ ' + s.eventDate : '') + (s.eventLocation ? ' • ณ ' + s.eventLocation : ''));

    // ส่วนหัวรายงาน A4
    setText('printOrgName', s.orgName || window.APP_CONFIG.DEFAULTS.orgName);
    setText('printEventName', s.eventName || window.APP_CONFIG.DEFAULTS.eventName);
    setText('printEventMeta',
      'จัดขึ้นเมื่อ: ' + (s.eventDate || '-') +
      '   |   สถานที่: ' + (s.eventLocation || '-') +
      '   |   ประจำปีการศึกษา/งบประมาณ: ' + (s.academicYear || '-')
    );
    setText('printGeneratedDate', 'วันที่ออกรายงาน: ' + reportDateStr);
    setText('printReporterName', '(' + (s.reporterName || '........................................................') + ')');
    setText('printReporterPosition', s.reporterPosition || 'ผู้สรุปผล');
    setText('printDirectorName', '(' + (s.directorName || '........................................................') + ')');
    setText('printDirectorPosition', s.directorPosition || 'ผู้อำนวยการ');

    // Fill settings form inputs
    var fill = function (id, val) {
      var el = document.getElementById(id);
      if (el) el.value = val || '';
    };
    fill('setOrgName', s.orgName);
    fill('setEventName', s.eventName);
    fill('setEventSubtitle', s.eventSubtitle);
    fill('setEventDate', s.eventDate);
    fill('setEventLocation', s.eventLocation);
    fill('setAcademicYear', s.academicYear);
    fill('setReporterName', s.reporterName);
    fill('setReporterPosition', s.reporterPosition);
    fill('setDirectorName', s.directorName);
    fill('setDirectorPosition', s.directorPosition);
    fill('setReportDate', s.reportDate);
    var openChk = document.getElementById('setIsOpen');
    if (openChk) openChk.checked = s.isOpen !== false;

    var statusPill = document.getElementById('surveyStatusPill');
    if (statusPill) {
      if (s.isOpen !== false) {
        statusPill.textContent = 'เปิดรับคำตอบอยู่';
        statusPill.className = 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800';
      } else {
        statusPill.textContent = 'ปิดรับคำตอบแล้ว';
        statusPill.className = 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-800';
      }
    }
  }

  function renderKpis(stats) {
    var set = function (id, val) {
      var el = document.getElementById(id);
      if (el) el.textContent = val;
    };

    set('kpiTotal', stats.totalRespondents.toLocaleString('th-TH'));
    set('kpiMean', stats.totalRespondents > 0 ? stats.overallMean.toFixed(2) : '0.00');
    set('kpiSD', 'S.D. ' + (stats.totalRespondents > 0 ? stats.overallSD.toFixed(2) : '0.00'));
    set('kpiPercent', stats.totalRespondents > 0 ? stats.overallPercent.toFixed(1) + '%' : '0.0%');
    set('kpiHighPct', stats.totalRespondents > 0 ? stats.highSatisfactionPercent.toFixed(1) + '%' : '0.0%');

    var levelBadge = document.getElementById('kpiLevelBadge');
    if (levelBadge) {
      levelBadge.textContent = stats.overallLevel;
      levelBadge.className = 'inline-block text-xs font-semibold px-2.5 py-0.5 rounded-full ' + stats.overallBadgeClass;
    }

    // Highlight best & lowest items
    var topEl = document.getElementById('insightTopItem');
    var botEl = document.getElementById('insightBottomItem');
    if (topEl) {
      if (stats.topItem) {
        topEl.innerHTML =
          '<div class="font-medium text-slate-900 text-sm">' + window.escapeHtml(stats.topItem.text) + '</div>' +
          '<div class="mt-1.5 text-xs text-emerald-700 font-semibold tabular-nums">ค่าเฉลี่ย ' + stats.topItem.mean.toFixed(2) + ' (ร้อยละ ' + stats.topItem.percent.toFixed(1) + ' • ' + window.escapeHtml(stats.topItem.level) + ')</div>';
      } else {
        topEl.textContent = 'ยังไม่มีข้อมูล';
      }
    }
    if (botEl) {
      if (stats.bottomItem) {
        botEl.innerHTML =
          '<div class="font-medium text-slate-900 text-sm">' + window.escapeHtml(stats.bottomItem.text) + '</div>' +
          '<div class="mt-1.5 text-xs text-amber-800 font-semibold tabular-nums">ค่าเฉลี่ย ' + stats.bottomItem.mean.toFixed(2) + ' (ร้อยละ ' + stats.bottomItem.percent.toFixed(1) + ' • ' + window.escapeHtml(stats.bottomItem.level) + ')</div>';
      } else {
        botEl.textContent = 'ยังไม่มีข้อมูล';
      }
    }

    // A4 Print Summary KPI boxes
    set('printKpiTotal', stats.totalRespondents.toLocaleString('th-TH') + ' คน');
    set('printKpiMean', stats.totalRespondents > 0 ? stats.overallMean.toFixed(2) : '-');
    set('printKpiSD', stats.totalRespondents > 0 ? stats.overallSD.toFixed(2) : '-');
    set('printKpiPercent', stats.totalRespondents > 0 ? stats.overallPercent.toFixed(1) + '%' : '-');
    set('printKpiLevel', stats.overallLevel);

    var filterDesc = document.getElementById('printFilterInfo');
    if (filterDesc) {
      var roleVal = (document.getElementById('filterRole') || {}).value || '';
      var deptVal = (document.getElementById('filterDepartment') || {}).value || '';
      var parts = [];
      if (roleVal) parts.push('สถานะ: ' + roleVal);
      if (deptVal) parts.push('ฝ่าย/กลุ่มสาระฯ: ' + deptVal);
      filterDesc.textContent = parts.length ? 'ตัวกรองที่ใช้: ' + parts.join(' | ') : 'แสดงผลจากผู้ตอบแบบประเมินทั้งหมด';
    }
  }

  function destroyChart(key) {
    if (state.charts[key]) {
      state.charts[key].destroy();
      state.charts[key] = null;
    }
  }

  function renderCharts(stats) {
    if (typeof window.Chart !== 'function') return;

    Chart.defaults.font.family = 'Sarabun, Prompt, sans-serif';
    Chart.defaults.color = '#334155';

    // 1) Category Mean Bar Chart
    destroyChart('category');
    var catCtx = document.getElementById('chartCategory');
    if (catCtx) {
      state.charts.category = new Chart(catCtx, {
        type: 'bar',
        data: {
          labels: stats.categoryStats.map(function (c) { return c.shortTitle; }),
          datasets: [{
            label: 'ค่าเฉลี่ย (เต็ม 5.00)',
            data: stats.categoryStats.map(function (c) { return Number(c.mean.toFixed(2)); }),
            backgroundColor: ['#1e3a8a', '#2563eb', '#d97706', '#059669'],
            borderRadius: 8,
            maxBarThickness: 56
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: { duration: 400 },
          scales: {
            y: { beginAtZero: true, max: 5, ticks: { stepSize: 1 }, grid: { color: '#e2e8f0' } },
            x: { grid: { display: false } }
          },
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: {
                label: function (ctx) {
                  var c = stats.categoryStats[ctx.dataIndex];
                  return 'x̄ = ' + c.mean.toFixed(2) + ' (S.D. ' + c.sd.toFixed(2) + ' • ' + c.level + ')';
                }
              }
            }
          }
        }
      });
    }

    // 2) Score Distribution Doughnut Chart
    destroyChart('distribution');
    var distCtx = document.getElementById('chartDistribution');
    if (distCtx) {
      var dist = stats.scoreDistribution;
      state.charts.distribution = new Chart(distCtx, {
        type: 'doughnut',
        data: {
          labels: ['มากที่สุด (5)', 'มาก (4)', 'ปานกลาง (3)', 'น้อย (2)', 'น้อยที่สุด (1)'],
          datasets: [{
            data: [dist[5], dist[4], dist[3], dist[2], dist[1]],
            backgroundColor: ['#1e3a8a', '#10b981', '#f59e0b', '#f97316', '#ef4444'],
            borderWidth: 2,
            borderColor: '#ffffff'
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: { duration: 400 },
          cutout: '58%',
          plugins: {
            legend: { position: 'bottom', labels: { boxWidth: 12, padding: 10, font: { size: 12 } } }
          }
        }
      });
    }

    // 3) Role Bar Chart
    destroyChart('role');
    var roleCtx = document.getElementById('chartRole');
    if (roleCtx) {
      var roleEntries = stats.demographics.role.filter(function (x) { return x.count > 0; });
      state.charts.role = new Chart(roleCtx, {
        type: 'bar',
        data: {
          labels: roleEntries.map(function (x) { return x.label; }),
          datasets: [{
            label: 'จำนวน (คน)',
            data: roleEntries.map(function (x) { return x.count; }),
            backgroundColor: '#1e3a8a',
            borderRadius: 6,
            maxBarThickness: 28
          }]
        },
        options: {
          indexAxis: 'y',
          responsive: true,
          maintainAspectRatio: false,
          animation: { duration: 350 },
          scales: {
            x: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: '#e2e8f0' } },
            y: { grid: { display: false } }
          },
          plugins: { legend: { display: false } }
        }
      });
    }

    // 4) Department Bar Chart
    destroyChart('department');
    var deptCtx = document.getElementById('chartDepartment');
    if (deptCtx) {
      var deptEntries = stats.demographics.department
        .filter(function (x) { return x.count > 0; })
        .sort(function (a, b) { return b.count - a.count; });
      state.charts.department = new Chart(deptCtx, {
        type: 'bar',
        data: {
          labels: deptEntries.map(function (x) {
            return x.label.replace('กลุ่มสาระฯ ', '').replace('งานสนับสนุน / สำนักงาน / งานบุคคล / อื่นๆ', 'สนับสนุน/สำนักงาน');
          }),
          datasets: [{
            label: 'จำนวน (คน)',
            data: deptEntries.map(function (x) { return x.count; }),
            backgroundColor: '#d97706',
            borderRadius: 6,
            maxBarThickness: 32
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: { duration: 350 },
          scales: {
            y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: '#e2e8f0' } },
            x: { grid: { display: false }, ticks: { maxRotation: 35, minRotation: 0, font: { size: 11 } } }
          },
          plugins: { legend: { display: false } }
        }
      });
    }
  }

  function renderDemographicTable(stats) {
    var tbody = document.getElementById('demoSummaryBody');
    if (!tbody) return;
    var sections = [
      { title: '1. เพศ', rows: stats.demographics.gender },
      { title: '2. สถานะผู้ตอบแบบประเมิน', rows: stats.demographics.role },
      { title: '3. ช่วงอายุ', rows: stats.demographics.ageGroup },
      { title: '4. ฝ่าย / กลุ่มสาระการเรียนรู้', rows: stats.demographics.department }
    ];

    var html = '';
    sections.forEach(function (sec) {
      html += '<tr class="category-row bg-blue-50/70"><td colspan="3" class="px-3 py-1.5 font-semibold text-blue-900">' + window.escapeHtml(sec.title) + '</td></tr>';
      sec.rows.forEach(function (r) {
        if (r.count === 0 && stats.totalRespondents > 0 && sec.title.indexOf('เพศ') === -1) return;
        html +=
          '<tr>' +
            '<td class="px-3 py-1.5 text-slate-700">' + window.escapeHtml(r.label) + '</td>' +
            '<td class="px-3 py-1.5 text-center tabular-nums">' + r.count + '</td>' +
            '<td class="px-3 py-1.5 text-center tabular-nums">' + r.percent.toFixed(1) + '%</td>' +
          '</tr>';
      });
    });

    tbody.innerHTML = html;
  }

  function renderDetailedStatsTable(stats) {
    var tbody = document.getElementById('statsTableBody');
    if (!tbody) return;

    var html = '';
    var itemNo = 1;

    stats.categoryStats.forEach(function (cat) {
      html +=
        '<tr class="category-row bg-blue-50/90">' +
          '<td colspan="2" class="px-3 py-2 font-semibold text-blue-950">' + window.escapeHtml(cat.title) + '</td>' +
          '<td class="px-2 py-2 text-center font-semibold text-blue-950 tabular-nums">' + cat.n + '</td>' +
          '<td class="px-2 py-2 text-center font-bold text-blue-950 tabular-nums">' + (cat.n > 0 ? cat.mean.toFixed(2) : '-') + '</td>' +
          '<td class="px-2 py-2 text-center font-semibold text-blue-950 tabular-nums">' + (cat.n > 0 ? cat.sd.toFixed(2) : '-') + '</td>' +
          '<td class="px-2 py-2 text-center font-semibold text-blue-950 tabular-nums">' + (cat.n > 0 ? cat.percent.toFixed(1) + '%' : '-') + '</td>' +
          '<td class="px-2 py-2 text-center"><span class="inline-block px-2 py-0.5 rounded-full text-xs font-semibold ' + cat.badgeClass + '">' + window.escapeHtml(cat.level) + '</span></td>' +
        '</tr>';

      cat.items.forEach(function (item) {
        html +=
          '<tr class="hover:bg-slate-50/80">' +
            '<td class="px-2 py-2 text-center text-slate-500 tabular-nums">' + itemNo + '</td>' +
            '<td class="px-3 py-2 text-slate-800">' + window.escapeHtml(item.text) + '</td>' +
            '<td class="px-2 py-2 text-center text-slate-600 tabular-nums">' + item.n + '</td>' +
            '<td class="px-2 py-2 text-center font-semibold text-slate-900 tabular-nums">' + (item.n > 0 ? item.mean.toFixed(2) : '-') + '</td>' +
            '<td class="px-2 py-2 text-center text-slate-600 tabular-nums">' + (item.n > 0 ? item.sd.toFixed(2) : '-') + '</td>' +
            '<td class="px-2 py-2 text-center text-slate-700 tabular-nums">' + (item.n > 0 ? item.percent.toFixed(1) + '%' : '-') + '</td>' +
            '<td class="px-2 py-2 text-center"><span class="inline-block px-2 py-0.5 rounded-full text-xs font-medium ' + item.badgeClass + '">' + window.escapeHtml(item.level) + '</span></td>' +
          '</tr>';
        itemNo++;
      });
    });

    html +=
      '<tr class="total-row bg-amber-50 border-t-2 border-amber-300">' +
        '<td colspan="2" class="px-3 py-2.5 font-bold text-amber-950">สรุปภาพรวมความพึงพอใจเฉลี่ยทั้งฉบับ (16 ข้อ)</td>' +
        '<td class="px-2 py-2.5 text-center font-bold text-amber-950 tabular-nums">' + stats.totalRespondents + '</td>' +
        '<td class="px-2 py-2.5 text-center font-bold text-amber-950 tabular-nums">' + (stats.totalRespondents > 0 ? stats.overallMean.toFixed(2) : '-') + '</td>' +
        '<td class="px-2 py-2.5 text-center font-bold text-amber-950 tabular-nums">' + (stats.totalRespondents > 0 ? stats.overallSD.toFixed(2) : '-') + '</td>' +
        '<td class="px-2 py-2.5 text-center font-bold text-amber-950 tabular-nums">' + (stats.totalRespondents > 0 ? stats.overallPercent.toFixed(1) + '%' : '-') + '</td>' +
        '<td class="px-2 py-2.5 text-center"><span class="inline-block px-2.5 py-0.5 rounded-full text-xs font-bold ' + stats.overallBadgeClass + '">' + window.escapeHtml(stats.overallLevel) + '</span></td>' +
      '</tr>';

    tbody.innerHTML = html;
  }

  function renderComments(stats) {
    var searchVal = ((document.getElementById('searchCommentInput') || {}).value || '').trim().toLowerCase();

    var renderList = function (elId, items, emptyText, accentClass) {
      var el = document.getElementById(elId);
      if (!el) return;
      var filtered = items.filter(function (c) {
        if (!searchVal) return true;
        return (c.text + ' ' + c.role + ' ' + c.department).toLowerCase().indexOf(searchVal) !== -1;
      });
      if (!filtered.length) {
        el.innerHTML = '<li class="text-sm text-slate-400 italic py-2">' + window.escapeHtml(emptyText) + '</li>';
        return;
      }
      el.innerHTML = filtered.map(function (c, idx) {
        return (
          '<li class="p-3 rounded-xl border border-slate-100 bg-slate-50/70 print-avoid-break">' +
            '<div class="flex items-start gap-2">' +
              '<span class="inline-flex items-center justify-center min-w-[1.5rem] h-5 px-1 rounded text-[11px] font-bold ' + accentClass + ' tabular-nums mt-0.5">' + (idx + 1) + '</span>' +
              '<div class="flex-1 min-w-0">' +
                '<p class="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">' + window.escapeHtml(c.text) + '</p>' +
                '<p class="text-[11px] text-slate-500 mt-1">' + window.escapeHtml(c.role) + ' • ' + window.escapeHtml(c.department) + '</p>' +
              '</div>' +
            '</div>' +
          '</li>'
        );
      }).join('');
    };

    renderList('highlightCommentsList', stats.comments.highlights, 'ยังไม่มีความคิดเห็นในส่วนนี้', 'bg-emerald-100 text-emerald-800');
    renderList('improveCommentsList', stats.comments.improvements, 'ยังไม่มีข้อเสนอแนะเพิ่มเติมในส่วนนี้', 'bg-amber-100 text-amber-900');
    var hCount = document.getElementById('highlightCountBadge');
    var iCount = document.getElementById('improveCountBadge');
    if (hCount) hCount.textContent = stats.comments.highlights.length + ' รายการ';
    if (iCount) iCount.textContent = stats.comments.improvements.length + ' รายการ';
  }

  function renderAll() {
    state.filteredResponses = getFilteredResponses();
    var stats = window.SurveyStats.analyze(state.filteredResponses);

    applySettingsToReport();
    renderKpis(stats);
    renderCharts(stats);
    renderDemographicTable(stats);
    renderDetailedStatsTable(stats);
    renderComments(stats);
  }

  function switchTab(tabName) {
    var tabs = ['overview', 'settings'];
    tabs.forEach(function (t) {
      var panel = document.getElementById('tabPanel_' + t);
      var btn = document.getElementById('tabBtn_' + t);
      if (panel) panel.classList.toggle('hidden', t !== tabName);
      if (btn) {
        if (t === tabName) {
          btn.className = 'px-4 py-2 rounded-xl text-sm font-semibold bg-blue-900 text-white shadow-sm transition-all';
        } else {
          btn.className = 'px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 transition-all';
        }
      }
    });
  }

  // สร้างรูปภาพ Snapshot จาก Canvas เพื่อให้ตอนพิมพ์ A4 กราฟคมชัดทุกเบราว์เซอร์
  function prepareAndPrintReport() {
    switchTab('overview');
    var chartPairs = [
      { canvasId: 'chartCategory', imgId: 'printImgCategory' },
      { canvasId: 'chartDistribution', imgId: 'printImgDistribution' },
      { canvasId: 'chartRole', imgId: 'printImgRole' },
      { canvasId: 'chartDepartment', imgId: 'printImgDepartment' }
    ];

    chartPairs.forEach(function (pair) {
      var canvas = document.getElementById(pair.canvasId);
      var img = document.getElementById(pair.imgId);
      if (canvas && img) {
        try {
          img.src = canvas.toDataURL('image/png', 1.0);
        } catch (e) {}
      }
    });

    setTimeout(function () {
      window.print();
    }, 200);
  }

  async function loadReportData(pin, isSilent) {
    if (!isSilent) {
      setButtonLoading('btnRefreshData', 'refreshSpinner', 'refreshLabel', true, 'กำลังโหลด...', 'รีเฟรชข้อมูล');
    }
    try {
      var res = await window.SurveyAPI.fetchReport(pin);
      if (!res || !res.ok) {
        if (res && res.unauthorized) {
          setSessionPin('');
          state.pin = '';
          showLoginView((res && res.error) || 'รหัส PIN ไม่ถูกต้อง');
          return false;
        }
        showToast((res && res.error) || 'ไม่สามารถโหลดข้อมูลรายงานได้', 'error');
        return false;
      }
      state.pin = pin;
      state.mode = res.mode;
      state.settings = res.settings || state.settings;
      state.allResponses = Array.isArray(res.responses) ? res.responses : [];
      setSessionPin(pin);
      showDashboardView();
      populateFilterDropdowns();
      renderAll();
      if (!isSilent) {
        showToast('อัปเดตข้อมูลล่าสุดเรียบร้อยแล้ว (' + state.allResponses.length + ' รายการ)', 'success');
      }
      return true;
    } catch (err) {
      showToast(err.message || 'เกิดข้อผิดพลาดในการโหลดรายงาน', 'error');
      return false;
    } finally {
      if (!isSilent) {
        setButtonLoading('btnRefreshData', 'refreshSpinner', 'refreshLabel', false, 'กำลังโหลด...', 'รีเฟรชข้อมูล');
      }
    }
  }

  function showLoginView(errMsg) {
    document.getElementById('loginSection').classList.remove('hidden');
    document.getElementById('dashboardSection').classList.add('hidden');
    var errBox = document.getElementById('loginError');
    if (errBox) {
      errBox.textContent = errMsg || '';
      errBox.classList.toggle('hidden', !errMsg);
    }
  }

  function showDashboardView() {
    document.getElementById('loginSection').classList.add('hidden');
    document.getElementById('dashboardSection').classList.remove('hidden');
  }

  async function handleLogin(e) {
    e.preventDefault();
    var pinInput = document.getElementById('pinInput');
    var pin = (pinInput.value || '').trim();
    var errBox = document.getElementById('loginError');

    if (!pin) {
      errBox.textContent = 'กรุณากรอกรหัส PIN ผู้ดูแลระบบ';
      errBox.classList.remove('hidden');
      pinInput.focus();
      return;
    }

    errBox.classList.add('hidden');
    setButtonLoading('btnLoginSubmit', 'loginSpinner', 'loginBtnLabel', true, 'กำลังตรวจสอบ...', 'เข้าสู่หน้ารายงานผล');

    try {
      var ok = await loadReportData(pin, true);
      if (!ok && errBox.classList.contains('hidden')) {
        errBox.textContent = 'ไม่สามารถเข้าสู่ระบบได้ กรุณาลองใหม่อีกครั้ง';
        errBox.classList.remove('hidden');
      }
    } finally {
      setButtonLoading('btnLoginSubmit', 'loginSpinner', 'loginBtnLabel', false, 'กำลังตรวจสอบ...', 'เข้าสู่หน้ารายงานผล');
    }
  }

  async function handleSaveSettings(e) {
    e.preventDefault();
    setButtonLoading('btnSaveSettings', 'saveSettingsSpinner', 'saveSettingsLabel', true, 'กำลังบันทึก...', 'บันทึกการตั้งค่าหัวรายงาน');

    try {
      var payload = {
        orgName: document.getElementById('setOrgName').value.trim(),
        eventName: document.getElementById('setEventName').value.trim(),
        eventSubtitle: document.getElementById('setEventSubtitle').value.trim(),
        eventDate: document.getElementById('setEventDate').value.trim(),
        eventLocation: document.getElementById('setEventLocation').value.trim(),
        academicYear: document.getElementById('setAcademicYear').value.trim(),
        isOpen: document.getElementById('setIsOpen').checked,
        reporterName: document.getElementById('setReporterName').value.trim(),
        reporterPosition: document.getElementById('setReporterPosition').value.trim(),
        directorName: document.getElementById('setDirectorName').value.trim(),
        directorPosition: document.getElementById('setDirectorPosition').value.trim(),
        reportDate: document.getElementById('setReportDate').value.trim()
      };

      var res = await window.SurveyAPI.saveSettings(state.pin, payload);
      if (res && res.ok) {
        state.settings = res.settings;
        applySettingsToReport();
        showToast('บันทึกการตั้งค่าหัวรายงานเรียบร้อยแล้ว', 'success');
      }
    } catch (err) {
      showToast(err.message || 'ไม่สามารถบันทึกการตั้งค่าได้', 'error');
    } finally {
      setButtonLoading('btnSaveSettings', 'saveSettingsSpinner', 'saveSettingsLabel', false, 'กำลังบันทึก...', 'บันทึกการตั้งค่าหัวรายงาน');
    }
  }

  async function handleChangePin(e) {
    e.preventDefault();
    var currentPin = document.getElementById('currentPinInput').value.trim();
    var newPin = document.getElementById('newPinInput').value.trim();
    var confirmPin = document.getElementById('confirmPinInput').value.trim();

    if (!currentPin || !newPin || !confirmPin) {
      showToast('กรุณากรอกข้อมูลเปลี่ยน PIN ให้ครบทุกช่อง', 'error');
      return;
    }
    if (newPin.length < 4) {
      showToast('รหัส PIN ใหม่ควรมีความยาวอย่างน้อย 4 ตัวอักษร', 'error');
      return;
    }
    if (newPin !== confirmPin) {
      showToast('รหัส PIN ใหม่และยืนยันรหัส PIN ไม่ตรงกัน', 'error');
      return;
    }

    setButtonLoading('btnChangePin', 'changePinSpinner', 'changePinLabel', true, 'กำลังเปลี่ยนรหัส...', 'เปลี่ยนรหัส PIN');
    try {
      var res = await window.SurveyAPI.changePin(currentPin, newPin);
      if (res && res.ok) {
        state.pin = newPin;
        setSessionPin(newPin);
        document.getElementById('changePinForm').reset();
        showToast(res.message || 'เปลี่ยนรหัส PIN เรียบร้อยแล้ว', 'success');
      } else {
        showToast((res && res.error) || 'ไม่สามารถเปลี่ยนรหัส PIN ได้', 'error');
      }
    } catch (err) {
      showToast(err.message || 'ไม่สามารถเปลี่ยนรหัส PIN ได้', 'error');
    } finally {
      setButtonLoading('btnChangePin', 'changePinSpinner', 'changePinLabel', false, 'กำลังเปลี่ยนรหัส...', 'เปลี่ยนรหัส PIN');
    }
  }

  function bindEvents() {
    document.getElementById('loginForm').addEventListener('submit', handleLogin);
    document.getElementById('btnLogout').addEventListener('click', function () {
      setSessionPin('');
      state.pin = '';
      document.getElementById('pinInput').value = '';
      showLoginView('');
    });
    document.getElementById('btnRefreshData').addEventListener('click', function () {
      loadReportData(state.pin, false);
    });
    document.getElementById('btnPrintReport').addEventListener('click', prepareAndPrintReport);
    document.getElementById('btnExportCsv').addEventListener('click', function () {
      var dateTag = new Date().toISOString().slice(0, 10);
      window.SurveyAPI.exportResponsesCsv(state.filteredResponses, 'รายงานแบบประเมินกิจกรรมปีใหม่_' + dateTag + '.csv');
      showToast('ส่งออกไฟล์ CSV สำหรับ Excel เรียบร้อยแล้ว', 'success');
    });

    document.getElementById('filterRole').addEventListener('change', renderAll);
    document.getElementById('filterDepartment').addEventListener('change', renderAll);
    document.getElementById('btnClearFilters').addEventListener('click', function () {
      document.getElementById('filterRole').value = '';
      document.getElementById('filterDepartment').value = '';
      document.getElementById('searchCommentInput').value = '';
      renderAll();
    });
    document.getElementById('searchCommentInput').addEventListener('input', function () {
      var stats = window.SurveyStats.analyze(state.filteredResponses);
      renderComments(stats);
    });

    document.getElementById('tabBtn_overview').addEventListener('click', function () { switchTab('overview'); });
    document.getElementById('tabBtn_settings').addEventListener('click', function () { switchTab('settings'); });
    document.getElementById('settingsForm').addEventListener('submit', handleSaveSettings);
    document.getElementById('changePinForm').addEventListener('submit', handleChangePin);

    // Toggle password visibility
    var togglePin = document.getElementById('btnTogglePin');
    if (togglePin) {
      togglePin.addEventListener('click', function () {
        var inp = document.getElementById('pinInput');
        inp.type = inp.type === 'password' ? 'text' : 'password';
      });
    }
  }

  async function init() {
    updateModeIndicator();
    bindEvents();

    var savedPin = getSessionPin();
    if (savedPin) {
      await loadReportData(savedPin, true);
    } else {
      showLoginView('');
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
