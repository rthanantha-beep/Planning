// ==========================================================================
// 📦 Module: js/plan-revision.js
// 📝 ระบบสร้างและพิมพ์ "บันทึกข้อความขออนุมัติปรับปรุงแผนปฏิบัติการ" รายไตรมาส
//    (รวมโครงการใหม่ + โครงการเดิมขอเพิ่มงบ ผง.3/โอนงบ + การเปลี่ยนแปลงด้านอื่น ๆ + บัญชีสรุป 2 ตาราง)
// ==========================================================================

const SOPON_GARUDA_DATA_URI = "data:image/png;base64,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";

window._planRevState = null;

function canAccessPlanRevisionMemo_() {
  const r = String(window.userRole || '').toLowerCase();
  return r.includes('admin') || r.includes('แผน') ||
         r.includes('finance') || r.includes('การเงิน') || r.includes('งบประมาณ') ||
         r.includes('a2') || r.includes('approver2') || r.includes('รอง') ||
         r.includes('a3') || r.includes('approver3') || r.includes('ผอ');
}

function ensureAmendmentPlanRevisionToolbar() {
  if (!canAccessPlanRevisionMemo_()) return;
  const page = document.getElementById('page-amendment-docs');
  if (!page || document.getElementById('plan-revision-memo-banner')) return;

  const banner = document.createElement('div');
  banner.id = 'plan-revision-memo-banner';
  banner.style.cssText = "background:linear-gradient(135deg, #f5eef8, #ebf5fb); border:1.5px solid #c39bd3; border-left:5px solid #8e44ad; border-radius:10px; padding:14px 18px; margin:15px 20px 0 20px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; font-family:'Kanit', sans-serif; box-shadow:0 2px 8px rgba(142,68,173,0.1);";
  banner.innerHTML = `
    <div>
      <div style="font-weight:700; color:#4a235a; font-size:1.05rem; display:flex; align-items:center; gap:8px;">
        <i class="fas fa-scroll" style="color:#8e44ad;"></i>
        บันทึกข้อความสรุปการปรับปรุงแผนปฏิบัติการ (รายไตรมาส / แนบท้ายแผนฯ)
      </div>
      <div style="font-size:0.84rem; color:#566573; margin-top:2px;">
        ดึงรายการ <b>โครงการใหม่</b>, <b>โครงการเดิมขอเพิ่มงบ (ผง.3)</b> และ <b>การเปลี่ยนแปลงด้านอื่น ๆ</b> จัดทำบันทึกข้อความพร้อมบัญชีสรุป 2 ตาราง (พิมพ์ PDF หรือดาวน์โหลด Word .doc ได้ทันที)
      </div>
    </div>
    <button type="button" onclick="openPlanRevisionMemoModal()" style="background:linear-gradient(135deg, #6c3483, #8e44ad); color:#fff; border:none; padding:10px 18px; border-radius:8px; cursor:pointer; font-family:'Kanit'; font-size:0.92rem; font-weight:600; box-shadow:0 3px 8px rgba(108,52,131,0.28); display:inline-flex; align-items:center; gap:7px; white-space:nowrap;">
      <i class="fas fa-print"></i> พิมพ์บันทึกข้อความปรับปรุงแผน
    </button>
  `;
  page.insertBefore(banner, page.firstChild);
}

function escRevHtml_(val) {
  return String(val === undefined || val === null ? '' : val)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtRevMoney_(n) {
  const num = Number(n) || 0;
  return (Math.abs(num % 1) < 0.005)
    ? num.toLocaleString('en-US', { maximumFractionDigits: 0 })
    : num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function getCurrentThaiFullDate_() {
  const d = new Date();
  const months = ['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน','กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'];
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear() + 543}`;
}

function getQuarterThaiLabel_(qCode, fy2) {
  const y = Number(fy2) || 70;
  const prevY = y - 1;
  if (qCode === 'Q1') return `ไตรมาสที่ 1 (ตุลาคม – ธันวาคม 25${prevY})`;
  if (qCode === 'Q2') return `ไตรมาสที่ 2 (มกราคม – มีนาคม 25${y})`;
  if (qCode === 'Q3') return `ไตรมาสที่ 3 (เมษายน – มิถุนายน 25${y})`;
  if (qCode === 'Q4') return `ไตรมาสที่ 4 (กรกฎาคม – กันยายน 25${y})`;
  return `ประจำปีงบประมาณ พ.ศ. 25${y}`;
}

function getDefaultCurrentQuarter_() {
  const m = new Date().getMonth() + 1;
  if (m >= 10 && m <= 12) return 'Q1';
  if (m >= 1 && m <= 3) return 'Q2';
  if (m >= 4 && m <= 6) return 'Q3';
  return 'Q4';
}

function ensurePlanRevisionModalDom_() {
  let modal = document.getElementById('planRevisionMemoModal');
  if (modal) return modal;

  modal = document.createElement('div');
  modal.id = 'planRevisionMemoModal';
  modal.style.cssText = "display:none; position:fixed; inset:0; background:rgba(0,0,0,0.68); z-index:2200; justify-content:center; align-items:center; padding:14px; box-sizing:border-box;";
  modal.innerHTML = `
    <div style="background:#fff; width:100%; max-width:1080px; max-height:94vh; border-radius:12px; overflow:hidden; display:flex; flex-direction:column; font-family:'Kanit', sans-serif; box-shadow:0 14px 36px rgba(0,0,0,0.32);">
      <!-- Header -->
      <div style="background:linear-gradient(135deg, #4a235a, #8e44ad); color:#fff; padding:14px 20px; display:flex; justify-content:space-between; align-items:center; gap:10px;">
        <div>
          <h3 style="margin:0; font-size:1.18rem; display:flex; align-items:center; gap:8px;">
            <i class="fas fa-file-alt"></i> จัดทำบันทึกข้อความขออนุมัติปรับปรุงแผนปฏิบัติการ (แนบท้ายแผนฯ)
          </h3>
          <div style="font-size:0.8rem; opacity:0.9; margin-top:2px;">เลือกช่วงไตรมาส ติ๊กเลือกรายการ ปรับข้อความ แล้วกดพิมพ์ PDF หรือดาวน์โหลด Word (.doc)</div>
        </div>
        <button type="button" onclick="closePlanRevisionMemoModal()" style="background:rgba(255,255,255,0.2); color:#fff; border:none; border-radius:8px; width:34px; height:34px; font-size:1.3rem; cursor:pointer;">&times;</button>
      </div>

      <!-- Body -->
      <div id="plan-rev-modal-body" style="padding:18px 20px; overflow-y:auto; flex:1; background:#f7f9fc;">
        <!-- Controls -->
        <div style="background:#fff; border:1px solid #e2e8f0; border-radius:10px; padding:14px 16px; margin-bottom:14px;">
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(175px, 1fr)); gap:10px; align-items:end;">
            <div>
              <label style="display:block; font-size:0.8rem; font-weight:600; color:#475569; margin-bottom:4px;">ปีงบประมาณ</label>
              <select id="pr-year" onchange="fetchPlanRevisionData_()" style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:7px; font-family:'Kanit'; font-size:0.9rem;"></select>
            </div>
            <div>
              <label style="display:block; font-size:0.8rem; font-weight:600; color:#475569; margin-bottom:4px;">ช่วงไตรมาส</label>
              <select id="pr-quarter" onchange="fetchPlanRevisionData_()" style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:7px; font-family:'Kanit'; font-size:0.9rem;">
                <option value="Q1">ไตรมาสที่ 1 (ต.ค. – ธ.ค.)</option>
                <option value="Q2">ไตรมาสที่ 2 (ม.ค. – มี.ค.)</option>
                <option value="Q3">ไตรมาสที่ 3 (เม.ย. – มิ.ย.)</option>
                <option value="Q4">ไตรมาสที่ 4 (ก.ค. – ก.ย.)</option>
                <option value="ALL">รวมทั้งปีงบประมาณ</option>
              </select>
            </div>
            <div>
              <label style="display:block; font-size:0.8rem; font-weight:600; color:#475569; margin-bottom:4px;">ปรับปรุงแผน ครั้งที่</label>
              <input type="number" id="pr-rev-no" min="1" value="1" oninput="updatePlanRevSummaryBar_()" style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:7px; font-family:'Kanit'; font-size:0.9rem; box-sizing:border-box;">
            </div>
            <div>
              <label style="display:block; font-size:0.8rem; font-weight:600; color:#475569; margin-bottom:4px;">วันที่บันทึกข้อความ</label>
              <input type="text" id="pr-date" value="" style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:7px; font-family:'Kanit'; font-size:0.9rem; box-sizing:border-box;">
            </div>
            <div>
              <label style="display:block; font-size:0.8rem; font-weight:600; color:#475569; margin-bottom:4px;">ที่ (เลขหนังสือ - ถ้ามี)</label>
              <input type="text" id="pr-doc-no" placeholder="เว้นว่างได้" style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:7px; font-family:'Kanit'; font-size:0.9rem; box-sizing:border-box;">
            </div>
          </div>

          <div style="display:grid; grid-template-columns:2fr 1fr; gap:10px; margin-top:10px; align-items:end;">
            <div>
              <label style="display:block; font-size:0.8rem; font-weight:600; color:#475569; margin-bottom:4px;">ข้อความระบุแหล่งงบประมาณในย่อหน้าเกริ่นนำ (แก้ไขได้)</label>
              <input type="text" id="pr-intro-source" placeholder="เช่น งบอำนวยการกลาง / เงินรายได้สถานศึกษา (ส่วนที่เป็นเงินทอดผ้าป่าฯ)" style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:7px; font-family:'Kanit'; font-size:0.88rem; box-sizing:border-box;">
            </div>
            <div>
              <label style="display:block; font-size:0.8rem; font-weight:600; color:#475569; margin-bottom:4px;">รูปแบบลายเซ็นท้ายบันทึก</label>
              <select id="pr-sig-mode" style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:7px; font-family:'Kanit'; font-size:0.88rem;">
                <option value="blank">เว้นช่องเซ็นปากกา (ตามแบบตัวอย่าง)</option>
                <option value="digital">ประทับลายเซ็นดิจิทัลจากระบบ</option>
              </select>
            </div>
          </div>
        </div>

        <!-- Live Summary Bar -->
        <div id="pr-summary-bar" style="background:#eafaf1; border:1.5px solid #82e0aa; border-radius:10px; padding:10px 14px; margin-bottom:14px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; font-size:0.88rem; color:#1e8449;">
          <span>กำลังโหลดข้อมูล...</span>
        </div>

        <!-- Content area -->
        <div id="pr-lists-container">
          <div style="text-align:center; padding:36px; color:#8e44ad;">
            <i class="fas fa-spinner fa-spin fa-2x"></i>
            <div style="margin-top:8px;">กำลังดึงข้อมูลการปรับปรุงแผนปฏิบัติการ...</div>
          </div>
        </div>
      </div>

      <!-- Footer -->
      <div style="background:#eef2f7; padding:12px 20px; border-top:1px solid #dce1e7; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
        <button type="button" onclick="closePlanRevisionMemoModal()" style="background:#95a5a6; color:#fff; border:none; padding:9px 18px; border-radius:8px; cursor:pointer; font-family:'Kanit'; font-weight:600;">ปิดหน้าต่าง</button>
        <div style="display:flex; gap:10px; flex-wrap:wrap;">
          <button type="button" onclick="exportPlanRevisionMemo('word')" style="background:#2980b9; color:#fff; border:none; padding:10px 18px; border-radius:8px; cursor:pointer; font-family:'Kanit'; font-weight:700; box-shadow:0 2px 6px rgba(41,128,185,0.28);">
            <i class="fas fa-file-word"></i> ดาวน์โหลดไฟล์ Word (.doc)
          </button>
          <button type="button" onclick="exportPlanRevisionMemo('print')" style="background:linear-gradient(135deg, #27ae60, #1e8449); color:#fff; border:none; padding:10px 20px; border-radius:8px; cursor:pointer; font-family:'Kanit'; font-weight:700; box-shadow:0 2px 6px rgba(39,174,96,0.3);">
            <i class="fas fa-print"></i> พิมพ์ / บันทึกเป็น PDF
          </button>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
  return modal;
}

function openPlanRevisionMemoModal() {
  if (!canAccessPlanRevisionMemo_()) {
    showAppSwal('เฉพาะงานแผนงาน การเงิน หรือผู้บริหารเท่านั้นครับ', 'warning');
    return;
  }

  const modal = ensurePlanRevisionModalDom_();
  const defYr = (typeof getDefaultYear === 'function') ? getDefaultYear() : '70';
  const yrFromFilter = document.getElementById('amendment-year-filter')?.value
    || document.getElementById('all-year-filter')?.value
    || defYr;
  const activeYr = (yrFromFilter && yrFromFilter !== 'all') ? yrFromFilter : defYr;

  const baseYr = parseInt('25' + defYr, 10) || 2570;
  let yrOpts = '';
  for (let y = baseYr + 1; y >= baseYr - 2; y--) {
    const sy = String(y).substring(2);
    yrOpts += `<option value="${sy}" ${sy === activeYr ? 'selected' : ''}>ปีงบประมาณ 25${sy}</option>`;
  }
  document.getElementById('pr-year').innerHTML = yrOpts;
  document.getElementById('pr-quarter').value = getDefaultCurrentQuarter_();
  document.getElementById('pr-date').value = getCurrentThaiFullDate_();

  modal.style.display = 'flex';
  fetchPlanRevisionData_();
}

function closePlanRevisionMemoModal() {
  const modal = document.getElementById('planRevisionMemoModal');
  if (modal) modal.style.display = 'none';
}

function fetchPlanRevisionData_() {
  const yr = document.getElementById('pr-year')?.value || '70';
  const q = document.getElementById('pr-quarter')?.value || 'ALL';
  const container = document.getElementById('pr-lists-container');
  if (container) {
    container.innerHTML = `<div style="text-align:center; padding:36px; color:#8e44ad;">
      <i class="fas fa-spinner fa-spin fa-2x"></i>
      <div style="margin-top:8px;">กำลังดึงข้อมูลปี 25${escRevHtml_(yr)} (${escRevHtml_(q === 'ALL' ? 'ทั้งปี' : q)})...</div>
    </div>`;
  }

  google.script.run
    .withSuccessHandler(function(data) {
      if (!data || !data.success) {
        if (container) container.innerHTML = `<div style="color:#c0392b; padding:16px;">ไม่สามารถดึงข้อมูลได้</div>`;
        return;
      }
      window._planRevState = {
        fiscalYear: data.fiscalYear,
        fyFull: data.fyFull,
        quarterFilter: data.quarterFilter,
        executives: data.executives || {},
        newProjects: (data.newProjects || []).map((p, idx) => ({ ...p, _uid: 'np_' + idx, _checked: !!p.defaultChecked, _memoDetail: p.summaryNote || '' })),
        budgetAmendments: (data.budgetAmendments || []).map((b, idx) => ({ ...b, _uid: 'ba_' + idx, _checked: !!b.defaultChecked, _memoDetail: b.reason || '' })),
        otherAmendments: (data.otherAmendments || []).map((o, idx) => ({ ...o, _uid: 'oa_' + idx, _checked: !!o.defaultChecked, _memoDetail: o.reason || '' })),
        customOtherItems: []
      };

      // สรุปชื่อแหล่งงบเริ่มต้นใส่ช่อง intro source
      const srcSet = new Set();
      window._planRevState.newProjects.filter(x => x._checked && x.source && x.source !== '-').forEach(x => srcSet.add(x.source));
      window._planRevState.budgetAmendments.filter(x => x._checked && x.addSource && x.addSource !== '-').forEach(x => srcSet.add(x.addSource));
      const srcInp = document.getElementById('pr-intro-source');
      if (srcInp) {
        srcInp.value = srcSet.size > 0 ? Array.from(srcSet).join(' และ ') : 'งบอำนวยการกลาง / เงินรายได้สถานศึกษา';
      }

      renderPlanRevisionLists_();
    })
    .withFailureHandler(function(err) {
      if (container) {
        container.innerHTML = `<div style="background:#fdedec; color:#c0392b; padding:14px; border-radius:8px;">เกิดข้อผิดพลาด: ${escRevHtml_(err.message)}</div>`;
      }
    })
    .getPlanRevisionSummaryData(yr, q);
}

function updatePlanRevSummaryBar_() {
  const st = window._planRevState;
  const bar = document.getElementById('pr-summary-bar');
  if (!st || !bar) return;

  const selNew = st.newProjects.filter(x => x._checked);
  const selBud = st.budgetAmendments.filter(x => x._checked);
  const selOth = st.otherAmendments.filter(x => x._checked);
  const selCus = st.customOtherItems.filter(x => x._checked);

  const totalAddNew = selNew.reduce((s, x) => s + (Number(x.budget) || 0), 0);
  const totalAddOld = selBud.reduce((s, x) => s + (Number(x.addAmount) || 0), 0);
  const grandAdd = Number((totalAddNew + totalAddOld).toFixed(2));

  bar.innerHTML = `
    <div style="display:flex; gap:14px; flex-wrap:wrap; align-items:center;">
      <span><b>โครงการใหม่:</b> ${selNew.length} รายการ (${fmtRevMoney_(totalAddNew)} บ.)</span>
      <span><b>ขอเงินเพิ่ม (โครงการเดิม):</b> ${selBud.length} รายการ (+${fmtRevMoney_(totalAddOld)} บ.)</span>
      <span><b>เปลี่ยนรายละเอียดอื่น ๆ:</b> ${selOth.length + selCus.length} รายการ</span>
    </div>
    <div style="font-size:1rem; font-weight:700; color:#0e6251;">
      รวมงบประมาณเพิ่มเติมทั้งสิ้น: ${fmtRevMoney_(grandAdd)} บาท
    </div>
  `;
}

function renderPlanRevisionLists_() {
  const st = window._planRevState;
  const container = document.getElementById('pr-lists-container');
  if (!st || !container) return;

  const specialNew = st.newProjects.filter(p => p.isSpecialCentral);
  const regularNew = st.newProjects.filter(p => !p.isSpecialCentral);

  const renderNewProjRow = (p) => `
    <div style="display:flex; gap:10px; align-items:flex-start; padding:10px 12px; border-bottom:1px solid #eef2f7; background:${p._checked ? '#f4fcfb' : '#fff'};">
      <input type="checkbox" ${p._checked ? 'checked' : ''} onchange="togglePlanRevItem_('newProjects', '${p._uid}', this.checked)" style="margin-top:4px; transform:scale(1.2); accent-color:#16a085; cursor:pointer;">
      <div style="flex:1; min-width:0;">
        <div style="display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap;">
          <div style="font-weight:700; color:#2c3e50; font-size:0.9rem;">
            <span style="color:#16a085;">[${escRevHtml_(p.id)}]</span> ${escRevHtml_(p.name)}
            ${p.isSpecialCentral ? '<span style="background:#16a085; color:#fff; font-size:0.7rem; padding:1px 7px; border-radius:10px; margin-left:4px;">โครงการใหม่ (ดึงงบกลาง)</span>' : '<span style="background:#ebf5fb; color:#2980b9; font-size:0.7rem; padding:1px 7px; border-radius:10px; margin-left:4px;">อนุมัติใน ' + escRevHtml_(p.quarter) + '</span>'}
          </div>
          <div style="font-weight:700; color:#c0392b; font-size:0.92rem; white-space:nowrap;">${fmtRevMoney_(p.budget)} บ.</div>
        </div>
        <div style="font-size:0.78rem; color:#64748b; margin-top:2px;">
          ผู้รับผิดชอบ: ${escRevHtml_(p.owner)} • แหล่งงบ: <b>${escRevHtml_(p.source)}</b> • วันที่: ${escRevHtml_(p.dateStr)}
        </div>
        <input type="text" value="${escRevHtml_(p._memoDetail)}" oninput="updatePlanRevField_('newProjects', '${p._uid}', '_memoDetail', this.value)" placeholder="คำอธิบายสั้น ๆ ที่จะแสดงในบันทึกข้อความ และช่องหมายเหตุ..." style="width:100%; margin-top:6px; padding:5px 8px; border:1px solid #cbd5e1; border-radius:6px; font-family:'Kanit'; font-size:0.82rem; box-sizing:border-box;">
      </div>
    </div>`;

  const renderBudAmendRow = (b) => `
    <div style="display:flex; gap:10px; align-items:flex-start; padding:10px 12px; border-bottom:1px solid #eef2f7; background:${b._checked ? '#fdf8ff' : '#fff'};">
      <input type="checkbox" ${b._checked ? 'checked' : ''} onchange="togglePlanRevItem_('budgetAmendments', '${b._uid}', this.checked)" style="margin-top:4px; transform:scale(1.2); accent-color:#8e44ad; cursor:pointer;">
      <div style="flex:1; min-width:0;">
        <div style="display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap;">
          <div style="font-weight:700; color:#2c3e50; font-size:0.9rem;">
            <span style="color:#8e44ad;">[${escRevHtml_(b.id)}]</span> ${escRevHtml_(b.name)}
            <span style="background:#f5eef8; color:#6c3483; border:1px solid #d2b4de; font-size:0.7rem; padding:1px 7px; border-radius:10px; margin-left:4px;">${escRevHtml_(b.editStatus)}</span>
          </div>
          <div style="font-weight:700; color:#c0392b; font-size:0.92rem; white-space:nowrap;">+${fmtRevMoney_(b.addAmount)} บ.</div>
        </div>
        <div style="font-size:0.8rem; color:#475569; margin-top:3px;">
          งบเดิม: <b>${fmtRevMoney_(b.oldBudget)}</b> (${escRevHtml_(b.oldSource)}) → งบใหม่: <b style="color:#1e8449;">${fmtRevMoney_(b.newBudget)}</b> (${escRevHtml_(b.newSource)}) • วันที่: ${escRevHtml_(b.dateStr)}
        </div>
        <input type="text" value="${escRevHtml_(b._memoDetail)}" oninput="updatePlanRevField_('budgetAmendments', '${b._uid}', '_memoDetail', this.value)" placeholder="เหตุผล / หมายเหตุในบันทึกข้อความ..." style="width:100%; margin-top:6px; padding:5px 8px; border:1px solid #d2b4de; border-radius:6px; font-family:'Kanit'; font-size:0.82rem; box-sizing:border-box;">
      </div>
    </div>`;

  const renderOtherAmendRow = (o) => {
    const itemsPreview = (o.items && o.items.length > 0)
      ? o.items.map(it => `${escRevHtml_(it.oldName || '-')} → ${escRevHtml_(it.newName || '-')}`).join(' | ')
      : 'เปลี่ยนแปลงรายละเอียดตามเหตุผล';
    return `
      <div style="display:flex; gap:10px; align-items:flex-start; padding:10px 12px; border-bottom:1px solid #eef2f7; background:${o._checked ? '#fef9e7' : '#fff'};">
        <input type="checkbox" ${o._checked ? 'checked' : ''} onchange="togglePlanRevItem_('otherAmendments', '${o._uid}', this.checked)" style="margin-top:4px; transform:scale(1.2); accent-color:#d35400; cursor:pointer;">
        <div style="flex:1; min-width:0;">
          <div style="font-weight:700; color:#2c3e50; font-size:0.9rem;">
            <span style="color:#d35400;">[${escRevHtml_(o.id)}]</span> ${escRevHtml_(o.name)}
            ${o.isAddBudget ? '<span style="background:#eef2f7; color:#566573; font-size:0.7rem; padding:1px 7px; border-radius:10px; margin-left:4px;">มีในหมวดเพิ่มงบแล้ว (ติ๊กเพิ่มลงตาราง 2 ได้)</span>' : '<span style="background:#fef5e7; color:#b9770e; font-size:0.7rem; padding:1px 7px; border-radius:10px; margin-left:4px;">วงเงินเดิม</span>'}
          </div>
          <div style="font-size:0.78rem; color:#64748b; margin-top:2px;">รายการเทียบ: ${itemsPreview}</div>
          <input type="text" value="${escRevHtml_(o._memoDetail)}" oninput="updatePlanRevField_('otherAmendments', '${o._uid}', '_memoDetail', this.value)" placeholder="คำอธิบาย / หมายเหตุในตารางที่ 2..." style="width:100%; margin-top:6px; padding:5px 8px; border:1px solid #f5cba7; border-radius:6px; font-family:'Kanit'; font-size:0.82rem; box-sizing:border-box;">
        </div>
      </div>`;
  };

  const renderCustomOtherRow = (c) => `
    <div style="padding:10px 12px; border-bottom:1px solid #eef2f7; background:#fffdf5;">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
        <label style="font-size:0.84rem; font-weight:700; color:#b9770e; display:flex; align-items:center; gap:6px; cursor:pointer;">
          <input type="checkbox" ${c._checked ? 'checked' : ''} onchange="togglePlanRevItem_('customOtherItems', '${c._uid}', this.checked)" style="accent-color:#d35400;">
          รายการเปลี่ยนแปลงเพิ่มเติม (กรอกเอง — เช่น เปลี่ยนผู้รับผิดชอบ / เปลี่ยนชื่อกิจกรรม)
        </label>
        <button type="button" onclick="removeCustomPlanRevItem_('${c._uid}')" style="background:#fdedec; color:#c0392b; border:1px solid #f5b7b1; border-radius:6px; padding:2px 8px; font-size:0.75rem; cursor:pointer;">ลบ</button>
      </div>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
        <input type="text" value="${escRevHtml_(c.title)}" oninput="updatePlanRevField_('customOtherItems', '${c._uid}', 'title', this.value)" placeholder="หัวข้อ เช่น การเปลี่ยนผู้รับผิดชอบกิจกรรม วันวิทยาศาสตร์" style="padding:6px 8px; border:1px solid #cbd5e1; border-radius:6px; font-family:'Kanit'; font-size:0.82rem;">
        <input type="text" value="${escRevHtml_(c.note)}" oninput="updatePlanRevField_('customOtherItems', '${c._uid}', 'note', this.value)" placeholder="หมายเหตุ เช่น ไม่มีการปรับเปลี่ยนด้านงบประมาณ" style="padding:6px 8px; border:1px solid #cbd5e1; border-radius:6px; font-family:'Kanit'; font-size:0.82rem;">
        <input type="text" value="${escRevHtml_(c.oldDetail)}" oninput="updatePlanRevField_('customOtherItems', '${c._uid}', 'oldDetail', this.value)" placeholder="รายละเอียดเดิม เช่น ครูสาวิตรี วงค์สันเทียะ" style="padding:6px 8px; border:1px solid #cbd5e1; border-radius:6px; font-family:'Kanit'; font-size:0.82rem;">
        <input type="text" value="${escRevHtml_(c.newDetail)}" oninput="updatePlanRevField_('customOtherItems', '${c._uid}', 'newDetail', this.value)" placeholder="รายละเอียดใหม่ เช่น ครูพิจิตรา ฝาดแสนศรี (เหตุย้ายฯ)" style="padding:6px 8px; border:1px solid #cbd5e1; border-radius:6px; font-family:'Kanit'; font-size:0.82rem;">
      </div>
    </div>`;

  container.innerHTML = `
    <!-- หมวด 1: โครงการใหม่ -->
    <div style="background:#fff; border:1px solid #a3e4d7; border-radius:10px; overflow:hidden; margin-bottom:14px;">
      <div style="background:#e8f8f5; padding:10px 14px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
        <div style="font-weight:700; color:#0e6251; font-size:0.95rem;">
          <i class="fas fa-plus-circle"></i> หมวดที่ 1: โครงการใหม่ที่ขออนุมัติเพิ่มเติม (โครงการพิเศษดึงงบกลาง: ${specialNew.length} รายการ)
        </div>
        <button type="button" onclick="addCustomNewProjectItem_()" style="background:#16a085; color:#fff; border:none; padding:4px 10px; border-radius:6px; font-family:'Kanit'; font-size:0.78rem; cursor:pointer;">+ เพิ่มโครงการใหม่เอง</button>
      </div>
      <div>
        ${specialNew.length > 0 ? specialNew.map(renderNewProjRow).join('') : '<div style="padding:12px; text-align:center; color:#7f8c8d; font-size:0.84rem;">ไม่พบโครงการพิเศษ (ดึงงบกลาง) ในช่วงไตรมาสที่เลือก</div>'}
      </div>
      ${regularNew.length > 0 ? `
        <details style="border-top:1px dashed #a3e4d7; background:#fafdfc;">
          <summary style="padding:8px 14px; cursor:pointer; font-size:0.82rem; font-weight:600; color:#2980b9;">
            ดูโครงการอื่นที่ได้รับอนุมัติในช่วงเวลานี้เพิ่มเติม (${regularNew.length} โครงการ — เผื่อต้องการติ๊กเพิ่มเข้าบันทึกข้อความ)
          </summary>
          <div style="max-height:220px; overflow-y:auto; border-top:1px solid #e2e8f0;">
            ${regularNew.map(renderNewProjRow).join('')}
          </div>
        </details>` : ''}
    </div>

    <!-- หมวด 2: โครงการเดิมขอเพิ่มงบ -->
    <div style="background:#fff; border:1px solid #d2b4de; border-radius:10px; overflow:hidden; margin-bottom:14px;">
      <div style="background:#f5eef8; padding:10px 14px; font-weight:700; color:#4a235a; font-size:0.95rem;">
        <i class="fas fa-coins"></i> หมวดที่ 2: โครงการเดิมที่ขอเพิ่มงบประมาณ / โอนงบเพิ่ม (ผง.3 และโอนงบกลาง: ${st.budgetAmendments.length} รายการ)
      </div>
      <div>
        ${st.budgetAmendments.length > 0 ? st.budgetAmendments.map(renderBudAmendRow).join('') : '<div style="padding:12px; text-align:center; color:#7f8c8d; font-size:0.84rem;">ไม่พบรายการขอเพิ่มงบประมาณสำหรับโครงการเดิมในช่วงไตรมาสที่เลือก</div>'}
      </div>
    </div>

    <!-- หมวด 3: การเปลี่ยนแปลงด้านอื่น ๆ -->
    <div style="background:#fff; border:1px solid #f5cba7; border-radius:10px; overflow:hidden;">
      <div style="background:#fef5e7; padding:10px 14px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
        <div style="font-weight:700; color:#9c640c; font-size:0.95rem;">
          <i class="fas fa-exchange-alt"></i> หมวดที่ 3: การเปลี่ยนแปลงรายละเอียดด้านอื่น ๆ (ตารางที่ 2: ${st.otherAmendments.length + st.customOtherItems.length} รายการ)
        </div>
        <button type="button" onclick="addCustomOtherRevItem_()" style="background:#e67e22; color:#fff; border:none; padding:4px 10px; border-radius:6px; font-family:'Kanit'; font-size:0.78rem; cursor:pointer;">+ เพิ่มเปลี่ยนชื่อ/ผู้รับผิดชอบเอง</button>
      </div>
      <div>
        ${st.otherAmendments.map(renderOtherAmendRow).join('')}
        ${st.customOtherItems.map(renderCustomOtherRow).join('')}
        ${(st.otherAmendments.length + st.customOtherItems.length) === 0 ? '<div style="padding:12px; text-align:center; color:#7f8c8d; font-size:0.84rem;">ยังไม่มีรายการเปลี่ยนแปลงด้านอื่น ๆ (กดปุ่ม "+ เพิ่มเปลี่ยนชื่อ/ผู้รับผิดชอบเอง" ด้านขวาได้)</div>' : ''}
      </div>
    </div>
  `;

  updatePlanRevSummaryBar_();
}

function togglePlanRevItem_(listKey, uid, checked) {
  const st = window._planRevState;
  if (!st || !Array.isArray(st[listKey])) return;
  const item = st[listKey].find(x => x._uid === uid);
  if (item) item._checked = !!checked;
  renderPlanRevisionLists_();
}

function updatePlanRevField_(listKey, uid, field, value) {
  const st = window._planRevState;
  if (!st || !Array.isArray(st[listKey])) return;
  const item = st[listKey].find(x => x._uid === uid);
  if (item) item[field] = value;
  if (field === 'budget') updatePlanRevSummaryBar_();
}

function addCustomNewProjectItem_() {
  const st = window._planRevState;
  if (!st) return;
  Swal.fire({
    title: 'เพิ่มโครงการใหม่เข้าบันทึกข้อความ',
    html: `
      <input id="sw-np-name" class="swal2-input" style="font-family:'Kanit'; width:90%;" placeholder="ชื่อโครงการ/กิจกรรม *">
      <input id="sw-np-budget" type="number" class="swal2-input" style="font-family:'Kanit'; width:90%;" placeholder="งบประมาณ (บาท) *">
      <input id="sw-np-source" class="swal2-input" style="font-family:'Kanit'; width:90%;" placeholder="แหล่งงบประมาณ เช่น เงินรายได้ (ผ้าป่าฯ)">
      <input id="sw-np-note" class="swal2-input" style="font-family:'Kanit'; width:90%;" placeholder="รายละเอียดสั้น ๆ เช่น เพื่อติดตั้งครุภัณฑ์...">
    `,
    showCancelButton: true,
    confirmButtonText: 'เพิ่มรายการ',
    cancelButtonText: 'ยกเลิก',
    confirmButtonColor: '#16a085',
    customClass: { container: 'kanit-font' },
    preConfirm: () => {
      const name = document.getElementById('sw-np-name').value.trim();
      const budget = Number(document.getElementById('sw-np-budget').value) || 0;
      if (!name) { Swal.showValidationMessage('กรุณากรอกชื่อโครงการ/กิจกรรมครับ'); return false; }
      return {
        name,
        budget,
        source: document.getElementById('sw-np-source').value.trim() || 'งบอำนวยการกลาง',
        note: document.getElementById('sw-np-note').value.trim()
      };
    }
  }).then(r => {
    if (!r.isConfirmed) return;
    st.newProjects.unshift({
      _uid: 'np_custom_' + Date.now(),
      id: 'โครงการใหม่',
      name: r.value.name,
      owner: '-',
      budget: r.value.budget,
      source: r.value.source,
      dateStr: getCurrentThaiFullDate_(),
      quarter: st.quarterFilter === 'ALL' ? getDefaultCurrentQuarter_() : st.quarterFilter,
      isSpecialCentral: true,
      _checked: true,
      _memoDetail: r.value.note || 'โครงการขออนุมัติเพิ่มเติมระหว่างปีงบประมาณ'
    });
    renderPlanRevisionLists_();
  });
}

function addCustomOtherRevItem_() {
  const st = window._planRevState;
  if (!st) return;
  st.customOtherItems.push({
    _uid: 'cus_' + Date.now(),
    _checked: true,
    title: '',
    oldDetail: '',
    newDetail: '',
    note: 'ไม่มีการปรับเปลี่ยนด้านงบประมาณ'
  });
  renderPlanRevisionLists_();
}

function removeCustomPlanRevItem_(uid) {
  const st = window._planRevState;
  if (!st) return;
  st.customOtherItems = st.customOtherItems.filter(x => x._uid !== uid);
  renderPlanRevisionLists_();
}

// ==========================================================================
// 🖨️ สร้าง HTML เอกสารบันทึกข้อความราชการ + บัญชีสรุปแนบท้าย (ตามแบบ บันทึกปรับปรุงแผน ครั้งที่ 4)
// ==========================================================================
function buildPlanRevisionMemoHtml_(mode) {
  const st = window._planRevState;
  if (!st) return '';

  const fyFull = st.fyFull || ('25' + (st.fiscalYear || '70'));
  const qCode = document.getElementById('pr-quarter')?.value || 'ALL';
  const qThai = getQuarterThaiLabel_(qCode, st.fiscalYear);
  const revNo = Math.max(1, parseInt(document.getElementById('pr-rev-no')?.value || '1', 10) || 1);
  const dateStr = (document.getElementById('pr-date')?.value || getCurrentThaiFullDate_()).trim();
  const docNo = (document.getElementById('pr-doc-no')?.value || '').trim();
  const introSource = (document.getElementById('pr-intro-source')?.value || '').trim();
  const useDigitalSig = (document.getElementById('pr-sig-mode')?.value === 'digital');
  const ex = st.executives || {};

  const selNew = st.newProjects.filter(x => x._checked);
  const selBud = st.budgetAmendments.filter(x => x._checked);
  const selOth = st.otherAmendments.filter(x => x._checked);
  const selCus = st.customOtherItems.filter(x => x._checked && (x.title || x.oldDetail || x.newDetail));

  const totalAddNew = selNew.reduce((s, x) => s + (Number(x.budget) || 0), 0);
  const totalAddOld = selBud.reduce((s, x) => s + (Number(x.addAmount) || 0), 0);
  const grandAdd = Number((totalAddNew + totalAddOld).toFixed(2));
  const thaiBaht = (typeof ThaiBahtText === 'function') ? ThaiBahtText(grandAdd) : '';

  const quarterSuffix = (qCode && qCode !== 'ALL') ? ` (${qThai})` : '';
  const prevRevClause = revNo > 1 ? `และได้อนุมัติปรับปรุงแผนปฏิบัติการ (ครั้งที่ ${revNo - 1}) ไปแล้วนั้น ` : 'ไปแล้วนั้น ';

  // ประโยคสรุปงบประมาณในย่อหน้าเกริ่นนำ
  let introBudgetClause = '';
  if (grandAdd > 0) {
    const srcPart = introSource ? `โดยขออนุมัติใช้${escRevHtml_(introSource)} ` : 'โดยขออนุมัติใช้งบประมาณเพิ่มเติม ';
    introBudgetClause = `${srcPart}รวมเป็นเงินทั้งสิ้น <b>${fmtRevMoney_(grandAdd)} บาท (${thaiBaht})</b>`;
  } else {
    introBudgetClause = 'โดยเป็นการปรับเปลี่ยนรายละเอียดโครงการ/กิจกรรมภายในวงเงินงบประมาณเดิม';
  }

  const hasOtherSection = (selOth.length + selCus.length) > 0;
  const otherClause = (grandAdd > 0 && hasOtherSection) ? ' พร้อมทั้งขอเปลี่ยนแปลงรายละเอียดโครงการ/กิจกรรมเดิม' : '';

  // สิ่งที่ส่งมาด้วย
  let enclosuresHtml = `
    <tr>
      <td style="width:120px; vertical-align:top; font-weight:bold;">สิ่งที่ส่งมาด้วย</td>
      <td style="vertical-align:top;">1. บัญชีสรุปการปรับเปลี่ยนรายละเอียดโครงการ/กิจกรรม</td>
      <td style="width:110px; text-align:right; vertical-align:top;">จำนวน 1 ฉบับ</td>
    </tr>`;
  if (selNew.length > 0) {
    enclosuresHtml += `
    <tr>
      <td></td>
      <td style="vertical-align:top;">2. รายละเอียดโครงการที่ขออนุมัติเพิ่มเติม</td>
      <td style="text-align:right; vertical-align:top;">จำนวน ${selNew.length} ฉบับ</td>
    </tr>`;
  }

  // รายการข้อ 1, 2, 3... ในเนื้อความบันทึกข้อความ
  let bulletIdx = 0;
  let bodyItemsHtml = '';

  // 1) โครงการเดิมขอเพิ่มงบประมาณ
  selBud.forEach(b => {
    bulletIdx++;
    const addThai = (typeof ThaiBahtText === 'function') ? ThaiBahtText(b.addAmount) : '';
    const detailTxt = b._memoDetail ? ` โดย${escRevHtml_(b._memoDetail)}` : '';
    bodyItemsHtml += `
      <p class="memo-item">
        ${bulletIdx}. <b>${escRevHtml_(b.name)}</b> (รหัสกิจกรรม ${escRevHtml_(b.id)})
        ขออนุมัติงบประมาณเพิ่มเติม จำนวน <b>${fmtRevMoney_(b.addAmount)} บาท</b> (${addThai})
        จากงบประมาณเดิม ${fmtRevMoney_(b.oldBudget)} บาท เป็น ${fmtRevMoney_(b.newBudget)} บาท${detailTxt}
      </p>`;
  });

  // 2) โครงการใหม่ที่ขอเพิ่มเติม
  selNew.forEach(p => {
    bulletIdx++;
    const budThai = (typeof ThaiBahtText === 'function') ? ThaiBahtText(p.budget) : '';
    const codeTxt = (p.id && p.id !== 'โครงการใหม่') ? ` (รหัสกิจกรรม ${escRevHtml_(p.id)})` : '';
    const detailTxt = p._memoDetail ? ` โดย${escRevHtml_(p._memoDetail)}` : '';
    bodyItemsHtml += `
      <p class="memo-item">
        ${bulletIdx}. <b>${escRevHtml_(p.name)}</b>${codeTxt} (โครงการใหม่เพิ่มเติม)
        งบประมาณ <b>${fmtRevMoney_(p.budget)} บาท</b> (${budThai})${detailTxt}
      </p>`;
  });

  // 3) การเปลี่ยนแปลงรายละเอียดด้านอื่น ๆ จาก ผง.3
  selOth.forEach(o => {
    bulletIdx++;
    const chgParts = (o.items || []).map(it => {
      const oldTxt = `${it.oldName || '-'}${it.oldQty ? ` (${it.oldQty} ${it.oldUnit || ''})` : ''}`;
      const newTxt = `${it.newName || '-'}${it.newQty ? ` (${it.newQty} ${it.newUnit || ''})` : ''}`;
      return `เปลี่ยน “${escRevHtml_(oldTxt)}” เป็น “${escRevHtml_(newTxt)}”`;
    }).join(', ');
    const notePart = o._memoDetail ? ` เนื่องจาก${escRevHtml_(o._memoDetail)}` : '';
    bodyItemsHtml += `
      <p class="memo-item">
        ${bulletIdx}. <b>การขอเปลี่ยนแปลงรายละเอียดกิจกรรม “${escRevHtml_(o.name)}”</b> (รหัสกิจกรรม ${escRevHtml_(o.id)})<br>
        <span style="display:inline-block; text-indent:2.2em;">${chgParts || 'ขอปรับเปลี่ยนรายละเอียดการดำเนินงานภายในวงเงินเดิม'}${notePart}</span>
      </p>`;
  });

  // 4) รายการเปลี่ยนแปลงที่แอดมินกรอกเพิ่มเอง (เช่น เปลี่ยนผู้รับผิดชอบ)
  selCus.forEach(c => {
    bulletIdx++;
    bodyItemsHtml += `
      <p class="memo-item">
        ${bulletIdx}. <b>${escRevHtml_(c.title || 'การขอเปลี่ยนแปลงรายละเอียดกิจกรรม')}</b><br>
        <span style="display:inline-block; text-indent:2.2em;">ขออนุมัติเปลี่ยนแปลงจาก “${escRevHtml_(c.oldDetail || '-')}” เป็น “${escRevHtml_(c.newDetail || '-')}”${c.note ? ` (${escRevHtml_(c.note)})` : ''}</span>
      </p>`;
  });

  // ลายเซ็น
  const renderSigLine = (sigUrl, roleFallbackLine) => {
    if (useDigitalSig && sigUrl) {
      return `<img src="${sigUrl}" style="max-height:42px; display:block; margin:2px auto 0 auto;" /><div style="margin-top:-4px;">${roleFallbackLine}</div>`;
    }
    return `<div style="margin-top:18px;">${roleFallbackLine}</div>`;
  };

  // ตารางที่ 1: การเปลี่ยนแปลงด้านงบประมาณ (รวมโครงการเดิมเพิ่มงบ + โครงการใหม่)
  let t1Rows = '';
  let t1Seq = 0;
  let sumOld = 0, sumNew = 0;

  selBud.forEach(b => {
    t1Seq++;
    sumOld += Number(b.oldBudget) || 0;
    sumNew += Number(b.newBudget) || 0;
    t1Rows += `
      <tr>
        <td class="c">${t1Seq}</td>
        <td><b>${escRevHtml_(b.name)}</b><br>(รหัสกิจกรรม ${escRevHtml_(b.id)})</td>
        <td class="r">${fmtRevMoney_(b.oldBudget)}</td>
        <td class="c">${escRevHtml_(b.oldSource)}</td>
        <td class="r"><b>${fmtRevMoney_(b.newBudget)}</b></td>
        <td class="c">${escRevHtml_(b.newSource)}</td>
        <td>- เพิ่มงบประมาณ +${fmtRevMoney_(b.addAmount)} บาท${b._memoDetail ? '<br>- ' + escRevHtml_(b._memoDetail) : ''}</td>
      </tr>`;
  });

  selNew.forEach(p => {
    t1Seq++;
    sumNew += Number(p.budget) || 0;
    const codeLine = (p.id && p.id !== 'โครงการใหม่') ? `<br>(รหัสกิจกรรม ${escRevHtml_(p.id)})` : '';
    t1Rows += `
      <tr>
        <td class="c">${t1Seq}</td>
        <td><b>${escRevHtml_(p.name)}</b>${codeLine}</td>
        <td class="r">-</td>
        <td class="c">-</td>
        <td class="r"><b>${fmtRevMoney_(p.budget)}</b></td>
        <td class="c">${escRevHtml_(p.source)}</td>
        <td>- โครงการขออนุมัติเพิ่มเติมใหม่${p._memoDetail ? '<br>- ' + escRevHtml_(p._memoDetail) : ''}</td>
      </tr>`;
  });

  const table1Html = t1Seq > 0 ? `
    <div class="tbl-title">ตารางที่ 1 การเปลี่ยนแปลงด้านงบประมาณ</div>
    <table class="summary-tbl">
      <thead>
        <tr>
          <th rowspan="2" style="width:5%;">ที่</th>
          <th rowspan="2" style="width:27%;">ชื่อโครงการ/กิจกรรม</th>
          <th colspan="2" style="width:23%;">รายละเอียดเดิม</th>
          <th colspan="2" style="width:23%;">รายละเอียดใหม่</th>
          <th rowspan="2" style="width:22%;">หมายเหตุ</th>
        </tr>
        <tr>
          <th style="width:11%;">งบประมาณ (บาท)</th>
          <th style="width:12%;">แหล่งงบประมาณ</th>
          <th style="width:11%;">งบประมาณ (บาท)</th>
          <th style="width:12%;">แหล่งงบประมาณ</th>
        </tr>
      </thead>
      <tbody>
        ${t1Rows}
        <tr style="background:#f4f6f8; font-weight:bold;">
          <td colspan="2" class="c">รวมงบประมาณที่เปลี่ยนแปลง (${t1Seq} รายการ)</td>
          <td class="r">${fmtRevMoney_(sumOld)}</td>
          <td class="c">-</td>
          <td class="r">${fmtRevMoney_(sumNew)}</td>
          <td class="c">-</td>
          <td>เพิ่มสุทธิ <b>+${fmtRevMoney_(grandAdd)}</b> บาท</td>
        </tr>
      </tbody>
    </table>` : '';

  // ตารางที่ 2: การเปลี่ยนแปลงด้านอื่น ๆ
  let t2Rows = '';
  let t2Seq = 0;

  selOth.forEach(o => {
    t2Seq++;
    const itemsArr = (o.items && o.items.length > 0)
      ? o.items
      : [{ oldName: 'รายละเอียดเดิมตามแผนฯ', oldQty: '', oldUnit: '', oldPrice: '', newName: o._memoDetail || 'ปรับเปลี่ยนรายละเอียดตามคำร้อง ผง.3', newQty: '', newUnit: '', newPrice: '' }];
    const rowSpan = itemsArr.length;
    const noteText = o.isAddBudget
      ? `- ปรับเพิ่มงบประมาณ +${fmtRevMoney_(o.addAmount)} บาท${o._memoDetail ? '<br>- ' + escRevHtml_(o._memoDetail) : ''}`
      : `- ไม่มีการปรับเปลี่ยนด้านงบประมาณ${o._memoDetail ? '<br>- ' + escRevHtml_(o._memoDetail) : ''}`;

    itemsArr.forEach((it, idx) => {
      const oldMeta = (it.oldQty || it.oldPrice) ? ` (${it.oldQty || ''} ${it.oldUnit || ''}${it.oldPrice ? ' / ' + fmtRevMoney_(it.oldPrice) + ' บ.' : ''})` : '';
      const newMeta = (it.newQty || it.newPrice) ? ` (${it.newQty || ''} ${it.newUnit || ''}${it.newPrice ? ' / ' + fmtRevMoney_(it.newPrice) + ' บ.' : ''})` : '';
      if (idx === 0) {
        t2Rows += `
          <tr>
            <td class="c" rowspan="${rowSpan}">${t2Seq}</td>
            <td rowspan="${rowSpan}"><b>${escRevHtml_(o.name)}</b><br>(รหัสกิจกรรม ${escRevHtml_(o.id)})</td>
            <td>- ${escRevHtml_(it.oldName || '-')}${escRevHtml_(oldMeta)}</td>
            <td>- ${escRevHtml_(it.newName || '-')}${escRevHtml_(newMeta)}</td>
            <td rowspan="${rowSpan}">${noteText}</td>
          </tr>`;
      } else {
        t2Rows += `
          <tr>
            <td>- ${escRevHtml_(it.oldName || '-')}${escRevHtml_(oldMeta)}</td>
            <td>- ${escRevHtml_(it.newName || '-')}${escRevHtml_(newMeta)}</td>
          </tr>`;
      }
    });
  });

  selCus.forEach(c => {
    t2Seq++;
    t2Rows += `
      <tr>
        <td class="c">${t2Seq}</td>
        <td><b>${escRevHtml_(c.title || 'เปลี่ยนแปลงรายละเอียดกิจกรรม')}</b></td>
        <td>${escRevHtml_(c.oldDetail || '-')}</td>
        <td>${escRevHtml_(c.newDetail || '-')}</td>
        <td>${c.note ? '- ' + escRevHtml_(c.note) : '-'}</td>
      </tr>`;
  });

  const table2Html = t2Seq > 0 ? `
    <div class="tbl-title" style="margin-top:16px;">ตารางที่ ${t1Seq > 0 ? 2 : 1} การเปลี่ยนแปลงด้านอื่น ๆ</div>
    <table class="summary-tbl">
      <thead>
        <tr>
          <th style="width:6%;">ที่</th>
          <th style="width:24%;">ชื่อโครงการ/กิจกรรม</th>
          <th style="width:25%;">รายละเอียดเดิม</th>
          <th style="width:25%;">รายละเอียดใหม่</th>
          <th style="width:20%;">หมายเหตุ</th>
        </tr>
      </thead>
      <tbody>
        ${t2Rows}
      </tbody>
    </table>` : '';

  const isWord = (mode === 'word');
  const wordNs = isWord ? 'xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"' : '';
  const toolbarHtml = isWord ? '' : `
    <div class="no-print" style="background:#2c3e50; color:#fff; padding:12px 20px; display:flex; justify-content:space-between; align-items:center; font-family:'Kanit',sans-serif; position:sticky; top:0; z-index:99;">
      <div><b>📄 บันทึกข้อความขออนุมัติปรับปรุงแผนปฏิบัติการ ปีงบประมาณ พ.ศ. ${fyFull} (ครั้งที่ ${revNo})</b></div>
      <div style="display:flex; gap:8px;">
        <button onclick="window.print()" style="background:#27ae60; color:#fff; border:none; padding:8px 16px; border-radius:6px; cursor:pointer; font-family:'Kanit'; font-weight:bold;">🖨️ พิมพ์ / บันทึกเป็น PDF</button>
        <button onclick="window.close()" style="background:#95a5a6; color:#fff; border:none; padding:8px 14px; border-radius:6px; cursor:pointer; font-family:'Kanit';">ปิด</button>
      </div>
    </div>`;

  return `<!DOCTYPE html>
<html ${wordNs} lang="th">
<head>
  <meta charset="UTF-8">
  <title>บันทึกข้อความปรับปรุงแผนปฏิบัติการ ปี ${fyFull} ครั้งที่ ${revNo}</title>
  <style>
    @font-face {
      font-family: 'TH Sarabun New';
      src: url('https://cdn.jsdelivr.net/gh/lazywasabi/thai-web-fonts@7/fonts/ThSarabunNew/ThSarabunNew.woff2') format('woff2');
      font-weight: normal; font-style: normal;
    }
    @font-face {
      font-family: 'TH Sarabun New';
      src: url('https://cdn.jsdelivr.net/gh/lazywasabi/thai-web-fonts@7/fonts/ThSarabunNew/ThSarabunNew_Bold.woff2') format('woff2');
      font-weight: bold; font-style: normal;
    }
    @page { size: A4 portrait; margin: 18mm 20mm 18mm 25mm; }
    body {
      font-family: 'TH Sarabun New', 'Sarabun', sans-serif;
      font-size: 16pt;
      line-height: 1.25;
      color: #000;
      margin: 0;
      padding: 0;
      background: ${isWord ? '#fff' : '#e5e7eb'};
    }
    .sheet {
      width: ${isWord ? '100%' : '210mm'};
      min-height: ${isWord ? 'auto' : '297mm'};
      margin: ${isWord ? '0' : '16px auto'};
      padding: ${isWord ? '0' : '18mm 20mm 18mm 25mm'};
      background: #fff;
      box-sizing: border-box;
      box-shadow: ${isWord ? 'none' : '0 4px 18px rgba(0,0,0,0.16)'};
    }
    .memo-header-tbl { width: 100%; border-collapse: collapse; margin-bottom: 6px; }
    .memo-header-tbl td { border: none; padding: 2px 0; vertical-align: bottom; }
    .memo-meta-tbl { width: 100%; border-collapse: collapse; margin-bottom: 4px; }
    .memo-meta-tbl td { border: none; padding: 1px 0; vertical-align: top; }
    .memo-para { text-indent: 2.5em; text-align: justify; margin: 8px 0 6px 0; }
    .memo-item { text-indent: 2.5em; text-align: justify; margin: 4px 0; }
    .sig-admin-box { width: 55%; margin-left: 45%; text-align: center; margin-top: 14px; margin-bottom: 14px; page-break-inside: avoid; }
    .opinion-tbl { width: 100%; border-collapse: collapse; margin-top: 8px; page-break-inside: avoid; }
    .opinion-tbl td { border: 1px solid #000; padding: 8px 12px; vertical-align: top; font-size: 15pt; line-height: 1.3; }
    .chk-box { display: inline-block; width: 12px; height: 12px; border: 1px solid #000; margin-right: 6px; vertical-align: middle; }
    .page-break { page-break-before: always; break-before: page; }
    .appendix-title { text-align: center; font-weight: bold; font-size: 18pt; margin: 0 0 4px 0; }
    .appendix-sub { text-align: center; font-size: 15pt; margin: 0 0 12px 0; }
    .tbl-title { font-weight: bold; font-size: 16pt; margin: 8px 0 6px 0; }
    .summary-tbl { width: 100%; border-collapse: collapse; font-size: 14.5pt; }
    .summary-tbl th, .summary-tbl td { border: 1px solid #000; padding: 5px 7px; vertical-align: top; }
    .summary-tbl th { background: #eef2f7; font-weight: bold; text-align: center; vertical-align: middle; }
    .c { text-align: center; }
    .r { text-align: right; }
    @media print {
      body { background: #fff; }
      .no-print { display: none !important; }
      .sheet { width: auto; min-height: auto; margin: 0; padding: 0; box-shadow: none; }
    }
  </style>
</head>
<body>
  ${toolbarHtml}

  <!-- หน้า 1: บันทึกข้อความ -->
  <div class="sheet">
    <table class="memo-header-tbl">
      <tr>
        <td style="width:72px;"><img src="${SOPON_GARUDA_DATA_URI}" width="56" height="62" style="display:block;"></td>
        <td style="text-align:center; font-size:28pt; font-weight:bold; padding-right:72px;">บันทึกข้อความ</td>
      </tr>
    </table>

    <table class="memo-meta-tbl" style="border-bottom:1.5px solid #000; padding-bottom:4px; margin-bottom:8px;">
      <tr>
        <td colspan="2"><b>ส่วนราชการ</b>&nbsp;&nbsp;&nbsp;งานแผนงานโรงเรียน โรงเรียนโสภณศิริราษฎร์</td>
      </tr>
      <tr>
        <td style="width:52%;"><b>ที่</b>&nbsp;&nbsp;${escRevHtml_(docNo || '..............................................................')}</td>
        <td style="width:48%;"><b>วันที่</b>&nbsp;&nbsp;${escRevHtml_(dateStr)}</td>
      </tr>
      <tr>
        <td colspan="2"><b>เรื่อง</b>&nbsp;&nbsp;ขออนุมัติปรับปรุงแผนปฏิบัติการ ประจำปีงบประมาณ พ.ศ. ${fyFull} (ครั้งที่ ${revNo})${quarterSuffix}</td>
      </tr>
    </table>

    <table class="memo-meta-tbl">
      <tr>
        <td style="width:120px; font-weight:bold;">เรียน</td>
        <td colspan="2">ผู้อำนวยการโรงเรียนโสภณศิริราษฎร์</td>
      </tr>
      ${enclosuresHtml}
    </table>

    <p class="memo-para">
      ตามที่โรงเรียนโสภณศิริราษฎร์ ได้ประกาศใช้แผนปฏิบัติการประจำปีงบประมาณ พ.ศ. ${fyFull} ${prevRevClause}เพื่อให้การบริหารงบประมาณเป็นไปอย่างมีประสิทธิภาพ ครอบคลุมภาระงาน และสอดคล้องกับความจำเป็นในการดำเนินงานของสถานศึกษา งานแผนงานโรงเรียนจึงมีความจำเป็นต้องขออนุมัติปรับปรุงรายละเอียดงบประมาณและเพิ่มเติมรายละเอียดโครงการ/กิจกรรมในแผนปฏิบัติการประจำปีงบประมาณ พ.ศ. ${fyFull} เป็นครั้งที่ ${revNo}${quarterSuffix} ${introBudgetClause}${otherClause} ดังมีรายละเอียดดังต่อไปนี้
    </p>

    ${bodyItemsHtml}

    <p class="memo-para" style="margin-top:8px;">จึงเรียนมาเพื่อโปรดพิจารณาอนุมัติ</p>

    <div class="sig-admin-box">
      ${renderSigLine(ex.adminSig, 'ลงชื่อ.........................................................')}
      <div>(${escRevHtml_(ex.adminName || 'นายรัตนปกรณ์ ธนันทา')})</div>
      <div>ตำแหน่ง ${escRevHtml_(ex.adminTitle || 'หัวหน้างานแผนงานโรงเรียน')}</div>
    </div>

    <table class="opinion-tbl">
      <tr>
        <td style="width:50%;">
          <div style="font-weight:bold; text-align:center; margin-bottom:4px;">ความคิดเห็นของหัวหน้ากลุ่มบริหารงานงบประมาณ</div>
          <div><span class="chk-box"></span> เห็นควรอนุมัติ</div>
          <div><span class="chk-box"></span> ไม่เห็นควรอนุมัติ</div>
          <div>เนื่องจาก ...............................................................</div>
          <div style="text-align:center; margin-top:6px;">
            ${renderSigLine(ex.finSig, '(ลงชื่อ) ..................................................')}
            <div>(${escRevHtml_(ex.finName || 'นางสาววรัญชลี นรินทร์')})</div>
          </div>
        </td>
        <td style="width:50%;">
          <div style="font-weight:bold; text-align:center; margin-bottom:4px;">ความคิดเห็นของรองผู้อำนวยการ</div>
          <div><span class="chk-box"></span> เห็นควรอนุมัติ</div>
          <div><span class="chk-box"></span> ไม่เห็นควรอนุมัติ</div>
          <div>เนื่องจาก ...............................................................</div>
          <div style="text-align:center; margin-top:6px;">
            ${renderSigLine(ex.a2Sig, '(ลงชื่อ) ..................................................')}
            <div>(${escRevHtml_(ex.a2Name || 'นายธนวันต์ เข็มทอง')})</div>
          </div>
        </td>
      </tr>
      <tr>
        <td colspan="2">
          <div style="font-weight:bold; text-align:center; margin-bottom:4px;">คำสั่งผู้อำนวยการ</div>
          <div style="padding-left:20px;"><span class="chk-box"></span> อนุมัติ</div>
          <div style="padding-left:20px;"><span class="chk-box"></span> ไม่เห็นควรอนุมัติ เนื่องจาก ...................................................................................................................</div>
          <div style="text-align:center; margin-top:6px;">
            ${renderSigLine(ex.a3Sig, '(ลงชื่อ) .......................................................')}
            <div>(${escRevHtml_(ex.a3Name || 'นางปิยนุช โรจนกุล')})</div>
            <div>ผู้อำนวยการโรงเรียนโสภณศิริราษฎร์</div>
          </div>
        </td>
      </tr>
    </table>
  </div>

  <!-- หน้า 2+: บัญชีสรุปการปรับเปลี่ยนรายละเอียดโครงการ/กิจกรรม -->
  <div class="sheet page-break">
    <div class="appendix-title">บัญชีสรุปการปรับเปลี่ยนรายละเอียดโครงการ/กิจกรรม</div>
    <div class="appendix-sub">แนบท้ายบันทึกข้อความ ขออนุมัติปรับปรุงแผนปฏิบัติการ ประจำปีงบประมาณ พ.ศ. ${fyFull} (ครั้งที่ ${revNo})${quarterSuffix}</div>
    ${table1Html}
    ${table2Html}
  </div>
</body>
</html>`;
}

function exportPlanRevisionMemo(mode) {
  const st = window._planRevState;
  if (!st) return;

  const totalSelected =
    st.newProjects.filter(x => x._checked).length +
    st.budgetAmendments.filter(x => x._checked).length +
    st.otherAmendments.filter(x => x._checked).length +
    st.customOtherItems.filter(x => x._checked && (x.title || x.oldDetail || x.newDetail)).length;

  if (totalSelected === 0) {
    Swal.fire({ icon: 'warning', title: 'ยังไม่ได้เลือกรายการ', text: 'กรุณาติ๊กเลือกรายการอย่างน้อย 1 รายการ (หรือเพิ่มรายการเอง) ก่อนสร้างบันทึกข้อความครับ', customClass: { container: 'kanit-font' } });
    return;
  }

  const html = buildPlanRevisionMemoHtml_(mode);
  const revNo = Math.max(1, parseInt(document.getElementById('pr-rev-no')?.value || '1', 10) || 1);
  const qCode = document.getElementById('pr-quarter')?.value || 'ALL';

  if (mode === 'word') {
    const blob = new Blob(['\ufeff', html], { type: 'application/msword;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `บันทึกปรับปรุงแผน_ปี${st.fyFull}_ครั้งที่${revNo}_${qCode}.doc`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    return;
  }

  const win = window.open('', '_blank', 'width=1020,height=900');
  if (!win) {
    Swal.fire({ icon: 'warning', title: 'ถูกบล็อกป๊อปอัป', text: 'กรุณาอนุญาต Pop-up ในเบราว์เซอร์เพื่อเปิดหน้าพิมพ์ครับ', customClass: { container: 'kanit-font' } });
    return;
  }
  win.document.open();
  win.document.write(html);
  win.document.close();
}
