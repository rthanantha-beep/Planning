// ==========================================================================
// 📦 Module: js/amendment.js
// 📝 ระบบคำร้องขอเปลี่ยนแปลงรายละเอียดโครงการ (ผง.3) ครบ 4 ด่าน + พิมพ์พร้อมลายเซ็น
//    ด่าน 1: หัวหน้างานแผนงาน (admin)
//    ด่าน 2: หัวหน้ากลุ่มบริหารงานงบประมาณ (finance)
//    ด่าน 3: รองผู้อำนวยการโรงเรียน (a2)
//    ด่าน 4: ผู้อำนวยการโรงเรียน (a3)
// ==========================================================================

let globalAmendmentDocsData = [];
let globalAmendmentSignatures = {};

// ตัวช่วยแปลงสถานะคำร้องเป็นด่านปัจจุบัน (1-4)
function getAmendStageInfo_(reqStatus) {
  const st = String(reqStatus || '').trim();
  const isApproved = st.includes('อนุมัติ') && !st.includes('ไม่อนุมัติ') && !st.includes('รอ');
  if (isApproved) {
    return { stage: 'approved', stageNo: 5, roleKey: '', roleName: '', waitLabel: 'อนุมัติแล้ว' };
  }
  if (!st.includes('รอ')) {
    return { stage: 'other', stageNo: 0, roleKey: '', roleName: '', waitLabel: st || '-' };
  }
  if (st.includes('การเงิน') || st.includes('งบประมาณ')) {
    return { stage: 'finance', stageNo: 2, roleKey: 'finance', roleName: 'หัวหน้ากลุ่มบริหารงานงบประมาณ', waitLabel: 'รอหัวหน้างานงบประมาณพิจารณา' };
  }
  if (st.includes('รอง')) {
    return { stage: 'a2', stageNo: 3, roleKey: 'a2', roleName: 'รองผู้อำนวยการโรงเรียน', waitLabel: 'รอรองผู้อำนวยการพิจารณา' };
  }
  if (st.includes('ผู้อำนวยการ') || st.includes('ผอ')) {
    return { stage: 'a3', stageNo: 4, roleKey: 'a3', roleName: 'ผู้อำนวยการโรงเรียน', waitLabel: 'รอผู้อำนวยการอนุมัติ' };
  }
  return { stage: 'admin', stageNo: 1, roleKey: 'admin', roleName: 'หัวหน้างานแผนงาน', waitLabel: 'รองานแผนงานพิจารณา' };
}

// เช็กว่าผู้ใช้ที่ล็อกอินอยู่มีสิทธิ์ตรวจด่านนี้หรือไม่
function canCurrentUserReviewAmendStage_(stageKey) {
  const roleStr = String(window.userRole || '').toLowerCase();
  if (!roleStr || !stageKey) return false;
  if (stageKey === 'admin') return roleStr.includes('admin') || roleStr.includes('แผน');
  if (stageKey === 'finance') return roleStr.includes('finance') || roleStr.includes('การเงิน') || roleStr.includes('งบประมาณ');
  if (stageKey === 'a2') return roleStr.includes('approver2') || roleStr.includes('a2') || roleStr.includes('รอง');
  if (stageKey === 'a3') return roleStr.includes('approver3') || roleStr.includes('a3') || (roleStr.includes('ผอ') && !roleStr.includes('รอง'));
  return false;
}

// ==========================================
// 🌟 1. ดึงข้อมูล ผง.3 เข้าตาราง (รองรับปุ่มตรวจสอบครบทั้ง 4 ด่าน)
// ==========================================
function loadAmendmentDocs() {
  const tbody = document.getElementById('amendment-docs-tbody');
  const yearSelect = document.getElementById('amendment-year-filter');
  const year = yearSelect ? yearSelect.value : new Date().getFullYear().toString().substring(2);
  if (!tbody) return;

  tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; padding: 40px; color:#8e44ad;"><i class="fas fa-spinner fa-spin fa-2x"></i><br>กำลังดึงข้อมูลคำร้อง...</td></tr>';

  google.script.run
    .withSuccessHandler(function(res) {
      const data = Array.isArray(res) ? res : (res && Array.isArray(res.items) ? res.items : []);
      globalAmendmentDocsData = data;
      globalAmendmentSignatures = (res && res.signatures) ? res.signatures : {};

      if (data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; padding: 30px; color:#95a5a6;">ไม่พบประวัติการยื่นคำร้องในปีงบประมาณนี้</td></tr>';
        return;
      }

      let html = '';
      data.forEach(item => {
        const stageInfo = getAmendStageInfo_(item.reqStatus);

        let statusBadge = '';
        if (stageInfo.stage === 'approved') {
          statusBadge = `<span style="background:#27ae60; color:white; padding:4px 8px; border-radius:4px; font-size:0.8rem;"><i class="fas fa-check"></i> ${item.reqStatus}</span>`;
        } else if (item.reqStatus.includes('รอ')) {
          statusBadge = `<span style="background:#f39c12; color:white; padding:4px 8px; border-radius:4px; font-size:0.8rem;"><i class="fas fa-clock"></i> ${item.reqStatus}</span>`;
        } else if (item.reqStatus.includes('แบบร่าง')) {
          statusBadge = `<span style="background:#95a5a6; color:white; padding:4px 8px; border-radius:4px; font-size:0.8rem;"><i class="fas fa-edit"></i> ${item.reqStatus}</span>`;
        } else {
          statusBadge = `<span style="background:#e74c3c; color:white; padding:4px 8px; border-radius:4px; font-size:0.8rem;"><i class="fas fa-times"></i> ${item.reqStatus}</span>`;
        }

        let actionBtn = '';
        if (stageInfo.stage === 'approved') {
          actionBtn = `<button onclick="printAmendmentDoc('${item.id}')" style="background:#3498db; color:white; border:none; padding:6px 12px; border-radius:4px; cursor:pointer; font-family:'Kanit'; font-weight:bold; box-shadow: 0 2px 4px rgba(41,128,185,0.2);"><i class="fas fa-print"></i> พิมพ์ ผง.3</button>`;
        } else if (stageInfo.roleKey && canCurrentUserReviewAmendStage_(stageInfo.roleKey)) {
          actionBtn = `<button onclick="openAmendReviewModal('${item.id}')" style="background:#8e44ad; color:white; border:none; padding:6px 12px; border-radius:4px; cursor:pointer; font-family:'Kanit'; font-weight:bold; box-shadow: 0 2px 4px rgba(142,68,173,0.25);"><i class="fas fa-search"></i> ตรวจสอบ (ด่าน ${stageInfo.stageNo})</button>`;
        } else if (item.reqStatus.includes('รอ')) {
          actionBtn = `<span style="color:#7f8c8d; font-size:0.83rem;">${stageInfo.waitLabel}</span>`;
        } else {
          actionBtn = `<span style="color:#95a5a6; font-size:0.83rem;">-</span>`;
        }

        html += `
          <tr style="border-bottom: 1px solid #ecf0f1;">
            <td style="padding: 12px; font-weight: bold; color: #8e44ad;">${item.id}</td>
            <td style="padding: 12px; font-weight: 500; color: #2c3e50;">${item.name}</td>
            <td style="padding: 12px; color: #555;">${item.owner}</td>
            <td style="padding: 12px; color: #e67e22; font-size: 0.9rem;">${item.reqReason}</td>
            <td style="padding: 12px; text-align: center;">${statusBadge}</td>
            <td style="padding: 12px; text-align: center;">${actionBtn}</td>
          </tr>
        `;
      });
      tbody.innerHTML = html;
    })
    .withFailureHandler(function(err) {
      tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: red; padding: 20px;">เกิดข้อผิดพลาด: ${err.message}</td></tr>`;
    })
    .getAmendmentHistoryList(year);
}

// ==========================================
// 🌟 2. เปิดหน้าต่างตรวจสอบคำร้อง (สำหรับ 4 ด่าน)
// ==========================================
function openAmendReviewModal(projectId) {
  const item = globalAmendmentDocsData.find(d => d.id === projectId);
  if (!item) return;

  const stageInfo = getAmendStageInfo_(item.reqStatus);
  const myRole = stageInfo.roleKey || '';
  const roleName = stageInfo.roleName || '';

  if (!myRole || !canCurrentUserReviewAmendStage_(myRole)) {
    Swal.fire({
      icon: 'warning',
      title: 'ไม่อยู่ในขั้นตอนของคุณ',
      text: `คำร้องนี้อยู่ในสถานะ "${item.reqStatus}"`,
      customClass: { container: 'kanit-font' }
    });
    return;
  }

  document.getElementById('amend-review-pid').value = projectId;
  document.getElementById('amend-review-title').innerText = `[${projectId}] ${item.name} — ด่านที่ ${stageInfo.stageNo}: ${roleName}`;
  document.getElementById('amend-review-reason').innerText = item.reqReason;
  document.getElementById('amend-review-comment').value = '';
  document.getElementById('amend-review-role').value = myRole;
  document.getElementById('amend-review-rolename').value = roleName;

  // แสดงประวัติความเห็นจากด่านก่อนหน้า (ถ้ามี)
  const commentEl = document.getElementById('amend-review-comment');
  const commentBoxWrapper = commentEl ? commentEl.parentElement : null;
  let prevBox = document.getElementById('amend-prev-comments-box');
  if (!prevBox && commentBoxWrapper && commentBoxWrapper.parentElement) {
    prevBox = document.createElement('div');
    prevBox.id = 'amend-prev-comments-box';
    prevBox.style.cssText = 'display:none; background:#f8f9fa; border:1px solid #d5dbdb; border-left:4px solid #3498db; border-radius:8px; padding:12px 15px; margin-bottom:15px; font-size:0.9rem;';
    commentBoxWrapper.parentElement.insertBefore(prevBox, commentBoxWrapper);
  }
  if (prevBox) {
    const prevLines = [];
    if (item.adminCom) prevLines.push(`<div><b style="color:#2980b9;">1. หัวหน้างานแผนงาน:</b> <span style="white-space:pre-wrap;">${item.adminCom}</span></div>`);
    if (item.finCom) prevLines.push(`<div><b style="color:#d35400;">2. หัวหน้ากลุ่มบริหารงานงบประมาณ:</b> <span style="white-space:pre-wrap;">${item.finCom}</span></div>`);
    if (item.a2Com) prevLines.push(`<div><b style="color:#8e44ad;">3. รองผู้อำนวยการโรงเรียน:</b> <span style="white-space:pre-wrap;">${item.a2Com}</span></div>`);
    if (prevLines.length > 0) {
      prevBox.innerHTML = `<div style="font-weight:bold; color:#2c3e50; margin-bottom:6px;"><i class="fas fa-history"></i> ความเห็นจากด่านก่อนหน้า</div>` + prevLines.join('<hr style="border:none; border-top:1px dashed #ddd; margin:6px 0;">');
      prevBox.style.display = 'block';
    } else {
      prevBox.style.display = 'none';
    }
  }

  try {
    const payload = JSON.parse(item.payload || '{}');

    // วาดตารางเปรียบเทียบเดิม/ใหม่
    let trs = '';
    if (payload.items && payload.items.length > 0) {
      payload.items.forEach(it => {
        trs += `<tr>
          <td style="padding:6px; border:1px solid #ccc;">${it.oldName || '-'}</td><td style="padding:6px; border:1px solid #ccc; text-align:center;">${it.oldQty || 0}</td><td style="padding:6px; border:1px solid #ccc; text-align:center;">${it.oldUnit || ''}</td><td style="padding:6px; border:1px solid #ccc; text-align:right;">${Number(it.oldPrice || 0).toLocaleString()}</td>
          <td style="padding:6px; border:1px solid #ccc; border-left:3px solid #2980b9;">${it.newName || '-'}</td><td style="padding:6px; border:1px solid #ccc; text-align:center;">${it.newQty || 0}</td><td style="padding:6px; border:1px solid #ccc; text-align:center;">${it.newUnit || ''}</td><td style="padding:6px; border:1px solid #ccc; text-align:right;">${Number(it.newPrice || 0).toLocaleString()}</td>
        </tr>`;
      });
    }
    document.getElementById('amend-review-items-tbody').innerHTML = trs;

    // จัดการงบที่ขอเพิ่ม
    const budgetBox = document.getElementById('amend-review-budget-box');
    if (payload.isAddBudget === 'increase') {
      budgetBox.style.display = 'block';
      document.getElementById('amend-review-add-amt').innerText = Number(payload.addAmount || 0).toLocaleString();

      if (myRole === 'admin') {
        document.getElementById('amend-admin-source-select').style.display = 'block';
        document.getElementById('amend-other-source-display').style.display = 'none';

        const targetYear = String(projectId).substring(0, 2);
        const sourceSel = document.getElementById('amend-budget-source');
        sourceSel.innerHTML = '<option value="">-- กำลังโหลดกองเงินงบกลาง... --</option>';

        google.script.run
          .withSuccessHandler(data => {
            let opt = '<option value="">-- เลือกกองเงินจากงบกลาง --</option>';
            if (data && data.summary && data.summary.length > 0) {
              data.summary.forEach(s => {
                const selected = (item.addSource && item.addSource === s.source) ? 'selected' : '';
                opt += `<option value="${s.source}" ${selected}>${s.source} (เหลือ ${Number(s.balance).toLocaleString()} บ.)</option>`;
              });
            } else {
              opt = '<option value="">-- ไม่พบกองเงินงบกลางปี ' + targetYear + ' --</option>';
            }
            sourceSel.innerHTML = opt;
          })
          .withFailureHandler(err => {
            sourceSel.innerHTML = `<option value="">โหลดกองเงินไม่สำเร็จ: ${err.message}</option>`;
          })
          .getCentralBudgetDashboard(targetYear);
      } else {
        document.getElementById('amend-admin-source-select').style.display = 'none';
        document.getElementById('amend-other-source-display').style.display = 'block';
        document.getElementById('amend-source-text').innerText = item.addSource || 'ไม่ได้ระบุ';
      }
    } else {
      budgetBox.style.display = 'none';
    }
  } catch (e) { console.error(e); }

  document.getElementById('amendReviewModal').style.display = 'flex';
}

function submitAmendReview(action) {
  const projectId = document.getElementById('amend-review-pid').value;
  const role = document.getElementById('amend-review-role').value;
  const roleName = document.getElementById('amend-review-rolename').value;
  const comment = document.getElementById('amend-review-comment').value.trim();

  if ((action === 'reject' || action === 'return') && !comment) {
    Swal.fire({ icon: 'warning', title: 'กรุณาระบุความเห็น', text: 'กรุณาระบุข้อเสนอแนะหรือเหตุผลในช่องความเห็นก่อนดำเนินการครับ', customClass: { container: 'kanit-font' } });
    return;
  }

  let addSource = '';
  if (role === 'admin' && document.getElementById('amend-review-budget-box').style.display === 'block') {
    addSource = document.getElementById('amend-budget-source').value;
    if (action === 'approve' && !addSource) {
      Swal.fire({ icon: 'warning', title: 'ยังไม่ได้เลือกแหล่งเงิน', text: 'กรุณาเลือกกองเงินงบกลางที่จะดึงไปสมทบให้โครงการครับ', customClass: { container: 'kanit-font' } });
      return;
    }
  }

  const nextStepHint = {
    admin: 'ส่งต่อไปยังหัวหน้ากลุ่มบริหารงานงบประมาณ (ด่าน 2)',
    finance: 'ส่งต่อไปยังรองผู้อำนวยการโรงเรียน (ด่าน 3)',
    a2: 'ส่งต่อไปยังผู้อำนวยการโรงเรียน (ด่าน 4)',
    a3: 'อนุมัติสมบูรณ์ (และโอนงบสมทบอัตโนมัติหากมีการขอเพิ่มงบ)'
  };

  const titleTxt = action === 'approve'
    ? (role === 'a3' ? 'ยืนยันอนุมัติคำร้อง ผง.3?' : 'ยืนยันเห็นควรอนุมัติและส่งต่อ?')
    : (action === 'return' ? 'ยืนยันตีกลับให้แก้ไข?' : 'ยืนยันไม่อนุมัติคำร้อง?');
  const descTxt = action === 'approve'
    ? (nextStepHint[role] || 'ยืนยันการอนุมัติและส่งต่อ')
    : `ความเห็น: ${comment}`;

  Swal.fire({
    icon: action === 'approve' ? 'question' : 'warning',
    title: titleTxt,
    text: descTxt,
    showCancelButton: true,
    confirmButtonText: action === 'approve' ? 'ยืนยันอนุมัติ' : (action === 'return' ? 'ยืนยันตีกลับ' : 'ยืนยันไม่อนุมัติ'),
    cancelButtonText: 'ยกเลิก',
    confirmButtonColor: action === 'approve' ? '#27ae60' : (action === 'return' ? '#e67e22' : '#c0392b'),
    customClass: { container: 'kanit-font' }
  }).then(ans => {
    if (!ans.isConfirmed) return;

    Swal.fire({ title: 'กำลังประมวลผล...', allowOutsideClick: false, didOpen: () => Swal.showLoading(), customClass: { container: 'kanit-font' } });

    google.script.run
      .withSuccessHandler(res => {
        Swal.fire({ icon: 'success', title: 'สำเร็จ', text: res.message, customClass: { container: 'kanit-font' } });
        document.getElementById('amendReviewModal').style.display = 'none';
        loadAmendmentDocs();
      })
      .withFailureHandler(err => {
        Swal.fire({ icon: 'error', title: 'ผิดพลาด', text: err.message, customClass: { container: 'kanit-font' } });
      })
      .submitAmendReviewDecision({
        projectId: projectId,
        action: action,
        comment: comment,
        role: role,
        roleName: roleName,
        addSource: addSource
      });
  });
}

// ==========================================
// 🌟 3. สร้างเอกสาร ผง.3 (Print PDF) และแนบลายเซ็นอัตโนมัติ (รองรับทั้ง 4 ด่าน และรายการเดิม 2 ด่าน)
// ==========================================
function printAmendmentDoc(projectId) {
  const data = globalAmendmentDocsData.find(d => d.id === projectId);
  if (!data) return;

  let payload = {};
  try { payload = JSON.parse(data.payload || '{}'); } catch (e) { payload = {}; }

  const sigs = globalAmendmentSignatures || {};
  const ownerSig = data.ownerSig || '';
  const adminSig = sigs.adminSig || '';
  const adminName = sigs.adminName || 'นายรัตนปกรณ์ ธนันทา';
  const finSig = sigs.finSig || '';
  const finName = sigs.finName || 'น.ส.วรัญชลี นรินทร์';
  const a2Sig = sigs.a2Sig || '';
  const a2Name = sigs.a2Name || 'นายธนวันต์ เข็มทอง';
  const a3Sig = sigs.a3Sig || '';
  const a3Name = sigs.a3Name || 'นางปิยนุช โรจนกุล';

  const cleanCommentText = (txt) => {
    if (!txt) return '';
    return String(txt).replace(/^\(.*?\):\s*/, '').trim();
  };

  const extractDateFromCom = (txt) => {
    const m = String(txt || '').match(/-\s*(\d{2}\/\d{2}\/\d{4})/);
    return m ? m[1] : '';
  };

  const displayDate = (data.reqTime && data.reqTime !== '-')
    ? data.reqTime
    : (extractDateFromCom(data.a3Com) || extractDateFromCom(data.adminCom) || '.......................................');

  const adminComment = cleanCommentText(data.adminCom);
  const finComment = cleanCommentText(data.finCom);
  const a2Comment = cleanCommentText(data.a2Com);
  const a3Comment = cleanCommentText(data.a3Com);
  const addAmt = Number(payload.addAmount) || 0;

  // ถ้ามีการผ่านด่านการเงินหรือรองฯ ให้แสดงครบทั้ง 4 ด่าน (2x2); ถ้ารายการเก่า 2 ด่านให้แสดง 2 ฝั่งคลีนๆ
  const isFourStageDoc = Boolean(data.finCom || data.a2Com);

  let tableHtml = '';
  if (Array.isArray(payload.items) && payload.items.length > 0) {
    payload.items.forEach((it, idx) => {
      const oldTotal = (Number(it.oldQty) || 0) * (Number(it.oldPrice) || 0);
      const newTotal = (Number(it.newQty) || 0) * (Number(it.newPrice) || 0);
      tableHtml += `
        <tr>
          <td class="center">${idx + 1}</td>
          <td>${it.oldName || '-'}</td>
          <td class="center">${it.oldQty || 0}</td>
          <td class="center">${it.oldUnit || ''}<br>${Number(it.oldPrice || 0).toLocaleString()}</td>
          <td class="right">${oldTotal.toLocaleString()}</td>
          <td class="center">${idx + 1}</td>
          <td class="bold">${it.newName || '-'}</td>
          <td class="center">${it.newQty || 0}</td>
          <td class="center">${it.newUnit || ''}<br>${Number(it.newPrice || 0).toLocaleString()}</td>
          <td class="right bold">${newTotal.toLocaleString()}</td>
        </tr>`;
    });
  } else {
    tableHtml = '<tr><td colspan="10" class="center">ไม่มีรายการเปรียบเทียบ</td></tr>';
  }

  const approvalGridHtml = isFourStageDoc ? `
      <!-- กล่องความเห็นครบ 4 ด่าน (2x2) -->
      <table class="sig-grid">
        <tr>
          <td>
            <div class="bold" style="margin-bottom:4px;">1. ความเห็นหัวหน้างานแผนงาน</div>
            <div>[ / ] เห็นควรอนุมัติ</div>
            <div style="padding-left:16px;">[ ${payload.isAddBudget === 'no_change' ? '/' : '&nbsp;'} ] โดยใช้งบประมาณเดิม</div>
            <div style="padding-left:16px;">[ ${payload.isAddBudget === 'increase' ? '/' : '&nbsp;'} ] ขอสมทบงบเพิ่มเติม${addAmt > 0 ? ' ' + addAmt.toLocaleString() + ' บาท' : ''}</div>
            <div style="margin-top:4px;"><b>แหล่งงบ:</b> ${data.addSource || data.source || '-'}</div>
            ${adminComment ? `<div style="margin-top:3px;"><b>หมายเหตุ:</b> ${adminComment}</div>` : ''}
            <div class="sig-wrap">
              ${adminSig ? `<img src="${adminSig}" class="sig-img-sm">` : `<div class="sig-spacer-sm"></div>`}
              <div>( ${adminName} )</div>
              <div>หัวหน้างานแผนงาน</div>
            </div>
          </td>
          <td>
            <div class="bold" style="margin-bottom:4px;">2. ความเห็นหัวหน้ากลุ่มบริหารงานงบประมาณ</div>
            <div>[ / ] เห็นควรให้ดำเนินการ</div>
            ${finComment ? `<div style="margin-top:6px;"><b>ความเห็นเพิ่มเติม:</b> ${finComment}</div>` : '<div style="height:20px;"></div>'}
            <div class="sig-wrap" style="margin-top:18px;">
              ${finSig ? `<img src="${finSig}" class="sig-img-sm">` : `<div class="sig-spacer-sm"></div>`}
              <div>( ${finName} )</div>
              <div>หัวหน้ากลุ่มบริหารงานงบประมาณ</div>
            </div>
          </td>
        </tr>
        <tr>
          <td>
            <div class="bold" style="margin-bottom:4px;">3. ความเห็นรองผู้อำนวยการโรงเรียน</div>
            <div>[ / ] เห็นควรอนุมัติ</div>
            ${a2Comment ? `<div style="margin-top:6px;"><b>ความเห็นเพิ่มเติม:</b> ${a2Comment}</div>` : '<div style="height:18px;"></div>'}
            <div class="sig-wrap" style="margin-top:14px;">
              ${a2Sig ? `<img src="${a2Sig}" class="sig-img-sm">` : `<div class="sig-spacer-sm"></div>`}
              <div>( ${a2Name} )</div>
              <div>รองผู้อำนวยการโรงเรียน</div>
            </div>
          </td>
          <td>
            <div class="bold" style="margin-bottom:4px;">4. คำสั่งผู้อำนวยการโรงเรียน</div>
            <div>[ / ] อนุมัติ &nbsp;&nbsp;&nbsp; [ &nbsp; ] ไม่อนุมัติ</div>
            ${a3Comment ? `<div style="margin-top:6px;"><b>ความเห็นเพิ่มเติม:</b> ${a3Comment}</div>` : '<div style="height:18px;"></div>'}
            <div class="sig-wrap" style="margin-top:14px;">
              ${a3Sig ? `<img src="${a3Sig}" class="sig-img-sm">` : `<div class="sig-spacer-sm"></div>`}
              <div>( ${a3Name} )</div>
              <div>ผู้อำนวยการโรงเรียนโสภณศิริราษฎร์</div>
            </div>
          </td>
        </tr>
      </table>` : `
      <!-- กล่องความเห็น 2 ฝั่ง: งานแผนงาน และ ผู้อำนวยการโรงเรียน -->
      <table class="sig-grid">
        <tr>
          <td>
            <div class="bold" style="margin-bottom:6px;">ความเห็นหัวหน้างานแผนงาน</div>
            <div>[ / ] เห็นควรอนุมัติ</div>
            <div style="padding-left:18px;">[ ${payload.isAddBudget === 'no_change' ? '/' : '&nbsp;'} ] โดยใช้งบประมาณเดิม</div>
            <div style="padding-left:18px;">[ ${payload.isAddBudget === 'increase' ? '/' : '&nbsp;'} ] ขอสมทบงบประมาณเพิ่มเติม${addAmt > 0 ? ' ' + addAmt.toLocaleString() + ' บาท' : ''}</div>
            <div style="margin-top:6px;"><b>แหล่งงบประมาณ:</b> ${data.addSource || data.source || '-'}</div>
            ${adminComment ? `<div style="margin-top:4px;"><b>หมายเหตุ:</b> ${adminComment}</div>` : ''}
            <div class="sig-wrap">
              ${adminSig ? `<img src="${adminSig}" class="sig-img">` : `<div class="sig-spacer"></div>`}
              <div>( ${adminName} )</div>
              <div>หัวหน้างานแผนงาน</div>
            </div>
          </td>
          <td>
            <div class="bold" style="margin-bottom:6px;">คำสั่งผู้อำนวยการโรงเรียน</div>
            <div>[ / ] อนุมัติ</div>
            <div>[ &nbsp; ] ไม่อนุมัติ</div>
            ${a3Comment ? `<div style="margin-top:8px;"><b>ความเห็นเพิ่มเติม:</b> ${a3Comment}</div>` : '<div style="height:26px;"></div>'}
            <div class="sig-wrap" style="margin-top:26px;">
              ${a3Sig ? `<img src="${a3Sig}" class="sig-img">` : `<div class="sig-spacer"></div>`}
              <div>( ${a3Name} )</div>
              <div>ผู้อำนวยการโรงเรียนโสภณศิริราษฎร์</div>
            </div>
          </td>
        </tr>
      </table>`;

  const docHtml = `
    <!DOCTYPE html>
    <html lang="th">
    <head>
      <meta charset="utf-8">
      <title>แบบ ผง. 3 - ${projectId}</title>
      <link href="https://fonts.googleapis.com/css2?family=Sarabun:wght@400;700&display=swap" rel="stylesheet">
      <style>
        @page { size: A4; margin: 15mm 18mm; }
        body { font-family: 'Sarabun', sans-serif; font-size: ${isFourStageDoc ? '13pt' : '14pt'}; line-height: 1.4; color: #000; margin: 0; padding: 6px 16px; }
        .center { text-align: center; }
        .right { text-align: right; }
        .bold { font-weight: 700; }
        .indent { text-indent: 40px; }
        table.data-tbl { width: 100%; border-collapse: collapse; font-size: 12.5pt; margin-top: 10px; }
        table.data-tbl th, table.data-tbl td { border: 1px solid #000; padding: 6px; vertical-align: top; }
        table.sig-grid { width: 100%; border-collapse: collapse; margin-top: 12px; page-break-inside: avoid; }
        table.sig-grid td { width: 50%; border: 1px solid #000; padding: 9px 12px; vertical-align: top; }
        .owner-sig-box { display: flex; justify-content: flex-end; margin-bottom: 10px; padding-right: 10px; }
        .owner-sig-inner { text-align: center; min-width: 240px; }
        .sig-wrap { text-align: center; margin-top: 10px; }
        .sig-img { max-height: 50px; max-width: 180px; display: block; margin: 0 auto 2px auto; }
        .sig-spacer { height: 50px; }
        .sig-img-sm { max-height: 42px; max-width: 160px; display: block; margin: 0 auto 2px auto; }
        .sig-spacer-sm { height: 42px; }
      </style>
    </head>
    <body>
      <div style="text-align:right; font-weight:700; font-size:13pt;">แบบ ผง. 3</div>
      <h2 class="center" style="font-size:19pt; margin:2px 0 10px 0;">บันทึกข้อความ</h2>

      <div style="margin-bottom:3px;"><b>ส่วนราชการ</b> โรงเรียนโสภณศิริราษฎร์</div>
      <div style="display:flex; justify-content:space-between; margin-bottom:3px;">
        <div><b>ที่</b> ...........................................................</div>
        <div><b>วันที่</b> ${displayDate}</div>
      </div>
      <div style="margin-bottom:3px;"><b>เรื่อง</b> ขออนุมัติเปลี่ยนแปลงรายละเอียดโครงการ/กิจกรรม</div>
      <div style="margin-bottom:10px;"><b>เรียน</b> ผู้อำนวยการโรงเรียนโสภณศิริราษฎร์</div>

      <div class="indent" style="text-align:justify; margin-bottom:6px;">
        ด้วย ข้าพเจ้า <b>${data.owner}</b> ผู้รับผิดชอบโครงการ/กิจกรรม <b>${data.name}</b> (รหัส ${projectId}) มีความประสงค์ขอเปลี่ยนแปลงรายละเอียดการใช้งบประมาณในโครงการ/กิจกรรมดังกล่าวตามแผนปฏิบัติการ โดยมีเหตุผลและความจำเป็นดังนี้
      </div>
      <div style="padding-left:40px; margin-bottom:8px; font-weight:700;">"${data.reqReason}"</div>
      <div class="indent" style="text-align:justify; margin-bottom:10px;">
        ในการนี้ เพื่อให้การดำเนินการโครงการ/กิจกรรมเป็นไปด้วยความเรียบร้อยตามวัตถุประสงค์ของสถานศึกษา ข้าพเจ้าจึงขออนุมัติเปลี่ยนแปลงรายละเอียดโครงการ/กิจกรรมข้างต้น ตามตารางรายละเอียดที่แนบมาพร้อมนี้
      </div>
      <div style="margin-bottom:10px;">จึงเรียนมาเพื่อโปรดพิจารณาอนุมัติ</div>

      <!-- ลายเซ็นเจ้าของเรื่อง (ผู้รับผิดชอบโครงการ) -->
      <div class="owner-sig-box">
        <div class="owner-sig-inner">
          ${ownerSig
            ? `<img src="${ownerSig}" class="sig-img-sm">`
            : `<div style="margin-top:18px;">(ลงชื่อ) ............................................................</div>`}
          <div>( ${data.owner} )</div>
          <div>ผู้รับผิดชอบโครงการ</div>
        </div>
      </div>

      ${approvalGridHtml}

      <!-- หน้า 2: ตารางเปรียบเทียบรายละเอียดเดิม / ใหม่ -->
      <div style="page-break-before: always;"></div>
      <h3 class="center bold" style="margin:10px 0 12px 0; font-size:16pt;">ตารางแสดงรายการที่ขอเปลี่ยนแปลงในโครงการ/กิจกรรม</h3>
      <table class="data-tbl">
        <thead style="background:#f2f2f2;">
          <tr>
            <th colspan="5" style="width:50%;">รายละเอียดเดิม</th>
            <th colspan="5" style="width:50%;">รายละเอียดใหม่</th>
          </tr>
          <tr>
            <th>ที่</th><th>รายการ</th><th>จำนวน</th><th>หน่วย/ราคา</th><th>รวม (บาท)</th>
            <th>ที่</th><th>รายการ</th><th>จำนวน</th><th>หน่วย/ราคา</th><th>รวม (บาท)</th>
          </tr>
        </thead>
        <tbody>${tableHtml}</tbody>
      </table>
      <div class="center bold" style="margin-top:16px;">
        ทั้งนี้ ขอเปลี่ยนแปลงรายละเอียดตามข้างต้น โดย [ ${payload.isAddBudget === 'no_change' ? '/' : '&nbsp;'} ] ไม่ขอเพิ่มงบประมาณ / [ ${payload.isAddBudget === 'increase' ? '/' : '&nbsp;'} ] ขอเพิ่มงบประมาณ${addAmt > 0 ? ' ' + addAmt.toLocaleString() + ' บาท' : ''}
      </div>

      <script>
        window.onload = function() { setTimeout(function() { window.print(); }, 600); };
      <\/script>
    </body>
    </html>`;

  const printWindow = window.open('', '_blank', 'width=850,height=950');
  if (!printWindow) {
    Swal.fire('ถูกบล็อกป๊อปอัป', 'กรุณาอนุญาต Pop-up ที่ช่อง URL เพื่อพิมพ์เอกสาร ผง.3 ครับ', 'warning');
    return;
  }
  printWindow.document.open();
  printWindow.document.write(docHtml);
  printWindow.document.close();
}

// ==========================================
// 🌟 4. ระบบยื่นคำร้องขอเปลี่ยนแปลงโครงการ (Amendment Modal สำหรับครู)
// ==========================================
function openAmendmentModal(projectId, projectName, docUrl, reqDataJson) {
  document.getElementById('amend-project-id').value = projectId;
  document.getElementById('amend-project-id-display').innerText = 'รหัสโครงการ: ' + projectId;
  document.getElementById('amend-position-display').innerText = decodeURIComponent(projectName);

  const docLinkBtn = document.getElementById('amend-doc-link');
  if (docUrl && docUrl !== '-' && docUrl !== 'undefined') {
    docLinkBtn.href = docUrl; docLinkBtn.style.display = 'inline-block';
  } else {
    docLinkBtn.style.display = 'none';
  }

  document.getElementById('amendmentForm').reset();
  document.getElementById('amend-items-tbody').innerHTML = '';
  toggleAmendBudget();

  const feedbackBox = document.getElementById('amend-admin-feedback-box');
  feedbackBox.style.display = 'none';

  if (reqDataJson && reqDataJson !== 'undefined' && reqDataJson !== '') {
    try {
      const data = JSON.parse(decodeURIComponent(reqDataJson));
      document.getElementById('amend-reason').value = data.reason || '';

      if (data.isAddBudget === 'increase' || data.isAddBudget === 'yes') {
        const rad = document.querySelector('input[name="amendBudgetType"][value="increase"]');
        if (rad) rad.checked = true;
        document.getElementById('amend-add-amount').value = data.addAmount || '';
        toggleAmendBudget();
      }

      if (data.status && (data.status.includes('ส่งกลับแก้ไข') || data.status.includes('ไม่อนุมัติ'))) {
        feedbackBox.style.display = 'block';
        document.getElementById('amend-admin-feedback-text').innerText = data.comments || 'ไม่ระบุเหตุผล';
      }

      if (data.items && data.items.length > 0) {
        data.items.forEach(it => addAmendItemRow(it));
      } else {
        addAmendItemRow();
      }
    } catch (e) {
      console.error('JSON Parse Error:', e);
      addAmendItemRow();
    }
  } else {
    addAmendItemRow();
  }

  document.getElementById('amendmentModal').style.display = 'flex';
}

function closeAmendmentModal() {
  document.getElementById('amendmentModal').style.display = 'none';
}

function toggleAmendBudget() {
  const isIncrease = document.querySelector('input[name="amendBudgetType"]:checked').value === 'increase';
  document.getElementById('amend-budget-input-container').style.display = isIncrease ? 'flex' : 'none';
  if (!isIncrease) document.getElementById('amend-add-amount').value = '';
}

function addAmendItemRow(itemData = null) {
  const tbody = document.getElementById('amend-items-tbody');
  const tr = document.createElement('tr');

  const oldN = itemData ? itemData.oldName : ''; const oldQ = itemData ? itemData.oldQty : '';
  const oldU = itemData ? itemData.oldUnit : ''; const oldP = itemData ? itemData.oldPrice : '';
  const newN = itemData ? itemData.newName : ''; const newQ = itemData ? itemData.newQty : '';
  const newU = itemData ? itemData.newUnit : ''; const newP = itemData ? itemData.newPrice : '';

  tr.innerHTML = `
    <td style="padding:4px; border:1px solid #ccc;"><input type="text" class="amend-old-name" value="${oldN}" style="width:100%; padding:6px; font-family:'Kanit'; border:1px solid #eee; background:#fcfcfc;"></td>
    <td style="padding:4px; border:1px solid #ccc;"><input type="number" class="amend-old-qty" value="${oldQ}" style="width:100%; padding:6px; text-align:center; border:1px solid #eee; background:#fcfcfc;"></td>
    <td style="padding:4px; border:1px solid #ccc;"><input type="text" class="amend-old-unit" value="${oldU}" style="width:100%; padding:6px; text-align:center; border:1px solid #eee; background:#fcfcfc;"></td>
    <td style="padding:4px; border:1px solid #ccc;"><input type="number" class="amend-old-price" value="${oldP}" style="width:100%; padding:6px; text-align:right; border:1px solid #eee; background:#fcfcfc;"></td>

    <td style="padding:4px; border:1px solid #ccc; border-left:3px solid #2980b9;"><input type="text" class="amend-new-name" value="${newN}" style="width:100%; padding:6px; font-family:'Kanit'; border:1px solid #eaf2f8; background:#f4f9fd;"></td>
    <td style="padding:4px; border:1px solid #ccc;"><input type="number" class="amend-new-qty" value="${newQ}" style="width:100%; padding:6px; text-align:center; border:1px solid #eaf2f8; background:#f4f9fd;"></td>
    <td style="padding:4px; border:1px solid #ccc;"><input type="text" class="amend-new-unit" value="${newU}" style="width:100%; padding:6px; text-align:center; border:1px solid #eaf2f8; background:#f4f9fd;"></td>
    <td style="padding:4px; border:1px solid #ccc;"><input type="number" class="amend-new-price" value="${newP}" style="width:100%; padding:6px; text-align:right; border:1px solid #eaf2f8; background:#f4f9fd;"></td>

    <td style="padding:4px; border:1px solid #ccc; text-align:center;"><button type="button" onclick="this.closest('tr').remove()" style="background:#e74c3c; color:white; border:none; padding:6px 10px; border-radius:4px; cursor:pointer;"><i class="fas fa-trash"></i></button></td>
  `;
  tbody.appendChild(tr);
}

function submitAmendmentRequest(actionType) {
  const reason = document.getElementById('amend-reason').value.trim();
  const isAddBudget = document.querySelector('input[name="amendBudgetType"]:checked').value;
  const addAmount = Number(document.getElementById('amend-add-amount').value) || 0;

  if (actionType === 'submit') {
    if (!reason) { Swal.fire('แจ้งเตือน', 'กรุณาระบุเหตุผลและความจำเป็นด้วยครับ', 'warning'); return; }
    if (isAddBudget === 'increase' && addAmount <= 0) { Swal.fire('แจ้งเตือน', 'กรุณาระบุยอดเงินที่ขอเพิ่มให้ถูกต้องครับ', 'warning'); return; }
  }

  const itemsData = [];
  document.querySelectorAll('#amend-items-tbody tr').forEach(tr => {
    const oldN = tr.querySelector('.amend-old-name').value.trim();
    const newN = tr.querySelector('.amend-new-name').value.trim();
    if (oldN !== '' || newN !== '') {
      itemsData.push({
        oldName: oldN, oldQty: tr.querySelector('.amend-old-qty').value, oldUnit: tr.querySelector('.amend-old-unit').value, oldPrice: tr.querySelector('.amend-old-price').value,
        newName: newN, newQty: tr.querySelector('.amend-new-qty').value, newUnit: tr.querySelector('.amend-new-unit').value, newPrice: tr.querySelector('.amend-new-price').value
      });
    }
  });

  if (actionType === 'draft' && !reason && itemsData.length === 0) {
    Swal.fire('แจ้งเตือน', 'ยังไม่ได้กรอกข้อมูลคำร้อง ระบบจะไม่บันทึกทับข้อมูลเดิมครับ', 'info');
    return;
  }
  if (actionType === 'submit' && itemsData.length === 0) {
    Swal.fire('แจ้งเตือน', 'กรุณากรอกรายการตารางที่ขอเปลี่ยนแปลงอย่างน้อย 1 แถวครับ', 'warning');
    return;
  }

  const doSubmit = () => {
    const btnDraft = document.getElementById('btn-draft-amendment');
    const btnSubmit = document.getElementById('btn-submit-amendment');

    if (actionType === 'draft') {
      btnDraft.disabled = true; btnDraft.innerHTML = '<i class="fas fa-spinner fa-spin"></i> บันทึก...'; btnSubmit.disabled = true;
    } else {
      btnSubmit.disabled = true; btnSubmit.innerHTML = '<i class="fas fa-spinner fa-spin"></i> กำลังส่ง...'; btnDraft.disabled = true;
    }

    const payloadJSON = JSON.stringify({
      reason: reason,
      isAddBudget: isAddBudget,
      addAmount: addAmount,
      items: itemsData,
      status: '',
      comments: ''
    });

    const formData = {
      projectId: document.getElementById('amend-project-id').value,
      requestPayload: payloadJSON,
      action: actionType
    };

    google.script.run
      .withSuccessHandler(function(response) {
        Swal.fire('สำเร็จ!', response.message, 'success');
        closeAmendmentModal();
        loadMyProjects();
        btnDraft.disabled = false; btnDraft.innerHTML = '<i class="fas fa-save"></i> บันทึกร่างคำร้อง';
        btnSubmit.disabled = false; btnSubmit.innerHTML = '<i class="fas fa-paper-plane"></i> ยื่นคำร้อง (ผง.3)';
      })
      .withFailureHandler(function(error) {
        Swal.fire('เกิดข้อผิดพลาด', error.message, 'error');
        btnDraft.disabled = false; btnDraft.innerHTML = '<i class="fas fa-save"></i> บันทึกร่างคำร้อง';
        btnSubmit.disabled = false; btnSubmit.innerHTML = '<i class="fas fa-paper-plane"></i> ยื่นคำร้อง (ผง.3)';
      })
      .submitAmendmentData(formData);
  };

  if (actionType === 'submit') {
    Swal.fire({
      icon: 'question',
      title: 'ยืนยันการยื่นคำร้อง ผง.3?',
      text: 'คำร้องจะถูกส่งเข้าสู่งานแผนงาน (ด่าน 1) เพื่อพิจารณาตามลำดับขั้นตอน',
      showCancelButton: true,
      confirmButtonText: 'ยืนยันยื่นคำร้อง',
      cancelButtonText: 'ยกเลิก',
      confirmButtonColor: '#8e44ad',
      customClass: { container: 'kanit-font' }
    }).then(r => { if (r.isConfirmed) doSubmit(); });
  } else {
    doSubmit();
  }
}

// ==========================================
// 🌟 5. ตัวนำทางสำหรับตาราง ผง.3 รุ่นเก่าในหน้า Page_Approve (ป้องกันค้างหมุนและหลงใช้ระบบเก่า)
// ==========================================
function renderLegacyAmendRedirect_(tbodyId) {
  const tbody = document.getElementById(tbodyId);
  if (!tbody) return;
  tbody.innerHTML = `
    <tr>
      <td colspan="6" style="text-align:center; padding:18px; background:#f5eef8; color:#5b2c6f;">
        ระบบพิจารณาคำร้อง ผง.3 (4 ด่าน) ย้ายไปรวมที่เมนู <b>ทะเบียนคำร้อง (ผง.3)</b> แล้ว
        <button type="button" onclick="showPage('page-amendment-docs')" style="margin-left:10px; background:#8e44ad; color:#fff; border:none; padding:6px 14px; border-radius:6px; cursor:pointer; font-family:'Kanit'; font-weight:bold;">
          <i class="fas fa-exchange-alt"></i> ไปที่ทะเบียนคำร้อง (ผง.3)
        </button>
      </td>
    </tr>`;
}

function loadPendingAmendments() { renderLegacyAmendRedirect_('amend-admin-tbody'); }
function loadA3Amendments() { renderLegacyAmendRedirect_('amend-a3-tbody'); }
