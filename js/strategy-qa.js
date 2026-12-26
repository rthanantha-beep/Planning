// ==========================================================================
// 📦 Module: js/strategy-qa.js
// 📝 โครงสร้างแผนยุทธศาสตร์ (SF/MP/KPI), AI Mapping และงานประกันคุณภาพ (QA)
// ==========================================================================


// ==========================================
// 🌟 สคริปต์ระบบจัดการโครงสร้างแผนงาน
// ==========================================

function switchStrategyTab(tabId) {
  document.querySelectorAll('.strategy-tab').forEach(t => t.style.display = 'none');
  document.querySelectorAll('[id^="btn-strat-"]').forEach(b => {
    b.style.color = '#7f8c8d';
    b.style.borderBottom = '3px solid transparent';
  });
  
  document.getElementById(tabId).style.display = 'block';
  const btn = document.getElementById(tabId.replace('tab-', 'btn-'));
  if (btn) {
    btn.style.color = '#8e44ad';
    btn.style.borderBottom = '3px solid #8e44ad';
  }

  // ถ้ากดมาที่หน้าภาพรวมโครงสร้าง ให้โหลดข้อมูล Tree View สดๆ ทันที
  if (tabId === 'tab-strat-tree' || tabId === 'tab-strat-map') {
    loadStrategyStructure();
  } else if (tabId === 'tab-strat-kpi') {
    loadStrategicKpiDashboard();
  }
}

// ==========================================
// 🌟 ระบบจัดการตัวชี้วัด 5 ปี (Strategic KPI Matrix)
// ==========================================
window._STRAT_KPI_DATA_ = null;


function applyStrategicKpiDashboardData_(res) {
  window._STRAT_KPI_DATA_ = res;
  const filterEl = document.getElementById('kpi-sf-filter');
  if (filterEl) {
    const prev = filterEl.value || 'ALL';
    filterEl.innerHTML = `<option value="ALL">📋 แสดงทุกแผนงาน / กลยุทธ์</option>` +
      (res.sfList || []).map(sf => `<option value="${sf.id}">[${sf.id}] ${sf.name} (ปี ${sf.startYear || '?'}-${sf.endYear || '?'})</option>`).join('');
    filterEl.value = prev;
  }
  const addBtn = document.getElementById('btn-add-strat-kpi');
  if (addBtn) addBtn.style.display = res.isAdmin ? 'inline-block' : 'none';
  renderStrategicKpiMatrix();
}


function loadStrategicKpiDashboard(forceRefresh = false) {
  if (!forceRefresh && window.AppCache && window.AppCache.strategyKpi) {
    applyStrategicKpiDashboardData_(window.AppCache.strategyKpi);
    return;
  }

  const container = document.getElementById('strat-kpi-matrix-container');
  if (container) {
    container.innerHTML = `<div style="text-align:center; padding:40px; color:#7f8c8d;"><i class="fas fa-spinner fa-spin fa-2x"></i><br><br>กำลังโหลดข้อมูลตัวชี้วัด 5 ปี...</div>`;
  }
  google.script.run
    .withSuccessHandler(res => {
      window.AppCache = window.AppCache || {};
      window.AppCache.strategyKpi = res;
      applyStrategicKpiDashboardData_(res);
    })
    .withFailureHandler(err => {
      if (container) container.innerHTML = `<div style="color:#e74c3c; padding:20px; text-align:center;">โหลดข้อมูลไม่สำเร็จ: ${err.message}</div>`;
    })
    .getStrategicKpiDashboardData();
}


function renderStrategicKpiMatrix() {
  const data = window._STRAT_KPI_DATA_;
  const container = document.getElementById('strat-kpi-matrix-container');
  if (!data || !container) return;

  const sfFilter = document.getElementById('kpi-sf-filter')?.value || 'ALL';
  const sfList = sfFilter === 'ALL' ? (data.sfList || []) : (data.sfList || []).filter(s => s.id === sfFilter);

  if (sfList.length === 0) {
    container.innerHTML = `<div style="text-align:center; padding:30px; color:#95a5a6;">ยังไม่มีแผนงาน/กลยุทธ์ในระบบ กรุณาเพิ่มแผนงานในแท็บ "จัดการแผนงาน" ก่อนครับ</div>`;
    return;
  }

  let html = '';
  sfList.forEach(sf => {
    const sYear = parseInt(sf.startYear, 10) || 70;
    const eYear = parseInt(sf.endYear, 10) || (sYear + 4);
    const years = [];
    for (let y = sYear; y <= Math.min(eYear, sYear + 9); y++) years.push(String(y));

    const sfKpis = (data.kpis || []).filter(k => k.sfId === sf.id);

    html += `
      <div style="margin-bottom:24px; border:1px solid #e0e6ed; border-radius:8px; overflow:hidden;">
        <div style="background:#f5eef8; padding:12px 15px; border-bottom:1px solid #d7bde2; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
          <div>
            <span style="background:#8e44ad; color:#fff; padding:2px 8px; border-radius:4px; font-weight:bold; font-size:0.85rem;">${sf.id}</span>
            <b style="color:#2c3e50; font-size:1.05rem; margin-left:6px;">${sf.name}</b>
            <span style="color:#7f8c8d; font-size:0.85rem; margin-left:8px;">(แผนปี 25${sYear} – 25${eYear})</span>
          </div>
          ${data.isAdmin ? `<button onclick="openStrategicKpiModal('', '${sf.id}')" style="background:#fff; color:#8e44ad; border:1px solid #8e44ad; padding:4px 12px; border-radius:4px; cursor:pointer; font-family:'Kanit'; font-size:0.82rem; font-weight:bold;"><i class="fas fa-plus"></i> เพิ่ม KPI</button>` : ''}
        </div>
        <table style="width:100%; border-collapse:collapse; font-size:0.88rem;">
          <thead>
            <tr style="background:#f8f9fa; border-bottom:2px solid #dee2e6;">
              <th style="padding:10px; text-align:left; min-width:260px;">ตัวชี้วัดความสำเร็จ (KPI)</th>
              ${years.map(y => {
  const ay = parseInt(y, 10) - 1;
  return `<th style="padding:8px 10px; text-align:center; min-width:130px; line-height:1.3;">
    <div>ปีงบฯ 25${y}</div>
    <div style="font-size:0.74rem; font-weight:normal; color:#7f8c8d;">(ผลปีการศึกษา 25${ay})</div>
  </th>`;
}).join('')}
              ${data.isAdmin ? `<th style="padding:10px; text-align:center; width:70px;">แก้</th>` : ''}
            </tr>
          </thead>
          <tbody>
    `;

    if (sfKpis.length === 0) {
      html += `<tr><td colspan="${years.length + (data.isAdmin ? 2 : 1)}" style="padding:18px; text-align:center; color:#95a5a6;">ยังไม่มีตัวชี้วัดภายใต้แผนงานนี้</td></tr>`;
    } else {
      sfKpis.forEach(k => {
        const isInactive = k.status.includes('ยกเลิก');
        const kStart = parseInt(k.startYear, 10) || sYear;
        const kEnd = parseInt(k.endYear, 10) || eYear;
        const statusBadge = isInactive
          ? `<span style="background:#fadbd8; color:#c0392b; padding:1px 6px; border-radius:4px; font-size:0.72rem;">${k.status}</span>`
          : (k.measureType === 'AUTO_PROJECT'
            ? `<span style="background:#d6eaf8; color:#21618c; padding:1px 6px; border-radius:4px; font-size:0.72rem;"><i class="fas fa-robot"></i> ดึงจากโครงการ</span>`
            : `<span style="background:#e8f8f5; color:#117864; padding:1px 6px; border-radius:4px; font-size:0.72rem;">กรอกระดับ รร.</span>`);

        html += `
          <tr style="border-bottom:1px solid #eee; ${isInactive ? 'background:#fdfbfb; opacity:0.8;' : ''}">
            <td style="padding:10px; vertical-align:top;">
              <div style="font-weight:bold; color:#2c3e50;">${k.name}</div>
              <div style="font-size:0.78rem; color:#7f8c8d; margin-top:4px;">
                รหัส: ${k.id} | หน่วย: ${k.unit} | ปีที่ใช้: 25${kStart}-25${kEnd} ${statusBadge}
              </div>
            </td>
        `;

        years.forEach(y => {
          const yNum = parseInt(y, 10);
          const inRange = yNum >= kStart && yNum <= kEnd;
          if (!inRange) {
            html += `<td style="padding:8px; text-align:center; background:#f4f6f8; color:#bdc3c7; font-size:0.78rem;">ไม่ได้ใช้งาน</td>`;
            return;
          }

          const cell = data.targetsMap[`${k.id}_${y}`] || {};
          const effTarget = cell.revisedTarget !== '' && cell.revisedTarget !== undefined ? cell.revisedTarget : cell.originalTarget;
          const autoInfo = data.autoStats[`${sf.id}_${y}`];
          let actualDisplay = cell.actualResult !== '' && cell.actualResult !== undefined ? cell.actualResult : '';
          let isAutoVal = false;

          if (!actualDisplay && k.measureType === 'AUTO_PROJECT' && autoInfo && autoInfo.kpiCnt > 0) {
            actualDisplay = (autoInfo.kpiSum / autoInfo.kpiCnt).toFixed(1);
            isAutoVal = true;
          }

          let targetLine = effTarget
            ? (cell.revisedTarget
              ? `<div style="font-size:0.75rem; color:#7f8c8d;">เป้า: <s style="color:#c0392b;">${cell.originalTarget || '-'}</s> → <b style="color:#8e44ad;">${cell.revisedTarget}</b></div>`
              : `<div style="font-size:0.75rem; color:#7f8c8d;">เป้า: <b>${cell.originalTarget}</b></div>`)
            : `<div style="font-size:0.75rem; color:#bdc3c7;">ยังไม่ตั้งเป้า</div>`;

          let actualLine = '';
          if (actualDisplay !== '') {
            const pass = effTarget ? (Number(actualDisplay) >= Number(effTarget)) : true;
            actualLine = `<div style="margin-top:3px; font-weight:bold; color:${pass ? '#27ae60' : '#e67e22'};">ผล: ${actualDisplay} ${isAutoVal ? '<i class="fas fa-robot" title="เฉลี่ยอัตโนมัติจากรายงานโครงการ"></i>' : ''}</div>`;
          }

          const noteIcon = cell.revisionNote ? `<div style="font-size:0.7rem; color:#8e44ad; margin-top:2px;" title="${cell.revisionNote}"><i class="fas fa-history"></i> ปรับแผน</div>` : '';
          const clickAttr = data.isAdmin ? `onclick="openEditKpiYearCellModal('${k.id}', '${y}')" style="padding:8px; text-align:center; cursor:pointer; border-left:1px solid #f0f0f0; transition:0.15s;" onmouseover="this.style.background='#f5eef8'" onmouseout="this.style.background=''"` : `style="padding:8px; text-align:center; border-left:1px solid #f0f0f0;"`;

          html += `<td ${clickAttr}>${targetLine}${actualLine}${noteIcon}</td>`;
        });

        if (data.isAdmin) {
          html += `<td style="padding:8px; text-align:center; border-left:1px solid #f0f0f0;">
            <button onclick="openStrategicKpiModal('${k.id}')" style="background:#f39c12; color:white; border:none; padding:5px 8px; border-radius:4px; cursor:pointer;" title="แก้ไขตัวชี้วัด / ปรับสถานะทบทวนแผน"><i class="fas fa-edit"></i></button>
          </td>`;
        }
        html += `</tr>`;
      });
    }

    html += `</tbody></table></div>`;
  });

  container.innerHTML = html;
}


function renderKpiModalTargetInputs_(kpiId) {
  const wrap = document.getElementById('sk-yearly-targets-wrap');
  if (!wrap) return;
  const sYear = parseInt(document.getElementById('sk-start')?.value, 10);
  const eYear = parseInt(document.getElementById('sk-end')?.value, 10);
  if (isNaN(sYear) || isNaN(eYear) || eYear < sYear) {
    wrap.innerHTML = `<div style="color:#95a5a6; font-size:0.82rem;">กรุณาระบุช่วงปีให้ถูกต้อง</div>`;
    return;
  }

  // เก็บค่าที่พิมพ์ค้างไว้ในหน้าต่างไม่ให้หายตอนเปลี่ยนปี
  const typedMap = {};
  wrap.querySelectorAll('.sk-yr-target').forEach(inp => {
    typedMap[inp.dataset.fy] = inp.value;
  });

  const targetsMap = window._STRAT_KPI_DATA_?.targetsMap || {};
  const maxYear = Math.min(eYear, sYear + 9);
  let html = `<div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(90px, 1fr)); gap:8px;">`;
  for (let y = sYear; y <= maxYear; y++) {
    const fy = String(y);
    const savedVal = kpiId ? (targetsMap[`${kpiId}_${fy}`]?.originalTarget || '') : '';
    const val = typedMap[fy] !== undefined ? typedMap[fy] : savedVal;
    html += `
      <div style="background:#f8f9fa; padding:6px 8px; border-radius:6px; border:1px solid #e0e6ed; text-align:center;">
        <label style="display:block; font-size:0.78rem; font-weight:bold; color:#8e44ad; margin-bottom:2px;">ปีงบฯ 25${fy}</label>
        <div style="font-size:0.68rem; color:#7f8c8d; margin-bottom:4px;">(ปีการศึกษา 25${y - 1})</div>
        <input type="number" step="0.01" class="sk-yr-target" data-fy="${fy}" value="${val}" placeholder="เป้า" style="width:100%; padding:6px; border:1px solid #ccc; border-radius:4px; font-family:'Kanit'; text-align:center; box-sizing:border-box;">
      </div>`;
  }
  html += `</div>`;
  wrap.innerHTML = html;
}


function openStrategicKpiModal(kpiId = '', defaultSfId = '') {
  const data = window._STRAT_KPI_DATA_;
  if (!data) return;
  const k = kpiId ? (data.kpis || []).find(x => x.id === kpiId) : null;
  const sfId = k ? k.sfId : (defaultSfId || (data.sfList[0]?.id || ''));
  const sfObj = (data.sfList || []).find(s => s.id === sfId) || {};

  const sfOpts = (data.sfList || []).map(s => `<option value="${s.id}" ${s.id === sfId ? 'selected' : ''}>[${s.id}] ${s.name}</option>`).join('');

  Swal.fire({
    title: k ? `แก้ไขตัวชี้วัด (${k.id})` : 'เพิ่มตัวชี้วัดระดับกลยุทธ์ 5 ปี',
    html: `
      <div style="text-align:left; font-size:0.9rem;">
        <label style="font-weight:bold;">แผนงาน / กลยุทธ์ (SF):</label>
        <select id="sk-sf" style="width:100%; padding:8px; border:1px solid #ccc; border-radius:5px; margin:4px 0 10px 0; font-family:'Kanit';">${sfOpts}</select>
        <label style="font-weight:bold;">ชื่อตัวชี้วัดความสำเร็จ (KPI):</label>
        <input id="sk-name" value="${k ? k.name.replace(/"/g, '&quot;') : ''}" placeholder="เช่น ร้อยละของนักเรียนที่มีผลสัมฤทธิ์ระดับดีขึ้นไป" style="width:100%; padding:8px; border:1px solid #ccc; border-radius:5px; margin:4px 0 10px 0; font-family:'Kanit'; box-sizing:border-box;">
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:10px;">
          <div>
            <label style="font-weight:bold;">หน่วยนับ:</label>
            <input id="sk-unit" value="${k ? k.unit : 'ร้อยละ'}" style="width:100%; padding:8px; border:1px solid #ccc; border-radius:5px; font-family:'Kanit'; box-sizing:border-box;">
          </div>
          <div>
            <label style="font-weight:bold;">วิธีเก็บผลจริง:</label>
            <select id="sk-type" style="width:100%; padding:8px; border:1px solid #ccc; border-radius:5px; font-family:'Kanit';">
              <option value="MANUAL_SCHOOL" ${!k || k.measureType === 'MANUAL_SCHOOL' ? 'selected' : ''}>กรอกผลระดับโรงเรียนเอง</option>
              <option value="AUTO_PROJECT" ${k && k.measureType === 'AUTO_PROJECT' ? 'selected' : ''}>ดึงเฉลี่ยจากโครงการย่อยอัตโนมัติ</option>
            </select>
          </div>
        </div>
        <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:10px; margin-bottom:10px;">
          <div>
            <label style="font-weight:bold;">เริ่มปี (2 หลัก):</label>
            <input type="number" id="sk-start" value="${k ? k.startYear : (sfObj.startYear || '70')}" oninput="renderKpiModalTargetInputs_('${kpiId}')" style="width:100%; padding:8px; border:1px solid #ccc; border-radius:5px; font-family:'Kanit'; box-sizing:border-box;">
          </div>
          <div>
            <label style="font-weight:bold;">สิ้นสุดปี (2 หลัก):</label>
            <input type="number" id="sk-end" value="${k ? k.endYear : (sfObj.endYear || '74')}" oninput="renderKpiModalTargetInputs_('${kpiId}')" style="width:100%; padding:8px; border:1px solid #ccc; border-radius:5px; font-family:'Kanit'; box-sizing:border-box;">
          </div>
          <div>
            <label style="font-weight:bold;">สถานะ:</label>
            <select id="sk-status" style="width:100%; padding:8px; border:1px solid #ccc; border-radius:5px; font-family:'Kanit';">
              <option value="ใช้งานอยู่" ${!k || k.status === 'ใช้งานอยู่' ? 'selected' : ''}>ใช้งานอยู่</option>
              <option value="ปรับปรุง" ${k && k.status === 'ปรับปรุง' ? 'selected' : ''}>ปรับปรุง</option>
              <option value="ยกเลิกจากการทบทวนแผน" ${k && k.status === 'ยกเลิกจากการทบทวนแผน' ? 'selected' : ''}>ยกเลิกจากการทบทวนแผน</option>
            </select>
          </div>
        </div>

        <div style="background:#f5eef8; border:1px solid #d7bde2; border-radius:8px; padding:10px 12px; margin-bottom:10px;">
          <div style="font-weight:bold; color:#6c3483; font-size:0.85rem; margin-bottom:6px;">
            <i class="fas fa-bullseye"></i> ค่าเป้าหมายรายปี (กรอกได้เลยไม่ต้องคลิกทีละช่อง):
          </div>
          <div id="sk-yearly-targets-wrap"></div>
        </div>

        <label style="font-weight:bold;">หมายเหตุการทบทวนแผน (ถ้ามี):</label>
        <input id="sk-note" value="${k ? k.note.replace(/"/g, '&quot;') : ''}" placeholder="เช่น ปรับข้อความตามมติคณะกรรมการสถานศึกษา" style="width:100%; padding:8px; border:1px solid #ccc; border-radius:5px; font-family:'Kanit'; box-sizing:border-box;">
      </div>
    `,
    width: 600,
    showCancelButton: true,
    confirmButtonText: 'บันทึกตัวชี้วัดและเป้าหมาย',
    cancelButtonText: 'ยกเลิก',
    confirmButtonColor: '#8e44ad',
    customClass: { container: 'kanit-font' },
    didOpen: () => {
      renderKpiModalTargetInputs_(kpiId);
      const sfSel = document.getElementById('sk-sf');
      if (sfSel && !kpiId) {
        sfSel.addEventListener('change', () => {
          const picked = (data.sfList || []).find(s => s.id === sfSel.value);
          if (picked) {
            if (picked.startYear) document.getElementById('sk-start').value = picked.startYear;
            if (picked.endYear) document.getElementById('sk-end').value = picked.endYear;
            renderKpiModalTargetInputs_(kpiId);
          }
        });
      }
    },
    preConfirm: () => {
      const name = document.getElementById('sk-name').value.trim();
      if (!name) { Swal.showValidationMessage('กรุณาระบุชื่อตัวชี้วัด'); return false; }
      const yearlyTargets = [];
      document.querySelectorAll('#sk-yearly-targets-wrap .sk-yr-target').forEach(inp => {
        yearlyTargets.push({ fiscalYear: inp.dataset.fy, originalTarget: inp.value.trim() });
      });
      return {
        id: kpiId,
        sfId: document.getElementById('sk-sf').value,
        name: name,
        unit: document.getElementById('sk-unit').value.trim() || 'ร้อยละ',
        measureType: document.getElementById('sk-type').value,
        startYear: document.getElementById('sk-start').value,
        endYear: document.getElementById('sk-end').value,
        status: document.getElementById('sk-status').value,
        note: document.getElementById('sk-note').value.trim(),
        yearlyTargets: yearlyTargets
      };
    }
  }).then(r => {
    if (!r.isConfirmed) return;
    Swal.fire({ title: 'กำลังบันทึก...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
    google.script.run
      .withSuccessHandler(res => { Swal.fire('สำเร็จ', res.message, 'success'); loadStrategicKpiDashboard(true); })
      .withFailureHandler(err => Swal.fire('ผิดพลาด', err.message, 'error'))
      .saveStrategicKpi(r.value);
  });
}


function openEditKpiYearCellModal(kpiId, fiscalYear) {
  const data = window._STRAT_KPI_DATA_;
  if (!data) return;
  const k = (data.kpis || []).find(x => x.id === kpiId);
  const cell = data.targetsMap[`${kpiId}_${fiscalYear}`] || {};

  Swal.fire({
title: `บันทึก/ทบทวนเป้า ปีงบฯ 25${fiscalYear} (ผลปีการศึกษา 25${parseInt(fiscalYear, 10) - 1})`,    html: `
      <div style="text-align:left; font-size:0.9rem;">
        <div style="color:#8e44ad; font-weight:bold; margin-bottom:10px;">${k ? k.name : kpiId} (${k ? k.unit : ''})</div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:10px;">
          <div>
            <label style="font-weight:bold;">เป้าหมายเดิม (ตามแผนแรก):</label>
            <input type="number" step="0.01" id="sy-orig" value="${cell.originalTarget || ''}" placeholder="เช่น 75" style="width:100%; padding:8px; border:1px solid #ccc; border-radius:5px; font-family:'Kanit'; box-sizing:border-box;">
          </div>
          <div>
            <label style="font-weight:bold; color:#8e44ad;">เป้าหมายใหม่ (หลังทบทวนแผน):</label>
            <input type="number" step="0.01" id="sy-rev" value="${cell.revisedTarget || ''}" placeholder="เว้นว่างถ้าไม่ปรับ" style="width:100%; padding:8px; border:1px solid #8e44ad; border-radius:5px; font-family:'Kanit'; box-sizing:border-box;">
          </div>
        </div>
        <label style="font-weight:bold; color:#27ae60;">ผลดำเนินการจริง (ปีงบฯ 25${fiscalYear} / ปีการศึกษา 25${parseInt(fiscalYear, 10) - 1}):</label>
        <input type="number" step="0.01" id="sy-act" value="${cell.actualResult || ''}" placeholder="เว้นว่างถ้ายังไม่สิ้นปี หรือให้ระบบดึงจากโครงการ" style="width:100%; padding:8px; border:1px solid #27ae60; border-radius:5px; margin:4px 0 10px 0; font-family:'Kanit'; box-sizing:border-box;">
        <label style="font-weight:bold;">เหตุผลการปรับเป้าหมาย / บันทึกทบทวนแผน:</label>
        <textarea id="sy-note" rows="2" placeholder="เช่น ปรับเพิ่มเป้าตามจุดเน้นเขตพื้นที่ฯ" style="width:100%; padding:8px; border:1px solid #ccc; border-radius:5px; font-family:'Kanit'; box-sizing:border-box;">${cell.revisionNote || ''}</textarea>
      </div>
    `,
    showCancelButton: true,
    confirmButtonText: 'บันทึกข้อมูลปีนี้',
    cancelButtonText: 'ยกเลิก',
    confirmButtonColor: '#27ae60',
    customClass: { container: 'kanit-font' },
    preConfirm: () => ({
      kpiId: kpiId,
      fiscalYear: fiscalYear,
      originalTarget: document.getElementById('sy-orig').value,
      revisedTarget: document.getElementById('sy-rev').value,
      actualResult: document.getElementById('sy-act').value,
      revisionNote: document.getElementById('sy-note').value.trim()
    })
  }).then(r => {
    if (!r.isConfirmed) return;
    Swal.fire({ title: 'กำลังบันทึก...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
    google.script.run
      .withSuccessHandler(res => { Swal.fire('สำเร็จ', res.message, 'success'); loadStrategicKpiDashboard(true); })
      .withFailureHandler(err => Swal.fire('ผิดพลาด', err.message, 'error'))
      .saveStrategicKpiYearlyTarget(r.value);
  });
}


function renderMappingTable(data) {
  const tbody = document.getElementById('mapping-tbody');
  if(!tbody) return;
  
  let mpOptions = '<option value="">-- ไม่ได้ระบุสังกัด --</option>';
  data.mp.forEach(m => { mpOptions += `<option value="${m.id}">[${m.id}] ${m.name}</option>`; });

  let html = '';
  data.projects.forEach(p => {
    html += `
      <tr style="border-bottom:1px solid #eee;">
        <td style="padding:10px; color:#8e44ad; font-weight:bold;">${p.id}</td>
        <td style="padding:10px;">${p.name}</td>
        <td style="padding:10px;">
          <select class="mp-mapping-select" data-pid="${p.id}" style="width:100%; padding:6px; border:1px solid #ccc; border-radius:4px; font-family:'Kanit';">
            ${mpOptions}
          </select>
        </td>
      </tr>
    `;
  });
  tbody.innerHTML = html;
  
  data.projects.forEach(p => {
    const sel = document.querySelector(`.mp-mapping-select[data-pid="${p.id}"]`);
    if(sel && p.mpId) sel.value = p.mpId;
  });
}


function submitMapping() {
  const selects = document.querySelectorAll('.mp-mapping-select');
  let mappingData = {};
  selects.forEach(sel => { mappingData[sel.getAttribute('data-pid')] = sel.value; });

  const btn = document.getElementById('btn-save-mapping');
  btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> กำลังบันทึก...';
  btn.disabled = true;

  google.script.run
    .withSuccessHandler(function(res) {
      showAppSwal(res.message);
      btn.innerHTML = '<i class="fas fa-save"></i> บันทึกการเชื่อมโยง'; btn.disabled = false;
      loadStrategyStructure(true);
    })
    .withFailureHandler(function(err) {
      showAppSwal("ผิดพลาด: " + err.message);
      btn.innerHTML = '<i class="fas fa-save"></i> บันทึกการเชื่อมโยง'; btn.disabled = false;
    })
    .saveProjectMapping(mappingData);
}


// ==========================================
// 🌟 ฟังก์ชันตัวช่วย: สลับการแสดงผล ย่อ/ขยาย (Collapse/Expand)
// ==========================================
function toggleTree(targetId, el) {
  const target = document.getElementById(targetId);
  const icon = el.querySelector('.toggle-icon');
  
  if (target.style.display === 'none') {
    target.style.display = 'block';
    if (icon) {
      icon.classList.remove('fa-chevron-right');
      icon.classList.add('fa-chevron-down');
    }
  } else {
    target.style.display = 'none';
    if (icon) {
      icon.classList.remove('fa-chevron-down');
      icon.classList.add('fa-chevron-right');
    }
  }
}


// ==========================================
// 🌟 ฟังก์ชันวาดแผนผัง Tree View (อัปเดต: รองรับการกาง/หุบข้อมูล)
// ==========================================
function renderTreeView(data) {
  const container = document.getElementById('tree-container');
  if(!container) return;

  try {
    if (!data.sf || data.sf.length === 0) {
      container.innerHTML = '<div style="text-align:center; padding:30px; color:#e74c3c;">ยังไม่มีข้อมูลแผนงานระยะ 5 ปี ในระบบ<br><span style="font-size:0.9rem; color:#7f8c8d;">(กรุณาเพิ่มข้อมูลที่แท็บ "จัดการแผนงาน" ก่อนครับ)</span></div>';
      return;
    }

    let html = '';

    // วนลูปวาดโครงสร้างแผนงาน (SF)
    data.sf.forEach((sf, sfIndex) => {
      let sfProjects = [];
      let sfBudget = 0; let sfSpent = 0;

      let relatedMps = (data.mp || []).filter(m => m.sfId === sf.id);
      let mpHtml = '';

      // วนลูปวาดโครงการหลัก (MP)
      relatedMps.forEach((mp, mpIndex) => {
        let relatedProjs = (data.projects || []).filter(p => p.mpId === mp.id);
        let mpBudget = 0; let mpSpent = 0;
        let projHtml = '';

        // วนลูปวาดกิจกรรมย่อย
        relatedProjs.forEach(proj => {
          let budget = Number(proj.budget) || 0;
          let spent = Number(proj.spent) || 0;
          
          mpBudget += budget; mpSpent += spent;
          sfProjects.push(proj);

          let statusText = proj.status ? String(proj.status) : "ยังไม่ได้ดำเนินการ";
          let badgeColor = '#95a5a6';
          
          if (statusText.includes('เสร็จสิ้น') || statusText.includes('สมบูรณ์')) badgeColor = '#27ae60';
          else if (statusText.includes('ดำเนินการ') || statusText.includes('อนุมัติ')) badgeColor = '#3498db';

          projHtml += `
            <div style="background:#fff; border-left:3px solid #2ecc71; padding:12px; margin-bottom:8px; border-radius:4px; box-shadow:0 1px 3px rgba(0,0,0,0.05); margin-left:30px;">
              <div style="font-weight:bold; color:#2c3e50; font-size:0.95rem; margin-bottom:5px;">
                <i class="fas fa-tasks" style="color:#2ecc71;"></i> ${proj.name || 'ไม่ระบุชื่อกิจกรรม'} 
                <span style="color:#7f8c8d; font-size:0.8rem;">(ID: ${proj.id})</span>
              </div>
              <div style="font-size:0.85rem; color:#555;">
                งบ: <b>${budget.toLocaleString()}</b> | โดย: ${proj.owner || '-'} | สถานะ: 
                <span style="background:${badgeColor}; color:white; padding:2px 8px; border-radius:10px; font-size:0.75rem;">${statusText}</span>
              </div>
            </div>
          `;
        });

        sfBudget += mpBudget; sfSpent += mpSpent;
        let mpRemaining = mpBudget - mpSpent;

        // 🌟 ใส่ปุ่มกดสลับการกาง/หุบ โครงการหลัก (MP) 🌟
        mpHtml += `
          <div style="margin-left:20px; margin-bottom:15px; border-left:2px solid #bdc3c7; padding-left:15px;">
            <div onclick="toggleTree('mp-content-${mp.id}', this)" style="background:#f4f6f8; padding:12px; border-radius:6px; margin-bottom:10px; border-left:4px solid #2980b9; cursor:pointer; display:flex; justify-content:space-between; align-items:center; transition: background 0.2s;" onmouseover="this.style.background='#ebf5fb'" onmouseout="this.style.background='#f4f6f8'">
              <div>
                <div style="font-weight:bold; color:#2980b9; font-size:1.05rem; margin-bottom:5px;">
                  <i class="fas fa-chevron-down toggle-icon" style="width:20px;"></i> <i class="fas fa-bullseye"></i> โครงการหลัก: ${mp.name || 'ไม่ระบุชื่อ'}
                </div>
                <div style="font-size:0.85rem; color:#555; padding-left:25px;">
                  งบรวม: <b>${mpBudget.toLocaleString()}</b> &nbsp; เบิกจ่าย: <b>${mpSpent.toLocaleString()}</b> &nbsp; คงเหลือ: <b>${mpRemaining.toLocaleString()}</b>
                  &nbsp;&nbsp;|&nbsp;&nbsp; กิจกรรมย่อย: <b>${relatedProjs.length}</b> รายการ
                </div>
              </div>
            </div>
            <!-- ส่วนกล่องเก็บกิจกรรมที่จะถูกย่อ/ขยาย -->
            <div id="mp-content-${mp.id}" style="display:block;">
              ${projHtml}
            </div>
          </div>
        `;
      });

      let sfRemaining = sfBudget - sfSpent;

      // 🌟 ใส่ปุ่มกดสลับการกาง/หุบ แผนงานหลัก (SF) 🌟
      html += `
        <div style="background:#fdf2e9; border:1px solid #f5b041; border-radius:8px; margin-bottom:30px; overflow:hidden;">
          <div onclick="toggleTree('sf-content-${sf.id}', this)" style="background:#fdebd0; padding:15px; border-bottom:1px solid #f5b041; cursor:pointer; display:flex; justify-content:space-between; align-items:center; transition: background 0.2s;" onmouseover="this.style.background='#fad7a1'" onmouseout="this.style.background='#fdebd0'">
            <div>
              <div style="font-size:1.2rem; font-weight:bold; color:#d35400; margin-bottom:8px;">
                <i class="fas fa-chevron-down toggle-icon" style="width:25px;"></i> <i class="fas fa-chess-rook"></i> แผนงาน: ${sf.name} ${sf.start ? `(ปี ${sf.start}-${sf.end})` : ''}
              </div>
              <div style="font-size:0.9rem; color:#e67e22; background:rgba(255,255,255,0.6); display:inline-block; padding:5px 12px; border-radius:15px; margin-left:30px;">
                งบประมาณรวม: <b>${sfBudget.toLocaleString()}</b> &nbsp;|&nbsp; 
                เบิกจ่ายแล้ว: <b>${sfSpent.toLocaleString()}</b> &nbsp;|&nbsp; 
                คงเหลือ: <b>${sfRemaining.toLocaleString()}</b> &nbsp;|&nbsp;
                กิจกรรมทั้งหมด: <b>${sfProjects.length}</b> โครงการ
              </div>
            </div>
          </div>
          <!-- ส่วนกล่องเก็บโครงการหลักที่จะถูกย่อ/ขยาย -->
          <div id="sf-content-${sf.id}" style="padding:20px; background:#fff; display:block;">
            ${mpHtml || '<div style="color:#95a5a6; font-size:0.9rem; font-style:italic;">ยังไม่มีโครงการหลักภายใต้แผนงานนี้ (กรุณาเพิ่มโครงการหลักและเชื่อมโยงกิจกรรม)</div>'}
          </div>
        </div>
      `;
    });

    container.innerHTML = html;

  } catch (err) {
    console.error("Tree View Error:", err);
    container.innerHTML = `<div style="text-align:center; padding:30px; color:#c0392b;">
      <i class="fas fa-exclamation-triangle fa-2x"></i><br><br>เกิดข้อผิดพลาดในการวาดโครงสร้างแผนงาน:<br>${err.message}
    </div>`;
  }
}


// ==========================================
// 🌟 ฟังก์ชันจัดการตาราง SF และ MP (อัปเดตให้ดึงและส่ง Description)
// ==========================================

function renderSfTable(data) {
  const tbody = document.getElementById('sf-tbody');
  if(!tbody) return;
  if(data.sf.length === 0) { tbody.innerHTML = '<tr><td colspan="4" style="text-align:center; padding:15px;">ยังไม่มีข้อมูล</td></tr>'; return; }
  
  let html = '';
  data.sf.forEach(sf => {
    let safeName = encodeURIComponent(sf.name).replace(/'/g, "%27");
    let safeDesc = encodeURIComponent(sf.desc).replace(/'/g, "%27"); // 🌟 เตรียมคำอธิบายให้ Modal

    html += `<tr style="border-bottom:1px solid #eee;">
      <td style="padding:10px; font-weight:bold; color:#8e44ad;">${sf.id}</td>
      <td style="padding:10px;">
        <div style="font-weight:bold; color:#2c3e50;">${sf.name}</div>
        <div style="font-size:0.8rem; color:#7f8c8d; margin-top:3px; max-height:45px; overflow:hidden; text-overflow:ellipsis; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical;">${sf.desc || "-"}</div>
      </td>
      <td style="padding:10px; text-align:center;">${sf.start} - ${sf.end}</td>
      <td style="padding:10px; text-align:center;">
        <button onclick="openSfModal('${sf.id}', '${safeName}', '${safeDesc}', '${sf.start}', '${sf.end}')" style="background:#f39c12; color:white; border:none; padding:4px 8px; border-radius:4px; cursor:pointer;"><i class="fas fa-edit"></i> แก้ไข</button>
      </td>
    </tr>`;
  });
  tbody.innerHTML = html;
}


function renderMpTable(data) {
  const tbody = document.getElementById('mp-tbody');
  if(!tbody) return;
  
  const sfSelect = document.getElementById('mp-sf-ref');
  let sfOptions = '<option value="">-- เลือกแผนงาน --</option>';
  data.sf.forEach(s => { sfOptions += `<option value="${s.id}">[${s.id}] ${s.name}</option>`; });
  if(sfSelect) sfSelect.innerHTML = sfOptions;

  if(data.mp.length === 0) { tbody.innerHTML = '<tr><td colspan="4" style="text-align:center; padding:15px;">ยังไม่มีข้อมูล</td></tr>'; return; }

  let html = '';
  data.mp.forEach(mp => {
    let sfObj = data.sf.find(s => s.id === mp.sfId);
    let sfNameDisplay = sfObj ? `[${sfObj.id}] ${sfObj.name}` : '<span style="color:red;">ไม่พบสังกัด</span>';
    
    let safeName = encodeURIComponent(mp.name).replace(/'/g, "%27");
    let safeDesc = encodeURIComponent(mp.desc).replace(/'/g, "%27"); // 🌟 เตรียมคำอธิบายให้ Modal

    html += `<tr style="border-bottom:1px solid #eee;">
      <td style="padding:10px; font-weight:bold; color:#2980b9;">${mp.id}</td>
      <td style="padding:10px;">
        <div style="font-weight:bold; color:#2c3e50;">${mp.name}</div>
        <div style="font-size:0.8rem; color:#7f8c8d; margin-top:3px; max-height:45px; overflow:hidden; text-overflow:ellipsis; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical;">${mp.desc || "-"}</div>
      </td>
      <td style="padding:10px; color:#7f8c8d; font-size:0.85rem;">${sfNameDisplay}</td>
      <td style="padding:10px; text-align:center;">
        <button onclick="openMpModal('${mp.id}', '${safeName}', '${safeDesc}', '${mp.sfId}')" style="background:#f39c12; color:white; border:none; padding:4px 8px; border-radius:4px; cursor:pointer;"><i class="fas fa-edit"></i> แก้ไข</button>
      </td>
    </tr>`;
  });
  tbody.innerHTML = html;
}


// 🌟 อัปเดตฟังก์ชันเปิด Modal ให้รับค่า Description ไปใส่ในช่อง 🌟
function openSfModal(id='', encodedName='', encodedDesc='', start='', end='') {
  document.getElementById('sfForm').reset();
  document.getElementById('sf-id').value = id;
  if(id !== '') {
    document.getElementById('sf-name').value = decodeURIComponent(encodedName);
    document.getElementById('sf-desc').value = decodeURIComponent(encodedDesc); // ดึงข้อความลงช่อง
    document.getElementById('sf-start').value = start;
    document.getElementById('sf-end').value = end;
  }
  document.getElementById('sfModal').style.display = 'flex';
}


function openMpModal(id='', encodedName='', encodedDesc='', sfIdRef='') {
  document.getElementById('mpForm').reset();
  document.getElementById('mp-id').value = id;
  if(id !== '') {
    document.getElementById('mp-name').value = decodeURIComponent(encodedName);
    document.getElementById('mp-desc').value = decodeURIComponent(encodedDesc); // ดึงข้อความลงช่อง
    document.getElementById('mp-sf-ref').value = sfIdRef;
  }
  document.getElementById('mpModal').style.display = 'flex';
}



function submitSfForm() {
  const form = document.getElementById('sfForm');
  if(!form.sfName.value || !form.startYear.value || !form.endYear.value) { showAppSwal("กรอกข้อมูลบังคับ (*) ให้ครบถ้วนครับ"); return; }
  
  const btn = document.getElementById('btn-submit-sf');
  btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> บันทึก...'; btn.disabled = true;

  const data = { sfId: form.sfId.value, sfName: form.sfName.value, sfDesc: form.sfDesc.value, startYear: form.startYear.value, endYear: form.endYear.value };
  
  google.script.run.withSuccessHandler(res => {
    showAppSwal(res.message); document.getElementById('sfModal').style.display = 'none';
    btn.innerHTML = '<i class="fas fa-save"></i> บันทึกข้อมูล'; btn.disabled = false;
    if (window.AppCache) window.AppCache.strategyKpi = null;
    loadStrategyStructure(true); // โหลดข้อมูลใหม่ทั้งหน้า
  }).withFailureHandler(err => {
    showAppSwal("ผิดพลาด: " + err.message);
    btn.innerHTML = '<i class="fas fa-save"></i> บันทึกข้อมูล'; btn.disabled = false;
  }).saveStrategicFramework(data);
}




function submitMpForm() {
  const form = document.getElementById('mpForm');
  if(!form.sfIdRef.value || !form.mpName.value) { showAppSwal("กรอกข้อมูลบังคับ (*) ให้ครบถ้วนครับ"); return; }
  
  const btn = document.getElementById('btn-submit-mp');
  btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> บันทึก...'; btn.disabled = true;

  const data = { mpId: form.mpId.value, mpName: form.mpName.value, mpDesc: form.mpDesc.value, sfIdRef: form.sfIdRef.value };
  
  google.script.run.withSuccessHandler(res => {
    showAppSwal(res.message); document.getElementById('mpModal').style.display = 'none';
    btn.innerHTML = '<i class="fas fa-save"></i> บันทึกข้อมูล'; btn.disabled = false;
    loadStrategyStructure(true); // โหลดข้อมูลใหม่ทั้งหน้า
  }).withFailureHandler(err => {
    showAppSwal("ผิดพลาด: " + err.message);
    btn.innerHTML = '<i class="fas fa-save"></i> บันทึกข้อมูล'; btn.disabled = false;
  }).saveMasterPlan(data);
}

// ==========================================
  // 🌟 ตัวดักจับเมื่อเปิดหน้าโครงสร้างแผนงาน ให้โหลดข้อมูลทันที 🌟
  // ==========================================
  var observerStrategy = new MutationObserver((mutations) => {
    mutations.forEach((m) => { 
      if (m.target.style.display === 'block') { 
        loadStrategyStructure();
      } 
    });
  });

  var pageStrategyNode = document.getElementById('page-strategy');

  if (pageStrategyNode) {
      observerStrategy.observe(pageStrategyNode, { attributes: true, attributeFilter: ['style'] });
  }


  // ==========================================
  // 🌟 ฟังก์ชันโหลดข้อมูลโครงสร้าง (ดึง SF, MP, Projects3)
  // ==========================================
  function loadStrategyStructure(forceRefresh = false) {
    // ⚡ ถ้าโหลดล่วงหน้าไว้แล้ว และไม่ได้สั่งรีเฟรชใหม่ -> แสดงผลทันที
    if (!forceRefresh && window.AppCache && window.AppCache.strategyStructure) {
      const cached = window.AppCache.strategyStructure;
      globalStrategyData = cached;
      renderSfTable(cached);
      renderMpTable(cached);
      renderMappingTable(cached);
      renderTreeView(cached);
      return;
    }

    const sfTbody = document.getElementById('sf-tbody');
    const mpTbody = document.getElementById('mp-tbody');
    const mapTbody = document.getElementById('mapping-tbody');
    const treeCont = document.getElementById('tree-container');
    
    const loadingHtml = '<tr><td colspan="4" style="text-align:center; padding:20px; color:#7f8c8d;"><i class="fas fa-spinner fa-spin"></i> กำลังดึงข้อมูลจากระบบ...</td></tr>';
    
    if (sfTbody) sfTbody.innerHTML = loadingHtml;
    if (mpTbody) mpTbody.innerHTML = loadingHtml;
    if (mapTbody) mapTbody.innerHTML = '<tr><td colspan="3" style="text-align:center; padding:20px; color:#7f8c8d;"><i class="fas fa-spinner fa-spin"></i> กำลังดึงข้อมูลจากระบบ...</td></tr>';
    if (treeCont) treeCont.innerHTML = '<div style="text-align:center; padding:50px; color:#7f8c8d;"><i class="fas fa-spinner fa-spin fa-3x"></i><br><br>กำลังประมวลผลโครงสร้างแผนงาน...</div>';

    google.script.run
      .withSuccessHandler(function(data) {
        window.AppCache = window.AppCache || {};
        window.AppCache.strategyStructure = data;
        globalStrategyData = data;
        renderSfTable(data);
        renderMpTable(data);
        renderMappingTable(data);
        renderTreeView(data);
      })
      .withFailureHandler(function(err) {
        if (sfTbody) sfTbody.innerHTML = `<tr><td colspan="4" style="text-align:center; color:#e74c3c;">เกิดข้อผิดพลาด: ${err.message}</td></tr>`;
      })
      .getStrategicStructureData();
  }

  // ==========================================
  // 🌟 ตัวดักจับเมื่อเปิดหน้า QA ให้โหลดข้อมูลทันที 🌟
  // ==========================================
  var observerQA = new MutationObserver((mutations) => {
    mutations.forEach((m) => { 
      if (m.target.style.display === 'block') { 
        loadQAStructure(); // เรียกฟังก์ชันโหลดข้อมูล QA
      } 
    });
  });

  var pageQaNode = document.getElementById('page-qa');

  if (pageQaNode) {
      observerQA.observe(pageQaNode, { attributes: true, attributeFilter: ['style'] });
  }

  // ==========================================
// 🌟 ฟังก์ชันจัดการตารางงานประกันคุณภาพ (QA Mapping) 🌟
// ==========================================
let globalQAData = null;

// ฟังก์ชันสลับแท็บภายในหน้า QA
function switchQaTab(tabId) {
  document.querySelectorAll('.qa-tab-content').forEach(t => t.style.display = 'none');
  document.querySelectorAll('[id^="btn-qa-"]').forEach(b => {
    b.style.color = '#7f8c8d';
    b.style.borderBottom = '3px solid transparent';
  });
  
  document.getElementById(tabId).style.display = 'block';
  const btn = document.getElementById(tabId.replace('tab-', 'btn-'));
  if (btn) {
    let color = '#d35400'; // สีของแท็บ 1
    if (tabId === 'tab-qa-std') color = '#2980b9'; // สีของแท็บ 2
    if (tabId === 'tab-qa-summary') color = '#27ae60'; // สีของแท็บ 3
    btn.style.color = color;
    btn.style.borderBottom = `3px solid ${color}`;
  }
}

// ==========================================
// 🌟 ระบบ UX/UI หน้า QA (Split Pane + MIS Report 2 มุมมอง)
// ==========================================
let qaGlobalProjects = [];

let qaGlobalStandards = [];

let qaCurrentSelectedId = null;


function loadQAStructure() {
    let activeYear = typeof getDefaultYear === 'function' ? getDefaultYear() : ""; 
    
    // 🌟 รายงานสารสนเทศ QA (2 มุมมอง) ย้ายไปรวมที่เมนู "รายงานและส่งออกข้อมูล" (แท็บ 3) แล้ว

    const listContainer = document.getElementById('qa-project-list');
    if (listContainer) {
        listContainer.innerHTML = '<div style="text-align:center; padding: 20px; color:#95a5a6;"><i class="fas fa-spinner fa-spin"></i> กำลังโหลดข้อมูล...</div>';
    }

    google.script.run
    .withSuccessHandler(function(res) {
        if (!res.success) {
            if (listContainer) listContainer.innerHTML = `<div style="text-align:center; padding: 20px; color:#e74c3c;">เกิดข้อผิดพลาด: ${res.message}</div>`;
            return;
        }

        qaGlobalProjects = res.projects || [];
        qaGlobalStandards = res.qa || [];
        
        // อัปเดต Dropdown เลือกกลุ่มงาน
        let depts = [...new Set(qaGlobalProjects.map(p => p.deptName).filter(d => d))];
        let deptSelect = document.getElementById('qa-filter-dept');
        if(deptSelect) {
            deptSelect.innerHTML = '<option value="ALL">🏢 ทุกกลุ่มบริหารงาน</option>';
            depts.forEach(d => { deptSelect.innerHTML += `<option value="${d}">${d}</option>`; });
        }

        // วาด Checkbox มาตรฐาน QA เตรียมไว้ให้ฝั่งขวา
        let chkContainer = document.getElementById('qa-checkbox-container');
        if(chkContainer) {
            let chkHtml = '';
            qaGlobalStandards.forEach(std => {
                chkHtml += `
                <label style="display:flex; align-items:flex-start; padding:10px; border:1px solid #dcdde1; border-radius:6px; background:white; cursor:pointer; transition: 0.2s;">
                   <input type="checkbox" class="qa-std-chk" value="${std.id}" style="margin-right:10px; margin-top:4px;">
                   <span style="font-size:0.9rem; line-height:1.4;"><span style="font-weight:bold; color:#2980b9;">${std.id}</span><br>${std.name}</span>
                </label>`;
            });
            chkContainer.innerHTML = chkHtml;
        }

        renderQAList(); // วาดรายชื่อโครงการฝั่งซ้าย
        
        // 🌟 อัปเดตตารางสารสนเทศในศูนย์รายงาน (หากมีกล่องอยู่)
        renderQASummaryReport({ qa: qaGlobalStandards, projects: qaGlobalProjects }, 'rep-qa-summary-container');
    })
    .withFailureHandler(function(err){
        console.error("QA Load Error:", err);
        if (listContainer) listContainer.innerHTML = `<div style="text-align:center; padding: 20px; color:#e74c3c;">ระบบขัดข้อง: ${err.message}</div>`;
    })
    .fetchQADashboardData(activeYear);
}


// 🌟 ฟังก์ชันช่วยสร้างปุ่มสลับโหมดบนหน้าเว็บอัตโนมัติ
function injectQAModeSwitcher() {
    const pageQa = document.getElementById('page-qa');
    if (!pageQa || document.getElementById('qa-main-mode-bar')) return;

    // หาจุดแทรกปุ่ม (วางไว้ใต้กล่องหลอดความคืบหน้า)
    const progressText = document.getElementById('qa-progress-text');
    let progressBox = progressText ? progressText.closest('div[style*="background"]') : null;
    
    // หากล่อง Split Pane เดิมเพื่อเอาไว้ซ่อน/แสดงตอนสลับโหมด
    const listEl = document.getElementById('qa-project-list');
    let splitPaneBox = null;
    if (listEl) {
        let curr = listEl.parentElement;
        while (curr && curr !== pageQa) {
            if (window.getComputedStyle(curr).display === 'flex' || window.getComputedStyle(curr).display === 'grid') {
                splitPaneBox = curr;
            }
            curr = curr.parentElement;
        }
    }
    if (splitPaneBox) splitPaneBox.id = 'qa-split-pane-workspace';

    // สร้างแถบปุ่มสลับโหมด
    const switcherBar = document.createElement('div');
    switcherBar.id = 'qa-main-mode-bar';
    switcherBar.style.cssText = 'display:flex; gap:12px; margin: 15px 0; border-bottom: 2px solid #e0e6ed; padding-bottom: 12px;';
    switcherBar.innerHTML = `
        <button id="btn-mode-workspace" onclick="switchQAMainMode('workspace')" style="background:#8e44ad; color:white; border:none; padding:10px 20px; border-radius:8px; cursor:pointer; font-family:'Kanit'; font-weight:bold; font-size:1rem; box-shadow:0 3px 6px rgba(142,68,173,0.2); transition:0.2s;">
            <i class="fas fa-tasks"></i> 1. ระบบจับคู่มาตรฐาน (Mapping Workspace)
        </button>
        <button id="btn-mode-report" onclick="switchQAMainMode('report')" style="background:white; color:#555; border:1px solid #bdc3c7; padding:10px 20px; border-radius:8px; cursor:pointer; font-family:'Kanit'; font-weight:bold; font-size:1rem; transition:0.2s;">
            <i class="fas fa-chart-pie"></i> 2. รายงานสารสนเทศ QA (2 มุมมอง)
        </button>
    `;

    // สร้างกล่องเก็บรายงานสารสนเทศ
    const summaryContainer = document.createElement('div');
    summaryContainer.id = 'qa-summary-container';
    summaryContainer.style.display = 'none';

    if (splitPaneBox) {
        splitPaneBox.parentNode.insertBefore(switcherBar, splitPaneBox);
        splitPaneBox.parentNode.insertBefore(summaryContainer, splitPaneBox.nextSibling);
    } else if (progressBox) {
        progressBox.parentNode.insertBefore(switcherBar, progressBox.nextSibling);
        progressBox.parentNode.appendChild(summaryContainer);
    }
}


// 🌟 ฟังก์ชันสลับระหว่าง "หน้าจับคู่" กับ "หน้ารายงานสารสนเทศ"
function switchQAMainMode(mode) {
    const workspace = document.getElementById('qa-split-pane-workspace');
    const report = document.getElementById('qa-summary-container');
    const btnWork = document.getElementById('btn-mode-workspace');
    const btnRep = document.getElementById('btn-mode-report');

    if (mode === 'workspace') {
        if (workspace) workspace.style.display = 'flex';
        if (report) report.style.display = 'none';
        if (btnWork) { btnWork.style.background = '#8e44ad'; btnWork.style.color = 'white'; btnWork.style.border = 'none'; }
        if (btnRep) { btnRep.style.background = 'white'; btnRep.style.color = '#555'; btnRep.style.border = '1px solid #bdc3c7'; }
    } else {
        if (workspace) workspace.style.display = 'none';
        if (report) report.style.display = 'block';
        if (btnRep) { btnRep.style.background = '#2980b9'; btnRep.style.color = 'white'; btnRep.style.border = 'none'; }
        if (btnWork) { btnWork.style.background = 'white'; btnWork.style.color = '#555'; btnWork.style.border = '1px solid #bdc3c7'; }
        
        // อัปเดตตารางรายงานให้เป็นข้อมูลล่าสุดเสมอตอนกดเปิดดู
        renderQASummaryReport({ qa: qaGlobalStandards, projects: qaGlobalProjects });
    }
}


// ==========================================
// 🌟 วาดรายชื่อโครงการฝั่งซ้าย
// ==========================================
function renderQAList() {
    let statFilter = document.getElementById('qa-filter-status') ? document.getElementById('qa-filter-status').value : 'ALL';
    let deptFilter = document.getElementById('qa-filter-dept') ? document.getElementById('qa-filter-dept').value : 'ALL';
    
    let filtered = qaGlobalProjects.filter(p => {
        let isMapped = (p.qaIds && p.qaIds.trim() !== "");
        let passStat = (statFilter === 'ALL') || (statFilter === 'MAPPED' && isMapped) || (statFilter === 'UNMAPPED' && !isMapped);
        let passDept = (deptFilter === 'ALL') || (p.deptName === deptFilter);
        return passStat && passDept;
    });

    filtered.sort((a, b) => {
        let aMapped = (a.qaIds && a.qaIds.trim() !== "");
        let bMapped = (b.qaIds && b.qaIds.trim() !== "");
        if (aMapped === bMapped) return 0;
        return aMapped ? 1 : -1;
    });

    let mappedCount = qaGlobalProjects.filter(p => p.qaIds && p.qaIds.trim() !== "").length;
    let totalCount = qaGlobalProjects.length;
    let pct = totalCount === 0 ? 0 : Math.round((mappedCount / totalCount) * 100);
    
    if (document.getElementById('qa-progress-text')) document.getElementById('qa-progress-text').innerText = `${mappedCount} / ${totalCount} โครงการ (${pct}%)`;
    if (document.getElementById('qa-progress-bar')) document.getElementById('qa-progress-bar').style.width = pct + '%';

    let listHtml = '';
    filtered.forEach(p => {
        let isMapped = (p.qaIds && p.qaIds.trim() !== "");
        let icon = isMapped ? '<i class="fas fa-check-circle" style="color:#27ae60;"></i>' : '<i class="fas fa-exclamation-circle" style="color:#e74c3c;"></i>';
        let bg = p.id === qaCurrentSelectedId ? '#e8f4fd' : (isMapped ? '#f8f9fa' : 'white');
        let border = p.id === qaCurrentSelectedId ? 'border-left: 4px solid #3498db;' : 'border-left: 4px solid transparent;';
        let opacity = isMapped ? '0.6' : '1';
        
        listHtml += `
        <div onclick="selectQAProject('${p.id}')" style="background:${bg}; ${border} padding:12px; margin-bottom:8px; border-radius:4px; cursor:pointer; box-shadow:0 1px 3px rgba(0,0,0,0.05); transition: background 0.2s; opacity: ${opacity};">
           <div style="font-weight:bold; color:#2c3e50; font-size:0.95rem; line-height:1.3; margin-bottom:5px;">${p.name}</div>
           <div style="font-size:0.85rem; color:#7f8c8d; display:flex; justify-content:space-between;">
              <span>${p.id}</span>
              <span>${icon}</span>
           </div>
        </div>`;
    });

    if(filtered.length === 0) listHtml = '<div style="text-align:center; padding:20px; color:#95a5a6;">ไม่พบข้อมูลโครงการ</div>';
    if (document.getElementById('qa-project-list')) document.getElementById('qa-project-list').innerHTML = listHtml;
}


// ==========================================
// 🌟 วาดหน้ารายงานสารสนเทศ (QA MIS Dashboard - 2 มุมมอง ไม่แสดงงบป้องกันเงินเฟ้อ)
// ==========================================
function renderQASummaryReport(data, containerId = 'rep-qa-summary-container') {
  const container = document.getElementById(containerId) || document.getElementById('rep-qa-summary-container') || document.getElementById('qa-summary-container');
  if(!container) return;

  let qaList = [...(data.qa || [])].sort((a, b) => String(a.id).localeCompare(String(b.id), undefined, {numeric: true}));
  let projList = [...(data.projects || [])].sort((a, b) => String(a.id).localeCompare(String(b.id), undefined, {numeric: true}));

  let coveredStandards = 0;

  // 🎯 มุมมองที่ 1: เรียงตามมาตรฐานและประเด็นพิจารณา (By Standard)
  let view1Html = `
    <div style="background:white; border-radius:8px; overflow:hidden; box-shadow:0 2px 6px rgba(0,0,0,0.08);">
      <table style="width:100%; border-collapse:collapse; font-size:0.95rem;">
        <thead>
          <tr style="background:#2980b9; color:white;">
            <th style="padding:14px; border:1px solid #d9e2ec; width:15%; text-align:center;">รหัสมาตรฐาน/ประเด็น</th>
            <th style="padding:14px; border:1px solid #d9e2ec; width:45%; text-align:left;">มาตรฐานการศึกษา / ประเด็นพิจารณา</th>
            <th style="padding:14px; border:1px solid #d9e2ec; width:40%; text-align:left;">โครงการ / กิจกรรมที่รองรับ</th>
          </tr>
        </thead>
        <tbody>
  `;

  qaList.forEach(q => {
    let matchedProjects = projList.filter(p => {
       if(!p.qaIds) return false;
       let savedIds = p.qaIds.split(',').map(s => s.trim());
       return savedIds.includes(q.id);
    });

    if (matchedProjects.length > 0) coveredStandards++;

    let projBullets = matchedProjects.length > 0
        ? matchedProjects.map((p, idx) => `
            <div style="padding:6px 0; ${idx < matchedProjects.length - 1 ? 'border-bottom:1px dashed #ecf0f1;' : ''} line-height:1.4;">
              <i class="fas fa-check-circle" style="color:#27ae60;"></i> 
              <span style="color:#8e44ad; font-weight:bold;">[${p.id}]</span> 
              <span style="color:#2c3e50; font-weight:500;">${p.name}</span>
              <span style="font-size:0.8rem; color:#7f8c8d; background:#f4f6f8; padding:2px 6px; border-radius:4px; margin-left:5px;">${p.deptName || ''}</span>
            </div>`).join('')
        : `<div style="color:#c0392b; font-weight:bold; background:#fdedec; padding:8px 12px; border-radius:6px; display:inline-block; font-size:0.85rem;">
             <i class="fas fa-exclamation-triangle"></i> ยังไม่มีโครงการรองรับประเด็นนี้
           </div>`;

    let dotCount = (String(q.id).match(/\./g) || []).length;
    let indent = '';
    if (dotCount === 1) indent = '<span style="margin-left:15px; color:#95a5a6;">├─</span> ';
    if (dotCount >= 2) indent = '<span style="margin-left:30px; color:#95a5a6;">└─</span> ';

    let rowBg = matchedProjects.length === 0 ? '#fffafa' : '#ffffff';

    view1Html += `
      <tr style="background:${rowBg}; border-bottom:1px solid #ecf0f1; vertical-align:top;">
        <td style="padding:12px; border:1px solid #ecf0f1; font-weight:bold; color:#2980b9; text-align:center;">
          ${q.id}
          <div style="font-size:0.75rem; color:#7f8c8d; font-weight:normal; margin-top:4px;">(${matchedProjects.length} โครงการ)</div>
        </td>
        <td style="padding:12px; border:1px solid #ecf0f1; font-weight:500; color:#2c3e50; line-height:1.5;">${indent}${q.name}</td>
        <td style="padding:12px; border:1px solid #ecf0f1;">${projBullets}</td>
      </tr>
    `;
  });
  view1Html += `</tbody></table></div>`;

  // 🎯 มุมมองที่ 2: เรียงตามโครงการ พร้อมรายละเอียดตัวบ่งชี้ (By Project)
  let view2Html = `
    <div style="background:white; border-radius:8px; overflow:hidden; box-shadow:0 2px 6px rgba(0,0,0,0.08);">
      <table style="width:100%; border-collapse:collapse; font-size:0.95rem;">
        <thead>
          <tr style="background:#27ae60; color:white;">
            <th style="padding:14px; border:1px solid #d9e2ec; width:15%; text-align:center;">รหัสโครงการ</th>
            <th style="padding:14px; border:1px solid #d9e2ec; width:35%; text-align:left;">ชื่อโครงการ / กลุ่มบริหาร</th>
            <th style="padding:14px; border:1px solid #d9e2ec; width:50%; text-align:left;">มาตรฐานและประเด็นพิจารณาที่ตอบสนอง (พร้อมรายละเอียด)</th>
          </tr>
        </thead>
        <tbody>
  `;

  projList.forEach(p => {
     let qaBullets = '';
     if (p.qaIds && p.qaIds.trim() !== '') {
        let ids = p.qaIds.split(',').map(s => s.trim()).filter(s => s !== '');
        let matchedQAs = ids.map(id => {
            let foundQa = qaList.find(q => String(q.id).trim() === id);
            return foundQa 
              ? `<div style="margin-bottom:8px; padding:8px 12px; background:#f4fbf7; border-left:4px solid #2ecc71; border-radius:4px; line-height:1.4;">
                   <span style="background:#27ae60; color:white; padding:2px 6px; border-radius:4px; font-size:0.8rem; font-weight:bold; margin-right:6px;">${foundQa.id}</span>
                   <span style="color:#2c3e50; font-weight:500;">${foundQa.name}</span>
                 </div>` 
              : `<div style="margin-bottom:8px; padding:8px 12px; background:#f4f6f8; border-left:4px solid #bdc3c7; border-radius:4px;">
                   <b style="color:#7f8c8d;">[${id}]</b> <span style="color:#95a5a6;">(ไม่พบคำอธิบายในฐานข้อมูล)</span>
                 </div>`;
        });
        qaBullets = matchedQAs.join('');
     } else {
        qaBullets = `<div style="color:#e74c3c; font-style:italic; padding:8px;"><i class="fas fa-exclamation-circle"></i> ยังไม่ได้ระบุมาตรฐานที่ตอบสนอง</div>`;
     }

     view2Html += `
      <tr style="border-bottom:1px solid #ecf0f1; vertical-align:top; background:white;">
        <td style="padding:12px; border:1px solid #ecf0f1; font-weight:bold; color:#8e44ad; text-align:center;">${p.id}</td>
        <td style="padding:12px; border:1px solid #ecf0f1;">
          <div style="font-weight:bold; color:#2c3e50; font-size:1rem; margin-bottom:4px;">${p.name}</div>
          <span style="background:#eaf2f8; color:#2980b9; padding:3px 8px; border-radius:12px; font-size:0.8rem; font-weight:bold;">
            <i class="fas fa-building"></i> ${p.deptName || 'ไม่ระบุกลุ่มงาน'}
          </span>
        </td>
        <td style="padding:12px; border:1px solid #ecf0f1;">${qaBullets}</td>
      </tr>
     `;
  });
  view2Html += `</tbody></table></div>`;

  // 🎯 ประกอบร่าง Dashboard + ปุ่มสลับ 2 มุมมอง
  let totalStandards = qaList.length;
  let riskStandards = totalStandards - coveredStandards;
  
  container.innerHTML = `
    <!-- การ์ดสรุปความครอบคลุม -->
    <div style="display:flex; gap:15px; margin-bottom:20px; flex-wrap:wrap;">
       <div style="flex:1; min-width:200px; background:linear-gradient(135deg, #3498db, #2980b9); color:white; padding:18px; border-radius:10px; box-shadow:0 4px 10px rgba(0,0,0,0.08); text-align:center;">
          <div style="font-size:0.95rem; opacity:0.9; margin-bottom:5px;"><i class="fas fa-list-ol"></i> ประเด็นพิจารณาทั้งหมด</div>
          <div style="font-size:2rem; font-weight:bold;">${totalStandards} <span style="font-size:1rem; font-weight:normal;">ประเด็น</span></div>
       </div>
       <div style="flex:1; min-width:200px; background:linear-gradient(135deg, #2ecc71, #27ae60); color:white; padding:18px; border-radius:10px; box-shadow:0 4px 10px rgba(0,0,0,0.08); text-align:center;">
          <div style="font-size:0.95rem; opacity:0.9; margin-bottom:5px;"><i class="fas fa-check-circle"></i> มีโครงการรองรับแล้ว</div>
          <div style="font-size:2rem; font-weight:bold;">${coveredStandards} <span style="font-size:1rem; font-weight:normal;">ประเด็น</span></div>
       </div>
       <div style="flex:1; min-width:200px; background:linear-gradient(135deg, ${riskStandards > 0 ? '#e74c3c, #c0392b' : '#95a5a6, #7f8c8d'}); color:white; padding:18px; border-radius:10px; box-shadow:0 4px 10px rgba(0,0,0,0.08); text-align:center;">
          <div style="font-size:0.95rem; opacity:0.9; margin-bottom:5px;"><i class="fas fa-exclamation-triangle"></i> จุดเสี่ยง (ยังไม่มีโครงการรองรับ)</div>
          <div style="font-size:2rem; font-weight:bold;">${riskStandards} <span style="font-size:1rem; font-weight:normal;">ประเด็น</span></div>
       </div>
    </div>
    
    <!-- ปุ่มสลับ View 1 และ View 2 พร้อมปุ่ม Export -->
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:15px; background:#f8f9fa; padding:12px 15px; border-radius:8px; border:1px solid #e0e6ed; flex-wrap:wrap; gap:10px;">
      <div style="display:flex; gap:10px; flex-wrap:wrap;">
        <button id="btn-qa-v1" onclick="document.getElementById('qa-view-1').style.display='block'; document.getElementById('qa-view-2').style.display='none'; this.style.background='#2980b9'; this.style.color='white'; document.getElementById('btn-qa-v2').style.background='white'; document.getElementById('btn-qa-v2').style.color='#555';" style="background:#2980b9; color:white; border:1px solid #2980b9; padding:8px 18px; border-radius:6px; cursor:pointer; font-family:'Kanit'; font-weight:bold; transition:0.2s;">
          <i class="fas fa-layer-group"></i> มุมมองที่ 1: เรียงตามมาตรฐาน/ประเด็นพิจารณา
        </button>
        
        <button id="btn-qa-v2" onclick="document.getElementById('qa-view-1').style.display='none'; document.getElementById('qa-view-2').style.display='block'; this.style.background='#27ae60'; this.style.color='white'; document.getElementById('btn-qa-v1').style.background='white'; document.getElementById('btn-qa-v1').style.color='#555';" style="background:white; color:#555; border:1px solid #bdc3c7; padding:8px 18px; border-radius:6px; cursor:pointer; font-family:'Kanit'; font-weight:bold; transition:0.2s;">
          <i class="fas fa-project-diagram"></i> มุมมองที่ 2: เรียงตามโครงการ (พร้อมคำอธิบายตัวบ่งชี้)
        </button>
      </div>

      <!-- 🌟 ปุ่มส่งออกรายงานสรุปตามมาตรฐาน -->
      <div style="display:flex; gap:8px;">
        <button onclick="exportQASummaryReport('print')" style="background:#8e44ad; color:white; border:none; padding:8px 15px; border-radius:6px; cursor:pointer; font-family:'Kanit'; font-weight:bold; box-shadow:0 2px 4px rgba(0,0,0,0.1);">
          <i class="fas fa-print"></i> พิมพ์ / PDF (A4)
        </button>
        <button onclick="exportQASummaryReport('excel')" style="background:#1e8449; color:white; border:none; padding:8px 15px; border-radius:6px; cursor:pointer; font-family:'Kanit'; font-weight:bold; box-shadow:0 2px 4px rgba(0,0,0,0.1);">
          <i class="fas fa-file-excel"></i> ส่งออก Excel
        </button>
      </div>
    </div>

    <!-- ตารางแสดงผล -->
    <div id="qa-view-1" style="display:block;">${view1Html}</div>
    <div id="qa-view-2" style="display:none;">${view2Html}</div>
  `;
}


// ----------------------------------------------------
// 🌟 แท็บ 1: วาดตาราง บันทึกแบบรายโครงการ
// ----------------------------------------------------
function renderQAMappingTable(data) {
  const tbody = document.getElementById('qa-mapping-tbody');
  if(!tbody) return;
  
  let qaList = data.qa.sort((a, b) => a.id.localeCompare(b.id));
  let qaOptions = '<option value="">-- ไม่ได้ระบุ --</option>';
  qaList.forEach(q => { 
    let indent = '';
    if (q.level == 2) indent = '&nbsp;&nbsp;&nbsp;├─ ';
    if (q.level == 3) indent = '&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;└─ ';
    qaOptions += `<option value="${q.id}">[${q.id}] ${indent}${q.name}</option>`; 
  });

  if(data.projects.length === 0) {
    tbody.innerHTML = '<tr><td colspan="3" style="text-align:center; padding:20px; color:#95a5a6;">ยังไม่มีโครงการที่ผ่านการอนุมัติในระบบ</td></tr>';
    return;
  }

  let html = '';
  data.projects.forEach(p => {
    html += `
      <tr style="border-bottom:1px solid #eee;">
        <td style="padding:10px; color:#d35400; font-weight:bold;">${p.id}</td>
        <td style="padding:10px; font-weight:bold; color:#2c3e50;">${p.name}</td>
        <td style="padding:10px;">
          <select multiple class="qa-mapping-select" data-pid="${p.id}" style="width:100%; padding:6px; border:1px solid #ccc; border-radius:4px; font-family:'Kanit'; height:120px;">
            ${qaOptions}
          </select>
        </td>
      </tr>
    `;
  });
  tbody.innerHTML = html;
  
  data.projects.forEach(p => {
    const sel = document.querySelector(`.qa-mapping-select[data-pid="${p.id}"]`);
    if(sel && p.qaIds) {
      let savedIds = p.qaIds.split(',').map(s => s.trim());
      for(let i=0; i<sel.options.length; i++) {
        if(savedIds.includes(sel.options[i].value)) sel.options[i].selected = true;
      }
    }
  });
}


function submitQAMapping() {
  const selects = document.querySelectorAll('.qa-mapping-select');
  let mappingData = {};
  
  selects.forEach(sel => { 
    let selectedValues = Array.from(sel.selectedOptions).map(opt => opt.value).filter(val => val !== "");
    mappingData[sel.getAttribute('data-pid')] = selectedValues.join(', '); 
  });

  const btn = document.getElementById('btn-save-qa-map');
  btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> กำลังบันทึก...'; btn.disabled = true;

  google.script.run
    .withSuccessHandler(function(res) {
      showAppSwal(res.message);
      btn.innerHTML = '<i class="fas fa-save"></i> บันทึกข้อมูล QA'; btn.disabled = false;
      loadQAStructure(); // รีโหลดข้อมูลใหม่เพื่อให้แท็บอื่นอัปเดตตาม
    })
    .withFailureHandler(function(err) {
      showAppSwal("ผิดพลาด: " + err.message);
      btn.innerHTML = '<i class="fas fa-save"></i> บันทึกข้อมูล QA'; btn.disabled = false;
    })
    .saveQAProjectMapping(mappingData);
}


// ----------------------------------------------------
// 🌟 แท็บ 2: วาดตาราง บันทึกแบบรายมาตรฐาน (ตัวชี้วัด -> โครงการ)
// ----------------------------------------------------
function renderQAByStdTable(data) {
  const tbody = document.getElementById('qa-std-mapping-tbody');
  if(!tbody) return;
  
  let projOptions = '<option value="">-- ไม่ได้ระบุ --</option>';
  data.projects.forEach(p => { 
    projOptions += `<option value="${p.id}">[${p.id}] ${p.name}</option>`; 
  });

  let qaList = data.qa.sort((a, b) => a.id.localeCompare(b.id));
  let html = '';
  
  qaList.forEach(q => {
    let indent = '';
    if (q.level == 2) indent = '&nbsp;&nbsp;&nbsp;├─ ';
    if (q.level == 3) indent = '&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;└─ ';
    
    html += `
      <tr style="border-bottom:1px solid #eee;">
        <td style="padding:10px; color:#2980b9; font-weight:bold;">${q.id}</td>
        <td style="padding:10px;">${indent}${q.name}</td>
        <td style="padding:10px;">
          <select multiple class="qa-std-select" data-qa="${q.id}" style="width:100%; padding:6px; border:1px solid #ccc; border-radius:4px; font-family:'Kanit'; height:100px;">
            ${projOptions}
          </select>
        </td>
      </tr>
    `;
  });
  tbody.innerHTML = html;

  // นำข้อมูลที่เคยบันทึกไว้ มาติ๊กเลือกให้อัตโนมัติ
  data.qa.forEach(q => {
    const sel = document.querySelector(`.qa-std-select[data-qa="${q.id}"]`);
    if(sel) {
      data.projects.forEach(p => {
         if(p.qaIds) {
            let savedIds = p.qaIds.split(',').map(s => s.trim());
            if(savedIds.includes(q.id)) {
               for(let i=0; i<sel.options.length; i++) {
                 if(sel.options[i].value === p.id) sel.options[i].selected = true;
               }
            }
         }
      });
    }
  });
}


// 🌟 ตัวนี้คือความมหัศจรรย์: เราแปลงข้อมูลที่เลือกจากหน้าจอ กลับไปเป็นรูปแบบ ProjectID ก่อนเซฟ!
function submitQAMappingByStd() {
  if(!globalQAData) return;
  
  let projMap = {};
  // เคลียร์ค่า Projects ทุกตัวให้ว่างเปล่าก่อน
  globalQAData.projects.forEach(p => projMap[p.id] = []);

  // วนลูปอ่านค่าที่เลือกจาก Dropdown ของแต่ละมาตรฐาน
  const selects = document.querySelectorAll('.qa-std-select');
  selects.forEach(sel => {
    let qaId = sel.getAttribute('data-qa');
    Array.from(sel.selectedOptions).forEach(opt => {
      let pid = opt.value;
      if(pid && projMap[pid] !== undefined) {
         projMap[pid].push(qaId); // ยัด QA ID กลับเข้าไปใน Array ของ Project นั้นๆ
      }
    });
  });

  // แปลง Array กลับเป็น Comma-separated
  let finalMapping = {};
  for(let pid in projMap) {
     finalMapping[pid] = projMap[pid].join(', ');
  }

  const btn = document.getElementById('btn-save-qa-std');
  btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> กำลังบันทึก...'; btn.disabled = true;

  // ส่งไปเซฟด้วยฟังก์ชันหลังบ้านเดิมได้เลย!
  google.script.run
    .withSuccessHandler(function(res) {
      showAppSwal(res.message);
      btn.innerHTML = '<i class="fas fa-save"></i> บันทึกข้อมูล QA'; btn.disabled = false;
      loadQAStructure(); // รีโหลดข้อมูล
    })
    .withFailureHandler(function(err) {
      showAppSwal("ผิดพลาด: " + err.message);
      btn.innerHTML = '<i class="fas fa-save"></i> บันทึกข้อมูล QA'; btn.disabled = false;
    })
    .saveQAProjectMapping(finalMapping);
}

    // ==========================================
// 🌟 ฟังก์ชันเปิดหน้าต่างตาราง AI วิเคราะห์เอกสารเชื่อมโยงกลยุทธ์ & QA
// ==========================================
let currentAIMappingData = [];

  let fullMappingChoices = {};


  function startAIDocMappingAnalysis() {
    Swal.fire({
      title: 'หุ่นยนต์ AI กำลังเปิดอ่านไฟล์เอกสาร...',
      html: 'ระบบกำลังดึง <b>วัตถุประสงค์และเป้าหมาย</b> จากไฟล์ Google Docs ของทุกโครงการ<br>เพื่อวิเคราะห์จับคู่กลยุทธ์และมาตรฐาน QA (ใช้เวลาประมาณ 15-30 วินาที)',
      allowOutsideClick: false,
      didOpen: () => { Swal.showLoading(); }
    });

    google.script.run
      .withSuccessHandler(function(res) {
        Swal.close();
        renderAIMappingModal(res);
      })
      .withFailureHandler(function(err) {
        Swal.fire('เกิดข้อผิดพลาด', err.message, 'error');
      })
      .analyzeProjectsWithAIForMapping();
  }


function renderAIMappingModal(data) {
    currentAIMappingData = data.projects;
    fullMappingChoices = data;
    const oldModal = document.getElementById('aiMappingModal');
    if (oldModal) oldModal.remove();

    const buildMpOptions = (selectedId) => {
      let opts = `<option value="">-- ไม่ระบุ --</option>`;
      (data.mpChoices || []).forEach(m => {
        let sf = (data.sfChoices || []).find(s => s.id === m.sfId);
        let sfLabel = sf ? `[${sf.id}] ` : '';
        let isSel = (m.id === selectedId) ? 'selected' : '';
        opts += `<option value="${m.id}" ${isSel}>${sfLabel}${m.id}: ${m.name}</option>`;
      });
      return opts;
    };

    let rowsHtml = '';
    data.projects.forEach((p, idx) => {
      rowsHtml += `
        <tr style="border-bottom: 1px solid #eee;">
          <td style="padding:10px; font-weight:bold; color:#2c3e50; white-space:nowrap;">${p.id}</td>
          <td style="padding:10px;">
            <div style="font-weight:bold; color:#8e44ad;">${p.name}</div>
            <div style="font-size:0.8rem; color:#7f8c8d;">👤 ${p.owner}</div>
          </td>
          <td style="padding:10px; font-size:0.85rem; color:#34495e; max-width:280px;">
            <b>🎯 วัตถุประสงค์ที่ดึงได้:</b> ${p.extractedObj}<br>
            <span style="color:#16a085;"><b>💡 สรุปจาก AI:</b> ${p.aiSummary}</span>
          </td>
          <td style="padding:10px;">
            <select id="ai-mp-${idx}" style="width:100%; padding:6px; border:1px solid #bdc3c7; border-radius:4px; font-family:'Kanit'; font-size:0.85rem;">
              ${buildMpOptions(p.suggestedMpId)}
            </select>
          </td>
          <td style="padding:10px;">
            <input type="text" id="ai-qa-${idx}" value="${p.suggestedQaIds}" placeholder="เช่น 1.1, 2.1" style="width:100%; padding:6px; border:1px solid #bdc3c7; border-radius:4px; font-family:'Kanit'; font-size:0.85rem; box-sizing:border-box;">
          </td>
          <td style="padding:10px; font-size:0.8rem; color:#555; background:#fcf8e3;">
            <i class="fas fa-lightbulb" style="color:#f39c12;"></i> ${p.aiReason}
          </td>
        </tr>
      `;
    });

    const modal = document.createElement('div');
    modal.id = 'aiMappingModal';
    modal.style.cssText = "position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.75); z-index:99999; display:flex; justify-content:center; align-items:center;";
    
    modal.innerHTML = `
      <div style="background:white; width:95%; max-width:1300px; height:88vh; border-radius:10px; display:flex; flex-direction:column; overflow:hidden; font-family:'Kanit', sans-serif;">
        <div style="background:linear-gradient(135deg, #8e44ad, #2980b9); color:white; padding:15px 20px; display:flex; justify-content:space-between; align-items:center;">
          <h3 style="margin:0;"><i class="fas fa-magic"></i> ตารางผลวิเคราะห์เอกสาร Google Docs เชื่อมโยงกลยุทธ์และมาตรฐาน QA</h3>
          <button onclick="document.getElementById('aiMappingModal').remove()" style="background:none; border:none; color:white; font-size:1.6rem; cursor:pointer;">&times;</button>
        </div>
        <div style="padding:15px 20px; overflow-y:auto; flex:1;">
          <table style="width:100%; border-collapse:collapse; text-align:left;">
            <thead>
              <tr style="background:#34495e; color:white; font-size:0.9rem;">
                <th style="padding:10px; width:90px;">รหัส</th>
                <th style="padding:10px; width:200px;">ชื่อโครงการ</th>
                <th style="padding:10px; width:280px;">ข้อมูลที่ดึงจากไฟล์ Docs</th>
                <th style="padding:10px; width:240px;">กลยุทธ์ / โครงการหลัก (AI เลือกให้)</th>
                <th style="padding:10px; width:140px;">รหัสมาตรฐาน QA</th>
                <th style="padding:10px;">เหตุผลวิเคราะห์โดย AI</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
        <div style="padding:15px 20px; background:#f4f6f8; display:flex; justify-content:space-between; align-items:center; border-top:1px solid #ddd;">
          <div style="display:flex; gap:10px;">
            <button onclick="exportAIMappingTableToExcel()" style="background:#2980b9; color:white; border:none; padding:10px 18px; border-radius:6px; cursor:pointer; font-family:'Kanit'; font-weight:bold;">
              <i class="fas fa-file-excel"></i> ส่งออก Excel
            </button>
            <button onclick="exportAIMappingTableToPDF()" style="background:#e74c3c; color:white; border:none; padding:10px 18px; border-radius:6px; cursor:pointer; font-family:'Kanit'; font-weight:bold;">
              <i class="fas fa-file-pdf"></i> ส่งออก PDF (แนบแผนปฏิบัติการ)
            </button>
          </div>
          <div>
            <button onclick="document.getElementById('aiMappingModal').remove()" style="background:#95a5a6; color:white; border:none; padding:10px 20px; border-radius:6px; cursor:pointer; font-family:'Kanit'; margin-right:10px;">ยกเลิก</button>
            <button onclick="confirmSaveAIMapping()" style="background:#27ae60; color:white; border:none; padding:10px 25px; border-radius:6px; cursor:pointer; font-family:'Kanit'; font-weight:bold;">
              <i class="fas fa-save"></i> บันทึกการจับคู่ทั้งหมดลงฐานข้อมูล
            </button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
  }


function confirmSaveAIMapping() {
    let payload = currentAIMappingData.map((p, idx) => ({
      id: p.id,
      mpId: document.getElementById(`ai-mp-${idx}`).value.trim(),
      qaIds: document.getElementById(`ai-qa-${idx}`).value.trim()
    }));

    Swal.fire({ title: 'กำลังบันทึกข้อมูล...', allowOutsideClick: false, didOpen: () => { Swal.showLoading(); }});

    google.script.run
      .withSuccessHandler(function(res) {
        document.getElementById('aiMappingModal').remove();
        Swal.fire('สำเร็จ!', res.message, 'success');
        if (typeof loadQAStructure === 'function') loadQAStructure();
        if (typeof loadStrategyStructure === 'function') loadStrategyStructure(true);
      })
      .withFailureHandler(function(err) {
        Swal.fire('เกิดข้อผิดพลาด', err.message, 'error');
      })
      .saveBatchAIMapping(payload);
  }


function exportAIMappingTableToExcel() {
    let html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"></head><body><table border="1">
      <tr style="background:#34495e; color:white; font-weight:bold;">
        <th>รหัสโครงการ</th><th>ชื่อโครงการ</th><th>ผู้รับผิดชอบ</th><th>วัตถุประสงค์ (จากไฟล์ Docs)</th><th>สรุปใจความสำคัญ</th><th>รหัสโครงการหลัก (MP)</th><th>รหัสมาตรฐาน QA</th><th>เหตุผลวิเคราะห์โดย AI</th>
      </tr>`;
    currentAIMappingData.forEach((p, idx) => {
      let mpVal = document.getElementById(`ai-mp-${idx}`).value;
      let qaVal = document.getElementById(`ai-qa-${idx}`).value;
      html += `<tr><td>${p.id}</td><td>${p.name}</td><td>${p.owner}</td><td>${p.extractedObj}</td><td>${p.aiSummary}</td><td>${mpVal}</td><td>${qaVal}</td><td>${p.aiReason}</td></tr>`;
    });
    html += `</table></body></html>`;
    const blob = new Blob([html], { type: 'application/vnd.ms-excel' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `ตารางเชื่อมโยงกลยุทธ์และQA_${new Date().getTime()}.xls`;
    a.click();
  }

// ==========================================
// 🌟 ฟังก์ชันส่งออกตารางเชื่อมโยงกลยุทธ์และ QA เป็น PDF (สำหรับแนบเล่มแผนปฏิบัติการ)
// ==========================================
function exportAIMappingTableToPDF() {
    if (!currentAIMappingData || currentAIMappingData.length === 0) return;
    let rowsHtml = '';
    currentAIMappingData.forEach((p, idx) => {
      let mpId = document.getElementById(`ai-mp-${idx}`).value.trim();
      let qaIds = document.getElementById(`ai-qa-${idx}`).value.trim();
      let mpObj = (fullMappingChoices.mpChoices || []).find(m => m.id === mpId);
      let sfObj = mpObj ? (fullMappingChoices.sfChoices || []).find(s => s.id === mpObj.sfId) : null;
      let strategyFullText = mpObj ? `${sfObj ? `<b>${sfObj.name}</b><br>` : ''}${mpObj.id}: ${mpObj.name}` : '-';

      rowsHtml += `<tr>
        <td style="text-align:center;">${idx + 1}</td>
        <td style="text-align:center; font-weight:bold; white-space:nowrap;">${p.id}</td>
        <td><b>${p.name}</b><br><span style="font-size:12pt; color:#444;">ผู้รับผิดชอบ: ${p.owner}</span></td>
        <td>${p.extractedObj}</td>
        <td>${strategyFullText}</td>
        <td style="text-align:center; font-weight:bold;">${qaIds || '-'}</td>
      </tr>`;
    });

    const printWindow = window.open('', '_blank', 'width=1200,height=850');
    const pdfHtml = `<!DOCTYPE html><html lang="th"><head><meta charset="UTF-8"><title>ตารางความเชื่อมโยงแผนปฏิบัติการ</title>
      <link href="https://fonts.googleapis.com/css2?family=Sarabun:wght@400;600;700&display=swap" rel="stylesheet">
      <style>
        @page { size: A4 landscape; margin: 12mm 15mm; }
        body { font-family: 'Sarabun', sans-serif; font-size: 13pt; line-height: 1.4; color: #000; margin: 0; padding: 0; }
        table { width: 100%; border-collapse: collapse; }
        tr { page-break-inside: avoid; }
        thead { display: table-header-group; }
        th, td { border: 1px solid #000; padding: 6px 8px; vertical-align: top; font-size: 12.5pt; }
        th { background-color: #f0f3f5 !important; -webkit-print-color-adjust: exact; text-align: center; font-weight: 700; }
        .no-print-bar { background: #2c3e50; color: white; padding: 12px 20px; display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
        @media print { .no-print-bar { display: none !important; } }
      </style></head><body>
      <div class="no-print-bar">
        <div>💡 เลือก Destination เป็น <b>Save as PDF</b> และตั้งค่า Layout เป็น <b>Landscape (แนวนอน)</b></div>
        <button onclick="window.print()" style="background:#e74c3c; color:white; border:none; padding:8px 16px; border-radius:4px; cursor:pointer; font-weight:bold;">🖨️ บันทึกเป็น PDF</button>
      </div>
      <h2 style="text-align:center; font-size:16pt; margin:0 0 15px 0;">ตารางวิเคราะห์ความเชื่อมโยงโครงการตามแผนปฏิบัติการประจำปี กับยุทธศาสตร์และมาตรฐานการศึกษา</h2>
      <table><thead><tr>
        <th style="width:5%;">ลำดับ</th><th style="width:10%;">รหัสโครงการ</th><th style="width:22%;">ชื่อโครงการ / ผู้รับผิดชอบ</th>
        <th style="width:28%;">วัตถุประสงค์หลัก</th><th style="width:23%;">ความสอดคล้องด้านกลยุทธ์</th><th style="width:12%;">มาตรฐาน QA</th>
      </tr></thead><tbody>${rowsHtml}</tbody></table>
      <scr` + `ipt>window.onload = function() { setTimeout(function() { window.print(); }, 800); };</scr` + `ipt>
      </body></html>`;
    printWindow.document.open();
    printWindow.document.write(pdfHtml);
    printWindow.document.close();
  }

// ==========================================
// 🌟 ฟังก์ชันดาวน์โหลด Excel สำหรับให้ AI จับคู่ (AI Mapping)
// ==========================================
function exportAIMappingExcel(forcedYear) {
    Swal.fire({
        title: 'กำลังสกัดข้อมูลจากเอกสาร...',
        text: 'ระบบกำลังเปิดอ่านไฟล์โครงการทั้งหมด อาจใช้เวลา 1-2 นาที โปรดรอสักครู่',
        allowOutsideClick: false,
        didOpen: () => Swal.showLoading(),
        customClass: { container: 'kanit-font' }
    });

    const ensureXLSXStyleLoaded = (callback) => {
        if (window.isXlsxStyleLoaded === true) {
            callback();
        } else {
            const script = document.createElement('script');
            script.src = "https://cdn.jsdelivr.net/npm/xlsx-js-style@1.2.0/dist/xlsx.bundle.js";
            script.onload = () => { window.isXlsxStyleLoaded = true; callback(); };
            document.head.appendChild(script);
        }
    };

    let activeYear = forcedYear || document.getElementById('rep-year-filter')?.value || (typeof getDefaultYear === 'function' ? getDefaultYear() : "70");

    google.script.run
      .withSuccessHandler(function(data) {
          ensureXLSXStyleLoaded(() => {
              Swal.close();
              buildAIMappingWorkbook(data);
          });
      })
      .withFailureHandler(function(err) {
          Swal.close();
          Swal.fire("เกิดข้อผิดพลาด", err.message, "error");
      })
      .extractDataForAIMapping(activeYear);
}


function buildAIMappingWorkbook(data) {
    const wb = XLSX.utils.book_new();
    const fontName = "TH Sarabun New";
    
    const styleHeader = { font: { name: fontName, sz: 14, bold: true, color: { rgb: "FFFFFF" } }, fill: { fgColor: { rgb: "8E44AD" } }, alignment: { horizontal: "center", vertical: "center" }, border: { top: { style: "thin" }, bottom: { style: "thin" }, left: { style: "thin" }, right: { style: "thin" } } };
    const styleHeader2 = { font: { name: fontName, sz: 14, bold: true, color: { rgb: "FFFFFF" } }, fill: { fgColor: { rgb: "2980B9" } }, alignment: { horizontal: "center", vertical: "center" }, border: { top: { style: "thin" }, bottom: { style: "thin" }, left: { style: "thin" }, right: { style: "thin" } } };
    const styleHeader3 = { font: { name: fontName, sz: 14, bold: true, color: { rgb: "FFFFFF" } }, fill: { fgColor: { rgb: "27AE60" } }, alignment: { horizontal: "center", vertical: "center" }, border: { top: { style: "thin" }, bottom: { style: "thin" }, left: { style: "thin" }, right: { style: "thin" } } };
    const styleCell = { font: { name: fontName, sz: 13 }, alignment: { vertical: "top", wrapText: true }, border: { top: { style: "thin" }, bottom: { style: "thin" }, left: { style: "thin" }, right: { style: "thin" } } };
    
    // ---- แท็บ 1: โครงการ ----
    let projRows = [
        [{ v: "รหัสโครงการ", s: styleHeader }, { v: "ชื่อโครงการ", s: styleHeader }, { v: "วัตถุประสงค์", s: styleHeader }, { v: "เป้าหมาย (คุณภาพ)", s: styleHeader }, { v: "เป้าหมาย (ปริมาณ)", s: styleHeader }]
    ];
    data.projects.forEach(p => {
        projRows.push([
            { v: p.id, s: { ...styleCell, alignment: { horizontal: "center", vertical: "top" } } },
            { v: p.name, s: styleCell },
            { v: p.objective, s: styleCell },
            { v: p.qualGoal, s: styleCell },
            { v: p.quanGoal, s: styleCell }
        ]);
    });
    const wsProj = XLSX.utils.aoa_to_sheet(projRows);
    wsProj['!cols'] = [{ wch: 15 }, { wch: 40 }, { wch: 50 }, { wch: 40 }, { wch: 40 }];
    XLSX.utils.book_append_sheet(wb, wsProj, "ข้อมูลโครงการ");

    // ---- แท็บ 2: โครงการหลัก (Master Plans) ----
    let mpRows = [
        [{ v: "รหัสโครงการหลัก (MP)", s: styleHeader2 }, { v: "ชื่อโครงการหลัก", s: styleHeader2 }, { v: "คำอธิบาย/รายละเอียด", s: styleHeader2 }]
    ];
    data.masterPlans.forEach(mp => {
        mpRows.push([
            { v: mp.id, s: { ...styleCell, alignment: { horizontal: "center", vertical: "top" } } },
            { v: mp.name, s: styleCell },
            { v: mp.desc, s: styleCell }
        ]);
    });
    const wsMp = XLSX.utils.aoa_to_sheet(mpRows);
    wsMp['!cols'] = [{ wch: 20 }, { wch: 50 }, { wch: 60 }];
    XLSX.utils.book_append_sheet(wb, wsMp, "โครงการหลัก (Master Plans)");

    // 🌟 ---- แท็บ 3: มาตรฐาน QA ----
    let qaRows = [
        [{ v: "รหัสตัวชี้วัด QA", s: styleHeader3 }, { v: "ชื่อตัวชี้วัด/มาตรฐานการศึกษา", s: styleHeader3 }]
    ];
    data.qaStandards.forEach(qa => {
        qaRows.push([
            { v: qa.id, s: { ...styleCell, alignment: { horizontal: "center", vertical: "top" } } },
            { v: qa.name, s: styleCell }
        ]);
    });
    const wsQa = XLSX.utils.aoa_to_sheet(qaRows);
    wsQa['!cols'] = [{ wch: 20 }, { wch: 80 }];
    XLSX.utils.book_append_sheet(wb, wsQa, "มาตรฐาน QA");

    XLSX.writeFile(wb, `ข้อมูลสำหรับ_AI_จับคู่โครงการและQA_${new Date().getTime()}.xlsx`);
}




function selectQAProject(pid) {
    qaCurrentSelectedId = pid;
    renderQAList(); // รีเฟรชฝั่งซ้ายเพื่อทำแถบสี
    
    let p = qaGlobalProjects.find(x => x.id === pid);
    if(!p) return;

    // ซ่อนกล่อง "รอเลือกโครงการ..." และแสดงคอลัมน์ กลาง+ขวา
    document.getElementById('qa-empty-doc').style.display = 'none';
    document.getElementById('qa-empty-std').style.display = 'none';
    document.getElementById('qa-detail-doc').style.display = 'flex';
    document.getElementById('qa-detail-std').style.display = 'flex';
    
    // ใส่ข้อมูลในคอลัมน์กลาง
    document.getElementById('qa-dt-id').innerText = p.id;
    document.getElementById('qa-dt-name').innerText = p.name;
    document.getElementById('qa-dt-dept').innerText = p.deptName || 'ไม่ระบุ';
    document.getElementById('qa-dt-docid').value = p.docId || ''; 

    // ดึงข้อมูล Checkbox ในคอลัมน์ขวา
    let chks = document.querySelectorAll('.qa-std-chk');
    let savedQA = (p.qaIds || "").split(',').map(x => x.trim());
    chks.forEach(chk => { chk.checked = savedQA.includes(chk.value); });

    // สั่งหุ่นยนต์ดึงข้อมูลเอกสารมาโชว์ที่คอลัมน์กลาง
    fetchDocSnippetForQA();
}


function fetchDocSnippetForQA() {
    let docId = document.getElementById('qa-dt-docid').value;
    let contentBox = document.getElementById('qa-doc-content');
    
    if(!docId) { 
        contentBox.innerHTML = '<span style="color:#e74c3c;"><i class="fas fa-exclamation-circle"></i> โครงการนี้ยังไม่มีไฟล์เอกสารอ้างอิงในระบบ</span>'; 
        return; 
    }

    contentBox.innerHTML = '<div style="color:#3498db; font-weight:bold;"><i class="fas fa-spinner fa-spin"></i> กำลังอ่านเอกสารเพื่อดึงข้อมูลที่มา วัตถุประสงค์ และเป้าหมาย...</div>';

    google.script.run
    .withSuccessHandler(function(text) {
        contentBox.innerHTML = text ? text : '<em style="color:#7f8c8d;">ไม่พบข้อมูลหัวข้อที่มา หรือเป้าหมายในเอกสาร</em>';
    })
    .withFailureHandler(function(err) {
        contentBox.innerHTML = `<span style="color:red;"><i class="fas fa-exclamation-triangle"></i> เกิดข้อผิดพลาดในการดึงเอกสาร: ${err.message}</span>`;
    })
    .getProjectDocSnippet(docId); 
}


function saveQAMapping() {
    let pid = document.getElementById('qa-dt-id').innerText;
    let chks = document.querySelectorAll('.qa-std-chk:checked');
    let selectedQA = Array.from(chks).map(c => c.value).join(', ');

    let btn = document.getElementById('btn-save-qa');
    let oldBtn = btn.innerHTML;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> กำลังบันทึก...';
    btn.disabled = true;

    // สมมติว่ามีฟังก์ชันบันทึกข้อมูลอยู่แล้ว (อัปเดตลงคอลัมน์ QAStandardIDs ในชีต Projects)
    google.script.run
    .withSuccessHandler(function(res) {
        btn.innerHTML = oldBtn; btn.disabled = false;
        if(res.success) {
            Swal.fire({icon:'success', title:'บันทึกสำเร็จ', timer:1500, showConfirmButton:false});
            // อัปเดตข้อมูลใน RAM ฝั่งหน้าบ้าน
            let pIndex = qaGlobalProjects.findIndex(x => x.id === pid);
            if(pIndex > -1) qaGlobalProjects[pIndex].qaIds = selectedQA;
            renderQAList();
        } else {
            Swal.fire('เกิดข้อผิดพลาด', res.message, 'error');
        }
    })
    .withFailureHandler(function(err){
        btn.innerHTML = oldBtn; btn.disabled = false;
        Swal.fire('ระบบขัดข้อง', err.message, 'error');
    })
    .saveQAStandardMapping(pid, selectedQA);
}

// ==========================================
// 🌟 ฟังก์ชันส่งออกรายงาน QA แบบ Matrix (ไม่แสดงรหัสโครงการ ไม่แยกงานย่อย)
// ==========================================
function exportQASummaryReport(mode = 'excel', forcedYear = '') {
  if (!qaGlobalProjects || qaGlobalProjects.length === 0) {
    showAppSwal("ไม่พบข้อมูลโครงการ กรุณารอให้หน้าเว็บโหลดข้อมูลสักครู่ครับ");
    return;
  }

  const activeYear = forcedYear || document.getElementById('rep-year-filter')?.value || (typeof getDefaultYear === 'function' ? getDefaultYear() : "70");
  
  // เรียงโครงการตาม ProjectID เพื่อจัดกลุ่ม "กลุ่มบริหารงาน"
  const projList = [...qaGlobalProjects].sort((a, b) => String(a.id).localeCompare(String(b.id), undefined, { numeric: true }));

  // ชุดรหัสตัวชี้วัดตามหัวตารางในภาพ (21 คอลัมน์)
  const qaKeys = [
    '1.1.1', '1.1.2', '1.1.3', '1.1.4', '1.1.5', '1.1.6', 
    '1.2.1', '1.2.2', '1.2.3', '1.2.4', 
    '2.1', '2.2', '2.3', '2.4', '2.5', '2.6', 
    '3.1', '3.2', '3.3', '3.4', '3.5'
  ];

  // 🌟 สร้างตัวแปรอาร์เรย์สำหรับเก็บยอดรวมของแต่ละมาตรฐาน (เริ่มต้นที่ 0 ทุกช่อง)
  let qaCounts = new Array(qaKeys.length).fill(0);

  let rowsHtml = '';
  let currentDept = null;
  let runningNum = 1;

  projList.forEach(p => {
    // แยกรหัสโครงการ e.g. "70-01-05-01" -> 01=Dept (กลุ่มงาน)
    let parts = String(p.id).split('-');
    let deptCode = parts.length >= 2 ? parts[1] : '';
    let deptName = p.deptName || `กลุ่มบริหารงานรหัส ${deptCode}`;

    // 1. วาดแถวคั่น "กลุ่มบริหารงาน"
    if (currentDept !== deptCode) {
        rowsHtml += `
          <tr style="background-color: #d4e6f1; font-weight: bold;">
            <td colspan="23" style="text-align: left; padding: 6px 10px; font-size: 14pt;">กลุ่มบริหารงาน: ${deptName}</td>
          </tr>
        `;
        currentDept = deptCode;
    }

    // 2. วาดแถว "โครงการ" พร้อมติ๊กเครื่องหมายถูก (✓)
    let pQaIds = p.qaIds ? p.qaIds.split(',').map(s => s.trim()) : [];
    
    let checkCells = qaKeys.map((key, index) => {
        let isMatch = pQaIds.includes(key);
        if (isMatch) {
            // 🌟 ถ้าระบบเจอว่าโครงการนี้ตอบสนองมาตรฐานข้อไหน ให้บวก 1 เข้าไปในตะกร้านับยอดรวม
            qaCounts[index]++;
            return `<td style="text-align: center; vertical-align: middle;"><span style="color:#27ae60; font-size:16pt;">&#10003;</span></td>`;
        }
        return `<td style="text-align: center; vertical-align: middle;"></td>`;
    }).join('');

    rowsHtml += `
      <tr>
        <td style="text-align: center; vertical-align: middle;">${runningNum++}</td>
        <td style="text-align: left; vertical-align: middle; padding: 4px 8px;">${p.name}</td>
        ${checkCells}
      </tr>
    `;
  });

  // 🌟 3. วาดแถวสรุปรวม (Summary Row) นำไปต่อท้ายตาราง 🌟
  let summaryCells = qaCounts.map(count => {
    let displayCount = count > 0 ? count : '-';
    // ถ้าช่องไหนเป็น 0 จะโชว์ขีด (-) ถ้ามีตัวเลขจะโชว์เลขสีแดงเข้ม
    return `<td style="text-align: center; vertical-align: middle; font-weight: bold; color: #c0392b; font-size: 14pt;">${displayCount}</td>`;
  }).join('');

  rowsHtml += `
    <tr style="background-color: #fdf2e9; border-top: 2px solid #2c3e50;">
      <td colspan="2" style="text-align: right; padding: 6px 15px; font-weight: bold; font-size: 14pt; color: #2c3e50;">รวมจำนวนโครงการที่ตอบสนอง (โครงการ)</td>
      ${summaryCells}
    </tr>
  `;

  // ==========================================
  // ประกอบร่าง HTML โครงสร้างตาราง
  // ==========================================
  const reportHtml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <meta charset="utf-8">
      <title>ตารางวิเคราะห์ความสอดคล้องตามมาตรฐาน QA</title>
      <style>
        table { border-collapse: collapse; width: 100%; font-family: 'TH SarabunPSK', 'TH Sarabun New', sans-serif; font-size: 14pt; }
        th, td { border: 1px solid #000000; padding: 4px; }
        th { background-color: #9b59b6; color: white; text-align: center; font-weight: bold; vertical-align: middle; }
      </style>
    </head>
    <body>
      <h2 style="text-align: center; font-size: 18pt;">ตารางวิเคราะห์ความสอดคล้องของโครงการ/กิจกรรม กับมาตรฐานการศึกษาของสถานศึกษา</h2>
      <h3 style="text-align: center; font-size: 16pt;">ประจำปีงบประมาณ พ.ศ. 25${activeYear}</h3>
      <table>
        <thead>
          <tr>
            <th rowspan="3" style="width: 4%;">ที่</th>
            <th rowspan="3" style="width: 32%;">งาน/โครงการ/กิจกรรม</th>
            <th colspan="10">มฐ. 1</th>
            <th colspan="6">มฐ. 2</th>
            <th colspan="5">มฐ. 3</th>
          </tr>
          <tr>
            <th colspan="6">1.1</th>
            <th colspan="4">1.2</th>
            <th rowspan="2" style="width: 3%;">2.1</th>
            <th rowspan="2" style="width: 3%;">2.2</th>
            <th rowspan="2" style="width: 3%;">2.3</th>
            <th rowspan="2" style="width: 3%;">2.4</th>
            <th rowspan="2" style="width: 3%;">2.5</th>
            <th rowspan="2" style="width: 3%;">2.6</th>
            <th rowspan="2" style="width: 3%;">3.1</th>
            <th rowspan="2" style="width: 3%;">3.2</th>
            <th rowspan="2" style="width: 3%;">3.3</th>
            <th rowspan="2" style="width: 3%;">3.4</th>
            <th rowspan="2" style="width: 3%;">3.5</th>
          </tr>
          <tr>
            <th style="width: 3%;">1</th><th style="width: 3%;">2</th><th style="width: 3%;">3</th>
            <th style="width: 3%;">4</th><th style="width: 3%;">5</th><th style="width: 3%;">6</th>
            <th style="width: 3%;">1</th><th style="width: 3%;">2</th><th style="width: 3%;">3</th><th style="width: 3%;">4</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>
    </body>
    </html>
  `;

  // โหมดพิมพ์ / PDF (A4 แนวนอน)
  if (mode === 'print') {
    const printWin = window.open('', '_blank', 'width=1200,height=850');
    if (!printWin) {
      showAppSwal('ถูกบล็อกป๊อปอัป กรุณาอนุญาต Pop-up เพื่อพิมพ์เอกสารครับ', 'warning');
      return;
    }
    const printHtml = `<!DOCTYPE html>
      <html lang="th">
      <head>
        <meta charset="utf-8">
        <title>ตารางวิเคราะห์ความสอดคล้องมาตรฐาน QA ปีงบประมาณ 25${activeYear}</title>
        <link href="https://fonts.googleapis.com/css2?family=Sarabun:wght@400;600;700&display=swap" rel="stylesheet">
        <style>
          @page { size: A4 landscape; margin: 10mm 12mm; }
          body { font-family: 'Sarabun', sans-serif; font-size: 11pt; color: #000; margin: 0; padding: 12px; }
          table { border-collapse: collapse; width: 100%; }
          thead { display: table-header-group; }
          tr { page-break-inside: avoid; }
          th, td { border: 1px solid #000; padding: 3px 4px; font-size: 10.5pt; }
          th { background-color: #9b59b6 !important; color: #fff !important; -webkit-print-color-adjust: exact; text-align: center; font-weight: 700; }
          .no-print { background: #2c3e50; color: #fff; padding: 10px 16px; display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; border-radius: 6px; }
          @media print { body { padding: 0; } .no-print { display: none !important; } }
        </style>
      </head>
      <body>
        <div class="no-print">
          <div><b>ตารางวิเคราะห์ความสอดคล้องตามมาตรฐาน QA ปีงบประมาณ 25${activeYear}</b> (แนะนำตั้งค่ากระดาษเป็นแนวนอน / Landscape)</div>
          <button onclick="window.print()" style="background:#27ae60; color:#fff; border:none; padding:7px 14px; border-radius:6px; cursor:pointer; font-weight:bold;">🖨️ พิมพ์ / บันทึกเป็น PDF</button>
        </div>
        <h2 style="text-align:center; font-size:15pt; margin:0 0 4px 0;">ตารางวิเคราะห์ความสอดคล้องของโครงการ/กิจกรรม กับมาตรฐานการศึกษาของสถานศึกษา</h2>
        <h3 style="text-align:center; font-size:13pt; margin:0 0 12px 0;">ประจำปีงบประมาณ พ.ศ. 25${activeYear}</h3>
        <table>
          <thead>
            <tr>
              <th rowspan="3" style="width: 4%;">ที่</th>
              <th rowspan="3" style="width: 32%;">งาน/โครงการ/กิจกรรม</th>
              <th colspan="10">มฐ. 1</th>
              <th colspan="6">มฐ. 2</th>
              <th colspan="5">มฐ. 3</th>
            </tr>
            <tr>
              <th colspan="6">1.1</th>
              <th colspan="4">1.2</th>
              <th rowspan="2" style="width: 3%;">2.1</th><th rowspan="2" style="width: 3%;">2.2</th><th rowspan="2" style="width: 3%;">2.3</th>
              <th rowspan="2" style="width: 3%;">2.4</th><th rowspan="2" style="width: 3%;">2.5</th><th rowspan="2" style="width: 3%;">2.6</th>
              <th rowspan="2" style="width: 3%;">3.1</th><th rowspan="2" style="width: 3%;">3.2</th><th rowspan="2" style="width: 3%;">3.3</th>
              <th rowspan="2" style="width: 3%;">3.4</th><th rowspan="2" style="width: 3%;">3.5</th>
            </tr>
            <tr>
              <th style="width: 3%;">1</th><th style="width: 3%;">2</th><th style="width: 3%;">3</th>
              <th style="width: 3%;">4</th><th style="width: 3%;">5</th><th style="width: 3%;">6</th>
              <th style="width: 3%;">1</th><th style="width: 3%;">2</th><th style="width: 3%;">3</th><th style="width: 3%;">4</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
        <scr` + `ipt>window.onload = function() { setTimeout(function() { window.print(); }, 700); };</scr` + `ipt>
      </body>
      </html>`;
    printWin.document.open();
    printWin.document.write(printHtml);
    printWin.document.close();
    return;
  }

  // บันทึกไฟล์ Excel
  const blob = new Blob(['\ufeff', reportHtml], { type: 'application/vnd.ms-excel;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `QA_Mapping_Matrix_ปี25${activeYear}.xls`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ==========================================
// 🌟 ฟังก์ชันสร้างตารางส่วนที่ 4 (QA) สำหรับเล่มรายงานสรุปแผนปฏิบัติการ
// ==========================================
function buildPart4QATableHtml(qaStandards, allProjects) {
  const sortedQA = [...(qaStandards || [])].sort((a, b) => String(a.id).localeCompare(String(b.id), undefined, { numeric: true }));
  const sortedProj = [...(allProjects || [])].sort((a, b) => String(a.id).localeCompare(String(b.id), undefined, { numeric: true }));

  let tbody = '';
  sortedQA.forEach(q => {
    const matched = sortedProj.filter(p => {
      if (!p.qaIds) return false;
      return String(p.qaIds).split(',').map(s => s.trim()).includes(String(q.id).trim());
    });

    const dotCount = (String(q.id).match(/\./g) || []).length;
    let indent = '';
    let rowBg = dotCount === 0 ? 'background:#f2f4f4; font-weight:bold;' : '';
    if (dotCount === 1) indent = '&nbsp;&nbsp;&nbsp;├─ ';
    if (dotCount >= 2) indent = '&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;└─ ';

    const projListStr = matched.length > 0
      ? matched.map((p, i) => `<div style="margin-bottom:3px;">${i + 1}. <b>[${p.id}]</b> ${p.name}</div>`).join('')
      : `<span style="color:#c0392b; font-style:italic;">- ไม่มีโครงการรองรับ -</span>`;

    tbody += `
      <tr style="${rowBg}">
        <td style="border:1px solid #000; padding:6px; text-align:center; font-weight:bold; vertical-align:top;">${q.id}</td>
        <td style="border:1px solid #000; padding:6px; vertical-align:top;">${indent}${q.name}</td>
        <td style="border:1px solid #000; padding:6px; text-align:center; vertical-align:top;">${matched.length}</td>
        <td style="border:1px solid #000; padding:6px; vertical-align:top;">${projListStr}</td>
      </tr>`;
  });

  return `
    <div style="page-break-before: always;"></div>
    <h3 style="text-align:center; margin-bottom:10px; font-size:16pt; font-weight:bold;">
      ส่วนที่ 4 ความสอดคล้องของโครงการ/กิจกรรม ตามมาตรฐานการศึกษาของสถานศึกษา
    </h3>
    <table style="width:100%; border-collapse:collapse; font-size:14pt;">
      <thead>
        <tr style="background:#e8ecef;">
          <th style="border:1px solid #000; padding:8px; width:12%; text-align:center;">รหัส</th>
          <th style="border:1px solid #000; padding:8px; width:38%; text-align:center;">มาตรฐานการศึกษา / ประเด็นพิจารณา</th>
          <th style="border:1px solid #000; padding:8px; width:10%; text-align:center;">จำนวน<br>(โครงการ)</th>
          <th style="border:1px solid #000; padding:8px; width:40%; text-align:center;">โครงการ / กิจกรรมที่ตอบสนอง</th>
        </tr>
      </thead>
      <tbody>${tbody}</tbody>
    </table>`;
}
