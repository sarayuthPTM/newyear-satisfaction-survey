/**
 * ลอจิกหน้าแดชบอร์ดสรุปผลภาพรวมสำหรับครูและบุคลากร (dashboard.html)
 * แสดงเฉพาะสถิติและกราฟรวม ไม่เปิดเผยข้อมูลหรือข้อเสนอแนะรายบุคคล
 */
(function () {
  var charts = {};

  function destroyChart(key) {
    if (charts[key]) {
      charts[key].destroy();
      charts[key] = null;
    }
  }

  function setLoading(isLoading) {
    var btn = document.getElementById('btnRefreshPublic');
    var sp = document.getElementById('pubRefreshSpinner');
    var icon = document.getElementById('pubRefreshIcon');
    var lbl = document.getElementById('pubRefreshLabel');
    if (btn) btn.disabled = isLoading;
    if (sp) sp.classList.toggle('hidden', !isLoading);
    if (icon) icon.classList.toggle('hidden', isLoading);
    if (lbl) lbl.textContent = isLoading ? 'กำลังอัปเดต...' : 'อัปเดตข้อมูลล่าสุด';
  }

  function renderHeader(settings, updatedAt) {
    if (!settings) return;
    document.getElementById('pubOrgName').textContent = settings.orgName || window.APP_CONFIG.DEFAULTS.orgName;
    document.getElementById('pubEventName').textContent = settings.eventName || window.APP_CONFIG.DEFAULTS.eventName;
    var parts = [];
    if (settings.eventDate) parts.push('วันที่: ' + settings.eventDate);
    if (settings.eventLocation) parts.push('สถานที่: ' + settings.eventLocation);
    document.getElementById('pubEventMeta').textContent = parts.join('  •  ');
    if (updatedAt) {
      document.getElementById('pubUpdatedAt').textContent = 'อัปเดตเมื่อ ' + window.formatThaiDateTime(updatedAt);
    }
  }

  function renderCharts(stats) {
    if (typeof window.Chart !== 'function') return;
    Chart.defaults.font.family = 'Sarabun, Prompt, sans-serif';
    Chart.defaults.color = '#334155';

    // 1) ค่าเฉลี่ยรายด้าน
    destroyChart('cat');
    var catCtx = document.getElementById('pubChartCategory');
    if (catCtx) {
      charts.cat = new Chart(catCtx, {
        type: 'bar',
        data: {
          labels: stats.categoryStats.map(function (c) { return c.shortTitle; }),
          datasets: [{
            label: 'ค่าเฉลี่ย (เต็ม 5.00)',
            data: stats.categoryStats.map(function (c) { return Number(c.mean.toFixed(2)); }),
            backgroundColor: ['#1e3a8a', '#2563eb', '#d97706', '#059669'],
            borderRadius: 10,
            maxBarThickness: 64
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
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
                  return 'x̄ = ' + c.mean.toFixed(2) + ' (ร้อยละ ' + c.percent.toFixed(1) + ' • ' + c.level + ')';
                }
              }
            }
          }
        }
      });
    }

    // 2) สัดส่วนระดับคะแนน
    destroyChart('dist');
    var distCtx = document.getElementById('pubChartDistribution');
    if (distCtx) {
      var d = stats.scoreDistribution;
      charts.dist = new Chart(distCtx, {
        type: 'doughnut',
        data: {
          labels: ['มากที่สุด (5)', 'มาก (4)', 'ปานกลาง (3)', 'น้อย (2)', 'น้อยที่สุด (1)'],
          datasets: [{
            data: [d[5] || 0, d[4] || 0, d[3] || 0, d[2] || 0, d[1] || 0],
            backgroundColor: ['#1e3a8a', '#10b981', '#f59e0b', '#f97316', '#ef4444'],
            borderWidth: 2,
            borderColor: '#ffffff'
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '58%',
          plugins: {
            legend: { position: 'bottom', labels: { boxWidth: 12, padding: 10, font: { size: 12 } } }
          }
        }
      });
    }

    // 3) จำแนกตามสถานะ
    destroyChart('role');
    var roleCtx = document.getElementById('pubChartRole');
    if (roleCtx) {
      var roleEntries = (stats.demographics.role || []).filter(function (x) { return x.count > 0; })
        .sort(function (a, b) { return b.count - a.count; });
      charts.role = new Chart(roleCtx, {
        type: 'bar',
        data: {
          labels: roleEntries.map(function (x) { return x.label; }),
          datasets: [{
            label: 'จำนวน (คน)',
            data: roleEntries.map(function (x) { return x.count; }),
            backgroundColor: '#1e3a8a',
            borderRadius: 8,
            maxBarThickness: 30
          }]
        },
        options: {
          indexAxis: 'y',
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            x: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: '#e2e8f0' } },
            y: { grid: { display: false } }
          },
          plugins: { legend: { display: false } }
        }
      });
    }

    // 4) จำแนกตามฝ่าย / กลุ่มสาระฯ
    destroyChart('dept');
    var deptCtx = document.getElementById('pubChartDepartment');
    if (deptCtx) {
      var deptEntries = (stats.demographics.department || []).filter(function (x) { return x.count > 0; })
        .sort(function (a, b) { return b.count - a.count; });
      charts.dept = new Chart(deptCtx, {
        type: 'bar',
        data: {
          labels: deptEntries.map(function (x) {
            return x.label.replace('กลุ่มสาระฯ ', '').replace('งานสนับสนุน / สำนักงาน / งานบุคคล / อื่นๆ', 'สนับสนุน/สำนักงาน');
          }),
          datasets: [{
            label: 'จำนวน (คน)',
            data: deptEntries.map(function (x) { return x.count; }),
            backgroundColor: '#d97706',
            borderRadius: 8,
            maxBarThickness: 34
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: '#e2e8f0' } },
            x: { grid: { display: false }, ticks: { maxRotation: 35, minRotation: 0, font: { size: 11 } } }
          },
          plugins: { legend: { display: false } }
        }
      });
    }
  }

  function renderTable(stats) {
    var tbody = document.getElementById('pubStatsTableBody');
    if (!tbody) return;
    var html = '';
    var no = 1;

    stats.categoryStats.forEach(function (cat) {
      html +=
        '<tr class="bg-blue-50/90">' +
          '<td colspan="2" class="px-3 py-2 font-semibold text-blue-950">' + window.escapeHtml(cat.title) + '</td>' +
          '<td class="px-2 py-2 text-center font-bold text-blue-950 tabular-nums">' + (cat.n > 0 ? cat.mean.toFixed(2) : '-') + '</td>' +
          '<td class="px-2 py-2 text-center font-semibold text-blue-950 tabular-nums">' + (cat.n > 0 ? cat.sd.toFixed(2) : '-') + '</td>' +
          '<td class="px-2 py-2 text-center font-semibold text-blue-950 tabular-nums">' + (cat.n > 0 ? cat.percent.toFixed(1) + '%' : '-') + '</td>' +
          '<td class="px-2 py-2 text-center"><span class="inline-block px-2 py-0.5 rounded-full text-xs font-semibold ' + cat.badgeClass + '">' + window.escapeHtml(cat.level) + '</span></td>' +
        '</tr>';

      cat.items.forEach(function (item) {
        html +=
          '<tr class="hover:bg-slate-50/80">' +
            '<td class="px-2 py-2 text-center text-slate-500 tabular-nums">' + no + '</td>' +
            '<td class="px-3 py-2 text-slate-800">' + window.escapeHtml(item.text) + '</td>' +
            '<td class="px-2 py-2 text-center font-semibold text-slate-900 tabular-nums">' + (item.n > 0 ? item.mean.toFixed(2) : '-') + '</td>' +
            '<td class="px-2 py-2 text-center text-slate-600 tabular-nums">' + (item.n > 0 ? item.sd.toFixed(2) : '-') + '</td>' +
            '<td class="px-2 py-2 text-center text-slate-700 tabular-nums">' + (item.n > 0 ? item.percent.toFixed(1) + '%' : '-') + '</td>' +
            '<td class="px-2 py-2 text-center"><span class="inline-block px-2 py-0.5 rounded-full text-xs font-medium ' + item.badgeClass + '">' + window.escapeHtml(item.level) + '</span></td>' +
          '</tr>';
        no++;
      });
    });

    html +=
      '<tr class="bg-amber-50 border-t-2 border-amber-300">' +
        '<td colspan="2" class="px-3 py-2.5 font-bold text-amber-950">สรุปภาพรวมความพึงพอใจเฉลี่ยทั้งฉบับ (15 ข้อ)</td>' +
        '<td class="px-2 py-2.5 text-center font-bold text-amber-950 tabular-nums">' + stats.overallMean.toFixed(2) + '</td>' +
        '<td class="px-2 py-2.5 text-center font-bold text-amber-950 tabular-nums">' + stats.overallSD.toFixed(2) + '</td>' +
        '<td class="px-2 py-2.5 text-center font-bold text-amber-950 tabular-nums">' + stats.overallPercent.toFixed(1) + '%</td>' +
        '<td class="px-2 py-2.5 text-center"><span class="inline-block px-2.5 py-0.5 rounded-full text-xs font-bold ' + stats.overallBadgeClass + '">' + window.escapeHtml(stats.overallLevel) + '</span></td>' +
      '</tr>';

    tbody.innerHTML = html;
  }

  function renderDashboard(stats) {
    document.getElementById('pubLoadingBox').classList.add('hidden');
    if (!stats || stats.totalRespondents === 0) {
      document.getElementById('pubEmptyBox').classList.remove('hidden');
      document.getElementById('pubContent').classList.add('hidden');
      return;
    }

    document.getElementById('pubEmptyBox').classList.add('hidden');
    document.getElementById('pubContent').classList.remove('hidden');

    document.getElementById('pubKpiTotal').textContent = stats.totalRespondents.toLocaleString('th-TH');
    document.getElementById('pubKpiMean').textContent = stats.overallMean.toFixed(2);
    document.getElementById('pubKpiSD').textContent = 'S.D. ' + stats.overallSD.toFixed(2);
    document.getElementById('pubKpiPercent').textContent = stats.overallPercent.toFixed(1) + '%';
    document.getElementById('pubKpiHighPct').textContent = stats.highSatisfactionPercent.toFixed(1) + '%';

    var lvl = document.getElementById('pubKpiLevel');
    lvl.textContent = stats.overallLevel;
    lvl.className = 'inline-block text-xs font-semibold px-2.5 py-0.5 rounded-full ' + stats.overallBadgeClass;

    var topEl = document.getElementById('pubTopItem');
    var botEl = document.getElementById('pubBottomItem');
    if (topEl && stats.topItem) {
      topEl.innerHTML =
        '<div class="font-medium text-slate-900">' + window.escapeHtml(stats.topItem.text) + '</div>' +
        '<div class="mt-1 text-xs text-emerald-700 font-semibold tabular-nums">x̄ = ' + stats.topItem.mean.toFixed(2) + ' (ร้อยละ ' + stats.topItem.percent.toFixed(1) + ' • ' + window.escapeHtml(stats.topItem.level) + ')</div>';
    }
    if (botEl && stats.bottomItem) {
      botEl.innerHTML =
        '<div class="font-medium text-slate-900">' + window.escapeHtml(stats.bottomItem.text) + '</div>' +
        '<div class="mt-1 text-xs text-amber-800 font-semibold tabular-nums">x̄ = ' + stats.bottomItem.mean.toFixed(2) + ' (ร้อยละ ' + stats.bottomItem.percent.toFixed(1) + ' • ' + window.escapeHtml(stats.bottomItem.level) + ')</div>';
    }

    renderCharts(stats);
    renderTable(stats);
  }

  async function loadStats() {
    setLoading(true);
    var errBox = document.getElementById('pubErrorAlert');
    errBox.classList.add('hidden');
    try {
      var res = await window.SurveyAPI.fetchPublicStats();
      renderHeader(res.settings, res.updatedAt || new Date().toISOString());
      renderDashboard(res.stats);
    } catch (err) {
      document.getElementById('pubLoadingBox').classList.add('hidden');
      errBox.textContent = err.message || 'ไม่สามารถโหลดข้อมูลแดชบอร์ดได้ กรุณาลองใหม่อีกครั้ง';
      errBox.classList.remove('hidden');
    } finally {
      setLoading(false);
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    renderHeader(window.APP_CONFIG.DEFAULTS, null);
    document.getElementById('btnRefreshPublic').addEventListener('click', loadStats);
    loadStats();
  });
})();
