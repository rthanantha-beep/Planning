// ==========================================================================
// 📦 Module: js/reconciliation.js
// 📝 ระบบกระทบยอดบัญชี, งบอำนวยการกลาง, รายจ่ายตรง & ความคืบหน้าการเงิน
// ==========================================================================


  // ==========================================
  // ระบบงบกลาง
  // ==========================================
  function loadBudgetAdminDashboard() {
    const yearSelect = document.getElementById('budget-admin-year');
    let year = yearSelect ? yearSelect.value : new Date().getFullYear().toString().substring(2);
    if (year === 'all') {
       let d = new Date(); let by = d.getFullYear() + 543;
       if (d.getMonth() >= 9) by += 1;
       year = String(by).substring(2);
       yearSelect.value = year;
    }
    
    const tbody = document.getElementById('budget-summary-tbody');
    const cardsContainer = document.getElementById('budget-cards-container');
    if (!tbody || !cardsContainer) return;

    tbody.innerHTML = '<tr><td colspan="4" style="text-align: center; padding: 30px;"><i class="fas fa-spinner fa-spin fa-2x" style="color: #3498db;"></i></td></tr>';
    cardsContainer.innerHTML = '<div style="grid-column: 1 / -1; text-align: center; padding: 20px; color: #7f8c8d;"><i class="fas fa-spinner fa-spin"></i> กำลังโหลดข้อมูล...</div>';

    google.script.run
      .withSuccessHandler(function(data) {
        globalActiveProjectsForTransfer = data.projects;
        let tableHtml = ''; let cardsHtml = ''; let labels = [];

        if (data.summary.length === 0) {
          tbody.innerHTML = '<tr><td colspan="4" style="text-align: center; color: #e74c3c; padding: 20px;">ไม่พบข้อมูลประวัติงบอำนวยการกลางในระบบ</td></tr>';
          cardsContainer.innerHTML = '<div style="grid-column: 1 / -1; text-align: center; color: #e74c3c; padding: 20px; background: #fdedec; border-radius: 8px;">ยังไม่มีการตั้งค่างบอำนวยการกลางในปีนี้</div>';
          return;
        }

        data.summary.forEach((item) => {
          let percentUsed = item.total > 0 ? ((item.used / item.total) * 100).toFixed(1) : 0;
          tableHtml += `<tr style="border-bottom: 1px solid #eee;">
                    <td style="padding: 12px; font-weight: 500; color:#2c3e50;">${item.source}</td>
                    <td style="padding: 12px; text-align: right; color:#7f8c8d;">${item.total.toLocaleString()}</td>
                    <td style="padding: 12px; text-align: right; color:#e74c3c;">${item.used.toLocaleString()} <small>(${percentUsed}%)</small></td>
                    <td style="padding: 12px; text-align: right; font-weight:bold; color:#27ae60; font-size:1.1rem;">${item.balance.toLocaleString()}</td>
                    <td style="padding: 12px; text-align: center;">
                      <button onclick="openBudgetHistoryModal('${item.source}')" style="background:#3498db; color:white; border:none; padding:6px 12px; border-radius:4px; cursor:pointer; font-family:'Kanit'; font-size:0.85rem;"><i class="fas fa-search"></i> รายละเอียด</button>
                    </td>
                   </tr>`;
                   
          cardsHtml += `
            <div style="background: white; border: 1px solid #e0e6ed; border-radius: 10px; padding: 20px; box-shadow: 0 4px 6px rgba(0,0,0,0.04); border-top: 4px solid #3498db;">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
                <div style="font-size: 0.95rem; color: #7f8c8d; font-weight: 500;"><i class="fas fa-coins" style="color: #f1c40f;"></i> ${item.source}</div>
              </div>
              <div style="font-size: 1.8rem; font-weight: bold; color: #2c3e50; margin-bottom: 15px; text-align: center;">
                ${item.balance.toLocaleString()} <span style="font-size: 0.9rem; font-weight: normal; color: #95a5a6;">บาท</span>
              </div>
              <div style="display: flex; justify-content: space-between; font-size: 0.85rem; border-top: 1px dashed #ecf0f1; padding-top: 10px;">
                <span style="color: #7f8c8d;">ตั้งต้น: <b style="color: #34495e;">${item.total.toLocaleString()}</b></span>
                <span style="color: #e74c3c;">ใช้ไป: <b>${item.used.toLocaleString()}</b></span>
              </div>
            </div>`;
          labels.push(item.source);
        });

        tbody.innerHTML = tableHtml; cardsContainer.innerHTML = cardsHtml;
        populateTransferDropdowns(year, labels);
        loadAllBudgetAdminHistory(year);
      })
      .withFailureHandler(function(error) {
        tbody.innerHTML = `<tr><td colspan="4" style="text-align: center; color: red; font-weight: bold; padding: 20px;">เกิดข้อผิดพลาด: ${error.message}</td></tr>`;
        cardsContainer.innerHTML = `<div style="grid-column: 1 / -1; text-align: center; color: red; padding: 20px;">โหลดข้อมูลล้มเหลว: ${error.message}</div>`;
      })
      .getCentralBudgetDashboard(year);
  }


  function openBudgetHistoryModal(source) {
    document.getElementById('bh-source-title').innerText = source;
    const tbody = document.getElementById('bh-tbody');
    tbody.innerHTML = '<tr><td colspan="5" style="text-align: center; padding: 40px; color: #7f8c8d;"><i class="fas fa-spinner fa-spin fa-2x"></i><br>กำลังประมวลผลประวัติ...</td></tr>';
    document.getElementById('budgetHistoryModal').style.display = 'flex';

    const yearSelect = document.getElementById('budget-admin-year');
    let year = yearSelect ? yearSelect.value : new Date().getFullYear().toString().substring(2);

    google.script.run
      .withSuccessHandler(function(history) {
        if (history.length === 0) { tbody.innerHTML = '<tr><td colspan="5" style="text-align: center; color: #e74c3c; padding: 30px;">ไม่พบประวัติการเคลื่อนไหวในบัญชีนี้</td></tr>'; return; }
        let html = '';
        history.forEach(h => {
          let isIncome = h.amount > 0; let amtColor = isIncome ? '#27ae60' : '#e74c3c'; let amtSign = isIncome ? '+' : ''; let rowBg = isIncome ? '#f4fdf7' : '#fff'; 
          html += `<tr style="border-bottom: 1px solid #eee; background: ${rowBg};">
                     <td style="padding: 12px; font-size: 0.85rem; color: #7f8c8d;">${h.date}</td>
                     <td style="padding: 12px;"><span style="background: #eaf2f8; color: #2980b9; padding: 4px 8px; border-radius: 4px; font-size: 0.8rem; font-weight: bold;">${h.type}</span></td>
                     <td style="padding: 12px; font-size: 0.9rem; color: #333; line-height: 1.4;">${h.desc}</td>
                     <td style="padding: 12px; text-align: right; font-weight: bold; color: ${amtColor};">${amtSign}${h.amount.toLocaleString(undefined, {minimumFractionDigits:2})}</td>
                     <td style="padding: 12px; text-align: right; font-weight: bold; color: #2c3e50;">${h.balance.toLocaleString(undefined, {minimumFractionDigits:2})}</td>
                   </tr>`;
        });
        tbody.innerHTML = html;
      })
      .withFailureHandler(function(err) { tbody.innerHTML = `<tr><td colspan="5" style="text-align: center; color: red; font-weight: bold; padding: 20px;">เกิดข้อผิดพลาด: ${err.message}</td></tr>`; })
      .getBudgetAdminHistory(year, source);
  }


  function populateTransferDropdowns(year, sources) {
    const centralId = `BUDGET-ADM-FY${year}`;
    const centralOption = `<option value="${centralId}" style="font-weight:bold; color:#2980b9;">[ส่วนกลาง] งบอำนวยการกลาง</option>`;
    let projectOptions = '';
    globalActiveProjectsForTransfer.forEach(p => { projectOptions += `<option value="${p.id}">[โครงการ] ${p.name}</option>`; });
    const allOptions = `<option value="">-- เลือกโครงการ --</option>` + centralOption + projectOptions;
    document.getElementById('transfer-from').innerHTML = allOptions;
    document.getElementById('transfer-to').innerHTML = allOptions;
    document.getElementById('source-budget-info').style.display = 'none';
    document.getElementById('transfer-source').innerHTML = '<option value="">-- กรุณาเลือกต้นทางก่อน --</option>';
  }


  function fetchSourceBudgetDetails() {
    const fromId = document.getElementById('transfer-from').value;
    const infoBox = document.getElementById('source-budget-info');
    const sourceSelect = document.getElementById('transfer-source');

    if (!fromId) { infoBox.style.display = 'none'; sourceSelect.innerHTML = '<option value="">-- กรุณาเลือกต้นทางก่อน --</option>'; return; }

    infoBox.style.display = 'block'; infoBox.innerHTML = '<div style="text-align:center; color:#7f8c8d;"><i class="fas fa-spinner fa-spin"></i> กำลังตรวจสอบกระเป๋าเงิน...</div>';
    sourceSelect.innerHTML = '<option value="">-- กำลังดึงแหล่งเงิน... --</option>';

    google.script.run
      .withSuccessHandler(function(data) {
        if (data.length === 0) {
          infoBox.innerHTML = '<div style="color:#e74c3c; font-weight:bold; text-align:center;"><i class="fas fa-exclamation-triangle"></i> ไม่พบประวัติงบประมาณสำหรับโครงการนี้</div>';
          sourceSelect.innerHTML = '<option value="">-- ไม่มีแหล่งเงินให้โอน --</option>'; return;
        }
        let html = '<div style="font-size:0.95rem; font-weight:bold; color:#2c3e50; margin-bottom:8px;"><i class="fas fa-wallet"></i> สถานะการเงินของโครงการ:</div>';
        let options = '<option value="">-- เลือกแหล่งเงิน --</option>';

        data.forEach(item => {
          let color = item.balance > 0 ? '#27ae60' : '#e74c3c';
          html += `
            <div style="background:#f9fbfc; border:1px solid #eee; border-left:4px solid ${color}; padding:8px; margin-bottom:5px; border-radius:4px;">
              <div style="font-weight:bold; color:#34495e; font-size:0.9rem;">${item.source}</div>
              <div style="font-size:0.85rem; color:#555; display:flex; justify-content:space-between; margin-top:3px;">
                <span>จัดสรร: <b>${item.allocated.toLocaleString()}</b></span>
                <span>ใช้/กันไว้: <b style="color:#e74c3c;">${item.used.toLocaleString()}</b></span>
                <span>คงเหลือ: <b style="color:${color}; font-size:1rem;">${item.balance.toLocaleString()}</b> บ.</span>
              </div>
            </div>`;
          if (item.balance > 0) { options += `<option value="${item.source}">${item.source} (ยอดที่โอนได้: ${item.balance.toLocaleString()} บ.)</option>`; }
        });
        infoBox.innerHTML = html;
        if (options === '<option value="">-- เลือกแหล่งเงิน --</option>') { sourceSelect.innerHTML = '<option value="">-- ยอดเงินคงเหลือไม่พอให้โอน --</option>'; } 
        else { sourceSelect.innerHTML = options; }
      })
      .withFailureHandler(function(err) {
        infoBox.innerHTML = `<div style="color:red;">เกิดข้อผิดพลาด: ${err.message}</div>`;
        sourceSelect.innerHTML = '<option value="">-- เกิดข้อผิดพลาด --</option>';
      })
      .getProjectBudgetDetailsForTransfer(fromId);
  }


  function openTransferModal() { document.getElementById('transferBudgetModal').style.display = 'flex'; }


  function submitBudgetTransfer() {
    const form = document.getElementById('transferBudgetForm');
    if (!form.source.value || !form.fromId.value || !form.toId.value || !form.amount.value || !form.reason.value) { showAppSwal("กรุณากรอกข้อมูลให้ครบทุกช่อง"); return; }
    if (form.fromId.value === form.toId.value) { showAppSwal("ต้นทางและปลายทางไม่สามารถเป็นโครงการเดียวกันได้"); return; }
    
    const amountStr = Number(form.amount.value).toLocaleString();
    Swal.fire({
      icon: 'question',
      title: 'ยืนยันการโอนเงิน?',
      html: `โอนเงินจำนวน <b>${amountStr} บาท</b><br>จาก <b>${form.fromId.value}</b> ไปยัง <b>${form.toId.value}</b>`,
      showCancelButton: true,
      confirmButtonText: 'ยืนยันการโอนเงิน',
      cancelButtonText: 'ยกเลิก',
      confirmButtonColor: '#27ae60',
      cancelButtonColor: '#bdc3c7',
      customClass: { container: 'kanit-font' }
    }).then(result => {
      if (!result.isConfirmed) return;
      const btn = document.getElementById('btn-submit-transfer');
      btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> กำลังบันทึก...';

      const formData = { source: form.source.value, fromId: form.fromId.value, toId: form.toId.value, amount: form.amount.value, reason: form.reason.value };

      google.script.run
        .withSuccessHandler(function(res) {
          Swal.fire({ icon: 'success', title: 'สำเร็จ!', text: res.message, customClass: { container: 'kanit-font' } });
          document.getElementById('transferBudgetModal').style.display = 'none'; form.reset();
          btn.disabled = false; btn.innerHTML = '<i class="fas fa-check-circle"></i> ยืนยันการโอนเงิน';
          loadBudgetAdminDashboard();
        })
        .withFailureHandler(function(err) {
          Swal.fire({ icon: 'error', title: 'ผิดพลาด', text: err.message, customClass: { container: 'kanit-font' } });
          btn.disabled = false; btn.innerHTML = '<i class="fas fa-check-circle"></i> ยืนยันการโอนเงิน';
        })
        .executeBudgetTransfer(formData);
    });
  }


const DIRECT_EXPENSE_FUNDING_SOURCES = [
  'เงินอุดหนุนรายหัว',
  'เงินรายได้สถานศึกษา',
  'เงินอุดหนุนปัจจัยพื้นฐาน',
  'เงินอุดหนุนเรียนฟรี 15 ปี',
  'เงินค่ากิจกรรมพัฒนาผู้เรียน'
];

const DIRECT_EXPENSE_PRESETS = [
  'ค่าขนขยะเดือน ',
  'ค่าไฟฟ้าเดือน ',
  'ค่าโทรศัพท์เดือน ',
  'ค่าน้ำประปาเดือน ',
  'เงินเดือน ',
  'ค่าเบี้ยเลี้ยงนักเรียน ',
  'ค่าเบี้ยเลี้ยงครู '
];

function escFinanceAttr_(s) {
  return String(s === undefined || s === null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getLocalTodayIso_() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatCentralProjectOptionLabel_(p) {
  if (!p) return '';
  return `[${String(p.id || '').trim()}] ${String(p.name || '').trim()}`;
}

function getCentralProjectsForDirectExpense_() {
  return Array.isArray(globalAssignProjects) ? globalAssignProjects : [];
}

function ensureCentralProjectsLoaded_(forceReload) {
  const curList = getCentralProjectsForDirectExpense_();
  if (!forceReload && curList.length > 0) {
    return Promise.resolve(curList);
  }
  const yr = document.getElementById('recon-year-filter')?.value || '';
  return new Promise((resolve) => {
    if (typeof google === 'undefined' || !google.script || !google.script.run) {
      resolve(curList);
      return;
    }
    google.script.run
      .withSuccessHandler(list => {
        if (Array.isArray(list) && list.length > 0) {
          globalAssignProjects = list;
        }
        refreshFinanceProjectDropdowns_();
        resolve(getCentralProjectsForDirectExpense_());
      })
      .withFailureHandler(err => {
        console.warn('ensureCentralProjectsLoaded_ warning:', err);
        resolve(getCentralProjectsForDirectExpense_());
      })
      .getActiveApprovedProjects(yr);
  });
}

function buildCentralProjectOptionsHtml_(selectedId) {
  const sel = String(selectedId || '').trim();
  const list = getCentralProjectsForDirectExpense_();
  let html = `<option value="">-- รอแผนงานกำหนดโครงการ --</option>`;
  let found = false;
  list.forEach(p => {
    const pid = String(p.id || '').trim();
    const isSel = sel && pid === sel;
    if (isSel) found = true;
    html += `<option value="${escFinanceAttr_(pid)}" ${isSel ? 'selected' : ''}>${escFinanceAttr_(formatCentralProjectOptionLabel_(p))}</option>`;
  });
  if (sel && !found) {
    html += `<option value="${escFinanceAttr_(sel)}" selected>[${escFinanceAttr_(sel)}] (รหัสโครงการ)</option>`;
  }
  return html;
}

function refreshFinanceProjectDropdowns_() {
  const list = getCentralProjectsForDirectExpense_();
  const bulkSel = document.getElementById('finance-bulk-project');
  if (bulkSel) {
    const prevBulk = bulkSel.value;
    bulkSel.innerHTML = `<option value="">-- เว้นว่าง (ส่งให้แผนงานกำหนดภายหลัง) --</option>` +
      list.map(p => `<option value="${escFinanceAttr_(p.id)}" ${p.id === prevBulk ? 'selected' : ''}>${escFinanceAttr_(formatCentralProjectOptionLabel_(p))}</option>`).join('');
  }
  document.querySelectorAll('#finance-expense-tbody select.f-project').forEach(sel => {
    const prev = sel.value;
    sel.innerHTML = buildCentralProjectOptionsHtml_(prev);
  });
  updateFinanceExpenseSummary();
}

function applyBulkFinanceProject() {
  const bulkSel = document.getElementById('finance-bulk-project');
  if (!bulkSel) return;
  const targetPid = bulkSel.value;
  const rowSelects = document.querySelectorAll('#finance-expense-tbody select.f-project');
  if (rowSelects.length === 0) return;
  rowSelects.forEach(sel => {
    sel.value = targetPid;
    sel.closest('tr').style.background = '';
  });
  updateFinanceExpenseSummary();
}

function matchFinanceCentralProject_(raw) {
  const s = String(unwrapExcelCellVal_(raw) || '').replace(/\s+/g, ' ').trim();
  if (!s || s === '-' || s.startsWith('--') || s.includes('รอแผนงานกำหนด')) {
    return { projectId: '', matchedLabel: '', isExact: true };
  }
  const list = getCentralProjectsForDirectExpense_();
  if (list.length === 0) {
    // ถ้าไม่มีรายการอ้างอิง ลองแกะ [ID] เผื่อกรณีเปิด offline
    const mOnly = s.match(/^\[([^\]]+)\]/);
    return mOnly ? { projectId: mOnly[1].trim(), matchedLabel: s, isExact: true } : { projectId: '', matchedLabel: s, isExact: false };
  }

  // 1. รูปแบบมาตรฐาน [700101] ชื่อโครงการ...
  const bracketMatch = s.match(/^\[([^\]]+)\]/);
  if (bracketMatch) {
    const code = bracketMatch[1].trim();
    const byCode = list.find(p => String(p.id).trim().toLowerCase() === code.toLowerCase());
    if (byCode) return { projectId: byCode.id, matchedLabel: formatCentralProjectOptionLabel_(byCode), isExact: true };
  }

  // 2. ตรงตามรหัสโครงการ หรือชื่อโครงการเป๊ะ
  const lower = s.toLowerCase();
  const exact = list.find(p =>
    String(p.id).trim().toLowerCase() === lower ||
    String(p.name).trim().toLowerCase() === lower ||
    formatCentralProjectOptionLabel_(p).toLowerCase() === lower
  );
  if (exact) return { projectId: exact.id, matchedLabel: formatCentralProjectOptionLabel_(exact), isExact: true };

  // 3. ตรงแบบไม่สนช่องว่าง หรือมีรหัส/ชื่อโครงการบางส่วนตรงกัน
  const norm = s.replace(/\s+/g, '').toLowerCase();
  const partial = list.find(p => {
    const pn = String(p.name || '').replace(/\s+/g, '').toLowerCase();
    const pid = String(p.id || '').replace(/\s+/g, '').toLowerCase();
    return (pid && norm.startsWith(pid)) || (pn && (pn === norm || pn.includes(norm) || norm.includes(pn)));
  });
  if (partial) return { projectId: partial.id, matchedLabel: formatCentralProjectOptionLabel_(partial), isExact: true };

  return { projectId: '', matchedLabel: s, isExact: false };
}

function updateFinanceExpenseSummary() {
  const rows = document.querySelectorAll('#finance-expense-tbody tr');
  let total = 0;
  let assignedCount = 0;
  let pendingCount = 0;
  rows.forEach((r, idx) => {
    const idxEl = r.querySelector('.f-row-no');
    if (idxEl) idxEl.textContent = String(idx + 1);
    const desc = (r.querySelector('.f-desc')?.value || '').trim();
    const src = (r.querySelector('.f-source')?.value || '').trim();
    const amt = parseFloat(r.querySelector('.f-amt')?.value);
    const pid = (r.querySelector('.f-project')?.value || '').trim();
    if (!isNaN(amt) && amt > 0) total += amt;
    if (desc || src || (!isNaN(amt) && amt > 0) || pid) {
      if (pid) assignedCount++;
      else pendingCount++;
    }
  });
  const cntEl = document.getElementById('finance-row-count');
  const sumEl = document.getElementById('finance-total-sum');
  const brkEl = document.getElementById('finance-assign-breakdown');
  const saveBtn = document.getElementById('btn-save-finance');

  if (cntEl) cntEl.textContent = String(rows.length);
  if (sumEl) sumEl.textContent = total.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  if (brkEl) {
    const badges = [];
    if (assignedCount > 0) {
      badges.push(`<span style="background:#f5eef8; color:#6c3483; border:1px solid #d2b4de; padding:2px 8px; border-radius:10px; font-weight:700;"><i class="fas fa-link"></i> จับคู่เสนอแผน ${assignedCount}</span>`);
    }
    if (pendingCount > 0) {
      badges.push(`<span style="background:#fff3e0; color:#b95800; border:1px solid #fad7a1; padding:2px 8px; border-radius:10px; font-weight:600;">รอแผนเลือก ${pendingCount}</span>`);
    }
    brkEl.innerHTML = badges.join(' ');
  }

  if (saveBtn && !saveBtn.disabled) {
    const totalActive = assignedCount + pendingCount;
    if (assignedCount > 0 && pendingCount === 0) {
      saveBtn.innerHTML = `<i class="fas fa-paper-plane"></i> ส่งแผนยืนยันตัดยอด (${assignedCount} รายการ)`;
      saveBtn.style.background = 'linear-gradient(135deg, #8e44ad, #6c3483)';
    } else if (assignedCount > 0 && pendingCount > 0) {
      saveBtn.innerHTML = `<i class="fas fa-paper-plane"></i> ส่งแผนตรวจสอบทั้งหมด (${totalActive} รายการ)`;
      saveBtn.style.background = 'linear-gradient(135deg, #27ae60, #1e8449)';
    } else {
      saveBtn.innerHTML = '<i class="fas fa-paper-plane"></i> ส่งให้แผนตรวจสอบ/กำหนดโครงการ';
      saveBtn.style.background = 'linear-gradient(135deg, #27ae60, #1e8449)';
    }
  }
}

function addFinanceRow(prefill) {
  const tbody = document.getElementById('finance-expense-tbody');
  if (!tbody) return;
  const tr = document.createElement('tr');
  tr.style.borderBottom = "1px dashed #e0e6ed";

  const dateVal = (prefill && prefill.date) ? String(prefill.date).trim() : getLocalTodayIso_();
  const descVal = (prefill && prefill.desc) ? String(prefill.desc).trim() : '';
  const srcVal = (prefill && prefill.source) ? String(prefill.source).trim() : '';
  const projVal = (prefill && prefill.projectId) ? String(prefill.projectId).trim() : '';
  const amtVal = (prefill && prefill.amount !== undefined && prefill.amount !== '')
    ? Number(prefill.amount)
    : 0;
  const hasWarn = !!(prefill && prefill.warn);

  if (hasWarn) {
    tr.style.background = '#fff8eb';
  }

  const sourceList = [...DIRECT_EXPENSE_FUNDING_SOURCES];
  if (srcVal && !sourceList.includes(srcVal)) {
    sourceList.push(srcVal);
  }
  const sourceOptionsHtml = `<option value="">-- เลือกแหล่งงบ --</option>` +
    sourceList.map(s => `<option value="${escFinanceAttr_(s)}" ${s === srcVal ? 'selected' : ''}>${escFinanceAttr_(s)}</option>`).join('');

  const projectOptionsHtml = buildCentralProjectOptionsHtml_(projVal);

  tr.innerHTML = `
      <td class="f-row-no" style="padding:7px 5px; text-align:center; font-size:0.84rem; color:#64748b; font-weight:600;">1</td>
      <td style="padding:7px 4px;"><input type="date" class="f-date" value="${escFinanceAttr_(dateVal)}" onchange="this.closest('tr').style.background='';" style="width:100%; padding:6px 7px; border:1px solid #cbd5e1; border-radius:6px; font-family:'Kanit'; font-size:0.86rem; box-sizing: border-box;"></td>
      
      <td style="padding:7px 4px;">
        <!-- 🌟 เรียกใช้ Autocomplete จาก list="preset-expenses" -->
        <input type="text" class="f-desc" list="preset-expenses" value="${escFinanceAttr_(descVal)}" oninput="this.closest('tr').style.background=''; updateFinanceExpenseSummary();" placeholder="เลือกหรือพิมพ์ชื่อรายการ..." style="width:100%; padding:6px 8px; border:1px solid #cbd5e1; border-radius:6px; font-family:'Kanit'; font-size:0.9rem; box-sizing: border-box;">
      </td>
      
      <td style="padding:7px 4px;">
        <!-- 🌟 Dropdown เลือกแหล่งงบประมาณ -->
        <select class="f-source" onchange="this.closest('tr').style.background=''; updateFinanceExpenseSummary();" style="width:100%; padding:6px 7px; border:1px solid ${hasWarn && !srcVal ? '#e67e22' : '#cbd5e1'}; border-radius:6px; font-family:'Kanit'; font-size:0.85rem; box-sizing: border-box;">
          ${sourceOptionsHtml}
        </select>
      </td>
      
      <td style="padding:7px 4px;"><input type="number" class="f-amt" min="0" step="0.01" value="${isNaN(amtVal) ? 0 : amtVal}" oninput="this.closest('tr').style.background=''; updateFinanceExpenseSummary();" style="width:100%; padding:6px 8px; border:1px solid #cbd5e1; border-radius:6px; font-family:'Kanit'; text-align:right; font-size:0.94rem; font-weight:bold; color:#d35400; box-sizing: border-box;"></td>

      <td style="padding:7px 4px;">
        <!-- 🌟 Dropdown โครงการส่วนกลาง (Central) — เว้นว่างได้ถ้าให้แผนผูกภายหลัง -->
        <select class="f-project" onchange="this.closest('tr').style.background=''; updateFinanceExpenseSummary();" style="width:100%; padding:6px 7px; border:1px solid ${projVal ? '#8e44ad' : '#cbd5e1'}; border-radius:6px; font-family:'Kanit'; font-size:0.84rem; color:${projVal ? '#5b2c6f' : '#475569'}; background:${projVal ? '#fbf6fd' : '#fff'}; box-sizing: border-box;">
          ${projectOptionsHtml}
        </select>
      </td>
      
      <td style="padding:7px 4px; text-align:center;"><button type="button" onclick="this.closest('tr').remove(); updateFinanceExpenseSummary();" style="background:#e74c3c; color:white; border:none; padding:6px 9px; border-radius:6px; cursor:pointer;" title="ลบรายการนี้"><i class="fas fa-trash"></i></button></td>
  `;
  tbody.appendChild(tr);
  updateFinanceExpenseSummary();
}

function setFinanceExcelBanner_(html, type) {
  const el = document.getElementById('finance-excel-status');
  if (!el) return;
  if (!html) {
    el.style.display = 'none';
    el.innerHTML = '';
    return;
  }
  const styles = {
    success: 'background:#eafaf1; border:1.5px solid #27ae60; color:#145a32;',
    warning: 'background:#fff8eb; border:1.5px solid #f39c12; color:#7e5109;',
    error: 'background:#fdedec; border:1.5px solid #e74c3c; color:#922b21;'
  };
  el.style.display = 'block';
  el.innerHTML = `<div style="${styles[type] || styles.success} padding:8px 11px; border-radius:8px; font-size:0.82rem; line-height:1.45;">${html}</div>`;
}

function clearFinanceExpenseRows() {
  const rows = Array.from(document.querySelectorAll('#finance-expense-tbody tr'));
  const hasFilled = rows.some(r => {
    const d = (r.querySelector('.f-desc')?.value || '').trim();
    const s = (r.querySelector('.f-source')?.value || '').trim();
    const p = (r.querySelector('.f-project')?.value || '').trim();
    const a = Number(r.querySelector('.f-amt')?.value || 0);
    return d || s || p || a > 0;
  });

  const doReset = () => {
    const tbody = document.getElementById('finance-expense-tbody');
    if (tbody) tbody.innerHTML = '';
    const bulkSel = document.getElementById('finance-bulk-project');
    if (bulkSel) bulkSel.value = '';
    setFinanceExcelBanner_('', 'success');
    addFinanceRow();
  };

  if (!hasFilled) {
    doReset();
    return;
  }
  Swal.fire({
    icon: 'question',
    title: 'ล้างข้อมูลในตาราง?',
    text: 'รายการทั้งหมดที่กรอกไว้ในหน้าต่างนี้จะถูกล้างออก',
    showCancelButton: true,
    confirmButtonText: 'ล้างตาราง',
    cancelButtonText: 'ยกเลิก',
    confirmButtonColor: '#e74c3c',
    customClass: { container: 'kanit-font' }
  }).then(r => { if (r.isConfirmed) doReset(); });
}

// =========================================================================
// 📊 Export / Import Excel (.xlsx) สำหรับหน้ารายจ่ายนอกโครงการ (พร้อม Dropdown โครงการ Central)
// =========================================================================
async function ensureFinanceExcelJs_() {
  if (window.ExcelJS) return window.ExcelJS;
  await new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js';
    s.onload = () => (window.ExcelJS ? resolve() : reject(new Error('โหลดไลบรารี ExcelJS ไม่สำเร็จ')));
    s.onerror = () => reject(new Error('ไม่สามารถเชื่อมต่อ CDN เพื่อโหลด ExcelJS ได้'));
    document.head.appendChild(s);
  });
  return window.ExcelJS;
}

function unwrapExcelCellVal_(val) {
  if (val === undefined || val === null) return '';
  if (val instanceof Date) return val;
  if (typeof val === 'object') {
    if (Array.isArray(val.richText)) return val.richText.map(r => r.text || '').join('').trim();
    if (val.result !== undefined && val.result !== null) return unwrapExcelCellVal_(val.result);
    if (val.text !== undefined) return String(val.text).trim();
  }
  return val;
}

function parseFinanceExcelDate_(raw) {
  const val = unwrapExcelCellVal_(raw);
  if (val === '' || val === null || val === undefined) return '';

  const buildIso = (y, m, d) => {
    let yr = parseInt(y, 10);
    const mo = parseInt(m, 10);
    const dy = parseInt(d, 10);
    if (isNaN(yr) || isNaN(mo) || isNaN(dy)) return '';
    if (yr >= 2400) yr -= 543; // พ.ศ. 4 หลัก -> ค.ศ.
    else if (yr > 0 && yr < 100) yr = (yr >= 50) ? (2500 + yr - 543) : (2000 + yr); // พ.ศ. 2 หลัก เช่น 69, 70
    if (yr < 1990 || yr > 2100 || mo < 1 || mo > 12 || dy < 1 || dy > 31) return '';
    const dt = new Date(yr, mo - 1, dy);
    if (dt.getFullYear() !== yr || dt.getMonth() !== mo - 1 || dt.getDate() !== dy) return '';
    return `${yr}-${String(mo).padStart(2, '0')}-${String(dy).padStart(2, '0')}`;
  };

  if (val instanceof Date && !isNaN(val.getTime())) {
    const shifted = new Date(val.getTime() + 12 * 3600 * 1000);
    return buildIso(shifted.getUTCFullYear(), shifted.getUTCMonth() + 1, shifted.getUTCDate());
  }

  if (typeof val === 'number' && val > 20000 && val < 400000) {
    const ms = Math.round((val - 25569) * 86400 * 1000) + 12 * 3600 * 1000;
    const dt = new Date(ms);
    if (!isNaN(dt.getTime())) {
      return buildIso(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
    }
  }

  const s = String(val).trim();
  if (!s) return '';

  let m = s.match(/^(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})/);
  if (m) return buildIso(m[1], m[2], m[3]);

  m = s.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2,4})/);
  if (m) return buildIso(m[3], m[2], m[1]);

  const thMonths = {
    'ม.ค.': 1, 'มกราคม': 1, 'ก.พ.': 2, 'กุมภาพันธ์': 2, 'มี.ค.': 3, 'มีนาคม': 3,
    'เม.ย.': 4, 'เมษายน': 4, 'พ.ค.': 5, 'พฤษภาคม': 5, 'มิ.ย.': 6, 'มิถุนายน': 6,
    'ก.ค.': 7, 'กรกฎาคม': 7, 'ส.ค.': 8, 'สิงหาคม': 8, 'ก.ย.': 9, 'กันยายน': 9,
    'ต.ค.': 10, 'ตุลาคม': 10, 'พ.ย.': 11, 'พฤศจิกายน': 11, 'ธ.ค.': 12, 'ธันวาคม': 12
  };
  const tm = s.match(/^(\d{1,2})\s*([^\s\d]+)\s*(\d{2,4})/);
  if (tm) {
    const moKey = tm[2].trim();
    const moNum = thMonths[moKey] || thMonths[moKey + '.'];
    if (moNum) return buildIso(tm[3], moNum, tm[1]);
  }

  return '';
}

function parseFinanceExcelAmount_(raw) {
  const val = unwrapExcelCellVal_(raw);
  if (typeof val === 'number') return isNaN(val) ? 0 : Number(val.toFixed(2));
  const clean = String(val || '').replace(/[,฿บาท\s]/g, '').trim();
  if (!clean) return 0;
  const num = parseFloat(clean);
  return isNaN(num) ? 0 : Number(num.toFixed(2));
}

function matchFinanceFundingSource_(raw) {
  const s = String(unwrapExcelCellVal_(raw) || '').replace(/\s+/g, ' ').trim();
  if (!s || s === '-' || s.startsWith('--')) return { matched: '', isExact: false };
  const exact = DIRECT_EXPENSE_FUNDING_SOURCES.find(opt => opt === s);
  if (exact) return { matched: exact, isExact: true };

  const norm = s.replace(/\s+/g, '');
  const partial = DIRECT_EXPENSE_FUNDING_SOURCES.find(opt => {
    const oNorm = opt.replace(/\s+/g, '');
    return oNorm === norm || oNorm.includes(norm) || norm.includes(oNorm);
  });
  if (partial) return { matched: partial, isExact: true };

  if (norm.includes('รายหัว')) return { matched: 'เงินอุดหนุนรายหัว', isExact: true };
  if (norm.includes('รายได้')) return { matched: 'เงินรายได้สถานศึกษา', isExact: true };
  if (norm.includes('ปัจจัย')) return { matched: 'เงินอุดหนุนปัจจัยพื้นฐาน', isExact: true };
  if (norm.includes('เรียนฟรี') || norm.includes('15ปี')) return { matched: 'เงินอุดหนุนเรียนฟรี 15 ปี', isExact: true };
  if (norm.includes('กิจกรรม') || norm.includes('พัฒนาผู้เรียน')) return { matched: 'เงินค่ากิจกรรมพัฒนาผู้เรียน', isExact: true };

  return { matched: s, isExact: false };
}

async function exportFinanceExpensesExcel() {
  const btn = document.getElementById('btn-export-finance-xlsx');
  const origHtml = btn ? btn.innerHTML : '';
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> กำลังสร้างไฟล์...';
  }
  try {
    const [ExcelJS, centralProjects] = await Promise.all([
      ensureFinanceExcelJs_(),
      ensureCentralProjectsLoaded_(false)
    ]);

    const projLabelById = {};
    const centralLabels = (centralProjects || []).map(p => {
      const lbl = formatCentralProjectOptionLabel_(p);
      projLabelById[String(p.id).trim()] = lbl;
      return lbl;
    });

    const wb = new ExcelJS.Workbook();
    wb.creator = 'ระบบงานแผนงานออนไลน์ โรงเรียนโสภณศิริราษฎร์';
    wb.created = new Date();

    // อ่านรายการที่มีอยู่แล้วในตารางหน้าเว็บ
    const currentRows = [];
    document.querySelectorAll('#finance-expense-tbody tr').forEach(r => {
      const date = (r.querySelector('.f-date')?.value || '').trim();
      const desc = (r.querySelector('.f-desc')?.value || '').trim();
      const source = (r.querySelector('.f-source')?.value || '').trim();
      const projectId = (r.querySelector('.f-project')?.value || '').trim();
      const amt = parseFloat(r.querySelector('.f-amt')?.value) || 0;
      if (desc || source || projectId || amt > 0) {
        currentRows.push({
          date,
          desc,
          source,
          amount: amt,
          projectLabel: projectId ? (projLabelById[projectId] || `[${projectId}]`) : ''
        });
      }
    });

    // 1. ชีตซ่อนสำหรับ Dropdown (คอลัมน์ A = แหล่งงบประมาณ, คอลัมน์ B = โครงการส่วนกลาง Central)
    const listSheet = wb.addWorksheet('_Lists', { state: 'veryHidden' });
    listSheet.getCell('A1').value = 'FundingSources';
    DIRECT_EXPENSE_FUNDING_SOURCES.forEach((src, i) => {
      listSheet.getCell(`A${i + 2}`).value = src;
    });
    const sourceFormula = `_Lists!$A$2:$A$${DIRECT_EXPENSE_FUNDING_SOURCES.length + 1}`;

    listSheet.getCell('B1').value = 'CentralProjects';
    centralLabels.forEach((lbl, i) => {
      listSheet.getCell(`B${i + 2}`).value = lbl;
    });
    const projFormula = centralLabels.length > 0
      ? `_Lists!$B$2:$B$${centralLabels.length + 1}`
      : null;

    // 2. ชีตหลักสำหรับกรอกข้อมูล
    const ws = wb.addWorksheet('รายจ่ายนอกโครงการ', {
      views: [{ state: 'frozen', ySplit: 5 }]
    });

    ws.columns = [
      { key: 'no', width: 8 },
      { key: 'date', width: 17 },
      { key: 'desc', width: 38 },
      { key: 'source', width: 28 },
      { key: 'amount', width: 19 },
      { key: 'project', width: 44 }
    ];

    const thinBorder = {
      top: { style: 'thin', color: { argb: 'FFD5DBDB' } },
      left: { style: 'thin', color: { argb: 'FFD5DBDB' } },
      bottom: { style: 'thin', color: { argb: 'FFD5DBDB' } },
      right: { style: 'thin', color: { argb: 'FFD5DBDB' } }
    };

    const startDataRow = 6;
    const totalRowsCount = Math.max(100, currentRows.length + 30);
    const endDataRow = startDataRow + totalRowsCount - 1;

    // แถว 1: หัวเรื่อง
    ws.mergeCells('A1:F1');
    const cTitle = ws.getCell('A1');
    cTitle.value = 'แบบฟอร์มบันทึกรายจ่ายนอกโครงการ (ส่งให้แผนงานตรวจสอบและยืนยันตัดยอด)';
    cTitle.font = { name: 'TH Sarabun New', size: 18, bold: true, color: { argb: 'FFFFFFFF' } };
    cTitle.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD35400' } };
    cTitle.alignment = { vertical: 'middle', horizontal: 'center' };
    ws.getRow(1).height = 32;

    // แถว 2: คำแนะนำสั้น
    ws.mergeCells('A2:F2');
    const cHint = ws.getCell('A2');
    cHint.value = 'วิธีใช้: กรอกข้อมูลตั้งแต่แถวที่ 6 เป็นต้นไป • วันที่พิมพ์ได้ทั้ง 2026-10-15 หรือ 15/10/2569 • เลือก "แหล่งงบประมาณ" จาก Dropdown • สามารถเลือก "โครงการที่เสนอจับคู่ (Central)" ล่วงหน้าได้ (ระบบจะส่งให้แผนงานตรวจสอบและกดยืนยันก่อนตัดยอด)';
    cHint.font = { name: 'TH Sarabun New', size: 13, color: { argb: 'FF7E5109' } };
    cHint.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF3E0' } };
    cHint.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
    ws.getRow(2).height = 36;

    // แถว 3: แถบสรุปอัตโนมัติ
    ws.mergeCells('A3:B3');
    ws.getCell('A3').value = 'จำนวนรายการที่กรอก:';
    ws.getCell('A3').font = { name: 'TH Sarabun New', size: 14, bold: true, color: { argb: 'FF2C3E50' } };
    ws.getCell('A3').alignment = { vertical: 'middle', horizontal: 'right' };

    ws.getCell('C3').value = { formula: `COUNTA(C${startDataRow}:C${endDataRow})`, result: currentRows.length };
    ws.getCell('C3').font = { name: 'TH Sarabun New', size: 15, bold: true, color: { argb: 'FF2980B9' } };
    ws.getCell('C3').alignment = { vertical: 'middle', horizontal: 'left' };
    ws.getCell('C3').numFmt = '#,##0" รายการ"';

    ws.getCell('D3').value = 'ยอดเงินรวมทั้งหมด (บาท):';
    ws.getCell('D3').font = { name: 'TH Sarabun New', size: 14, bold: true, color: { argb: 'FF2C3E50' } };
    ws.getCell('D3').alignment = { vertical: 'middle', horizontal: 'right' };

    const initSum = currentRows.reduce((a, b) => a + (Number(b.amount) || 0), 0);
    ws.getCell('E3').value = { formula: `SUM(E${startDataRow}:E${endDataRow})`, result: initSum };
    ws.getCell('E3').font = { name: 'TH Sarabun New', size: 16, bold: true, color: { argb: 'FFC0392B' } };
    ws.getCell('E3').alignment = { vertical: 'middle', horizontal: 'right' };
    ws.getCell('E3').numFmt = '#,##0.00';

    const initAssigned = currentRows.filter(x => x.projectLabel).length;
    ws.getCell('F3').value = { formula: `COUNTA(F${startDataRow}:F${endDataRow})`, result: initAssigned };
    ws.getCell('F3').font = { name: 'TH Sarabun New', size: 14, bold: true, color: { argb: 'FF6C3483' } };
    ws.getCell('F3').alignment = { vertical: 'middle', horizontal: 'center' };
    ws.getCell('F3').numFmt = '"ระบุโครงการแล้ว "#,##0" รายการ"';

    for (let col = 1; col <= 6; col++) {
      ws.getRow(3).getCell(col).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEAF2F8' } };
      ws.getRow(3).getCell(col).border = thinBorder;
    }
    ws.getRow(3).height = 26;
    ws.getRow(4).height = 8;

    // แถว 5: หัวตาราง
    const headers = ['ลำดับ', 'วันที่จ่าย', 'รายการ / คำอธิบาย', 'แหล่งงบประมาณ', 'ยอดเงิน (บาท)', 'โครงการที่ตัดงบ (Central / ไม่บังคับ)'];
    const hdrRow = ws.getRow(5);
    hdrRow.height = 28;
    headers.forEach((h, idx) => {
      const cell = hdrRow.getCell(idx + 1);
      cell.value = h;
      cell.font = { name: 'TH Sarabun New', size: 15, bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: idx === 5 ? 'FF6C3483' : 'FF2C3E50' } };
      cell.alignment = { vertical: 'middle', horizontal: idx === 4 ? 'right' : (idx === 0 || idx === 1 ? 'center' : 'left') };
      cell.border = thinBorder;
    });

    // แถวข้อมูล (แถว 6..105+)
    for (let i = 0; i < totalRowsCount; i++) {
      const rNum = startDataRow + i;
      const row = ws.getRow(rNum);
      row.height = 23;
      const item = currentRows[i] || null;
      const zebraFill = (i % 2 === 1) ? { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFAFBFD' } } : null;

      row.getCell(1).value = i + 1;
      row.getCell(1).alignment = { vertical: 'middle', horizontal: 'center' };
      row.getCell(1).font = { name: 'TH Sarabun New', size: 14, color: { argb: 'FF7F8C8D' } };

      const cDate = row.getCell(2);
      if (item && item.date) cDate.value = item.date;
      cDate.numFmt = 'yyyy-mm-dd';
      cDate.alignment = { vertical: 'middle', horizontal: 'center' };
      cDate.font = { name: 'TH Sarabun New', size: 14 };

      const cDesc = row.getCell(3);
      if (item && item.desc) cDesc.value = item.desc;
      cDesc.alignment = { vertical: 'middle', horizontal: 'left' };
      cDesc.font = { name: 'TH Sarabun New', size: 14 };

      const cSrc = row.getCell(4);
      if (item && item.source) cSrc.value = item.source;
      cSrc.alignment = { vertical: 'middle', horizontal: 'left' };
      cSrc.font = { name: 'TH Sarabun New', size: 14, color: { argb: 'FF1F618D' } };
      cSrc.dataValidation = {
        type: 'list',
        allowBlank: true,
        formulae: [sourceFormula],
        showErrorMessage: true,
        errorStyle: 'warning',
        errorTitle: 'แหล่งงบประมาณไม่อยู่ในรายการมาตรฐาน',
        error: 'กรุณาเลือกแหล่งงบประมาณจาก Dropdown เพื่อความถูกต้องครับ'
      };

      const cAmt = row.getCell(5);
      if (item && item.amount > 0) cAmt.value = Number(item.amount);
      cAmt.numFmt = '#,##0.00';
      cAmt.alignment = { vertical: 'middle', horizontal: 'right' };
      cAmt.font = { name: 'TH Sarabun New', size: 14, bold: true, color: { argb: 'FFD35400' } };

      const cProj = row.getCell(6);
      if (item && item.projectLabel) cProj.value = item.projectLabel;
      cProj.alignment = { vertical: 'middle', horizontal: 'left' };
      cProj.font = { name: 'TH Sarabun New', size: 14, color: { argb: 'FF5B2C6F' } };
      if (projFormula) {
        cProj.dataValidation = {
          type: 'list',
          allowBlank: true,
          formulae: [projFormula],
          showErrorMessage: true,
          errorStyle: 'warning',
          errorTitle: 'โครงการไม่อยู่ในรายชื่อโครงการส่วนกลาง (Central)',
          error: 'กรุณาเลือกโครงการจาก Dropdown หรือเว้นว่างไว้เพื่อส่งให้แผนงานกำหนดภายหลังครับ'
        };
      }

      for (let col = 1; col <= 6; col++) {
        const cell = row.getCell(col);
        cell.border = thinBorder;
        if (zebraFill) cell.fill = zebraFill;
      }
    }

    // 3. ชีตคำแนะนำและรายชื่ออ้างอิง
    const refWs = wb.addWorksheet('คำแนะนำและตัวอย่าง');
    refWs.columns = [{ width: 32 }, { width: 46 }, { width: 38 }];
    refWs.getCell('A1').value = 'รายชื่อแหล่งงบประมาณ (Dropdown คอลัมน์ D)';
    refWs.getCell('B1').value = `รายชื่อโครงการส่วนกลาง Central (Dropdown คอลัมน์ F — ${centralLabels.length} โครงการ)`;
    refWs.getCell('C1').value = 'ตัวอย่างคำอธิบายรายการที่ใช้บ่อย';
    ['A1', 'B1', 'C1'].forEach(addr => {
      const c = refWs.getCell(addr);
      c.font = { name: 'TH Sarabun New', size: 15, bold: true, color: { argb: 'FFFFFFFF' } };
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: addr === 'B1' ? 'FF6C3483' : 'FF1E8449' } };
      c.alignment = { vertical: 'middle', horizontal: 'left' };
      c.border = thinBorder;
    });
    refWs.getRow(1).height = 28;
    const maxRef = Math.max(DIRECT_EXPENSE_FUNDING_SOURCES.length, centralLabels.length, DIRECT_EXPENSE_PRESETS.length);
    for (let i = 0; i < maxRef; i++) {
      const r = refWs.getRow(i + 2);
      r.height = 22;
      r.getCell(1).value = DIRECT_EXPENSE_FUNDING_SOURCES[i] || '';
      r.getCell(2).value = centralLabels[i] || '';
      r.getCell(3).value = DIRECT_EXPENSE_PRESETS[i] ? (DIRECT_EXPENSE_PRESETS[i] + 'ตุลาคม 2569') : '';
      for (let col = 1; col <= 3; col++) {
        r.getCell(col).font = { name: 'TH Sarabun New', size: 14 };
        r.getCell(col).border = thinBorder;
      }
    }

    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const todayTag = getLocalTodayIso_().replace(/-/g, '');
    const fileName = `รายจ่ายนอกโครงการ_${todayTag}.xlsx`;

    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);

    const projCountTag = centralLabels.length > 0
      ? ` (พร้อม Dropdown โครงการส่วนกลาง <b>${centralLabels.length} โครงการ</b>)`
      : ' (ยังไม่มีโครงการส่วนกลางที่อนุมัติในปีงบนี้)';
    const exportNote = currentRows.length > 0
      ? `ส่งออกข้อมูลปัจจุบัน <b>${currentRows.length} รายการ</b> เป็นไฟล์ <b>${escFinanceAttr_(fileName)}</b>${projCountTag} เรียบร้อยแล้ว`
      : `ดาวน์โหลดแบบฟอร์ม <b>${escFinanceAttr_(fileName)}</b>${projCountTag} เรียบร้อยแล้ว — กรอกเสร็จกดปุ่มสีฟ้า <b>"นำเข้า Excel (.xlsx)"</b> ได้เลยครับ`;
    setFinanceExcelBanner_(`<i class="fas fa-check-circle"></i> ${exportNote}`, 'success');
  } catch (err) {
    console.error('exportFinanceExpensesExcel error:', err);
    Swal.fire({ icon: 'error', title: 'ส่งออก Excel ไม่สำเร็จ', text: err.message || 'กรุณาลองใหม่อีกครั้ง', customClass: { container: 'kanit-font' } });
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = origHtml;
    }
  }
}

async function importFinanceExpensesExcel(event) {
  const inp = event && event.target;
  const file = inp && inp.files && inp.files[0];
  if (inp) inp.value = '';
  if (!file) return;

  try {
    await ensureCentralProjectsLoaded_(false);
    const arrayBuf = await file.arrayBuffer();
    const isLegacyXls = /\.xls$/i.test(file.name || '') && !/\.xlsx$/i.test(file.name || '');
    let rawMatrix = [];

    if (!isLegacyXls) {
      const ExcelJS = await ensureFinanceExcelJs_();
      const wb = new ExcelJS.Workbook();
      await wb.xlsx.load(arrayBuf);
      let ws = wb.getWorksheet('รายจ่ายนอกโครงการ');
      if (!ws) {
        ws = wb.worksheets.find(s => s.state !== 'veryHidden' && s.state !== 'hidden' && s.name !== '_Lists' && !s.name.includes('คำแนะนำ')) || wb.worksheets[0];
      }
      if (!ws) throw new Error('ไม่พบชีตข้อมูลในไฟล์ Excel');

      ws.eachRow({ includeEmpty: false }, (row, rowNumber) => {
        const vals = [];
        for (let c = 1; c <= Math.max(8, row.cellCount); c++) {
          vals.push(row.getCell(c).value);
        }
        rawMatrix.push({ rowNumber, vals });
      });
    } else if (window.XLSX) {
      const wb = window.XLSX.read(arrayBuf, { type: 'array', cellDates: true });
      const shName = wb.SheetNames.includes('รายจ่ายนอกโครงการ') ? 'รายจ่ายนอกโครงการ' : wb.SheetNames[0];
      const rowsArr = window.XLSX.utils.sheet_to_json(wb.Sheets[shName], { header: 1, raw: true, defval: '' });
      rowsArr.forEach((vals, idx) => rawMatrix.push({ rowNumber: idx + 1, vals }));
    } else {
      throw new Error('กรุณาบันทึกไฟล์เป็นนามสกุล .xlsx ก่อนนำเข้าครับ');
    }

    if (rawMatrix.length === 0) {
      throw new Error('ไม่พบข้อมูลในไฟล์ Excel ที่เลือกครับ');
    }

    // ค้นหาแถวหัวตารางอัตโนมัติแบบให้คะแนน (รองรับทั้งแบบฟอร์ม 5 คอลัมน์เดิม และ 6 คอลัมน์ใหม่ที่มีโครงการ)
    let headerEntryIdx = -1;
    let bestHits = 0;
    let colIdx = { date: -1, desc: -1, source: -1, amount: -1, project: -1 };

    const isMetaSummaryLabel_ = (t) => !t || t.endsWith(':') || t.length > 45 ||
      t.includes('วิธีใช้') || t.includes('แบบฟอร์ม') || t.includes('จำนวนรายการ') || t.includes('ยอดเงินรวม') || t.includes('ระบุโครงการแล้ว');

    for (let i = 0; i < Math.min(25, rawMatrix.length); i++) {
      const texts = rawMatrix[i].vals.map(v => String(unwrapExcelCellVal_(v) || '').replace(/\s+/g, '').toLowerCase());
      const iDate = texts.findIndex(t => !isMetaSummaryLabel_(t) && (t.includes('วันที่') || t === 'date'));
      const iDesc = texts.findIndex((t, idx) => idx !== iDate && !isMetaSummaryLabel_(t) && (t.includes('รายการ') || t.includes('คำอธิบาย') || t.includes('description')));
      const iSrc = texts.findIndex((t, idx) => idx !== iDate && idx !== iDesc && !isMetaSummaryLabel_(t) && (t.includes('แหล่งงบ') || t.includes('แหล่งเงิน') || t.includes('fundingsource') || t === 'source'));
      const iAmt = texts.findIndex((t, idx) => idx !== iDate && idx !== iDesc && idx !== iSrc && !isMetaSummaryLabel_(t) && (t.includes('ยอดเงิน') || t.includes('จำนวนเงิน') || t.includes('amount')));
      const iProj = texts.findIndex((t, idx) => idx !== iDate && idx !== iDesc && idx !== iSrc && idx !== iAmt && !isMetaSummaryLabel_(t) && (t.includes('โครงการ') || t.includes('project')));

      const hits = [iDate, iDesc, iSrc, iAmt, iProj].filter(x => x !== -1).length;
      const validCandidate = (hits >= 3) || (hits === 2 && iDesc !== -1 && iAmt !== -1);
      if (validCandidate && hits > bestHits) {
        bestHits = hits;
        headerEntryIdx = i;
        colIdx = { date: iDate, desc: iDesc, source: iSrc, amount: iAmt, project: iProj };
        if (hits === 5) break;
      }
    }

    if (headerEntryIdx === -1) {
      throw new Error('ไม่พบหัวตารางที่รองรับ (ต้องมีคอลัมน์ วันที่, รายการ/คำอธิบาย, แหล่งงบประมาณ, ยอดเงิน) — แนะนำให้กดปุ่ม "ส่งออก Excel (.xlsx)" เพื่อใช้แบบฟอร์มมาตรฐานครับ');
    }

    const parsedRows = [];
    const warnings = [];

    for (let i = headerEntryIdx + 1; i < rawMatrix.length; i++) {
      const { rowNumber, vals } = rawMatrix[i];
      const rawDate = colIdx.date !== -1 ? vals[colIdx.date] : '';
      const rawDesc = colIdx.desc !== -1 ? unwrapExcelCellVal_(vals[colIdx.desc]) : '';
      const rawSrc = colIdx.source !== -1 ? vals[colIdx.source] : '';
      const rawAmt = colIdx.amount !== -1 ? vals[colIdx.amount] : '';
      const rawProj = colIdx.project !== -1 ? vals[colIdx.project] : '';

      const descStr = String(rawDesc || '').trim();
      const srcRes = matchFinanceFundingSource_(rawSrc);
      const amtNum = parseFinanceExcelAmount_(rawAmt);
      const dateStr = parseFinanceExcelDate_(rawDate);
      const projRes = matchFinanceCentralProject_(rawProj);

      // ข้ามแถวว่างหรือแถวสรุปยอดรวมท้ายตาราง
      if (!descStr && !srcRes.matched && amtNum <= 0 && !projRes.projectId && !projRes.matchedLabel) continue;
      if (/^(รวม|รวมทั้งสิ้น|ยอดรวม|total)/i.test(descStr) && !srcRes.matched) continue;

      const rowIssues = [];
      let finalDate = dateStr;
      if (!finalDate) {
        finalDate = getLocalTodayIso_();
        if (String(unwrapExcelCellVal_(rawDate) || '').trim()) {
          rowIssues.push(`รูปแบบวันที่ไม่ถูกต้อง ("${String(unwrapExcelCellVal_(rawDate)).trim()}") -> ใส่วันนี้แทน`);
        } else {
          rowIssues.push('ไม่ได้กรอกวันที่ -> ใส่วันนี้แทน');
        }
      }
      if (!descStr) rowIssues.push('ไม่ได้ระบุรายการ/คำอธิบาย');
      if (!srcRes.matched) rowIssues.push('ไม่ได้เลือกแหล่งงบประมาณ');
      else if (!srcRes.isExact) rowIssues.push(`แหล่งงบ "${srcRes.matched}" ไม่อยู่ในรายการมาตรฐาน`);
      if (amtNum <= 0) rowIssues.push('ยอดเงินต้องมากกว่า 0');
      if (!projRes.isExact && projRes.matchedLabel) {
        rowIssues.push(`ไม่พบโครงการส่วนกลาง "${projRes.matchedLabel}" กรุณาเลือกจาก Dropdown`);
      }

      if (rowIssues.length > 0) {
        warnings.push(`แถวที่ ${rowNumber}: ${rowIssues.join(', ')}`);
      }

      parsedRows.push({
        date: finalDate,
        desc: descStr,
        source: srcRes.matched,
        amount: amtNum,
        projectId: projRes.projectId,
        warn: rowIssues.length > 0
      });
    }

    if (parsedRows.length === 0) {
      throw new Error('ไม่พบแถวข้อมูลรายการค่าใช้จ่ายในไฟล์ Excel (กรุณากรอกข้อมูลตั้งแต่แถวที่ 6 เป็นต้นไปครับ)');
    }

    const existingRows = Array.from(document.querySelectorAll('#finance-expense-tbody tr'));
    const hasExistingData = existingRows.some(r => {
      const d = (r.querySelector('.f-desc')?.value || '').trim();
      const s = (r.querySelector('.f-source')?.value || '').trim();
      const p = (r.querySelector('.f-project')?.value || '').trim();
      const a = Number(r.querySelector('.f-amt')?.value || 0);
      return d || s || p || a > 0;
    });

    let mode = 'replace';
    if (hasExistingData) {
      const choice = await Swal.fire({
        icon: 'question',
        title: `พบข้อมูลใน Excel ${parsedRows.length} รายการ`,
        text: 'ตารางปัจจุบันมีรายการที่กรอกค้างอยู่ ต้องการนำเข้าแบบใดครับ?',
        showDenyButton: true,
        showCancelButton: true,
        confirmButtonText: 'แทนที่รายการเดิมทั้งหมด',
        denyButtonText: 'เพิ่มต่อท้ายรายการเดิม',
        cancelButtonText: 'ยกเลิก',
        confirmButtonColor: '#2980b9',
        denyButtonColor: '#27ae60',
        customClass: { container: 'kanit-font' }
      });
      if (choice.isConfirmed) mode = 'replace';
      else if (choice.isDenied) mode = 'append';
      else return;
    }

    const tbody = document.getElementById('finance-expense-tbody');
    if (mode === 'replace' && tbody) {
      tbody.innerHTML = '';
    } else if (tbody) {
      existingRows.forEach(r => {
        const d = (r.querySelector('.f-desc')?.value || '').trim();
        const s = (r.querySelector('.f-source')?.value || '').trim();
        const p = (r.querySelector('.f-project')?.value || '').trim();
        const a = Number(r.querySelector('.f-amt')?.value || 0);
        if (!d && !s && !p && a <= 0) r.remove();
      });
    }

    parsedRows.forEach(item => addFinanceRow(item));

    const importSum = parsedRows.reduce((acc, x) => acc + (Number(x.amount) || 0), 0);
    const sumFormatted = importSum.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const assignedCnt = parsedRows.filter(x => x.projectId).length;
    const assignNote = assignedCnt > 0 ? ` • จับคู่โครงการเสนอแผน <b>${assignedCnt} รายการ</b>` : '';

    if (warnings.length > 0) {
      const warnPreview = warnings.slice(0, 5).map(w => `• ${escFinanceAttr_(w)}`).join('<br>') +
        (warnings.length > 5 ? `<br>...และอีก ${warnings.length - 5} รายการ (แถวที่ต้องตรวจสอบถูกไฮไลต์สีส้มอ่อนไว้แล้ว)` : '');
      setFinanceExcelBanner_(
        `<b><i class="fas fa-exclamation-triangle"></i> นำเข้า ${parsedRows.length} รายการ (รวม ${sumFormatted} บ.${assignNote}) — พบ ${warnings.length} แถวที่ควรตรวจสอบก่อนกดส่ง:</b><br>${warnPreview}`,
        'warning'
      );
    } else {
      setFinanceExcelBanner_(
        `<b><i class="fas fa-check-circle"></i> นำเข้า Excel สำเร็จ ${parsedRows.length} รายการ!</b> (ยอดรวม ${sumFormatted} บาท${assignNote}) — ตรวจสอบรายการด้านล่างแล้วกดบันทึกได้เลยครับ`,
        'success'
      );
    }
  } catch (err) {
    console.error('importFinanceExpensesExcel error:', err);
    setFinanceExcelBanner_(`<b><i class="fas fa-times-circle"></i> นำเข้าไม่สำเร็จ:</b> ${escFinanceAttr_(err.message || 'ไฟล์ไม่ถูกต้อง')}`, 'error');
    Swal.fire({ icon: 'warning', title: 'นำเข้า Excel ไม่สำเร็จ', text: err.message || 'กรุณาตรวจสอบไฟล์อีกครั้งครับ', customClass: { container: 'kanit-font' } });
  }
}


// =========================================================================
// 🌟 ส่งข้อมูลรายจ่ายตรงไปบันทึกหลังบ้าน (รองรับทั้งส่งรอแผน และผูกโครงการตัดงบทันที)
// =========================================================================
function submitFinanceExpenses() {
  const rows = Array.from(document.querySelectorAll('#finance-expense-tbody tr'));
  let expenses = [];

  for (let i = 0; i < rows.length; i++) {
     const r = rows[i];
     const date = (r.querySelector('.f-date')?.value || '').trim();
     const desc = (r.querySelector('.f-desc')?.value || '').trim();
     const source = (r.querySelector('.f-source')?.value || '').trim();
     const projectId = (r.querySelector('.f-project')?.value || '').trim();
     const amt = Number(r.querySelector('.f-amt')?.value);

     r.style.background = '';
     if (date && desc && amt > 0 && source) {
         expenses.push({
           date: date,
           desc: desc,
           source: source,
           amount: Number(amt.toFixed(2)),
           projectId: projectId
         });
     } else if (desc || amt > 0 || source || projectId) {
         r.style.background = '#fdedec';
         r.scrollIntoView({ behavior: 'smooth', block: 'center' });
         Swal.fire({
           icon: 'warning',
           title: 'ข้อมูลไม่ครบ',
           text: `แถวที่ ${i + 1}: กรุณาระบุวันที่ คำอธิบาย แหล่งงบประมาณ และยอดเงิน (> 0) ให้ครบถ้วนครับ`,
           customClass: { container: 'kanit-font' }
         });
         return;
     }
  }

  if (expenses.length === 0) {
      Swal.fire({ icon: 'warning', title: 'แจ้งเตือน', text: 'กรุณาระบุรายการอย่างน้อย 1 รายการ', customClass: { container: 'kanit-font' } });
      return;
  }

  const assignedCount = expenses.filter(x => x.projectId).length;
  const saveBtn = document.getElementById('btn-save-finance');
  const origBtnHtml = saveBtn ? saveBtn.innerHTML : '';
  if (saveBtn) {
    saveBtn.disabled = true;
    saveBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> กำลังบันทึก...';
  }

  const loadingTitle = assignedCount > 0
    ? `กำลังบันทึกและส่งรายการให้แผนงานตรวจสอบ ${expenses.length} รายการ...`
    : `กำลังบันทึก ${expenses.length} รายการ...`;
  Swal.fire({ title: loadingTitle, allowOutsideClick: false, didOpen: () => Swal.showLoading(), customClass: { container: 'kanit-font' } });

  google.script.run
    .withSuccessHandler(res => {
        if (saveBtn) { saveBtn.disabled = false; saveBtn.innerHTML = origBtnHtml; }
        if (res && res.success) {
            Swal.fire({ icon: 'success', title: 'สำเร็จ', text: res.message, customClass: { container: 'kanit-font' } });
            document.getElementById('expenseModal').style.display = 'none';
            if (typeof loadReconInbox === 'function') loadReconInbox(true);
            if (typeof updateNavBadges === 'function') updateNavBadges();
        } else {
            Swal.fire({ icon: 'error', title: 'ผิดพลาด', text: (res && res.message) || 'บันทึกไม่สำเร็จ', customClass: { container: 'kanit-font' } });
        }
    })
    .withFailureHandler(err => {
        if (saveBtn) { saveBtn.disabled = false; saveBtn.innerHTML = origBtnHtml; }
        Swal.fire({ icon: 'error', title: 'ผิดพลาด', text: err.message, customClass: { container: 'kanit-font' } });
    })
    .savePendingExpenses(expenses);
}


// ==========================================
// 🌟 สคริปต์ควบคุมหน้าตะกร้าบัญชีและแผนงาน
// ==========================================
let globalAssignProjects = [];


function initReconYearDropdown() {
   const shortYear = getDefaultYear(); // 🌟 ดึงปีจากตั้งค่าระบบ
   
   const select = document.getElementById('recon-year-filter');
   if(select && !select.hasAttribute('data-init')) {
       let html = '<option value="all">-- ทุกปีงบประมาณ --</option>';
       let baseYear = parseInt("25" + shortYear);
       for(let i = baseYear+1; i >= baseYear-3; i--) {
           let sy = String(i).substring(2);
           let selected = (sy === shortYear) ? 'selected' : '';
           html += `<option value="${sy}" ${selected}>ปีงบประมาณ 25${sy}</option>`;
       }
       select.innerHTML = html;
       select.setAttribute('data-init', 'true');
   }
}


// ==========================================
// 🌟 สลับแท็บในหน้าบัญชี (อัปเดตสีปุ่ม Audit Log)
// ==========================================
function switchReconTab(tabId) {
  // ซ่อนเนื้อหาแท็บทั้งหมด
  document.querySelectorAll('.recon-tab-content').forEach(t => t.style.display = 'none');
  
  // ล้างสีเส้นใต้ของทุกปุ่ม (เพิ่ม #btn-audit-log เข้าไปในกลุ่มนี้ด้วย)
  document.querySelectorAll('[id^="btn-recon-"], #btn-plan-assign, #btn-audit-log').forEach(b => {
    b.style.color = '#7f8c8d';
    b.style.borderBottom = '3px solid transparent';
  });
  
  // แสดงเนื้อหาแท็บที่เลือก
  document.getElementById(tabId).style.display = 'block';
  
  // ให้สีปุ่มที่ถูกเลือก
  const btn = document.getElementById(tabId.replace('tab-', 'btn-'));
  if (btn) {
    let color = '#27ae60'; // สีเขียวตั้งต้น
    if (tabId === 'tab-plan-assign') color = '#e67e22'; // สีส้ม สำหรับแผน
    if (tabId === 'tab-audit-log') color = '#e74c3c';   // 🌟 สีแดง สำหรับประวัติพิเศษ
    
    btn.style.color = color;
    btn.style.borderBottom = `3px solid ${color}`;
  }
}


// ==========================================
// 🌟 1. อัปเดตตัวโหลดข้อมูลให้ดึง "รอแนบบิล" มาด้วย และจัดเรียงลำดับ
// ==========================================
function loadReconInbox(forceRefresh = false) {
  initReconYearDropdown();
  const yearSelect = document.getElementById('recon-year-filter');
  const year = yearSelect ? yearSelect.value : '';

  // ⚡ ถ้าปีงบประมาณนี้โหลดล่วงหน้าไว้แล้ว และไม่ได้กดรีเฟรชใหม่ -> แสดงผลทันที
  if (!forceRefresh && window.AppCache && window.AppCache.reconInboxByYear && window.AppCache.reconInboxByYear[year]) {
    renderReconInbox(window.AppCache.reconInboxByYear[year]);
    return;
  }

  const btnRefresh = document.getElementById('btn-refresh-recon');
  const setRefreshLoading = (isLoading) => {
    if (!btnRefresh) return;
    btnRefresh.disabled = isLoading;
    btnRefresh.style.opacity = isLoading ? '0.7' : '1';
    btnRefresh.innerHTML = isLoading
      ? '<i class="fas fa-sync-alt fa-spin"></i> กำลังโหลด...'
      : '<i class="fas fa-sync-alt"></i> โหลดล่าสุด';
  };
  setRefreshLoading(true);

  const tbPending = document.getElementById('tbody-recon-pending');
  const tbHistory = document.getElementById('tbody-recon-history');
  const tbAssign  = document.getElementById('tbody-plan-assign');
  if (tbPending) tbPending.innerHTML = '<tr><td colspan="7" style="text-align:center; padding:20px;"><i class="fas fa-spinner fa-spin"></i> กำลังดึงข้อมูล...</td></tr>';
  if (tbHistory) tbHistory.innerHTML = '<tr><td colspan="5" style="text-align:center; padding:20px;"><i class="fas fa-spinner fa-spin"></i> กำลังดึงข้อมูล...</td></tr>';
  if (tbAssign)  tbAssign.innerHTML  = '<tr><td colspan="5" style="text-align:center; padding:20px;"><i class="fas fa-spinner fa-spin"></i> กำลังดึงข้อมูล...</td></tr>';

  // หากเปิดแท็บ Audit Log ค้างอยู่และกดโหลดล่าสุด ให้ดึงประวัติกรณีพิเศษใหม่พร้อมกันด้วย
  const auditTab = document.getElementById('tab-audit-log');
  if (forceRefresh && auditTab && auditTab.style.display === 'block' && typeof loadAuditLog === 'function') {
    loadAuditLog();
  }

  google.script.run
    .withSuccessHandler(function(res) {
      if (res && Array.isArray(res.activeProjects)) {
        globalAssignProjects = res.activeProjects;
      }
      window.AppCache = window.AppCache || {};
      window.AppCache.reconInboxByYear = window.AppCache.reconInboxByYear || {};
      window.AppCache.reconInboxByYear[year] = res;
      renderReconInbox(res);
      setRefreshLoading(false);
    })
    .withFailureHandler(function(err) {
      if (tbPending) tbPending.innerHTML = `<tr><td colspan="7" style="text-align:center; color:#e74c3c; padding:20px;">เกิดข้อผิดพลาด: ${err.message}</td></tr>`;
      setRefreshLoading(false);
    })
    .getAccountPlanInboxData(year);
}


function renderReconInbox(res) {
  const reconList = (res && Array.isArray(res.recon)) ? res.recon : [];
  const expensesList = (res && Array.isArray(res.expenses)) ? res.expenses : [];
  const completedExpensesList = (res && Array.isArray(res.completedExpenses)) ? res.completedExpenses : [];

  // 🌟 1. ดึงมาทั้งคนที่ส่งบิลแล้ว(รอกระทบยอด) และคนที่ยังไม่ส่ง(รอแนบบิล)
  let pendingRecon = reconList.filter(r => r.reconStatus === 'รอกระทบยอด' || r.reconStatus === 'รอแนบบิล');

  // 🌟 2. จัดเรียง: เอาคนที่ "รอกระทบยอด" (พร้อมให้บัญชีตรวจ) ขึ้นบนสุด
  pendingRecon.sort((a, b) => {
     if (a.reconStatus === 'รอกระทบยอด' && b.reconStatus !== 'รอกระทบยอด') return -1;
     if (a.reconStatus !== 'รอกระทบยอด' && b.reconStatus === 'รอกระทบยอด') return 1;
     return 0;
  });

  let historyRecon = reconList.filter(r => r.reconStatus !== 'รอกระทบยอด' && r.reconStatus !== 'รอแนบบิล');

  // 🌟 3. อัปเดต Badge (แจ้งเตือนเฉพาะรายการที่พร้อมตรวจ)
  let readyToReconCount = pendingRecon.filter(r => r.reconStatus === 'รอกระทบยอด').length;

  const bRecon = document.getElementById('badge-recon-pending');
  const bPlan = document.getElementById('badge-plan-pending');
  if (bRecon) { bRecon.innerText = readyToReconCount; bRecon.style.display = readyToReconCount > 0 ? 'inline-block' : 'none'; }
  if (bPlan) { bPlan.innerText = expensesList.length; bPlan.style.display = expensesList.length > 0 ? 'inline-block' : 'none'; }

  renderReconPendingTable(pendingRecon);
  renderReconHistoryTable(historyRecon, completedExpensesList);
  renderPlanAssignTable(expensesList);
}


// =========================================================================
// 🌟 วาดตารางรอกระทบยอด (ปรับชื่อโครงการให้เด่น)
// =========================================================================
function renderReconPendingTable(data) {
  const tbody = document.getElementById('tbody-recon-pending');
  window.globalReconPendingMap = {};
  if(data.length === 0) { tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; padding:20px; color:#95a5a6;">ไม่มีรายการรอตรวจสอบ หรือรายการค้างส่งบิล</td></tr>'; return; }

  let html = '';
  data.forEach(r => {
    window.globalReconPendingMap[r.reqId] = r;

    let cleanRequestedTotal = Number(String(r.total || "0").replace(/,/g, '')) || 0;
    let projRemain = Number(r.projectRemaining) || 0;
    let defaultActual = 0;
    let billsHtml = '';

    if (r.bills && r.bills.length > 0) {
       r.bills.forEach((b, idx) => {
           defaultActual += (Number(b.amount) || 0);
           const isNoBill = !b.url || b.url === 'NO_BILL' || !String(b.url).startsWith('http');
           if (isNoBill) {
               billsHtml += `<span title="งานจ้างไม่มีบิลร้านค้า (ออกใบสำคัญรับเงิน)" style="display:inline-block; background:#e8f8f5; color:#117864; border:1px solid #a3e4d7; border-radius:4px; padding:4px 8px; margin:2px; font-size:0.78rem; font-weight:600;"><i class="fas fa-file-signature"></i> ไม่มีบิล (${idx+1})</span>`;
           } else {
               billsHtml += `<a href="${b.url}" target="_blank" title="ใบที่ ${idx + 1}" style="display:inline-block; background:#3498db; color:white; border-radius:4px; padding:4px 8px; margin:2px; text-decoration:none; font-size:0.8rem; box-shadow:0 1px 3px rgba(0,0,0,0.1);"><i class="fas fa-file-invoice"></i> ใบที่ ${idx+1}</a>`;
           }
       });
    } else {
       billsHtml = `<span style="color:#e74c3c; font-size:0.8rem;"><i class="fas fa-times-circle"></i> ไม่มีบิล</span>`;
    }

    let prefillActual = defaultActual > 0 ? Number(defaultActual.toFixed(2)) : cleanRequestedTotal;
    let isOverBudget = prefillActual > cleanRequestedTotal;
    let overDiff = Number((prefillActual - cleanRequestedTotal).toFixed(2));
    let actionHtml = '';
    let actualInputHtml = '';
    let sourceBadge = `<span style="background:#8e44ad; color:white; padding:4px 8px; border-radius:12px; font-size:0.8rem; white-space:nowrap;">${r.fundingSource}</span>`;

    // 🌟 แปลงรูปแบบวันที่ให้ดูง่ายขึ้น
    let displayDate = "-";
    if (r.timestamp) {
       let dt = new Date(r.timestamp);
       displayDate = !isNaN(dt.getTime()) ? dt.toLocaleDateString('th-TH', { year: '2-digit', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : r.timestamp;
    }

    const remainBadgeColor = projRemain > 0 ? '#1e8449' : '#c0392b';
    const remainBadgeBg = projRemain > 0 ? '#eafaf1' : '#fdedec';
    const remainBadgeHtml = `<span style="font-size:0.76rem; color:${remainBadgeColor}; background:${remainBadgeBg}; padding:2px 7px; border-radius:4px; margin-left:5px; font-weight:bold;">งบโครงการคงเหลือ: ${projRemain.toLocaleString('en-US', { minimumFractionDigits: 2 })} ฿</span>`;

    const activeItemCount = Array.isArray(r.items)
      ? r.items.filter(it => it && it.name && it.name !== '#SYS_VAT#' && it.name !== '#SYS_SHIPPING#' && it.status !== 'ยกเลิก' && it.status !== 'แจงย่อยแล้ว').length
      : 0;
    const editItemsBtnHtml = `<button type="button" onclick="openReconItemsEditorModal('${escFinanceAttr_(r.reqId)}')" style="background:#8e44ad; color:white; border:none; padding:6px 9px; border-radius:4px; cursor:pointer; font-size:0.84rem; display:inline-flex; align-items:center; gap:4px;" title="ดู/แก้ไขรายละเอียดรายการเบิก (ชื่อ/ขนาดสินค้า, จำนวน, หน่วย, ราคา)"><i class="fas fa-list-ul"></i><span style="font-size:0.74rem; font-weight:700;">${activeItemCount > 0 ? activeItemCount : 'รายการ'}</span></button>`;

    if (r.reconStatus === 'รอกระทบยอด') {
       const borderColor = isOverBudget ? '#e67e22' : '#27ae60';
       const overTag = isOverBudget
         ? `<div style="font-size:0.72rem; color:#d35400; font-weight:bold; margin-top:3px;"><i class="fas fa-arrow-up"></i> เกินขอเบิก +${overDiff.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>`
         : '';
       actualInputHtml = `<input type="number" step="0.01" id="actual-amt-${r.reqId}" value="${prefillActual}" style="width:96px; padding:6px; text-align:right; border:2px solid ${borderColor}; border-radius:6px; font-family:'Kanit'; font-weight:bold; color:#2c3e50; font-size:1rem; outline:none; box-shadow:inset 0 1px 3px rgba(0,0,0,0.1);">${overTag}`;
       actionHtml = `
         <div style="display:flex; gap:5px; justify-content:center; flex-wrap:wrap;">
           ${editItemsBtnHtml}
           <button onclick="inlineReconAction('${r.reqId}', ${cleanRequestedTotal}, 'approve')" style="background:#27ae60; color:white; border:none; padding:6px 10px; border-radius:4px; cursor:pointer; font-size:0.9rem;" title="กระทบยอดปกติ: บิลถูกต้อง ตัดยอดเงินตามจริง (คืนเงินทอน/หักส่วนเกิน)"><i class="fas fa-check"></i></button>
           <button onclick="inlineReconAction('${r.reqId}', ${cleanRequestedTotal}, 'change_source')" style="background:#f39c12; color:white; border:none; padding:6px 10px; border-radius:4px; cursor:pointer; font-size:0.9rem;" title="เปลี่ยนแหล่งเงิน: คืนเงินแหล่งเดิม แล้วดึงงบกลางมาจ่ายชดเชยแทน"><i class="fas fa-sync-alt"></i></button>
           <button onclick="inlineReconAction('${r.reqId}', ${cleanRequestedTotal}, 'cancel_or_reject')" style="background:#e74c3c; color:white; border:none; padding:6px 10px; border-radius:4px; cursor:pointer; font-size:0.9rem;" title="พบปัญหา: ตีกลับให้ส่งบิลใหม่ หรือ ยกเลิกบิลทิ้งเพื่อคืนเงิน"><i class="fas fa-times"></i></button>
         </div>
       `;
    } else {
       actualInputHtml = `<span style="color:#bdc3c7;">-</span>`;
       actionHtml = `
         <div style="display:flex; flex-direction:column; gap:5px; align-items:center;">
           <span style="color:#e74c3c; font-size:0.82rem; font-weight:bold; background:#fadbd8; padding:3px 8px; border-radius:4px;">ผู้เบิกยังไม่ส่งบิล</span>
           ${editItemsBtnHtml}
         </div>`;
    }

    html += `
      <tr style="border-bottom:1px solid #eee; background:#fff;">
        <td style="padding:12px;">
           <b style="color:#2c3e50; font-size:1.1rem; line-height:1.3; display:block; margin-bottom:4px;">${r.projectName}</b>
           <span style="font-size:0.8rem; color:#7f8c8d; background:#f4f6f8; padding:2px 6px; border-radius:4px;">รหัส: ${r.reqId}</span>
           ${remainBadgeHtml}
           <div style="font-size:0.8rem; color:#95a5a6; margin-top:4px;"><i class="far fa-calendar-alt"></i> ขอเบิกเมื่อ: ${displayDate}</div>
        </td>
        <td style="padding:12px; text-align:center;">${sourceBadge}</td>
        <td style="padding:12px; font-weight:500; color:#34495e; font-size:0.9rem;">${r.requesterName}</td>
        <td style="padding:12px; text-align:right; font-weight:bold; color:#e67e22; font-size:1rem;">${cleanRequestedTotal.toLocaleString()}</td>
        <td style="padding:12px; text-align:center;">${billsHtml}</td>
        <td style="padding:12px; text-align:right;">${actualInputHtml}</td>
        <td style="padding:12px; text-align:center;">${actionHtml}</td>
      </tr>`;
  });
  tbody.innerHTML = html;
}


// =========================================================================
// 🌟 กดปุ่มจัดการจากตารางโดยตรง (ใช้ SweetAlert2 ยืนยัน)
// =========================================================================
function inlineReconAction(reqId, requestedTotal, actionType) {
  const actualAmountInput = document.getElementById(`actual-amt-${reqId}`);
  const actualAmount = actualAmountInput ? Number(actualAmountInput.value) : 0;

  // ❌ กรณีปุ่มสีแดง: ตีกลับ หรือ ลบยกเลิก
  if (actionType === 'cancel_or_reject') {
      Swal.fire({
        title: 'จัดการรายการที่มีปัญหา',
        html: `
          <div style="text-align:left; font-size:0.95rem; margin-bottom:15px; color:#2c3e50; font-weight:bold;">โปรดเลือกการดำเนินการที่ต้องการ:</div>
          <div style="text-align:left; margin-bottom:15px; background:#f9fbfc; padding:15px; border-radius:8px; border:1px solid #eee;">
            <label style="display:block; margin-bottom:15px; cursor:pointer;">
              <input type="radio" name="swal-reject-type" value="reject" checked style="transform:scale(1.3); margin-right:8px;"> 
              <b style="color:#e67e22; font-size:1.1rem;">ตีกลับให้แก้ไขบิล</b> 
              <div style="color:#7f8c8d; font-size:0.85rem; margin-top:5px; margin-left:25px;">📌 ใช้ในกรณี: <b>รูปบิลไม่ชัดเจน, ยอดไม่ตรง, เอกสารไม่สมบูรณ์</b><br>(รายการจะถูกส่งกลับไปให้ผู้เบิก ถ่ายรูปอัปโหลดบิลส่งมาใหม่)</div>
            </label>
            <hr style="border:0; border-top:1px dashed #ddd; margin:15px 0;">
            <label style="display:block; cursor:pointer;">
              <input type="radio" name="swal-reject-type" value="cancel" style="transform:scale(1.3); margin-right:8px;"> 
              <b style="color:#e74c3c; font-size:1.1rem;">ยกเลิกบิลทิ้ง (ปิดรายการ)</b> 
              <div style="color:#7f8c8d; font-size:0.85rem; margin-top:5px; margin-left:25px;">📌 ใช้ในกรณี: <b>ตั้งเบิกซ้ำซ้อน, ยกเลิกการซื้อของรายการนี้แล้ว</b><br>(ระบบจะลบคำขอนี้ทิ้ง และคืนเงินทั้งหมดกลับเข้าโครงการทันที)</div>
            </label>
          </div>
          <textarea id="swal-reject-reason" class="swal2-textarea" placeholder="ระบุเหตุผลที่ตีกลับ/ยกเลิก (บังคับกรอก)..." style="width:100%; margin:0; font-family:'Kanit'; font-size:0.95rem; box-sizing:border-box;"></textarea>
        `,
        showCancelButton: true,
        confirmButtonText: 'ยืนยัน',
        cancelButtonText: 'ยกเลิก',
        confirmButtonColor: '#e74c3c',
        customClass: { container: 'kanit-font' },
        preConfirm: () => {
          const type = document.querySelector('input[name="swal-reject-type"]:checked').value;
          const reason = document.getElementById('swal-reject-reason').value.trim();
          if (!reason) Swal.showValidationMessage('กรุณาระบุเหตุผลครับ');
          return { action: type, comment: reason };
        }
      }).then((result) => {
        if (result.isConfirmed) executeReconBackend(reqId, result.value.action, actualAmount, result.value.comment, 0, "");
      });
      return;
  }

  // 🔄 กรณีปุ่มสีส้ม: เปลี่ยนแหล่งงบ (แบบไม่มี Fallback)
  if (actionType === 'change_source') {
      const year = document.getElementById('recon-year-filter').value;
      Swal.fire({ title: 'กำลังโหลดแหล่งงบ...', didOpen: () => Swal.showLoading() });
      
      google.script.run
        .withSuccessHandler(res => {
          Swal.close();
          // ตรวจสอบว่ามีข้อมูลเงินงบกลางจริงๆ ถึงจะให้ทำต่อ
          if (res && res.summary && res.summary.length > 0) {
              let opt = '<option value="">-- เลือกแหล่งเงินใหม่ --</option>';
              res.summary.forEach(s => { 
                  opt += `<option value="${s.source}">${s.source} (คงเหลือ: ${s.balance.toLocaleString()} ฿)</option>`; 
              });
              
              Swal.fire({
                title: 'เปลี่ยนแหล่งงบ (กรณีพิเศษ)',
                html: `
                  <div style="font-size:0.9rem; color:#d35400; background:#fdf2e9; padding:8px; border-radius:4px; margin-bottom:15px; text-align:left;">ระบบจะคืนเงินเข้าแหล่งเดิม และดึงเงินจาก "งบอำนวยการกลาง (แหล่งใหม่)" ไปชดเชยแทน</div>
                  <select id="swal-new-source" class="swal2-select" style="width:100%; font-family:'Kanit'; margin:0 0 10px 0; font-size:1rem;">${opt}</select>
                  <textarea id="swal-change-reason" class="swal2-textarea" placeholder="สาเหตุที่ต้องเปลี่ยนแหล่ง..." style="width:100%; margin:0; font-family:'Kanit'; font-size:0.95rem;"></textarea>
                `,
                showCancelButton: true,
                confirmButtonText: 'ยืนยันปรับปรุงงบ',
                confirmButtonColor: '#f39c12',
                customClass: { container: 'kanit-font' },
                preConfirm: () => {
                  const src = document.getElementById('swal-new-source').value;
                  const rsn = document.getElementById('swal-change-reason').value.trim();
                  if (!src) Swal.showValidationMessage('กรุณาเลือกแหล่งงบใหม่');
                  if (!rsn) Swal.showValidationMessage('กรุณาระบุสาเหตุ');
                  return { newSource: src, comment: rsn };
                }
              }).then((res2) => {
                if(res2.isConfirmed) executeReconBackend(reqId, 'change_source', actualAmount, res2.value.comment, 0, res2.value.newSource);
              });
          } else {
              // 🌟 แจ้งเตือนถ้างบกลางว่างเปล่า
              Swal.fire({
                 icon: 'warning',
                 title: 'ไม่พบงบกลางในระบบ',
                 text: 'ไม่มียอดเงินใน "งบอำนวยการกลาง" ที่จะนำมาชดเชยได้ กรุณาให้งานแผนงานจัดสรรงบกลางเข้ามาก่อนทำรายการนี้ครับ',
                 customClass: { container: 'kanit-font' }
              });
          }
      })
      .withFailureHandler(err => {
          Swal.close();
          Swal.fire('ข้อผิดพลาด', 'ไม่สามารถเชื่อมต่อฐานข้อมูลได้', 'error');
      })
      .getCentralBudgetDashboard(year);
      return;
  }

  // ✅ กรณีปุ่มสีเขียว: อนุมัติกระทบยอดปกติ
  if (isNaN(actualAmount) || actualAmount <= 0) {
      Swal.fire({ icon: 'warning', title: 'ยอดเงินไม่ถูกต้อง', text: 'กรุณาระบุยอดจ่ายจริงตามบิลให้มากกว่า 0 บาทครับ', customClass: { container: 'kanit-font' } });
      return;
  }

  // 🌟 กรณีพิเศษ: ยอดจ่ายจริงสูงกว่าที่ขออนุมัติไว้ -> แสดงหน้าต่างเลือกวิธีหักส่วนเกิน (แนวทาง 1 + 2)
  if (actualAmount > requestedTotal) {
      const recItem = (window.globalReconPendingMap && window.globalReconPendingMap[reqId]) || {};
      const overage = Number((actualAmount - requestedTotal).toFixed(2));
      const projRemain = Number(recItem.projectRemaining) || 0;
      const fmt2 = (n) => Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

      const wfFromProj = Number(Math.min(Math.max(projRemain, 0), overage).toFixed(2));
      const wfFromCentral = Number((overage - wfFromProj).toFixed(2));
      const canProjectOnly = projRemain >= overage;
      const projAfterFull = Number((projRemain - overage).toFixed(2));

      const wfDetailText = wfFromCentral === 0
        ? `หักจากงบโครงการทั้งหมด <b>${fmt2(wfFromProj)} บ.</b> (โครงการจะเหลือ <b>${fmt2(projRemain - wfFromProj)} บ.</b>)`
        : (wfFromProj > 0
            ? `หักจากงบโครงการ <b>${fmt2(wfFromProj)} บ.</b> + สมทบจากงบอำนวยการกลาง <b>${fmt2(wfFromCentral)} บ.</b>`
            : `งบโครงการเหลือ 0 บ. — ดึงสมทบจากงบอำนวยการกลาง <b>${fmt2(wfFromCentral)} บ.</b>`);

      Swal.fire({
          title: '<span style="color:#d35400;"><i class="fas fa-exclamation-triangle"></i> ยอดจ่ายจริงสูงกว่าที่ขออนุมัติ</span>',
          width: 600,
          html: `
            <div style="text-align:left; font-size:0.9rem; background:#fdf2e9; border:1px solid #f5b041; border-radius:8px; padding:12px; margin-bottom:12px;">
              <div style="display:flex; justify-content:space-between; margin-bottom:4px;"><span>ขออนุมัติเดิม (ตัดยอดแล้ว):</span><b>${fmt2(requestedTotal)} บาท</b></div>
              <div style="display:flex; justify-content:space-between; margin-bottom:4px;"><span>ยอดจ่ายจริงตามบิล:</span><b style="color:#c0392b;">${fmt2(actualAmount)} บาท</b></div>
              <div style="display:flex; justify-content:space-between; border-top:1px dashed #e67e22; padding-top:5px; margin-top:4px;">
                <span style="font-weight:bold; color:#c0392b;">ส่วนเกินที่ต้องหักเพิ่ม:</span>
                <b style="color:#c0392b; font-size:1.05rem;">+${fmt2(overage)} บาท</b>
              </div>
              <div style="display:flex; justify-content:space-between; margin-top:4px; color:${projRemain >= overage ? '#1e8449' : '#c0392b'};">
                <span>งบคงเหลือในโครงการปัจจุบัน:</span>
                <b>${fmt2(projRemain)} บาท</b>
              </div>
            </div>

            <div style="text-align:left; font-weight:bold; color:#2c3e50; font-size:0.9rem; margin-bottom:6px;">เลือกวิธีลงบัญชีหักยอดส่วนเกิน:</div>
            <div style="text-align:left; background:#f8f9fa; border:1px solid #dce1e7; border-radius:8px; padding:10px 12px; margin-bottom:12px;">
              <label style="display:block; margin-bottom:10px; cursor:pointer;">
                <input type="radio" name="swal-overage-mode" value="waterfall" checked style="transform:scale(1.2); margin-right:8px;">
                <b style="color:#1e8449;">1. หักจากงบโครงการก่อน (Waterfall — แนะนำ)</b>
                <div style="margin-left:24px; font-size:0.82rem; color:#555; margin-top:2px;">${wfDetailText}</div>
              </label>

              <label style="display:block; margin-bottom:10px; cursor:${canProjectOnly ? 'pointer' : 'not-allowed'}; opacity:${canProjectOnly ? '1' : '0.55'};">
                <input type="radio" name="swal-overage-mode" value="project_only" ${canProjectOnly ? '' : 'disabled'} style="transform:scale(1.2); margin-right:8px;">
                <b style="color:#2980b9;">2. หักจากงบโครงการทั้งหมด</b>
                <div style="margin-left:24px; font-size:0.82rem; color:${canProjectOnly ? '#555' : '#c0392b'}; margin-top:2px;">
                  ${canProjectOnly ? `หักเพิ่มจากโครงการ ${fmt2(overage)} บ. (คงเหลือหลังหัก ${fmt2(projAfterFull)} บ.)` : 'ไม่สามารถเลือกได้ เนื่องจากงบคงเหลือในโครงการไม่พอหักเต็มจำนวน'}
                </div>
              </label>

              <label style="display:block; cursor:pointer;">
                <input type="radio" name="swal-overage-mode" value="central_only" style="transform:scale(1.2); margin-right:8px;">
                <b style="color:#8e44ad;">3. สมทบจากงบอำนวยการกลางทั้งหมด</b>
                <div style="margin-left:24px; font-size:0.82rem; color:#555; margin-top:2px;">ดึงงบอำนวยการกลางสมทบส่วนเกินทั้งจำนวน <b>${fmt2(overage)} บ.</b> (ไม่หักโครงการเพิ่ม)</div>
              </label>
            </div>

            <div style="text-align:left; font-weight:bold; color:#2c3e50; font-size:0.88rem; margin-bottom:4px;">เหตุผลที่จ่ายจริงเกินวงเงิน <span style="color:red;">*</span> (บันทึกเข้า Audit Log):</div>
            <textarea id="swal-overage-reason" class="swal2-textarea" placeholder="เช่น ราคาวัสดุปรับขึ้น / จัดซื้ออุปกรณ์เพิ่มเติมหน้างาน..." style="width:100%; height:72px; margin:0; font-family:'Kanit'; font-size:0.9rem; box-sizing:border-box;"></textarea>
          `,
          showCancelButton: true,
          confirmButtonColor: '#e67e22',
          cancelButtonColor: '#bdc3c7',
          confirmButtonText: '<i class="fas fa-check-circle"></i> ยืนยันหักส่วนเกินและกระทบยอด',
          cancelButtonText: 'ยกเลิก',
          customClass: { container: 'kanit-font' },
          preConfirm: () => {
              const mode = document.querySelector('input[name="swal-overage-mode"]:checked')?.value || 'waterfall';
              const reason = (document.getElementById('swal-overage-reason')?.value || '').trim();
              if (!reason) {
                  Swal.showValidationMessage('กรุณาระบุเหตุผลที่จ่ายจริงเกินวงเงินเพื่อเก็บเป็นหลักฐานใน Audit Log ครับ');
                  return false;
              }
              return { mode, reason };
          }
      }).then((result) => {
          if (result.isConfirmed) {
              executeReconBackend(reqId, 'approve', actualAmount, result.value.reason, overage, "", result.value.mode);
          }
      });
      return;
  }

  let confirmTitle = 'ยืนยันการกระทบยอด?';
  let confirmText = `ยอดใช้จ่ายจริงคือ <b>${actualAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}</b> บาท ใช่หรือไม่?`;

  if (actualAmount < requestedTotal) {
      let refundAmount = Number((requestedTotal - actualAmount).toFixed(2));
      confirmText += `<br><br><span style="color:#27ae60;"><i class="fas fa-coins"></i> ระบบจะคืนเงินทอน <b>${refundAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })} บาท</b> กลับเข้าโครงการอัตโนมัติ</span>`;
  }

  Swal.fire({
      title: confirmTitle,
      html: confirmText,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#27ae60',
      cancelButtonColor: '#bdc3c7',
      confirmButtonText: 'ใช่, กระทบยอดเลย',
      cancelButtonText: 'ยกเลิก',
      customClass: { container: 'kanit-font' }
  }).then((result) => {
      if (result.isConfirmed) executeReconBackend(reqId, 'approve', actualAmount, "กระทบยอดปกติสำเร็จ", 0, "", "waterfall");
  });
}


function executeReconBackend(reqId, action, actualAmount, comment, topupAmount, newSource, overageMode = 'waterfall') {
    const tbody = document.getElementById('tbody-recon-pending');
    if (tbody) tbody.innerHTML = `<tr><td colspan="7" style="text-align: center; padding: 40px; color:#27ae60;"><i class="fas fa-spinner fa-spin fa-2x"></i><br>กำลังปรับปรุงบัญชี...</td></tr>`;

    google.script.run
      .withSuccessHandler(function(res) {
          Swal.fire({ icon: 'success', title: 'สำเร็จ', text: res.message, customClass: { container: 'kanit-font' } });
          loadReconInbox(true);
      })
      .withFailureHandler(function(err) {
          Swal.fire({ icon: 'error', title: 'ผิดพลาด', text: err.message, customClass: { container: 'kanit-font' } });
          loadReconInbox(true);
      })
      .processReconciliationDecision(reqId, action, actualAmount, comment, topupAmount, newSource, overageMode);
}

// ==========================================
// 🌟 โหลดหน้า Audit Log 
// ==========================================
function loadAuditLog() {
  const tbody = document.getElementById('tbody-audit-log');
  if(!tbody) return;
  tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding:20px; color:#c0392b;"><i class="fas fa-spinner fa-spin"></i> กำลังดึงประวัติ...</td></tr>';
  
  const year = document.getElementById('recon-year-filter').value;
  google.script.run.withSuccessHandler(logs => {
      if(logs.length === 0) { tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding:20px; color:#95a5a6;">ไม่มีประวัติกรณีพิเศษในปีงบประมาณนี้</td></tr>'; return; }
      
      let html = '';
      logs.forEach(L => {
         html += `
         <tr style="border-bottom:1px solid #eee;">
            <td style="padding:10px; color:#7f8c8d; font-size:0.9rem;">${L.date}</td>
            <td style="padding:10px;">${L.typeHtml}</td>
            <td style="padding:10px; color:#2c3e50;">${L.desc}</td>
            <td style="padding:10px; text-align:right; font-weight:bold; color:#e67e22;">${Number(L.amount).toLocaleString()}</td>
            <td style="padding:10px; text-align:center;">${L.user}</td>
         </tr>`;
      });
      tbody.innerHTML = html;
  }).getReconciliationAuditLog(year);
}

window._reconHistoryItems = [];
window._reconHistoryTypeFilter = 'all';

function setReconHistoryFilter(type) {
  window._reconHistoryTypeFilter = type || 'all';
  const btns = [
    { key: 'all',    id: 'btn-hist-filter-all',    activeBg: '#27ae60' },
    { key: 'req',    id: 'btn-hist-filter-req',    activeBg: '#2980b9' },
    { key: 'direct', id: 'btn-hist-filter-direct', activeBg: '#e67e22' }
  ];
  btns.forEach(b => {
    const el = document.getElementById(b.id);
    if (!el) return;
    if (b.key === window._reconHistoryTypeFilter) {
      el.style.background = b.activeBg;
      el.style.color = '#fff';
      el.style.border = 'none';
    } else {
      el.style.background = '#f4f6f8';
      el.style.color = '#566573';
      el.style.border = '1px solid #d5dbdb';
    }
  });
  applyReconHistoryFilter_();
}

function renderReconHistoryTable(reqHistoryData, directExpensesData) {
  const reqItems = (Array.isArray(reqHistoryData) ? reqHistoryData : []).map(r => {
    const reqAmt = Number(String(r.total || '0').replace(/,/g, '')) || 0;
    const actAmt = (r.actualAmount !== undefined && Number(r.actualAmount) > 0) ? Number(r.actualAmount) : reqAmt;
    return {
      kind: 'req',
      code: String(r.reqId || '-'),
      projectId: String(r.projectId || ''),
      projectName: String(r.projectName || ''),
      desc: '',
      source: String(r.fundingSource || ''),
      actor: String(r.requesterName || r.requester || '-'),
      dateStr: String(r.timestamp || ''),
      amount: actAmt,
      requestedAmount: reqAmt,
      status: String(r.reconStatus || 'กระทบยอดแล้ว'),
      note: String(r.reconNote || '')
    };
  });

  const directItems = (Array.isArray(directExpensesData) ? directExpensesData : []).map(ex => ({
    kind: 'direct',
    code: String(ex.id || '-'),
    projectId: String(ex.projectId || ''),
    projectName: String(ex.projectName || ''),
    desc: String(ex.desc || ''),
    source: String(ex.source || ''),
    actor: String(ex.recordedBy || '-'),
    dateStr: String(ex.date || ex.timestamp || ''),
    amount: Number(ex.amount) || 0,
    requestedAmount: Number(ex.amount) || 0,
    status: String(ex.status || 'ตัดยอดแล้ว'),
    note: ''
  }));

  window._reconHistoryItems = [...reqItems, ...directItems];

  const cAll = document.getElementById('hist-cnt-all');
  const cReq = document.getElementById('hist-cnt-req');
  const cDir = document.getElementById('hist-cnt-direct');
  if (cAll) cAll.textContent = String(window._reconHistoryItems.length);
  if (cReq) cReq.textContent = String(reqItems.length);
  if (cDir) cDir.textContent = String(directItems.length);

  applyReconHistoryFilter_();
}

function applyReconHistoryFilter_() {
  const tbody = document.getElementById('tbody-recon-history');
  if (!tbody) return;

  const typeFilter = window._reconHistoryTypeFilter || 'all';
  const q = (document.getElementById('recon-history-search')?.value || '').toLowerCase().trim();

  const filtered = (window._reconHistoryItems || []).filter(item => {
    if (typeFilter !== 'all' && item.kind !== typeFilter) return false;
    if (!q) return true;
    const hay = `${item.code} ${item.projectId} ${item.projectName} ${item.desc} ${item.source} ${item.actor} ${item.status} ${item.dateStr}`.toLowerCase();
    return hay.includes(q);
  });

  if (filtered.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding:24px; color:#95a5a6;">ไม่มีประวัติการทำรายการที่ตรงกับเงื่อนไข</td></tr>';
    return;
  }

  let html = '';
  filtered.forEach(item => {
    const isDirect = item.kind === 'direct';
    const typeTag = isDirect
      ? `<span style="background:#fef5e7; color:#d35400; border:1px solid #f5cba7; padding:1px 7px; border-radius:10px; font-size:0.72rem; font-weight:700; margin-right:5px;"><i class="fas fa-bolt"></i> รายจ่ายตรง</span>`
      : `<span style="background:#ebf5fb; color:#1f618d; border:1px solid #aed6f1; padding:1px 7px; border-radius:10px; font-size:0.72rem; font-weight:700; margin-right:5px;"><i class="fas fa-file-invoice"></i> ผง.2</span>`;

    const projLabel = item.projectId
      ? `<span style="color:#2980b9; font-weight:600;">[${escFinanceAttr_(item.projectId)}]</span> ${escFinanceAttr_(item.projectName)}`
      : `<span style="color:#95a5a6;">ไม่ระบุโครงการ</span>`;

    const descHtml = item.desc
      ? `<div style="font-size:0.86rem; color:#2c3e50; margin-top:3px;">${escFinanceAttr_(item.desc)}</div>`
      : '';

    const srcHtml = item.source
      ? `<span style="display:inline-flex; align-items:center; gap:4px; background:#eafaf1; color:#1e8449; border:1px solid #a9dfbf; padding:2px 8px; border-radius:10px; font-size:0.78rem; font-weight:600;">${escFinanceAttr_(item.source)}</span>`
      : `<span style="color:#95a5a6; font-size:0.82rem;">-</span>`;

    const amtFmt = Number(item.amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const diffSub = (!isDirect && Math.abs(item.amount - item.requestedAmount) > 0.009)
      ? `<div style="font-size:0.73rem; color:#7f8c8d;">(ขอเบิก ${Number(item.requestedAmount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })})</div>`
      : '';

    let badge = '';
    if (isDirect) {
      badge = item.status.includes('ตัดยอดแล้ว')
        ? `<span style="color:#117864; background:#e8f8f5; border:1px solid #a3e4d7; padding:3px 9px; border-radius:12px; font-size:0.8rem; font-weight:600; white-space:nowrap;"><i class="fas fa-check-circle"></i> ตัดยอดแล้ว</span>`
        : `<span style="color:#c0392b; background:#fdedec; border:1px solid #f5b7b1; padding:3px 9px; border-radius:12px; font-size:0.8rem; font-weight:600; white-space:nowrap;"><i class="fas fa-times-circle"></i> ${escFinanceAttr_(item.status)}</span>`;
    } else {
      badge = item.status.includes('กระทบยอดแล้ว')
        ? `<span style="color:#1e8449; background:#eafaf1; border:1px solid #a9dfbf; padding:3px 9px; border-radius:12px; font-size:0.8rem; font-weight:600; white-space:nowrap;"><i class="fas fa-check-circle"></i> กระทบยอดแล้ว</span>`
        : `<span style="color:#c0392b; background:#fdedec; border:1px solid #f5b7b1; padding:3px 9px; border-radius:12px; font-size:0.8rem; font-weight:600; white-space:nowrap;"><i class="fas fa-times-circle"></i> ${escFinanceAttr_(item.status)}</span>`;
    }

    const dateSub = item.dateStr
      ? `<div style="font-size:0.76rem; color:#7f8c8d; margin-top:2px;"><i class="far fa-clock"></i> ${escFinanceAttr_(item.dateStr)}</div>`
      : '';

    html += `
      <tr style="border-bottom:1px solid #eee; ${isDirect ? 'background:#fffdf9;' : ''}">
        <td style="padding:10px; vertical-align:top;">
          <div>${typeTag}<b>${escFinanceAttr_(item.code)}</b></div>
          <div style="font-size:0.84rem; color:#34495e; margin-top:2px;">${projLabel}</div>
          ${descHtml}
        </td>
        <td style="padding:10px; vertical-align:top;">${srcHtml}</td>
        <td style="padding:10px; vertical-align:top; font-size:0.86rem; color:#34495e;">
          <div>${escFinanceAttr_(item.actor)}</div>
          ${dateSub}
        </td>
        <td style="padding:10px; text-align:right; vertical-align:top; font-weight:700; color:${isDirect ? '#d35400' : '#2c3e50'};">${amtFmt}${diffSub}</td>
        <td style="padding:10px; text-align:center; vertical-align:top;">${badge}</td>
      </tr>`;
  });
  tbody.innerHTML = html;
}


function renderPlanAssignTable(data) {
  const tbody = document.getElementById('tbody-plan-assign');
  if (!tbody) return;
  if (!Array.isArray(data) || data.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding:20px; color:#95a5a6;">ไม่มีบิลรายจ่ายที่ค้างกำหนดโครงการ</td></tr>';
    return;
  }

  let html = '';
  data.forEach(ex => {
    const preselectedPid = String(ex.projectId || ex.assignedProjectId || '').trim();
    const expSource = String(ex.source || '').trim();
    let foundSelected = false;

    let rowOptions = '<option value="">-- เลือกโครงการเพื่อตัดยอด --</option>';
    (globalAssignProjects || []).forEach(p => {
      const pid = String(p.id || '').trim();
      const isSel = preselectedPid && pid === preselectedPid;
      if (isSel) foundSelected = true;
      rowOptions += `<option value="${escFinanceAttr_(pid)}" ${isSel ? 'selected' : ''}>[${escFinanceAttr_(pid)}] ${escFinanceAttr_(p.name)}</option>`;
    });

    // กรณีรหัสโครงการที่บัญชีจับคู่ไว้ไม่ได้อยู่ในลิสต์ปีงบที่กรองอยู่ ให้ยังแสดงและคงค่าไว้ได้
    if (preselectedPid && !foundSelected) {
      rowOptions += `<option value="${escFinanceAttr_(preselectedPid)}" selected>[${escFinanceAttr_(preselectedPid)}] (โครงการที่บัญชีจับคู่ไว้)</option>`;
    }

    const preBadge = preselectedPid
      ? `<div style="margin-top:4px;"><span style="background:#f5eef8; color:#6c3483; border:1px solid #d2b4de; padding:2px 8px; border-radius:10px; font-size:0.74rem; font-weight:600;"><i class="fas fa-check-circle"></i> บัญชีจับคู่ไว้แล้ว — ตรวจสอบและกดยืนยันได้เลย</span></div>`
      : '';
    const srcCellHtml = expSource
      ? `<span style="display:inline-flex; align-items:center; gap:5px; background:#eafaf1; color:#1e8449; border:1px solid #a9dfbf; padding:3px 9px; border-radius:12px; font-size:0.82rem; font-weight:600;"><i class="fas fa-wallet"></i> ${escFinanceAttr_(expSource)}</span>`
      : `<span style="color:#95a5a6; font-size:0.85rem;">- ไม่ระบุ -</span>`;

    html += `
      <tr style="border-bottom:1px solid #eee; ${preselectedPid ? 'background:#fcf9fe;' : ''}">
        <td style="padding:10px;"><b style="color:#e67e22;">${escFinanceAttr_(ex.id)}</b><br><span style="font-size:0.8rem; color:#7f8c8d;">${escFinanceAttr_(ex.date)}</span></td>
        <td style="padding:10px;">${escFinanceAttr_(ex.desc)}</td>
        <td style="padding:10px;">${srcCellHtml}</td>
        <td style="padding:10px; text-align:right; font-weight:bold;">${Number(ex.amount || 0).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}</td>
        <td style="padding:10px;">
          <select class="plan-assign-select" data-expid="${escFinanceAttr_(ex.id)}" data-date="${escFinanceAttr_(ex.date)}" data-desc="${escFinanceAttr_(ex.desc)}" data-amount="${Number(ex.amount || 0)}" data-source="${escFinanceAttr_(expSource)}" style="width:100%; padding:6px; border:1.5px solid ${preselectedPid ? '#8e44ad' : '#ccc'}; border-radius:4px; font-family:'Kanit'; background:#fff;">
            ${rowOptions}
          </select>
          ${preBadge}
        </td>
      </tr>`;
  });
  tbody.innerHTML = html;
}


function submitProjectAssignments() {
  const selects = document.querySelectorAll('.plan-assign-select');
  let assignments = [];
  
  selects.forEach(sel => {
    if(sel.value !== "") {
      assignments.push({
        expenseId: sel.getAttribute('data-expid'),
        projectId: sel.value,
        date: sel.getAttribute('data-date'),
        desc: sel.getAttribute('data-desc'),
        amount: Number(sel.getAttribute('data-amount')),
        source: sel.getAttribute('data-source') || ''
      });
    }
  });

  if(assignments.length === 0) { showAppSwal("กรุณาเลือกโครงการที่ต้องการผูกอย่างน้อย 1 รายการครับ"); return; }

  const btn = document.getElementById('btn-save-assign');
  btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> กำลังบันทึก...'; btn.disabled = true;

  google.script.run
    .withSuccessHandler(res => {
      showAppSwal(res.message);
      btn.innerHTML = '<i class="fas fa-save"></i> ยืนยันผูกโครงการตัดยอด'; btn.disabled = false;
      loadReconInbox(true); // รีโหลดตะกร้า
    })
    .withFailureHandler(err => {
      showAppSwal("ผิดพลาด: " + err.message);
      btn.innerHTML = '<i class="fas fa-save"></i> ยืนยันผูกโครงการตัดยอด'; btn.disabled = false;
    })
    .assignProjectToExpenses(assignments);
}

// ==========================================
// 🌟 ระบบภาพรวมความก้าวหน้าการเบิกจ่าย (Admin Financial Progress)
//    ดึงข้อมูลจริงจาก Projects_XX + Budget_XX (getAllProjectsData) ผสาน ผง.2 ที่ยังไม่กระทบยอด
//    แก้บั๊ก getFinancialProgressSummary เดิมที่อ่านคอลัมน์ Status แทน ApprovalStatus
// ==========================================
let globalFinancialProgressData = [];
window._financialProgressLoadedYear = null;

function getActiveFinancialProgressYear_(forcedYear) {
  let yr = forcedYear
    || document.getElementById('rep-year-filter')?.value
    || (typeof getDefaultYear === 'function' ? getDefaultYear() : '70');
  yr = String(yr || '70').trim();
  if (!yr || yr.toLowerCase() === 'all') {
    yr = (typeof getDefaultYear === 'function' ? getDefaultYear() : '70');
  }
  return yr.replace(/^25/, '');
}

function fmtFpMoney_(n) {
  const num = Number(n) || 0;
  return (Math.abs(num % 1) < 0.005)
    ? num.toLocaleString('en-US', { maximumFractionDigits: 0 })
    : num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function fetchFinancialProgressRows_(forcedYear) {
  const yr = getActiveFinancialProgressYear_(forcedYear);

  const pProjects = new Promise((resolve, reject) => {
    google.script.run
      .withSuccessHandler(res => resolve(Array.isArray(res) ? res : []))
      .withFailureHandler(reject)
      .getAllProjectsData(yr);
  });

  // หากปีงบนั้นยังไม่มี ผง.2 เลย ให้ fallback เป็น [] เพื่อไม่ให้หน้าตารางพัง
  const pDisbs = new Promise((resolve) => {
    google.script.run
      .withSuccessHandler(res => resolve(Array.isArray(res) ? res : []))
      .withFailureHandler(() => resolve([]))
      .getAllDisbursementHistoryAdmin(yr);
  });

  return Promise.all([pProjects, pDisbs]).then(([projectsList, disbList]) => {
    const approvedUnreconciledByPid = {};
    const inProgressBeforeDirByPid = {};

    (disbList || []).forEach(d => {
      const pid = String(d && d.projectId || '').trim();
      if (!pid) return;
      const rStatus = String(d.status || '').trim();
      const reconStatus = String(d.reconStatus || '').trim();
      const amt = Number(d.total) || 0;
      if (amt <= 0) return;

      // ข้ามรายการที่ไม่นำมาคิด (แบบร่าง, ไม่อนุมัติ, ยกเลิก, ส่งกลับแก้ไข)
      if (rStatus === 'แบบร่าง' || rStatus.includes('ไม่อนุมัติ') || rStatus.includes('ยกเลิก') || rStatus.includes('ส่งกลับ')) {
        return;
      }
      // รายการที่กระทบยอดเสร็จแล้ว อยู่ในยอดจ่ายจริงของ Budget_XX เรียบร้อยแล้ว
      if (reconStatus.includes('กระทบยอดแล้ว') || reconStatus.includes('เสร็จสิ้น')) {
        return;
      }

      const isApprovedByDir = (
        rStatus.includes('อนุมัติเบิกจ่าย') ||
        rStatus.includes('อนุมัติสมบูรณ์') ||
        rStatus.includes('รอแนบบิล') ||
        rStatus.includes('รอกระทบยอด') ||
        (rStatus.includes('อนุมัติ') && !rStatus.includes('รอเจ้าของ'))
      );

      if (isApprovedByDir) {
        // ผ่าน ผอ. แล้ว (หักใน Budget_XX แล้ว แต่ยังรอแนบบิล/รอกระทบยอด) -> แยกออกมาแสดงในช่อง "กันเงินไว้"
        approvedUnreconciledByPid[pid] = (approvedUnreconciledByPid[pid] || 0) + amt;
      } else {
        // อยู่ระหว่างเดินเรื่อง ผง.2 (ยังไม่ผ่าน ผอ. / ยังไม่หักใน Budget_XX)
        inProgressBeforeDirByPid[pid] = (inProgressBeforeDirByPid[pid] || 0) + amt;
      }
    });

    const rows = [];
    (projectsList || []).forEach(p => {
      const pid = String(p && p.id || '').trim();
      if (!pid || pid.toUpperCase().startsWith('BUDGET-ADM')) return;

      const st = String(p.status || '').trim();
      const isApproved = st.startsWith('อนุมัติ') || (st.includes('อนุมัติ') && !st.includes('ไม่อนุมัติ') && !st.includes('รอ'));
      if (!isApproved) return;

      const budget = Number(p.budget) || 0;
      const budgetSheetSpent = Number(p.spent) || 0;
      const appUnrec = approvedUnreconciledByPid[pid] || 0;
      const inProgPre = inProgressBeforeDirByPid[pid] || 0;

      // ยอดเบิกจ่ายจริง (กระทบยอดแล้ว + รายจ่ายตรง) = ยอดที่ตัดบัญชีใน Budget_XX หักออกด้วย ผง.2 ที่ยังไม่กระทบยอด
      const spent = Number(Math.max(0, budgetSheetSpent - appUnrec).toFixed(2));
      // ยอดกันเงินไว้ = ผง.2 ที่อนุมัติแล้วรอเคลียร์บิล + ผง.2 ที่อยู่ระหว่างรออนุมัติ
      const pending = Number((appUnrec + inProgPre).toFixed(2));
      // คงเหลือเบิกได้สุทธิ
      const remaining = Number((budget - spent - pending).toFixed(2));

      rows.push({
        id: pid,
        name: String(p.name || '-').trim(),
        owner: String(p.owner || '-').trim(),
        budget: budget,
        spent: spent,
        pending: pending,
        remaining: remaining
      });
    });

    rows.sort((a, b) => String(a.id).localeCompare(String(b.id), undefined, { numeric: true }));
    return { year: yr, rows: rows };
  });
}

// 1. โหลดข้อมูลจากหลังบ้าน (ตามปีงบประมาณที่เลือกในศูนย์รายงาน)
function loadFinancialProgressData(forcedYear) {
  const tbody = document.getElementById('fp-tbody');
  if (!tbody) return;
  const yr = getActiveFinancialProgressYear_(forcedYear);
  tbody.innerHTML = `<tr><td colspan="7" style="text-align: center; padding: 40px;"><i class="fas fa-spinner fa-spin fa-2x" style="color: #3498db;"></i><br>กำลังคำนวณข้อมูลการเงินปีงบประมาณ 25${yr}...</td></tr>`;

  fetchFinancialProgressRows_(yr)
    .then(function(result) {
      globalFinancialProgressData = result.rows;
      window._financialProgressLoadedYear = result.year;
      if (window._reportsHubState) {
        window._reportsHubState.financialLoadedYear = result.year;
      }
      renderFinancialProgressTable();
    })
    .catch(function(err) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align: center; color: red; padding: 20px;">เกิดข้อผิดพลาด: ${(err && err.message) || err}</td></tr>`;
    });
}


// 2. วาดตารางและคำนวณ Progress Bar
function renderFinancialProgressTable() {
  const tbody = document.getElementById('fp-tbody');
  if (!tbody) return;
  const searchText = (document.getElementById('fp-search-input')?.value || '').toLowerCase().trim();
  const statusFilter = document.getElementById('fp-status-filter')?.value || 'all';

  let sumBudget = 0, sumSpent = 0, sumPending = 0, sumRemaining = 0;
  let html = '';

  const filteredData = (globalFinancialProgressData || []).filter(p => {
    const idStr = String(p.id || '').toLowerCase();
    const nameStr = String(p.name || '').toLowerCase();
    const ownerStr = String(p.owner || '').toLowerCase();
    const matchSearch = !searchText || idStr.includes(searchText) || nameStr.includes(searchText) || ownerStr.includes(searchText);
    let matchStatus = true;
    const totalUsed = (Number(p.spent) || 0) + (Number(p.pending) || 0);

    if (statusFilter === 'active') matchStatus = totalUsed > 0 && p.remaining > 0;
    else if (statusFilter === 'zero') matchStatus = totalUsed === 0;
    else if (statusFilter === 'full') matchStatus = p.budget > 0 && p.remaining <= 0;

    return matchSearch && matchStatus;
  });

  if (filteredData.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" style="text-align: center; padding: 30px; color: #7f8c8d;">ไม่พบข้อมูลโครงการที่ตรงกับเงื่อนไข</td></tr>';
    if (document.getElementById('fp-sum-budget')) document.getElementById('fp-sum-budget').innerText = '0';
    if (document.getElementById('fp-sum-spent')) document.getElementById('fp-sum-spent').innerText = '0';
    if (document.getElementById('fp-sum-pending')) document.getElementById('fp-sum-pending').innerText = '0';
    if (document.getElementById('fp-sum-remaining')) document.getElementById('fp-sum-remaining').innerText = '0';
    return;
  }

  filteredData.forEach(p => {
    sumBudget += Number(p.budget) || 0;
    sumSpent += Number(p.spent) || 0;
    sumPending += Number(p.pending) || 0;
    sumRemaining += Number(p.remaining) || 0;

    let percentUsed = p.budget > 0 ? (((Number(p.spent) || 0) + (Number(p.pending) || 0)) / p.budget) * 100 : 0;
    if (percentUsed > 100) percentUsed = 100;
    if (percentUsed < 0) percentUsed = 0;

    let barColor = '#27ae60';
    if (percentUsed > 80) barColor = '#f39c12';
    if (percentUsed >= 95) barColor = '#e74c3c';

    html += `
      <tr style="border-bottom: 1px solid #ecf0f1; transition: 0.2s;" onmouseover="this.style.background='#fdfefe'" onmouseout="this.style.background='transparent'">
        <td style="padding: 12px; vertical-align: middle;">
           <strong style="color: #2980b9;">[${p.id}]</strong><br>
           <span style="color: #2c3e50; font-weight: 500;">${p.name}</span>
        </td>
        <td style="padding: 12px; color: #555; vertical-align: middle;"><i class="fas fa-user-circle"></i> ${p.owner}</td>
        <td style="padding: 12px; text-align: right; color: #34495e; font-weight: bold; vertical-align: middle;">${fmtFpMoney_(p.budget)}</td>
        <td style="padding: 12px; text-align: right; color: #27ae60; vertical-align: middle;">${fmtFpMoney_(p.spent)}</td>
        <td style="padding: 12px; text-align: right; color: #f39c12; vertical-align: middle;">${fmtFpMoney_(p.pending)}</td>
        <td style="padding: 12px; text-align: right; color: ${p.remaining < 0 ? '#e74c3c' : '#8e44ad'}; font-weight: bold; font-size: 1.05rem; vertical-align: middle;">${fmtFpMoney_(p.remaining)}</td>
        <td style="padding: 12px; vertical-align: middle;">
           <div style="display: flex; justify-content: space-between; font-size: 0.75rem; color: #7f8c8d; margin-bottom: 2px;">
              <span>เบิกไปแล้ว</span><span>${percentUsed.toFixed(1)}%</span>
           </div>
           <div style="width: 100%; background: #ecf0f1; border-radius: 10px; height: 8px; overflow: hidden;">
              <div style="height: 100%; background: ${barColor}; width: ${percentUsed}%; border-radius: 10px;"></div>
           </div>
        </td>
      </tr>
    `;
  });

  tbody.innerHTML = html;

  // อัปเดตตัวเลขการ์ดสรุปภาพรวม (วิ่งตาม Filter ที่ค้นหาด้วย)
  if (document.getElementById('fp-sum-budget')) document.getElementById('fp-sum-budget').innerText = fmtFpMoney_(sumBudget);
  if (document.getElementById('fp-sum-spent')) document.getElementById('fp-sum-spent').innerText = fmtFpMoney_(sumSpent);
  if (document.getElementById('fp-sum-pending')) document.getElementById('fp-sum-pending').innerText = fmtFpMoney_(sumPending);
  if (document.getElementById('fp-sum-remaining')) document.getElementById('fp-sum-remaining').innerText = fmtFpMoney_(sumRemaining);
}


function filterFinancialProgress() {
  renderFinancialProgressTable();
}


// 3. ฟังก์ชัน Export เป็นไฟล์ Excel (ดึงข้อมูลตามปีงบประมาณให้อัตโนมัติ)
function exportFinancialProgressExcel(forcedYear) {
  const yr = getActiveFinancialProgressYear_(forcedYear);
  if (!Array.isArray(globalFinancialProgressData) || globalFinancialProgressData.length === 0 || window._financialProgressLoadedYear !== yr) {
    Swal.fire({
      title: 'กำลังคำนวณข้อมูลความก้าวหน้าการเบิกจ่าย...',
      text: `ปีงบประมาณ 25${yr} กรุณารอสักครู่`,
      allowOutsideClick: false,
      didOpen: () => Swal.showLoading(),
      customClass: { container: 'kanit-font' }
    });
    fetchFinancialProgressRows_(yr)
      .then(function(result) {
        Swal.close();
        globalFinancialProgressData = result.rows;
        window._financialProgressLoadedYear = result.year;
        if (window._reportsHubState) window._reportsHubState.financialLoadedYear = result.year;
        if (document.getElementById('fp-tbody')) renderFinancialProgressTable();
        if (globalFinancialProgressData.length === 0) {
          Swal.fire('ไม่มีข้อมูล', `ไม่พบข้อมูลโครงการที่อนุมัติในปีงบประมาณ 25${yr} ครับ`, 'info');
          return;
        }
        downloadFinancialProgressExcelFile_(result.year);
      })
      .catch(function(err) {
        Swal.fire('เกิดข้อผิดพลาด', (err && err.message) || 'ไม่สามารถดึงข้อมูลการเบิกจ่ายได้', 'error');
      });
    return;
  }
  downloadFinancialProgressExcelFile_(yr);
}

function downloadFinancialProgressExcelFile_(yr) {
  const fyLabel = yr ? ` ปีงบประมาณ 25${yr}` : '';
  let sumBudget = 0, sumSpent = 0, sumPending = 0, sumRemaining = 0;

  let tableHtml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
    <head><meta charset="utf-8"></head>
    <body>
      <table border="1">
        <tr><td colspan="7" style="font-size: 18px; font-weight: bold; text-align: center;">สรุปความก้าวหน้าการเบิกจ่ายโครงการ${fyLabel}</td></tr>
        <tr style="background-color: #2c3e50; color: #ffffff; font-weight: bold;">
          <th>รหัสโครงการ</th>
          <th>ชื่อโครงการ</th>
          <th>เจ้าของโครงการ</th>
          <th>งบประมาณจัดสรร (บาท)</th>
          <th>เบิกจ่ายจริง (บาท)</th>
          <th>กันเงินรอเบิก (บาท)</th>
          <th>คงเหลือเบิกได้ (บาท)</th>
        </tr>`;

  globalFinancialProgressData.forEach(p => {
    sumBudget += Number(p.budget) || 0;
    sumSpent += Number(p.spent) || 0;
    sumPending += Number(p.pending) || 0;
    sumRemaining += Number(p.remaining) || 0;
    tableHtml += `
        <tr>
          <td align="center">${p.id}</td>
          <td>${p.name}</td>
          <td>${p.owner}</td>
          <td align="right">${Number(p.budget || 0).toFixed(2)}</td>
          <td align="right">${Number(p.spent || 0).toFixed(2)}</td>
          <td align="right">${Number(p.pending || 0).toFixed(2)}</td>
          <td align="right">${Number(p.remaining || 0).toFixed(2)}</td>
        </tr>`;
  });

  tableHtml += `
        <tr style="background-color: #eafaf1; font-weight: bold;">
          <td colspan="3" align="center">รวมทั้งสิ้น (${globalFinancialProgressData.length} โครงการ)</td>
          <td align="right">${sumBudget.toFixed(2)}</td>
          <td align="right">${sumSpent.toFixed(2)}</td>
          <td align="right">${sumPending.toFixed(2)}</td>
          <td align="right">${sumRemaining.toFixed(2)}</td>
        </tr>
      </table></body></html>`;

  const blob = new Blob(['\ufeff', tableHtml], { type: 'application/vnd.ms-excel;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `สรุปการเบิกจ่ายโครงการ${yr ? '_ปี25' + yr : ''}.xls`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}


// 🌟 หน้าภาพรวมความก้าวหน้าการเบิกจ่ายถูกย้ายไปรวมในเมนู "รายงานและส่งออกข้อมูล" (แท็บ 2) แล้ว

let centralBudgetStats = { sources: {}, grandTotal: 0 };


function openAddCentralBudgetModal() {
  const yearSelect = document.getElementById('budget-admin-year');
  const year = yearSelect ? yearSelect.value : new Date().getFullYear().toString().substring(2);
  
  document.getElementById('add-central-year').value = year;
  document.getElementById('addCentralBudgetForm').reset();
  document.getElementById('new-source-container').style.display = 'none';
  
  const sourceSelect = document.getElementById('add-central-source-select');
  sourceSelect.innerHTML = '<option value="">-- กำลังโหลดข้อมูลกองเงิน... --</option>';
  
  document.getElementById('addCentralBudgetModal').style.display = 'flex';
  
  // 🌟 ดึงข้อมูลจริงจากระบบมาเก็บไว้คำนวณ 🌟
  google.script.run
    .withSuccessHandler(function(data) {
        centralBudgetStats.sources = {};
        centralBudgetStats.grandTotal = 0;
        
        let options = '<option value="">-- เลือกกองเงิน --</option>';
        if (data && data.summary) {
            data.summary.forEach(item => {
                centralBudgetStats.sources[item.source] = item.balance; // จำยอดแต่ละกอง
                centralBudgetStats.grandTotal += item.balance;          // จำยอดรวมทุกกอง
                options += `<option value="${item.source}">${item.source} (เหลือ ${item.balance.toLocaleString()} บ.)</option>`;
            });
        }
        options += '<option value="new" style="color:#2980b9; font-weight:bold;">+ สร้างกองเงินใหม่...</option>';
        sourceSelect.innerHTML = options;
        updateCentralAllocationPreview(); // สั่งอัปเดตตัวเลขเป็น 0 ไว้ก่อน
    })
    .withFailureHandler(function(err) {
        sourceSelect.innerHTML = `<option value="">โหลดข้อมูลล้มเหลว: ${err.message}</option>`;
    })
    .getCentralBudgetDashboard(year); // ใช้ฟังก์ชันเดิมที่คุณครูมีอยู่แล้วได้เลย
}

function handleCentralSourceChange() {
  const sourceSelect = document.getElementById('add-central-source-select').value;
  const newSourceContainer = document.getElementById('new-source-container');
  // โชว์กล่องพิมพ์ชื่อใหม่ ถ้าเลือก "+ สร้างกองเงินใหม่"
  newSourceContainer.style.display = (sourceSelect === 'new') ? 'block' : 'none';
  updateCentralAllocationPreview();
}


function updateCentralAllocationPreview() {
  const sourceSelect = document.getElementById('add-central-source-select').value;
  const addAmount = Number(document.getElementById('add-central-amount').value) || 0;
  
  let currentBalance = 0;
  if (sourceSelect && sourceSelect !== 'new' && centralBudgetStats.sources[sourceSelect]) {
      currentBalance = centralBudgetStats.sources[sourceSelect];
  }

  let newBalance = currentBalance + addAmount;
  let newGrandTotal = centralBudgetStats.grandTotal + addAmount;

  document.getElementById('preview-current-balance').innerText = currentBalance.toLocaleString('en-US', {minimumFractionDigits: 2}) + ' บาท';
  document.getElementById('preview-add-amount').innerText = '+ ' + addAmount.toLocaleString('en-US', {minimumFractionDigits: 2}) + ' บาท';
  document.getElementById('preview-new-balance').innerText = newBalance.toLocaleString('en-US', {minimumFractionDigits: 2}) + ' บาท';
  document.getElementById('preview-grand-total').innerText = newGrandTotal.toLocaleString('en-US', {minimumFractionDigits: 2}) + ' บาท';
}

function submitAddCentralBudget() {
  const year = document.getElementById('add-central-year').value;
  let source = document.getElementById('add-central-source-select').value;
  if (source === 'new') source = document.getElementById('add-central-new-source').value.trim();
  
  const amount = Number(document.getElementById('add-central-amount').value);
  const remark = document.getElementById('add-central-remark').value.trim() || 'จัดสรรงบประมาณ (เพิ่มยอด)';

  if (!source || amount <= 0) {
    Swal.fire({ icon: 'warning', title: 'ข้อมูลไม่ครบถ้วน', text: 'กรุณาระบุกองเงิน และจำนวนเงิน (ต้องมากกว่า 0 บาท) ให้ถูกต้องครับ', confirmButtonColor: '#e74c3c', customClass: { container: 'kanit-font' } });
    return;
  }

  Swal.fire({
    title: 'ยืนยันการจัดสรรงบ?',
    text: `ต้องการนำเงินจำนวน ${amount.toLocaleString()} บาท เข้าบัญชี "${source}" ใช่หรือไม่?`,
    icon: 'question',
    showCancelButton: true,
    confirmButtonColor: '#27ae60',
    cancelButtonColor: '#bdc3c7',
    confirmButtonText: 'ใช่, จัดสรรเลย!',
    cancelButtonText: 'ยกเลิก',
    customClass: { container: 'kanit-font' }
  }).then((result) => {
    if (result.isConfirmed) {
      const btn = document.getElementById('btn-submit-add-central');
      btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> กำลังบันทึก...';

      google.script.run
        .withSuccessHandler(function(res) {
          Swal.fire({ icon: 'success', title: 'สำเร็จ!', text: res.message, confirmButtonColor: '#27ae60', customClass: { container: 'kanit-font' } });
          document.getElementById('addCentralBudgetModal').style.display = 'none';
          btn.disabled = false; btn.innerHTML = '<i class="fas fa-check-circle"></i> ยืนยันการจัดสรร';
          loadBudgetAdminDashboard(); // โหลดหน้าจัดการงบกลางใหม่ให้อัปเดตทันที
        })
        .withFailureHandler(function(err) {
          Swal.fire({ icon: 'error', title: 'เกิดข้อผิดพลาด', text: err.message, confirmButtonColor: '#e74c3c', customClass: { container: 'kanit-font' } });
          btn.disabled = false; btn.innerHTML = '<i class="fas fa-check-circle"></i> ยืนยันการจัดสรร';
        })
        .allocateCentralBudget({ year: year, source: source, amount: amount, remark: remark });
    }
  });
}


// =========================================================================
// 🌟 ส่วนของบัญชี: บันทึกรายจ่ายตรง (แก้ Error reset form เป็นการล้างตารางแทน)
// =========================================================================
function openExpenseModal() {
  const tbody = document.getElementById('finance-expense-tbody');
  if (tbody) tbody.innerHTML = '';
  const bulkSel = document.getElementById('finance-bulk-project');
  if (bulkSel) bulkSel.value = '';
  setFinanceExcelBanner_('', 'success');

  // เพิ่มบรรทัดว่างให้ 1 บรรทัดเสมอเมื่อเปิดหน้าต่างขึ้นมา
  addFinanceRow();
  refreshFinanceProjectDropdowns_();

  // แสดงหน้าต่าง Modal และดึงรายชื่อโครงการส่วนกลาง (Central) เผื่อยังไม่ได้โหลด
  document.getElementById('expenseModal').style.display = 'flex';
  ensureCentralProjectsLoaded_(false);
}


function submitPendingExpense() {
  const date = document.getElementById('exp-date').value;
  const desc = document.getElementById('exp-desc').value;
  const amount = document.getElementById('exp-amount').value;

  if (!date || !desc || !amount) {
    showAppSwal("กรุณากรอกข้อมูลให้ครบถ้วนครับ");
    return;
  }

  const btn = document.getElementById('btn-submit-exp');
  btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> กำลังบันทึก...'; 
  btn.disabled = true;

  // จัดรูปแบบข้อมูลเป็น Array ส่งให้ฟังก์ชันหลังบ้านที่เราทำรอไว้แล้ว
  const expenseList = [{
    date: date,
    description: desc,
    amount: Number(amount)
  }];

  google.script.run
    .withSuccessHandler(res => {
      showAppSwal(res.message);
      document.getElementById('expenseModal').style.display = 'none';
      btn.innerHTML = '<i class="fas fa-save"></i> บันทึกข้อมูลส่งแผนงาน'; 
      btn.disabled = false;
      loadReconInbox(true); // โหลดตะกร้าใหม่ เพื่อให้แท็บ "แผนงาน" อัปเดตตัวเลข
      updateNavBadges(); // อัปเดตตัวเลขกระดิ่งแจ้งเตือน
    })
    .withFailureHandler(err => {
      showAppSwal("เกิดข้อผิดพลาด: " + err.message);
      btn.innerHTML = '<i class="fas fa-save"></i> บันทึกข้อมูลส่งแผนงาน'; 
      btn.disabled = false;
    })
    .savePendingExpenses(expenseList);
}

  
// ==========================================
// 🌟 โหลดประวัติรวมงบกลางมาแสดงในตารางด้านล่าง
// ==========================================
function loadAllBudgetAdminHistory(year) {
  const tbody = document.getElementById('all-budget-history-tbody');
  if (!tbody) return;
  
  tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; padding: 30px;"><i class="fas fa-spinner fa-spin fa-2x" style="color: #8e44ad;"></i><br>กำลังโหลดประวัติทั้งหมด...</td></tr>';
  
  google.script.run
    .withSuccessHandler(function(history) {
      if (history.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; color: #e74c3c; padding: 30px;">ไม่พบประวัติการเคลื่อนไหวของงบอำนวยการกลาง</td></tr>';
        return;
      }
      
      let html = '';
      history.forEach(h => {
        let isIncome = h.amount > 0; 
        let amtColor = isIncome ? '#27ae60' : '#e74c3c'; 
        let amtSign = isIncome ? '+' : ''; 
        let rowBg = isIncome ? '#f4fdf7' : '#fff'; 
        let srcColor = '#8e44ad';
        
        html += `<tr style="border-bottom: 1px solid #eee; background: ${rowBg};">
                   <td style="padding: 12px; color: #7f8c8d; font-size: 0.85rem;">${h.date}</td>
                   <td style="padding: 12px; font-weight: bold; color: ${srcColor};"><i class="fas fa-coins" style="font-size:0.8rem;"></i> ${h.source}</td>
                   <td style="padding: 12px;"><span style="background: #eaf2f8; color: #2980b9; padding: 4px 8px; border-radius: 4px; font-size: 0.8rem; font-weight: bold;">${h.type}</span></td>
                   <td style="padding: 12px; color: #333; line-height: 1.4; font-size: 0.95rem;">${h.desc}</td>
                   <td style="padding: 12px; text-align: right; font-weight: bold; color: ${amtColor}; font-size: 1.05rem;">${amtSign}${h.amount.toLocaleString(undefined, {minimumFractionDigits:2})}</td>
                   <td style="padding: 12px; text-align: right; font-weight: bold; color: #2c3e50;">${h.balance.toLocaleString(undefined, {minimumFractionDigits:2})}</td>
                 </tr>`;
      });
      tbody.innerHTML = html;
    })
    .withFailureHandler(function(err) {
      tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: red; font-weight: bold; padding: 20px;">เกิดข้อผิดพลาด: ${err.message}</td></tr>`;
    })
    .getAllBudgetAdminHistory(year);
}


// =========================================================================
// ✏️ หน้าต่างแก้ไขรายละเอียดรายการเบิก (ชื่อ/ขนาด/จำนวน/หน่วย/ราคา) ตอนกระทบยอด
// =========================================================================
window._reconItemsEditorState = null;

function ensureReconItemsEditorDom_() {
  let modal = document.getElementById('reconItemsEditorModal');
  if (modal) return modal;
  modal = document.createElement('div');
  modal.id = 'reconItemsEditorModal';
  modal.style.cssText = 'display:none; position:fixed; inset:0; background:rgba(15,23,42,0.72); z-index:99950; justify-content:center; align-items:center; padding:16px; box-sizing:border-box; font-family:"Kanit", sans-serif;';
  modal.innerHTML = `
    <div style="background:#fff; width:100%; max-width:980px; max-height:92vh; border-radius:14px; overflow:hidden; display:flex; flex-direction:column; box-shadow:0 16px 42px rgba(0,0,0,0.34);">
      <div style="background:linear-gradient(135deg, #5b2c6f, #8e44ad); color:#fff; padding:14px 18px; display:flex; justify-content:space-between; align-items:center; gap:10px; flex-shrink:0;">
        <div style="min-width:0; flex:1;">
          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
            <span style="font-size:1.08rem; font-weight:700;"><i class="fas fa-edit"></i> แก้ไขรายละเอียดรายการเบิก (ตอนกระทบยอด)</span>
            <span id="rie-reqid-badge" style="background:#fff3cd; color:#c0392b; border:1px solid #f39c12; border-radius:6px; padding:1px 8px; font-size:0.8rem; font-weight:700;">REQ-</span>
          </div>
          <div id="rie-proj-sub" style="font-size:0.8rem; opacity:0.92; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-top:2px;">-</div>
        </div>
        <button type="button" onclick="closeReconItemsEditorModal()" style="background:rgba(255,255,255,0.2); color:#fff; border:none; border-radius:8px; width:34px; height:34px; font-size:1.4rem; cursor:pointer; line-height:1;">&times;</button>
      </div>

      <div style="padding:14px 18px; overflow-y:auto; flex:1; background:#f8fafc;">
        <div id="rie-bills-bar" style="background:#ebf5fb; border:1px solid #aed6f1; border-radius:9px; padding:9px 12px; margin-bottom:12px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; font-size:0.84rem; color:#1b4f72;"></div>

        <div style="background:#fff; border:1px solid #e2e8f0; border-radius:10px; overflow:hidden; margin-bottom:12px;">
          <div style="background:#f4f6f8; padding:9px 12px; border-bottom:1px solid #e2e8f0; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <span style="font-weight:700; font-size:0.88rem; color:#334155;"><i class="fas fa-box-open" style="color:#8e44ad;"></i> รายการเบิกจ่ายทั้งหมด <span style="font-weight:400; color:#64748b;">(แก้ไขชื่อ/ขนาดสินค้า จำนวน หน่วย ราคา ได้โดยตรง — ระบบเก็บชื่อเดิมในหมายเหตุอัตโนมัติ)</span></span>
            <button type="button" onclick="addReconEditorNewRow()" style="background:#8e44ad; color:#fff; border:none; border-radius:7px; padding:5px 11px; font-family:'Kanit'; font-size:0.8rem; font-weight:600; cursor:pointer;"><i class="fas fa-plus-circle"></i> เพิ่มรายการซื้อจริง</button>
          </div>
          <div style="overflow-x:auto;">
            <table style="width:100%; border-collapse:collapse; min-width:820px;">
              <thead>
                <tr style="background:#f8fafc; border-bottom:1.5px solid #cbd5e1; font-size:0.8rem; color:#475569;">
                  <th style="padding:8px; text-align:left; width:39%;">รายละเอียด / ชื่อรายการ (แก้ขนาด/รุ่นได้)</th>
                  <th style="padding:8px; text-align:center; width:10%;">จำนวน</th>
                  <th style="padding:8px; text-align:center; width:11%;">หน่วย</th>
                  <th style="padding:8px; text-align:right; width:13%;">ราคา/หน่วย</th>
                  <th style="padding:8px; text-align:right; width:12%;">รวม (บาท)</th>
                  <th style="padding:8px; text-align:center; width:15%;">สถานะ</th>
                </tr>
              </thead>
              <tbody id="rie-existing-tbody"></tbody>
            </table>
          </div>
          <div id="rie-new-wrap" style="padding:8px 10px; background:#fffdf5; border-top:1px dashed #f7dc6f; display:none;"></div>
        </div>

        <div id="rie-live-summary" style="background:#fff; border:1.5px solid #d2b4de; border-radius:10px; padding:10px 14px; font-size:0.86rem; color:#334155;"></div>
      </div>

      <div style="padding:12px 18px; background:#fff; border-top:1px solid #e2e8f0; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; flex-shrink:0;">
        <label style="display:inline-flex; align-items:center; gap:7px; font-size:0.84rem; color:#475569; cursor:pointer;">
          <input type="checkbox" id="rie-sync-actual-chk" style="width:16px; height:16px; accent-color:#8e44ad;">
          <span>อัปเดตยอดรวมรายการ+VAT ลงช่อง "ยอดใช้จริง (฿)" ด้วย</span>
        </label>
        <div style="display:flex; gap:8px;">
          <button type="button" onclick="closeReconItemsEditorModal()" style="background:#eef2f7; color:#475569; border:none; padding:9px 16px; border-radius:8px; font-family:'Kanit'; font-weight:700; cursor:pointer;">ยกเลิก</button>
          <button type="button" id="rie-btn-save" onclick="saveReconItemsEditorChanges()" style="background:linear-gradient(135deg, #27ae60, #1e8449); color:#fff; border:none; padding:9px 18px; border-radius:8px; font-family:'Kanit'; font-weight:700; cursor:pointer; box-shadow:0 2px 6px rgba(39,174,96,0.28);"><i class="fas fa-save"></i> บันทึกการแก้ไขรายการ</button>
        </div>
      </div>
    </div>`;
  document.body.appendChild(modal);
  return modal;
}

function openReconItemsEditorModal(reqId) {
  const rec = (window.globalReconPendingMap && window.globalReconPendingMap[reqId]) || null;
  if (!rec) {
    Swal.fire({ icon: 'warning', title: 'ไม่พบข้อมูลคำขอ', text: 'กรุณากด "โหลดล่าสุด" แล้วลองอีกครั้งครับ', customClass: { container: 'kanit-font' } });
    return;
  }

  const allItems = Array.isArray(rec.items) ? rec.items : [];
  let reqVat = 0;
  let fallbackSrc = rec.fundingSource || '';
  const existingRows = [];
  allItems.forEach((it, idx) => {
    if (!it || !it.name) return;
    if (it.name === '#SYS_VAT#') { reqVat = Number(it.price) || 0; return; }
    if (it.name === '#SYS_SHIPPING#') return;
    if (it.fundingSource && !fallbackSrc) fallbackSrc = it.fundingSource;
    const nm = String(it.name || '').trim();
    const st = String(it.status || 'ปกติ').trim() || 'ปกติ';
    existingRows.push({
      uid: 're_' + idx,
      originalName: nm,
      name: nm,
      qty: Number(it.qty) || 1,
      origQty: Number(it.qty) || 1,
      unit: String(it.unit || 'รายการ').trim(),
      origUnit: String(it.unit || 'รายการ').trim(),
      price: Number(it.price) || 0,
      origPrice: Number(it.price) || 0,
      status: st,
      note: String(it.note || '').trim(),
      fundingSource: String(it.fundingSource || '').trim() || fallbackSrc,
      isAdded: st === 'เพิ่มเติม',
      _delete: false
    });
  });

  // รวม VAT จากบิลที่แนบแบบแยก VAT ท้ายบิล (ถ้ามี)
  const billsList = Array.isArray(rec.bills) ? rec.bills : [];
  const billsVatSum = billsList.reduce((acc, b) => acc + (String(b.vatMode || '').toLowerCase() === 'exclusive' ? (Number(b.vatAmount) || 0) : 0), 0);
  const billsAmtSum = billsList.reduce((acc, b) => acc + (Number(b.amount) || 0), 0);
  const effectiveVat = billsVatSum > 0 ? billsVatSum : reqVat;

  window._reconItemsEditorState = {
    reqId: reqId,
    projectName: rec.projectName || '-',
    requesterName: rec.requesterName || '-',
    requestedTotal: Number(String(rec.total || '0').replace(/,/g, '')) || 0,
    bills: billsList,
    billsAmtSum: Number(billsAmtSum.toFixed(2)),
    vatAmount: Number(effectiveVat.toFixed(2)),
    fallbackSrc: fallbackSrc,
    existingRows: existingRows,
    newRows: [],
    isSaving: false
  };

  const modal = ensureReconItemsEditorDom_();
  document.getElementById('rie-reqid-badge').textContent = reqId;
  document.getElementById('rie-proj-sub').textContent = `${rec.projectName || '-'} • ผู้เบิก: ${rec.requesterName || '-'}`;
  const chkSync = document.getElementById('rie-sync-actual-chk');
  if (chkSync) chkSync.checked = false;

  const billsBar = document.getElementById('rie-bills-bar');
  if (billsBar) {
    const linksHtml = billsList.length > 0
      ? billsList.map((b, i) => {
          const isNoBill = !b.url || b.url === 'NO_BILL' || !String(b.url).startsWith('http');
          if (isNoBill) {
            return `<span style="background:#e8f8f5; color:#117864; border:1px solid #a3e4d7; padding:3px 9px; border-radius:6px; font-size:0.78rem; font-weight:700;"><i class="fas fa-file-signature"></i> ไม่มีบิล #${i + 1} (${Number(b.amount || 0).toLocaleString('th-TH', { minimumFractionDigits: 2 })} บ.)</span>`;
          }
          return `<a href="${escFinanceAttr_(b.url)}" target="_blank" style="background:#2980b9; color:#fff; padding:3px 9px; border-radius:6px; text-decoration:none; font-size:0.78rem; font-weight:700;"><i class="fas fa-file-invoice"></i> ดูบิลใบที่ ${i + 1} (${Number(b.amount || 0).toLocaleString('th-TH', { minimumFractionDigits: 2 })} บ.)</a>`;
        }).join(' ')
      : '<span style="color:#94a3b8;">ยังไม่มีไฟล์บิลแนบ</span>';
    billsBar.innerHTML = `
      <div><b><i class="fas fa-receipt"></i> หลักฐานบิลแนบ:</b> ${linksHtml}</div>
      <div>ยอดบิลรวม: <b style="color:#c0392b;">${Number(billsAmtSum).toLocaleString('th-TH', { minimumFractionDigits: 2 })} บ.</b></div>`;
  }

  renderReconItemsEditorBody_();
  modal.style.display = 'flex';
}

function closeReconItemsEditorModal() {
  const ed = window._reconItemsEditorState;
  if (ed && ed.isSaving) return;
  const modal = document.getElementById('reconItemsEditorModal');
  if (modal) modal.style.display = 'none';
  window._reconItemsEditorState = null;
}

function renderReconItemsEditorBody_() {
  const ed = window._reconItemsEditorState;
  if (!ed) return;
  const tbody = document.getElementById('rie-existing-tbody');
  const fmt2 = (n) => (Number(n) || 0).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  if (tbody) {
    tbody.innerHTML = ed.existingRows.map(r => {
      const isStrike = r._delete || r.status === 'ยกเลิก' || r.status === 'แจงย่อยแล้ว';
      const isRenamed = !r.isAdded && String(r.name || '').trim() !== r.originalName;
      const lineSub = (parseFloat(r.qty) || 0) * (parseFloat(r.price) || 0);
      return `
        <tr style="border-bottom:1px solid #eef2f7; background:${r._delete ? '#fdedec' : (isRenamed ? '#fbf6fd' : (r.isAdded ? '#fffdf2' : (isStrike ? '#f8fafc' : '#fff')))}; opacity:${isStrike ? '0.68' : '1'};">
          <td style="padding:7px 8px;">
            <input type="text" value="${escFinanceAttr_(r.name)}" oninput="updateReconEdExField_('${r.uid}','name',this.value)" placeholder="รายละเอียด / ชื่อรายการ *" style="width:100%; padding:5px 7px; border:1px solid ${isRenamed ? '#8e44ad' : '#cbd5e1'}; border-radius:6px; font-family:'Kanit'; font-size:0.85rem; box-sizing:border-box; ${isStrike ? 'text-decoration:line-through; color:#7f8c8d;' : 'color:#1e293b; font-weight:500;'}">
            ${r.isAdded ? '<span style="display:inline-block; background:#f39c12; color:#fff; font-size:0.68rem; padding:0 6px; border-radius:4px; margin-top:3px;">เพิ่มเติม</span>' : ''}
            ${isRenamed ? `<div style="font-size:0.72rem; color:#6c3483; margin-top:2px;">เดิมจาก ผง.2: ${escFinanceAttr_(r.originalName)} <button type="button" onclick="resetReconEdExName_('${r.uid}')" style="border:none; background:none; color:#2980b9; cursor:pointer; font-family:'Kanit'; font-size:0.72rem; text-decoration:underline; padding:0 3px;">↺ คืนชื่อเดิม</button></div>` : ''}
            ${(!isRenamed && r.note) ? `<div style="font-size:0.71rem; color:#64748b; margin-top:2px;"><i class="fas fa-sticky-note"></i> ${escFinanceAttr_(r.note)}</div>` : ''}
          </td>
          <td style="padding:7px 5px; text-align:center;">
            <input type="number" step="any" min="0" value="${escFinanceAttr_(r.qty)}" oninput="updateReconEdExField_('${r.uid}','qty',this.value)" style="width:66px; padding:5px; border:1px solid #cbd5e1; border-radius:6px; text-align:center; font-family:'Kanit'; font-size:0.84rem;">
          </td>
          <td style="padding:7px 5px; text-align:center;">
            <input type="text" value="${escFinanceAttr_(r.unit)}" oninput="updateReconEdExField_('${r.uid}','unit',this.value)" style="width:74px; padding:5px; border:1px solid #cbd5e1; border-radius:6px; text-align:center; font-family:'Kanit'; font-size:0.84rem;">
          </td>
          <td style="padding:7px 5px; text-align:right;">
            <input type="number" step="0.01" min="0" value="${escFinanceAttr_(r.price)}" oninput="updateReconEdExField_('${r.uid}','price',this.value)" style="width:94px; padding:5px; border:1px solid #cbd5e1; border-radius:6px; text-align:right; font-family:'Kanit'; font-size:0.84rem;">
          </td>
          <td id="rie-ex-sub-${r.uid}" style="padding:7px 8px; text-align:right; font-weight:700; color:${isStrike ? '#94a3b8' : '#c0392b'}; font-size:0.88rem;">
            ${fmt2(lineSub)}
          </td>
          <td style="padding:7px 6px; text-align:center;">
            ${r.isAdded ? `
              <button type="button" onclick="toggleDeleteReconEdEx_('${r.uid}')" style="background:${r._delete ? '#eafaf1' : '#fdedec'}; color:${r._delete ? '#1e8449' : '#c0392b'}; border:1px solid ${r._delete ? '#a9dfbf' : '#f5b7b1'}; border-radius:6px; padding:4px 9px; font-family:'Kanit'; font-size:0.76rem; cursor:pointer; font-weight:600;">
                ${r._delete ? '↺ คืนค่า' : '✕ ลบแถวนี้'}
              </button>
            ` : `
              <select onchange="updateReconEdExField_('${r.uid}','status',this.value)" style="padding:4px 6px; border:1px solid #cbd5e1; border-radius:6px; font-family:'Kanit'; font-size:0.78rem; background:#fff;">
                <option value="ปกติ" ${r.status === 'ปกติ' ? 'selected' : ''}>✓ ปกติ</option>
                <option value="แจงย่อยแล้ว" ${r.status === 'แจงย่อยแล้ว' ? 'selected' : ''}>↳ แจงย่อยแล้ว</option>
                <option value="ยกเลิก" ${r.status === 'ยกเลิก' ? 'selected' : ''}>✕ ยกเลิก</option>
              </select>
            `}
          </td>
        </tr>`;
    }).join('') || '<tr><td colspan="6" style="padding:18px; text-align:center; color:#94a3b8;">ไม่พบรายการสินค้าในคำขอนี้ — กดปุ่ม "+ เพิ่มรายการซื้อจริง" ด้านบนได้ครับ</td></tr>';
  }

  const newWrap = document.getElementById('rie-new-wrap');
  if (newWrap) {
    if (ed.newRows.length === 0) {
      newWrap.style.display = 'none';
      newWrap.innerHTML = '';
    } else {
      newWrap.style.display = 'block';
      newWrap.innerHTML = `<div style="font-size:0.78rem; font-weight:700; color:#9a7d0a; margin-bottom:6px;"><i class="fas fa-star"></i> รายการที่เพิ่มใหม่ (${ed.newRows.length} รายการ):</div>` +
        ed.newRows.map(nr => {
          const nSub = (parseFloat(nr.qty) || 0) * (parseFloat(nr.price) || 0);
          return `
            <div style="display:grid; grid-template-columns: 2.4fr 0.65fr 0.75fr 0.95fr 0.85fr auto; gap:6px; align-items:center; padding:6px; margin-bottom:5px; background:#fff; border:1px solid #f7dc6f; border-radius:7px;">
              <input type="text" value="${escFinanceAttr_(nr.name)}" oninput="updateReconEdNewField_(${nr.nid},'name',this.value)" placeholder="รายละเอียด / ชื่อรายการที่ซื้อเพิ่ม *" style="padding:5px 7px; border:1px solid #cbd5e1; border-radius:5px; font-family:'Kanit'; font-size:0.83rem;">
              <input type="number" step="any" min="0" value="${escFinanceAttr_(nr.qty)}" oninput="updateReconEdNewField_(${nr.nid},'qty',this.value)" placeholder="จำนวน" style="padding:5px; border:1px solid #cbd5e1; border-radius:5px; font-family:'Kanit'; font-size:0.83rem; text-align:center;">
              <input type="text" value="${escFinanceAttr_(nr.unit)}" oninput="updateReconEdNewField_(${nr.nid},'unit',this.value)" placeholder="หน่วย" style="padding:5px; border:1px solid #cbd5e1; border-radius:5px; font-family:'Kanit'; font-size:0.83rem; text-align:center;">
              <input type="number" step="0.01" min="0" value="${escFinanceAttr_(nr.price)}" oninput="updateReconEdNewField_(${nr.nid},'price',this.value)" placeholder="ราคา/หน่วย *" style="padding:5px; border:1px solid #cbd5e1; border-radius:5px; font-family:'Kanit'; font-size:0.83rem; text-align:right;">
              <span id="rie-new-sub-${nr.nid}" style="font-size:0.82rem; font-weight:700; color:#c0392b; text-align:right; white-space:nowrap;">${fmt2(nSub)} ฿</span>
              <button type="button" onclick="deleteReconEdNewRow_(${nr.nid})" style="background:#fdedec; color:#c0392b; border:1px solid #f5b7b1; border-radius:5px; padding:5px 8px; cursor:pointer; font-size:0.78rem;">✕</button>
            </div>`;
        }).join('');
    }
  }

  updateReconItemsEditorSummary_();
}

function updateReconItemsEditorSummary_() {
  const ed = window._reconItemsEditorState;
  if (!ed) return;
  const el = document.getElementById('rie-live-summary');
  if (!el) return;

  let itemsSum = 0;
  let activeCnt = 0;
  ed.existingRows.forEach(r => {
    if (r._delete || r.status === 'ยกเลิก' || r.status === 'แจงย่อยแล้ว') return;
    activeCnt++;
    itemsSum += (parseFloat(r.qty) || 0) * (parseFloat(r.price) || 0);
  });
  ed.newRows.forEach(nr => {
    if (String(nr.name || '').trim() || parseFloat(nr.price) > 0) {
      activeCnt++;
      itemsSum += (parseFloat(nr.qty) || 0) * (parseFloat(nr.price) || 0);
    }
  });
  itemsSum = Number(itemsSum.toFixed(2));
  const grandWithVat = Number((itemsSum + (Number(ed.vatAmount) || 0)).toFixed(2));
  const fmt2 = (n) => (Number(n) || 0).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const diffBill = ed.billsAmtSum > 0 ? Number((ed.billsAmtSum - grandWithVat).toFixed(2)) : 0;
  const diffHtml = ed.billsAmtSum > 0
    ? (Math.abs(diffBill) < 0.01
        ? `<span style="background:#27ae60; color:#fff; padding:2px 9px; border-radius:10px; font-size:0.78rem; font-weight:700;">✓ ตรงยอดบิลพอดี</span>`
        : `<span style="background:#fef5e7; color:#b95800; border:1px solid #f5cba7; padding:2px 9px; border-radius:10px; font-size:0.78rem; font-weight:700;">ต่างจากยอดบิล ${diffBill > 0 ? '+' : ''}${fmt2(diffBill)} บ.</span>`)
    : '';

  el.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
      <div>
        รายการใช้งานจริง: <b>${activeCnt}</b> รายการ • รวมค่าสินค้า: <b style="color:#2980b9;">${fmt2(itemsSum)} บ.</b>
        ${ed.vatAmount > 0 ? ` + VAT <b>${fmt2(ed.vatAmount)} บ.</b> = <b style="color:#c0392b; font-size:1rem;">${fmt2(grandWithVat)} บ.</b>` : ` • รวมสุทธิ: <b style="color:#c0392b; font-size:1rem;">${fmt2(grandWithVat)} บ.</b>`}
      </div>
      ${diffHtml}
    </div>`;
}

function updateReconEdExField_(uid, field, val) {
  const ed = window._reconItemsEditorState;
  if (!ed) return;
  const r = ed.existingRows.find(x => x.uid === uid);
  if (!r) return;
  r[field] = val;
  if (field === 'status') {
    renderReconItemsEditorBody_();
  } else {
    const subEl = document.getElementById('rie-ex-sub-' + uid);
    if (subEl) subEl.textContent = ((parseFloat(r.qty) || 0) * (parseFloat(r.price) || 0)).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    updateReconItemsEditorSummary_();
  }
}

function resetReconEdExName_(uid) {
  const ed = window._reconItemsEditorState;
  if (!ed) return;
  const r = ed.existingRows.find(x => x.uid === uid);
  if (r) { r.name = r.originalName; renderReconItemsEditorBody_(); }
}

function toggleDeleteReconEdEx_(uid) {
  const ed = window._reconItemsEditorState;
  if (!ed) return;
  const r = ed.existingRows.find(x => x.uid === uid);
  if (r) { r._delete = !r._delete; renderReconItemsEditorBody_(); }
}

function addReconEditorNewRow() {
  const ed = window._reconItemsEditorState;
  if (!ed) return;
  ed.newRows.push({
    nid: Date.now() + Math.floor(Math.random() * 1000),
    name: '',
    qty: 1,
    unit: 'รายการ',
    price: '',
    note: 'เพิ่มรายการตอนกระทบยอด',
    fundingSource: ed.fallbackSrc
  });
  renderReconItemsEditorBody_();
}

function updateReconEdNewField_(nid, field, val) {
  const ed = window._reconItemsEditorState;
  if (!ed) return;
  const r = ed.newRows.find(x => x.nid === Number(nid));
  if (!r) return;
  r[field] = val;
  if (field === 'qty' || field === 'price') {
    const subEl = document.getElementById('rie-new-sub-' + nid);
    if (subEl) subEl.textContent = ((parseFloat(r.qty) || 0) * (parseFloat(r.price) || 0)).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ฿';
  }
  updateReconItemsEditorSummary_();
}

function deleteReconEdNewRow_(nid) {
  const ed = window._reconItemsEditorState;
  if (!ed) return;
  ed.newRows = ed.newRows.filter(x => x.nid !== Number(nid));
  renderReconItemsEditorBody_();
}

function saveReconItemsEditorChanges() {
  const ed = window._reconItemsEditorState;
  if (!ed || ed.isSaving) return;

  for (let i = 0; i < ed.existingRows.length; i++) {
    const er = ed.existingRows[i];
    if (!er._delete && !String(er.name || '').trim()) {
      Swal.fire({ icon: 'warning', title: 'รายละเอียดรายการว่าง', text: `รายการ "${er.originalName}": กรุณากรอกรายละเอียดรายการให้ครบครับ`, customClass: { container: 'kanit-font' } });
      return;
    }
  }
  for (let i = 0; i < ed.newRows.length; i++) {
    const nr = ed.newRows[i];
    if (!String(nr.name || '').trim()) {
      Swal.fire({ icon: 'warning', title: 'ข้อมูลไม่ครบ', text: `รายการเพิ่มใหม่แถวที่ ${i + 1}: กรุณากรอกชื่อรายการ (หรือกด ✕ ลบออก)`, customClass: { container: 'kanit-font' } });
      return;
    }
    if (nr.price === '' || isNaN(parseFloat(nr.price)) || parseFloat(nr.price) < 0) {
      Swal.fire({ icon: 'warning', title: 'ราคาไม่ถูกต้อง', text: `รายการ "${nr.name}": กรุณาระบุราคาต่อหน่วยให้ถูกต้อง`, customClass: { container: 'kanit-font' } });
      return;
    }
  }

  const fmt1 = (n) => {
    const num = Number(n) || 0;
    return (Math.abs(num % 1) < 0.005) ? num.toLocaleString('th-TH', { maximumFractionDigits: 0 }) : num.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  const modifiedOriginals = ed.existingRows
    .filter(r => !r._delete)
    .map(r => {
      const cleanNewName = String(r.name || '').trim() || r.originalName;
      const isRenamed = cleanNewName !== r.originalName;
      const isQpChanged = !r.isAdded && (
        Math.abs((parseFloat(r.qty) || 0) - (Number(r.origQty) || 0)) > 0.0001 ||
        Math.abs((parseFloat(r.price) || 0) - (Number(r.origPrice) || 0)) > 0.005 ||
        String(r.unit || '').trim() !== String(r.origUnit || '').trim()
      );
      let finalNote = String(r.note || '').trim() || (r.status === 'ยกเลิก' ? 'ไม่ได้จัดซื้อ' : (r.status === 'แจงย่อยแล้ว' ? 'แจงรายละเอียดรายการย่อย' : ''));
      const tags = [];
      if (!r.isAdded && isRenamed && !finalNote.includes(`เดิม: ${r.originalName}`)) {
        tags.push(`ปรับรายละเอียด (เดิม: ${r.originalName})`);
      }
      if (isQpChanged && !finalNote.includes('ปรับซื้อจริง')) {
        tags.push(`ปรับซื้อจริง (เดิม ${r.origQty} ${r.origUnit} × ${fmt1(r.origPrice)} บ.)`);
      }
      if (tags.length > 0) {
        const tStr = tags.join(' • ');
        finalNote = finalNote ? `${tStr} • ${finalNote}` : tStr;
      }
      return {
        originalName: r.originalName,
        name: r.originalName,
        newName: isRenamed ? cleanNewName : undefined,
        qty: parseFloat(r.qty) || 1,
        unit: String(r.unit || 'รายการ').trim() || 'รายการ',
        price: parseFloat(r.price) || 0,
        status: r.status,
        note: finalNote
      };
    });

  const deletedAddedNames = ed.existingRows
    .filter(r => r.isAdded && r._delete)
    .map(r => r.originalName);

  const addedItems = ed.newRows.map(nr => ({
    name: String(nr.name || '').trim(),
    qty: parseFloat(nr.qty) || 1,
    unit: String(nr.unit || 'รายการ').trim() || 'รายการ',
    price: parseFloat(nr.price) || 0,
    fundingSource: nr.fundingSource || ed.fallbackSrc,
    note: nr.note || 'เพิ่มรายการตอนกระทบยอด'
  }));

  const shouldSyncActual = !!(document.getElementById('rie-sync-actual-chk')?.checked);
  const saveBtn = document.getElementById('rie-btn-save');
  const origBtnHtml = saveBtn ? saveBtn.innerHTML : '';
  ed.isSaving = true;
  if (saveBtn) { saveBtn.disabled = true; saveBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> กำลังบันทึก...'; }

  google.script.run
    .withSuccessHandler(res => {
      ed.isSaving = false;
      if (saveBtn) { saveBtn.disabled = false; saveBtn.innerHTML = origBtnHtml; }
      if (res && res.success) {
        const freshItems = Array.isArray(res.items) ? res.items : [];
        if (window.globalReconPendingMap && window.globalReconPendingMap[ed.reqId]) {
          window.globalReconPendingMap[ed.reqId].items = freshItems;
        }
        // อัปเดตแคชในหน่วยความจำด้วย
        if (window.AppCache && window.AppCache.reconInboxByYear) {
          Object.keys(window.AppCache.reconInboxByYear).forEach(yr => {
            const box = window.AppCache.reconInboxByYear[yr];
            if (box && Array.isArray(box.recon)) {
              const target = box.recon.find(x => x.reqId === ed.reqId);
              if (target) target.items = freshItems;
            }
          });
        }

        if (shouldSyncActual) {
          let newSum = 0;
          freshItems.forEach(it => {
            if (!it || !it.name || it.name === '#SYS_VAT#' || it.name === '#SYS_SHIPPING#') return;
            if (it.status === 'ยกเลิก' || it.status === 'แจงย่อยแล้ว') return;
            newSum += (Number(it.qty) || 0) * (Number(it.price) || 0);
          });
          const totalWithVat = Number((newSum + (Number(ed.vatAmount) || 0)).toFixed(2));
          const actInp = document.getElementById('actual-amt-' + ed.reqId);
          if (actInp && totalWithVat > 0) actInp.value = totalWithVat;
        }

        closeReconItemsEditorModal();
        Swal.fire({ icon: 'success', title: 'บันทึกรายการเรียบร้อย!', text: 'อัปเดตรายละเอียดรายการเบิกและซิงก์บิลเรียบร้อยแล้วครับ', timer: 1800, showConfirmButton: false, customClass: { container: 'kanit-font' } });
        // อัปเดตตัวเลขจำนวนรายการบนปุ่มทันทีโดยไม่ล้างยอดใช้จริงที่กรอกค้างไว้
        const activeAfter = freshItems.filter(it => it && it.name && it.name !== '#SYS_VAT#' && it.name !== '#SYS_SHIPPING#' && it.status !== 'ยกเลิก' && it.status !== 'แจงย่อยแล้ว').length;
        document.querySelectorAll(`button[onclick*="openReconItemsEditorModal('${ed.reqId}')"] span`).forEach(sp => {
          sp.textContent = activeAfter > 0 ? String(activeAfter) : 'รายการ';
        });
      } else {
        Swal.fire({ icon: 'error', title: 'บันทึกไม่สำเร็จ', text: (res && res.message) || 'กรุณาลองใหม่', customClass: { container: 'kanit-font' } });
      }
    })
    .withFailureHandler(err => {
      ed.isSaving = false;
      if (saveBtn) { saveBtn.disabled = false; saveBtn.innerHTML = origBtnHtml; }
      Swal.fire({ icon: 'error', title: 'ผิดพลาด', text: err.message, customClass: { container: 'kanit-font' } });
    })
    .updateDisbursementItemsForClearance(ed.reqId, {
      hasChanges: true,
      modifiedOriginals: modifiedOriginals,
      deletedAddedNames: deletedAddedNames,
      addedItems: addedItems
    });
}
