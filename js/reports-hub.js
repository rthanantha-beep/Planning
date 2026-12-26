// ==========================================================================
// 📦 Module: js/reports-hub.js
// 📊 ศูนย์รวมรายงานและส่งออกข้อมูลทั้งหมดของระบบ (เฉพาะ Admin / งานแผนงาน)
// ==========================================================================

window._reportsHubState = {
  activeTab: 'tab-rep-exports',
  financialLoadedYear: null,
  qaLoadedYear: null
};

function getReportsHubYear_() {
  const sel = document.getElementById('rep-year-filter');
  let yr = sel ? String(sel.value || '').trim() : '';
  if (!yr || yr.toLowerCase() === 'all') {
    yr = (typeof getDefaultYear === 'function') ? getDefaultYear() : '70';
  }
  return yr.replace(/^25/, '');
}

function ensureReportsHubYearDropdown_() {
  const sel = document.getElementById('rep-year-filter');
  if (!sel || sel.options.length > 0) return;
  const defYr = (typeof getDefaultYear === 'function') ? getDefaultYear() : '70';
  const baseYr = parseInt('25' + defYr, 10) || 2570;
  let opts = '';
  for (let y = baseYr + 1; y >= baseYr - 3; y--) {
    const sy = String(y).substring(2);
    opts += `<option value="${sy}" ${sy === defYr ? 'selected' : ''}>ปีงบประมาณ 25${sy}</option>`;
  }
  sel.innerHTML = opts;
  sel.value = defYr;
}

function ensureXlsxStyleLib_(callback) {
  if (window.isXlsxStyleLoaded === true) {
    callback();
    return;
  }
  const script = document.createElement('script');
  script.src = 'https://cdn.jsdelivr.net/npm/xlsx-js-style@1.2.0/dist/xlsx.bundle.js';
  script.onload = () => { window.isXlsxStyleLoaded = true; callback(); };
  script.onerror = () => {
    Swal.fire('ผิดพลาด', 'ไม่สามารถโหลดไลบรารีสร้างไฟล์ Excel ได้ กรุณาลองใหม่อีกครั้ง', 'error');
  };
  document.head.appendChild(script);
}

function initReportsHubPage(defaultTab) {
  if (typeof window.isCurrentUserAdmin === 'function' && !window.isCurrentUserAdmin()) {
    if (typeof showAppSwal === 'function') {
      showAppSwal('เมนูรายงานและส่งออกข้อมูลสำหรับผู้ดูแลระบบ (Admin/งานแผนงาน) เท่านั้นครับ', 'warning');
    }
    return;
  }
  ensureReportsHubYearDropdown_();
  switchReportsTab(defaultTab || window._reportsHubState.activeTab || 'tab-rep-exports');
}

function switchReportsTab(tabId) {
  window._reportsHubState.activeTab = tabId;

  document.querySelectorAll('.rep-tab-panel').forEach(p => { p.style.display = 'none'; });
  const target = document.getElementById(tabId);
  if (target) target.style.display = 'block';

  const tabMeta = [
    { tab: 'tab-rep-exports',   btn: 'btn-rep-exports',   color: '#8e44ad' },
    { tab: 'tab-rep-financial', btn: 'btn-rep-financial', color: '#16a085' },
    { tab: 'tab-rep-qa',        btn: 'btn-rep-qa',        color: '#2980b9' }
  ];

  tabMeta.forEach(m => {
    const btn = document.getElementById(m.btn);
    if (!btn) return;
    if (m.tab === tabId) {
      btn.style.background = m.color;
      btn.style.color = '#fff';
      btn.style.border = 'none';
    } else {
      btn.style.background = '#f4f6f8';
      btn.style.color = '#566573';
      btn.style.border = '1px solid #dce1e7';
      btn.style.borderBottom = 'none';
    }
  });

  if (tabId === 'tab-rep-financial') {
    const yr = getReportsHubYear_();
    if (window._reportsHubState.financialLoadedYear !== yr && typeof loadFinancialProgressData === 'function') {
      loadFinancialProgressData(yr);
    }
  } else if (tabId === 'tab-rep-qa') {
    loadReportsHubQA(false);
  }
}

function onReportsHubYearChange() {
  const activeTab = window._reportsHubState.activeTab;
  window._reportsHubState.qaLoadedYear = null;
  window._reportsHubState.financialLoadedYear = null;
  if (activeTab === 'tab-rep-financial' && typeof loadFinancialProgressData === 'function') {
    loadFinancialProgressData(getReportsHubYear_());
  } else if (activeTab === 'tab-rep-qa') {
    loadReportsHubQA(true);
  }
}

// --------------------------------------------------------------------------
// หมวด 1: แผนงาน & โครงการ
// --------------------------------------------------------------------------
function repHubExportAllProjectsExcel() {
  const yr = getReportsHubYear_();

  Swal.fire({
    title: 'กำลังดึงข้อมูลโครงการทั้งหมด...',
    text: `ปีงบประมาณ 25${yr} กรุณารอสักครู่`,
    allowOutsideClick: false,
    didOpen: () => Swal.showLoading(),
    customClass: { container: 'kanit-font' }
  });

  google.script.run
    .withSuccessHandler(function(projects) {
      const list = Array.isArray(projects) ? projects : [];
      if (list.length === 0) {
        Swal.fire('ไม่มีข้อมูล', `ไม่พบข้อมูลโครงการในปีงบประมาณ 25${yr} ครับ`, 'warning');
        return;
      }
      const normalized = list.map(p => {
        const st = String(p.status || '');
        const isApproved = st.startsWith('อนุมัติ');
        let execSt = String(p.execStatus || '').trim();
        let repSt = String(p.reportStatus || '').trim();
        if (!execSt || execSt === '-') {
          execSt = !isApproved ? 'รออนุมัติหลักการ' : (p.hasDisbursement ? 'กำลังดำเนินการ' : 'รอดำเนินการ');
        }
        if (!isApproved) repSt = '-';
        else if (!repSt || repSt === '-') repSt = 'ยังไม่รายงาน';

        let srcStr = p.source;
        if (!srcStr || srcStr === '-') {
          srcStr = (p.fundingDetails && p.fundingDetails.length > 0)
            ? p.fundingDetails.map(f => f.source).filter(Boolean).join(', ')
            : 'ไม่ระบุ';
        }
        return { ...p, source: srcStr, execStatus: execSt, reportStatus: repSt };
      });

      if (typeof exportAllProjectsExcel === 'function') {
        exportAllProjectsExcel(normalized, yr);
      } else {
        Swal.fire('ผิดพลาด', 'ไม่พบฟังก์ชัน exportAllProjectsExcel', 'error');
      }
    })
    .withFailureHandler(function(err) {
      Swal.fire('เกิดข้อผิดพลาด', err.message || 'ไม่สามารถดึงข้อมูลโครงการได้', 'error');
    })
    .getAllProjectsData(yr);
}

function repHubOpenExecutiveSummary() {
  const yr = getReportsHubYear_();
  if (typeof openExecutiveSummaryReport === 'function') {
    openExecutiveSummaryReport(yr);
  }
}

function repHubOpenSixMonthReport() {
  const yr = getReportsHubYear_();
  if (typeof openSixMonthReportModal === 'function') {
    openSixMonthReportModal('6M', yr);
  }
}

function repHubOpenPlanRevisionMemo() {
  const yr = getReportsHubYear_();
  if (typeof openPlanRevisionMemoModal === 'function') {
    openPlanRevisionMemoModal(yr);
  }
}

function repHubExportScreeningData() {
  const yr = getReportsHubYear_();
  if (typeof exportScreeningData === 'function') {
    exportScreeningData(yr);
  }
}

// --------------------------------------------------------------------------
// หมวด 2: การเงิน & การเบิกจ่าย
// --------------------------------------------------------------------------
function repHubExportFinancialProgressExcel() {
  const yr = getReportsHubYear_();
  if (typeof exportFinancialProgressExcel === 'function') {
    exportFinancialProgressExcel(yr);
  }
}

function repHubExportAllDisbursementsExcel() {
  const yr = getReportsHubYear_();

  Swal.fire({
    title: 'กำลังดึงทะเบียนประวัติการเบิกจ่าย (ผง.2)...',
    text: `ปีงบประมาณ 25${yr} กรุณารอสักครู่`,
    allowOutsideClick: false,
    didOpen: () => Swal.showLoading(),
    customClass: { container: 'kanit-font' }
  });

  google.script.run
    .withSuccessHandler(function(data) {
      const list = Array.isArray(data) ? data : [];
      if (list.length === 0) {
        Swal.fire('ไม่มีข้อมูล', `ไม่พบประวัติการเบิกจ่าย (ผง.2) ในปีงบประมาณ 25${yr} ครับ`, 'info');
        return;
      }

      ensureXlsxStyleLib_(() => {
        try {
          const wb = XLSX.utils.book_new();
          const fontName = 'TH Sarabun New';
          const borderThin = {
            top: { style: 'thin', color: { rgb: '000000' } },
            bottom: { style: 'thin', color: { rgb: '000000' } },
            left: { style: 'thin', color: { rgb: '000000' } },
            right: { style: 'thin', color: { rgb: '000000' } }
          };
          const sTitle = { font: { name: fontName, sz: 18, bold: true }, alignment: { horizontal: 'center', vertical: 'center' } };
          const sSub = { font: { name: fontName, sz: 13 }, alignment: { horizontal: 'left', vertical: 'center' } };
          const sHead = { font: { name: fontName, sz: 14, bold: true, color: { rgb: 'FFFFFF' } }, fill: { fgColor: { rgb: 'D35400' } }, alignment: { horizontal: 'center', vertical: 'center', wrapText: true }, border: borderThin };
          const sLeft = { font: { name: fontName, sz: 13 }, alignment: { horizontal: 'left', vertical: 'top', wrapText: true }, border: borderThin };
          const sCenter = { font: { name: fontName, sz: 13 }, alignment: { horizontal: 'center', vertical: 'top', wrapText: true }, border: borderThin };
          const sMoney = { font: { name: fontName, sz: 13 }, alignment: { horizontal: 'right', vertical: 'top' }, numFmt: '#,##0.00', border: borderThin };
          const sSum = { font: { name: fontName, sz: 14, bold: true }, fill: { fgColor: { rgb: 'FDEBD0' } }, alignment: { horizontal: 'center', vertical: 'center' }, border: borderThin };
          const sSumMoney = { font: { name: fontName, sz: 14, bold: true }, fill: { fgColor: { rgb: 'FDEBD0' } }, alignment: { horizontal: 'right', vertical: 'center' }, numFmt: '#,##0.00', border: borderThin };

          const headers = [
            'ลำดับ', 'รหัสคำขอ (ผง.2)', 'วันที่ยื่นคำขอ', 'รหัสโครงการ', 'ชื่อโครงการ',
            'ผู้ขอเบิก', 'แหล่งงบประมาณ', 'งบจัดสรร (บาท)', 'เบิกก่อนหน้า (บาท)',
            'ขอเบิกครั้งนี้ (บาท)', 'คงเหลือ (บาท)', 'รายการพัสดุ/ค่าใช้จ่าย',
            'คณะกรรมการตรวจรับ', 'สถานะ ผง.2', 'สถานะพัสดุ', 'สถานะกระทบยอด'
          ];

          const rows = [];
          rows.push([{ v: `ทะเบียนประวัติการเบิกจ่ายทั้งหมด (ผง.2) ประจำปีงบประมาณ 25${yr}`, s: sTitle }, ...Array(headers.length - 1).fill('')]);
          rows.push([{ v: `ข้อมูล ณ วันที่ ${new Date().toLocaleDateString('th-TH')} (จำนวน ${list.length} รายการ)`, s: sSub }, ...Array(headers.length - 1).fill('')]);
          rows.push(Array(headers.length).fill(''));
          rows.push(headers.map(h => ({ v: h, s: sHead })));

          let sumRequested = 0;
          list.forEach((item, idx) => {
            const reqAmt = Number(item.total) || 0;
            sumRequested += reqAmt;

            const itemTexts = (Array.isArray(item.items) ? item.items : []).map(it => {
              if (it.name === '#SYS_VAT#') return `VAT (${Number(it.price || 0).toLocaleString()} บ.)`;
              if (it.name === '#SYS_SHIPPING#') return `ค่าจัดส่ง (${Number(it.price || 0).toLocaleString()} บ.)`;
              return `${it.name} (${it.qty} ${it.unit || ''})`.trim();
            }).join('\n') || '-';

            const comms = [
              item.comm1 && item.comm1 !== '-' ? `1.${item.comm1}` : '',
              item.comm2 && item.comm2 !== '-' ? `2.${item.comm2}` : '',
              item.comm3 && item.comm3 !== '-' ? `3.${item.comm3}` : ''
            ].filter(Boolean).join('\n') || '-';

            rows.push([
              { v: idx + 1, t: 'n', s: sCenter },
              { v: item.reqId || '-', s: sCenter },
              { v: item.timestamp || '-', s: sCenter },
              { v: item.projectId || '-', s: sCenter },
              { v: item.projectName || '-', s: sLeft },
              { v: item.requester || '-', s: sLeft },
              { v: item.source || '-', s: sLeft },
              { v: Number(item.allocated) || 0, t: 'n', s: sMoney },
              { v: Number(item.usedBefore) || 0, t: 'n', s: sMoney },
              { v: reqAmt, t: 'n', s: sMoney },
              { v: Number(item.remaining) || 0, t: 'n', s: sMoney },
              { v: itemTexts, s: sLeft },
              { v: comms, s: sLeft },
              { v: item.status || '-', s: sCenter },
              { v: item.supplyStatus || '-', s: sCenter },
              { v: item.reconStatus || '-', s: sCenter }
            ]);
          });

          const totalRowIdx = rows.length;
          rows.push([
            { v: `รวมยอดขอเบิกทั้งหมด (${list.length} รายการ)`, s: sSum },
            ...Array(8).fill({ v: '', s: sSum }),
            { v: sumRequested, t: 'n', s: sSumMoney },
            ...Array(6).fill({ v: '', s: sSum })
          ]);

          const ws = XLSX.utils.aoa_to_sheet(rows);
          ws['!merges'] = [
            { s: { r: 0, c: 0 }, e: { r: 0, c: headers.length - 1 } },
            { s: { r: 1, c: 0 }, e: { r: 1, c: headers.length - 1 } },
            { s: { r: totalRowIdx, c: 0 }, e: { r: totalRowIdx, c: 8 } }
          ];
          ws['!cols'] = [
            { wch: 7 }, { wch: 15 }, { wch: 18 }, { wch: 14 }, { wch: 32 },
            { wch: 20 }, { wch: 20 }, { wch: 14 }, { wch: 14 },
            { wch: 15 }, { wch: 14 }, { wch: 36 },
            { wch: 24 }, { wch: 22 }, { wch: 18 }, { wch: 18 }
          ];
          XLSX.utils.book_append_sheet(wb, ws, 'ทะเบียนเบิกจ่าย_ผง2');
          XLSX.writeFile(wb, `ทะเบียนประวัติการเบิกจ่าย_ผง2_ปี25${yr}_${Date.now()}.xlsx`);
          Swal.close();
        } catch (err) {
          Swal.fire('เกิดข้อผิดพลาด', err.message, 'error');
        }
      });
    })
    .withFailureHandler(function(err) {
      Swal.fire('เกิดข้อผิดพลาด', err.message || 'ไม่สามารถดึงทะเบียนเบิกจ่ายได้', 'error');
    })
    .getAllDisbursementHistoryAdmin(yr);
}

function repHubExportAuditLogExcel() {
  const yr = getReportsHubYear_();

  Swal.fire({
    title: 'กำลังดึงประวัติกรณีพิเศษ (Audit Log)...',
    text: `ปีงบประมาณ 25${yr} กรุณารอสักครู่`,
    allowOutsideClick: false,
    didOpen: () => Swal.showLoading(),
    customClass: { container: 'kanit-font' }
  });

  google.script.run
    .withSuccessHandler(function(logs) {
      const list = Array.isArray(logs) ? logs : [];
      if (list.length === 0) {
        Swal.fire('ไม่มีข้อมูล', `ไม่มีประวัติกรณีพิเศษทางบัญชีในปีงบประมาณ 25${yr} ครับ`, 'info');
        return;
      }

      const stripHtml = (str) => String(str || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

      ensureXlsxStyleLib_(() => {
        try {
          const wb = XLSX.utils.book_new();
          const fontName = 'TH Sarabun New';
          const borderThin = {
            top: { style: 'thin', color: { rgb: '000000' } },
            bottom: { style: 'thin', color: { rgb: '000000' } },
            left: { style: 'thin', color: { rgb: '000000' } },
            right: { style: 'thin', color: { rgb: '000000' } }
          };
          const sTitle = { font: { name: fontName, sz: 18, bold: true }, alignment: { horizontal: 'center', vertical: 'center' } };
          const sSub = { font: { name: fontName, sz: 13 }, alignment: { horizontal: 'left', vertical: 'center' } };
          const sHead = { font: { name: fontName, sz: 14, bold: true, color: { rgb: 'FFFFFF' } }, fill: { fgColor: { rgb: 'C0392B' } }, alignment: { horizontal: 'center', vertical: 'center', wrapText: true }, border: borderThin };
          const sLeft = { font: { name: fontName, sz: 13 }, alignment: { horizontal: 'left', vertical: 'top', wrapText: true }, border: borderThin };
          const sCenter = { font: { name: fontName, sz: 13 }, alignment: { horizontal: 'center', vertical: 'top', wrapText: true }, border: borderThin };
          const sMoney = { font: { name: fontName, sz: 13 }, alignment: { horizontal: 'right', vertical: 'top' }, numFmt: '#,##0.00', border: borderThin };

          const headers = ['ลำดับ', 'วันที่ดำเนินการ', 'ประเภทรายการ', 'รายละเอียด / สาเหตุ', 'ยอดเงิน (บาท)', 'ผู้ทำรายการ'];
          const rows = [];
          rows.push([{ v: `รายงานประวัติกรณีพิเศษทางบัญชี (Audit Log) ปีงบประมาณ 25${yr}`, s: sTitle }, ...Array(headers.length - 1).fill('')]);
          rows.push([{ v: `ข้อมูล ณ วันที่ ${new Date().toLocaleDateString('th-TH')} (จำนวน ${list.length} รายการ)`, s: sSub }, ...Array(headers.length - 1).fill('')]);
          rows.push(Array(headers.length).fill(''));
          rows.push(headers.map(h => ({ v: h, s: sHead })));

          list.forEach((L, idx) => {
            rows.push([
              { v: idx + 1, t: 'n', s: sCenter },
              { v: L.date || '-', s: sCenter },
              { v: stripHtml(L.typeHtml || L.type || '-'), s: sCenter },
              { v: stripHtml(L.desc || '-'), s: sLeft },
              { v: Number(L.amount) || 0, t: 'n', s: sMoney },
              { v: L.user || '-', s: sCenter }
            ]);
          });

          const ws = XLSX.utils.aoa_to_sheet(rows);
          ws['!merges'] = [
            { s: { r: 0, c: 0 }, e: { r: 0, c: headers.length - 1 } },
            { s: { r: 1, c: 0 }, e: { r: 1, c: headers.length - 1 } }
          ];
          ws['!cols'] = [{ wch: 8 }, { wch: 20 }, { wch: 26 }, { wch: 52 }, { wch: 16 }, { wch: 22 }];
          XLSX.utils.book_append_sheet(wb, ws, 'Audit_Log');
          XLSX.writeFile(wb, `AuditLog_บัญชี_ปี25${yr}_${Date.now()}.xlsx`);
          Swal.close();
        } catch (err) {
          Swal.fire('เกิดข้อผิดพลาด', err.message, 'error');
        }
      });
    })
    .withFailureHandler(function(err) {
      Swal.fire('เกิดข้อผิดพลาด', err.message || 'ไม่สามารถดึง Audit Log ได้', 'error');
    })
    .getReconciliationAuditLog(yr);
}

// --------------------------------------------------------------------------
// หมวด 3: งานประกันคุณภาพ (QA) & AI Mapping
// --------------------------------------------------------------------------
function loadReportsHubQA(forceRefresh = false) {
  const yr = getReportsHubYear_();
  const container = document.getElementById('rep-qa-summary-container');
  if (!container) return;

  if (!forceRefresh && window._reportsHubState.qaLoadedYear === yr && typeof qaGlobalProjects !== 'undefined' && qaGlobalProjects.length > 0) {
    if (typeof renderQASummaryReport === 'function') {
      renderQASummaryReport({ qa: qaGlobalStandards, projects: qaGlobalProjects }, 'rep-qa-summary-container');
    }
    return;
  }

  container.innerHTML = `<div style="text-align:center; padding:45px; color:#7f8c8d;">
    <i class="fas fa-spinner fa-spin fa-2x" style="color:#2980b9;"></i>
    <p style="margin-top:10px;">กำลังดึงข้อมูลสารสนเทศ QA ปีงบประมาณ 25${yr}...</p>
  </div>`;

  google.script.run
    .withSuccessHandler(function(res) {
      if (!res || !res.success) {
        container.innerHTML = `<div style="text-align:center; padding:30px; color:#c0392b;">โหลดข้อมูล QA ไม่สำเร็จ: ${(res && res.message) || 'ไม่ทราบสาเหตุ'}</div>`;
        return;
      }
      qaGlobalProjects = res.projects || [];
      qaGlobalStandards = res.qa || [];
      window._reportsHubState.qaLoadedYear = yr;
      if (typeof renderQASummaryReport === 'function') {
        renderQASummaryReport({ qa: qaGlobalStandards, projects: qaGlobalProjects }, 'rep-qa-summary-container');
      }
    })
    .withFailureHandler(function(err) {
      container.innerHTML = `<div style="text-align:center; padding:30px; color:#c0392b;">เกิดข้อผิดพลาด: ${err.message}</div>`;
    })
    .fetchQADashboardData(yr);
}

function repHubExportQAMatrix(mode = 'excel') {
  const yr = getReportsHubYear_();
  if (window._reportsHubState.qaLoadedYear === yr && typeof qaGlobalProjects !== 'undefined' && qaGlobalProjects.length > 0) {
    if (typeof exportQASummaryReport === 'function') {
      exportQASummaryReport(mode, yr);
    }
    return;
  }

  Swal.fire({
    title: 'กำลังดึงข้อมูลมาตรฐาน QA...',
    text: `ปีงบประมาณ 25${yr} กรุณารอสักครู่`,
    allowOutsideClick: false,
    didOpen: () => Swal.showLoading(),
    customClass: { container: 'kanit-font' }
  });

  google.script.run
    .withSuccessHandler(function(res) {
      Swal.close();
      if (!res || !res.success || !(res.projects || []).length) {
        Swal.fire('ไม่มีข้อมูล', `ไม่พบข้อมูลโครงการสำหรับรายงาน QA ในปีงบประมาณ 25${yr} ครับ`, 'info');
        return;
      }
      qaGlobalProjects = res.projects || [];
      qaGlobalStandards = res.qa || [];
      window._reportsHubState.qaLoadedYear = yr;
      if (typeof renderQASummaryReport === 'function') {
        renderQASummaryReport({ qa: qaGlobalStandards, projects: qaGlobalProjects }, 'rep-qa-summary-container');
      }
      if (typeof exportQASummaryReport === 'function') {
        exportQASummaryReport(mode, yr);
      }
    })
    .withFailureHandler(function(err) {
      Swal.fire('เกิดข้อผิดพลาด', err.message || 'ไม่สามารถดึงข้อมูล QA ได้', 'error');
    })
    .fetchQADashboardData(yr);
}

function repHubExportAIMappingExcel() {
  const yr = getReportsHubYear_();
  if (typeof exportAIMappingExcel === 'function') {
    exportAIMappingExcel(yr);
  }
}

function copyAIMappingPrompt() {
  const el = document.getElementById('rep-ai-prompt-text');
  if (!el) return;
  const text = el.innerText.trim();
  const done = () => Swal.fire({
    toast: true, position: 'top-end', icon: 'success',
    title: 'คัดลอกคำสั่ง Prompt เรียบร้อยแล้ว', showConfirmButton: false, timer: 1800,
    customClass: { container: 'kanit-font' }
  });

  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(text).then(done).catch(() => {
      const ta = document.createElement('textarea');
      ta.value = text; document.body.appendChild(ta); ta.select();
      document.execCommand('copy'); document.body.removeChild(ta);
      done();
    });
  } else {
    const ta = document.createElement('textarea');
    ta.value = text; document.body.appendChild(ta); ta.select();
    document.execCommand('copy'); document.body.removeChild(ta);
    done();
  }
}
