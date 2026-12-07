// ==========================================================================
// 📦 Module: js/amendment.js
// 📝 ระบบคำร้องขอเปลี่ยนแปลงรายละเอียดโครงการ (ผง.3) และพิมพ์เอกสารพร้อมลายเซ็น
// ==========================================================================


let globalAmendmentDocsData = [];

let globalAmendmentSignatures = {};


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
        let statusBadge = '';
        if (item.reqStatus.includes('อนุมัติ')) statusBadge = `<span style="background:#27ae60; color:white; padding:4px 8px; border-radius:4px; font-size:0.8rem;"><i class="fas fa-check"></i> ${item.reqStatus}</span>`;
        else if (item.reqStatus.includes('รอ')) statusBadge = `<span style="background:#f39c12; color:white; padding:4px 8px; border-radius:4px; font-size:0.8rem;"><i class="fas fa-clock"></i> ${item.reqStatus}</span>`;
        else if (item.reqStatus.includes('แบบร่าง')) statusBadge = `<span style="background:#95a5a6; color:white; padding:4px 8px; border-radius:4px; font-size:0.8rem;"><i class="fas fa-edit"></i> ${item.reqStatus}</span>`;
        else statusBadge = `<span style="background:#e74c3c; color:white; padding:4px 8px; border-radius:4px; font-size:0.8rem;"><i class="fas fa-times"></i> ${item.reqStatus}</span>`;

        let actionBtn = '';
        let isApproved = item.reqStatus.includes('อนุมัติ') && !item.reqStatus.includes('ไม่อนุมัติ') && !item.reqStatus.includes('รอ');
        const isA3 = window.userRole && (window.userRole.includes('a3') || window.userRole.includes('approver3') || window.userRole.includes('ผอ'));

        if (isApproved) {
          actionBtn = `<button onclick="printAmendmentDoc('${item.id}')" style="background:#3498db; color:white; border:none; padding:6px 12px; border-radius:4px; cursor:pointer; font-family:'Kanit'; font-weight:bold; box-shadow: 0 2px 4px rgba(41,128,185,0.2);"><i class="fas fa-print"></i> พิมพ์ ผง.3</button>`;
        } else if (item.reqStatus.includes('รอ') && isA3) {
          actionBtn = `<button onclick="openAmendReviewModal('${item.id}')" style="background:#8e44ad; color:white; border:none; padding:6px 12px; border-radius:4px; cursor:pointer; font-family:'Kanit'; font-weight:bold;"><i class="fas fa-search"></i> ตรวจสอบ</button>`;
        } else {
          actionBtn = `<span style="color:#95a5a6; font-size:0.85rem;">รอผู้อำนวยการพิจารณา</span>`;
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
  if(!item) return;

  document.getElementById('amend-review-pid').value = projectId;
  document.getElementById('amend-review-title').innerText = `[${projectId}] ${item.name}`;
  document.getElementById('amend-review-reason').innerText = item.reqReason;
  document.getElementById('amend-review-comment').value = '';

  let roleStr = window.userRole;
  let myRole = ''; let roleName = '';
  if (roleStr.includes('admin')) { myRole = 'admin'; roleName = 'แอดมินงานแผนงาน'; }
  else if (roleStr.includes('finance') || roleStr.includes('การเงิน')) { myRole = 'finance'; roleName = 'หัวหน้าการเงิน'; }
  else if (roleStr.includes('a2') || roleStr.includes('รอง')) { myRole = 'a2'; roleName = 'รองผู้อำนวยการ'; }
  else if (roleStr.includes('a3') || roleStr.includes('ผอ')) { myRole = 'a3'; roleName = 'ผู้อำนวยการ'; }

  document.getElementById('amend-review-role').value = myRole;
  document.getElementById('amend-review-rolename').value = roleName;

  try {
    const payload = JSON.parse(item.payload);
    
    // วาดตาราง
    let trs = '';
    if(payload.items && payload.items.length > 0){
      payload.items.forEach(it => {
        trs += `<tr>
          <td style="padding:6px; border:1px solid #ccc;">${it.oldName}</td><td style="padding:6px; border:1px solid #ccc; text-align:center;">${it.oldQty}</td><td style="padding:6px; border:1px solid #ccc; text-align:center;">${it.oldUnit}</td><td style="padding:6px; border:1px solid #ccc; text-align:right;">${it.oldPrice}</td>
          <td style="padding:6px; border:1px solid #ccc; border-left:3px solid #2980b9;">${it.newName}</td><td style="padding:6px; border:1px solid #ccc; text-align:center;">${it.newQty}</td><td style="padding:6px; border:1px solid #ccc; text-align:center;">${it.newUnit}</td><td style="padding:6px; border:1px solid #ccc; text-align:right;">${it.newPrice}</td>
        </tr>`;
      });
    }
    document.getElementById('amend-review-items-tbody').innerHTML = trs;

    // จัดการงบที่ขอเพิ่ม
    const budgetBox = document.getElementById('amend-review-budget-box');
    if (payload.isAddBudget === 'increase') {
       budgetBox.style.display = 'block';
       document.getElementById('amend-review-add-amt').innerText = Number(payload.addAmount).toLocaleString();
       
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
                  opt += `<option value="${s.source}">${s.source} (เหลือ ${Number(s.balance).toLocaleString()} บ.)</option>`;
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
          document.getElementById('amend-source-text').innerText = item.addSource || "ไม่ได้ระบุ";
       }
    } else {
       budgetBox.style.display = 'none';
    }
  } catch(e) { console.error(e); }

  document.getElementById('amendReviewModal').style.display = 'flex';
}


function submitAmendReview(action) {
  const projectId = document.getElementById('amend-review-pid').value;
  const role = document.getElementById('amend-review-role').value;
  const roleName = document.getElementById('amend-review-rolename').value;
  const comment = document.getElementById('amend-review-comment').value.trim();
  
  if ((action === 'reject' || action === 'return') && !comment) {
     alert("กรุณาระบุข้อเสนอแนะหรือเหตุผลในช่องความเห็นครับ"); return;
  }

  let addSource = "";
  if (role === 'admin' && document.getElementById('amend-review-budget-box').style.display === 'block') {
     addSource = document.getElementById('amend-budget-source').value;
     if (action === 'approve' && !addSource) { alert("กรุณาเลือกแหล่งงบประมาณที่จะดึงไปสมทบให้โครงการครับ"); return; }
  }

  let confirmMsg = action === 'approve' ? "ยืนยันการอนุมัติและส่งต่อ?" : "ยืนยันการตีกลับ/ไม่อนุมัติ?";
  if (!confirm(confirmMsg)) return;

  Swal.fire({ title: 'กำลังประมวลผล...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });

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
       projectId: projectId, action: action, comment: comment, role: role, roleName: roleName, addSource: addSource
    });
}


// ==========================================
// 🌟 3. สร้างเอกสาร ผง.3 (Print PDF) และแนบลายเซ็น
// ==========================================
function printAmendmentDoc(projectId) {
  const data = globalAmendmentDocsData.find(d => d.id === projectId);
  if (!data) return;

  let payload = {};
  try { payload = JSON.parse(data.payload || "{}"); } catch (e) { payload = {}; }

  const sigs = globalAmendmentSignatures || {};
  const ownerSig = data.ownerSig || '';
  const adminSig = sigs.adminSig || '';
  const adminName = sigs.adminName || 'นายรัตนปกรณ์ ธนันทา';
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
  const a3Comment = cleanCommentText(data.a3Com);
  const addAmt = Number(payload.addAmount) || 0;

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

  const docHtml = `
    <!DOCTYPE html>
    <html lang="th">
    <head>
      <meta charset="utf-8">
      <title>แบบ ผง. 3 - ${projectId}</title>
      <link href="https://fonts.googleapis.com/css2?family=Sarabun:wght@400;700&display=swap" rel="stylesheet">
      <style>
        @page { size: A4; margin: 18mm; }
        body { font-family: 'Sarabun', sans-serif; font-size: 14pt; line-height: 1.45; color: #000; margin: 0; padding: 10px 20px; }
        .center { text-align: center; }
        .right { text-align: right; }
        .bold { font-weight: 700; }
        .indent { text-indent: 40px; }
        table.data-tbl { width: 100%; border-collapse: collapse; font-size: 12.5pt; margin-top: 10px; }
        table.data-tbl th, table.data-tbl td { border: 1px solid #000; padding: 6px; vertical-align: top; }
        table.sig-grid { width: 100%; border-collapse: collapse; margin-top: 18px; page-break-inside: avoid; }
        table.sig-grid td { width: 50%; border: 1px solid #000; padding: 12px 14px; vertical-align: top; }
        .owner-sig-box { display: flex; justify-content: flex-end; margin-bottom: 18px; padding-right: 10px; }
        .owner-sig-inner { text-align: center; min-width: 250px; }
        .sig-wrap { text-align: center; margin-top: 12px; }
        .sig-img { max-height: 52px; max-width: 180px; display: block; margin: 0 auto 2px auto; }
        .sig-spacer { height: 52px; }
      </style>
    </head>
    <body>
      <div style="text-align:right; font-weight:700; font-size:13pt;">แบบ ผง. 3</div>
      <h2 class="center" style="font-size:20pt; margin:4px 0 12px 0;">บันทึกข้อความ</h2>

      <div style="margin-bottom:4px;"><b>ส่วนราชการ</b> โรงเรียนโสภณศิริราษฎร์</div>
      <div style="display:flex; justify-content:space-between; margin-bottom:4px;">
        <div><b>ที่</b> ...........................................................</div>
        <div><b>วันที่</b> ${displayDate}</div>
      </div>
      <div style="margin-bottom:4px;"><b>เรื่อง</b> ขออนุมัติเปลี่ยนแปลงรายละเอียดโครงการ/กิจกรรม</div>
      <div style="margin-bottom:14px;"><b>เรียน</b> ผู้อำนวยการโรงเรียนโสภณศิริราษฎร์</div>

      <div class="indent" style="text-align:justify; margin-bottom:8px;">
        ด้วย ข้าพเจ้า <b>${data.owner}</b> ผู้รับผิดชอบโครงการ/กิจกรรม <b>${data.name}</b> (รหัส ${projectId}) มีความประสงค์ขอเปลี่ยนแปลงรายละเอียดการใช้งบประมาณในโครงการ/กิจกรรมดังกล่าวตามแผนปฏิบัติการ โดยมีเหตุผลและความจำเป็นดังนี้
      </div>
      <div style="padding-left:40px; margin-bottom:10px; font-weight:700;">"${data.reqReason}"</div>
      <div class="indent" style="text-align:justify; margin-bottom:14px;">
        ในการนี้ เพื่อให้การดำเนินการโครงการ/กิจกรรมเป็นไปด้วยความเรียบร้อยตามวัตถุประสงค์ของสถานศึกษา ข้าพเจ้าจึงขออนุมัติเปลี่ยนแปลงรายละเอียดโครงการ/กิจกรรมข้างต้น ตามตารางรายละเอียดที่แนบมาพร้อมนี้
      </div>
      <div style="margin-bottom:14px;">จึงเรียนมาเพื่อโปรดพิจารณาอนุมัติ</div>

      <!-- ลายเซ็นเจ้าของเรื่อง (ผู้รับผิดชอบโครงการ) -->
      <div class="owner-sig-box">
        <div class="owner-sig-inner">
          ${ownerSig
            ? `<img src="${ownerSig}" class="sig-img">`
            : `<div style="margin-top:24px;">(ลงชื่อ) ............................................................</div>`}
          <div>( ${data.owner} )</div>
          <div>ผู้รับผิดชอบโครงการ</div>
        </div>
      </div>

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
      </table>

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
  // 7. ระบบขอเปลี่ยนแปลงโครงการ (Amendment Modal)
  // ==========================================
  function openAmendmentModal(projectId, projectName, docUrl, reqDataJson) {
    document.getElementById('amend-project-id').value = projectId;
    document.getElementById('amend-project-id-display').innerText = "รหัสโครงการ: " + projectId;
    
    // ดึงชื่อโครงการมาใส่ในตำแหน่งให้เป๊ะตามฟอร์ม ผง.3[cite: 8]
    document.getElementById('amend-position-display').innerText = decodeURIComponent(projectName);
    
    const docLinkBtn = document.getElementById('amend-doc-link');
    if (docUrl && docUrl !== '-' && docUrl !== 'undefined') { 
        docLinkBtn.href = docUrl; docLinkBtn.style.display = 'inline-block'; 
    } else { 
        docLinkBtn.style.display = 'none'; 
    }

    // ล้างข้อมูลฟอร์มเดิม
    document.getElementById('amendmentForm').reset();
    document.getElementById('amend-items-tbody').innerHTML = '';
    toggleAmendBudget();
    
    const feedbackBox = document.getElementById('amend-admin-feedback-box');
    feedbackBox.style.display = 'none';

    // โหลดข้อมูลเก่า (ถ้าเป็นการแก้ไขแบบร่าง หรือโดนตีกลับ)
    if (reqDataJson && reqDataJson !== 'undefined' && reqDataJson !== "") {
        try {
            const data = JSON.parse(decodeURIComponent(reqDataJson));
            document.getElementById('amend-reason').value = data.reason || "";
            
            if (data.isAddBudget === 'increase' || data.isAddBudget === 'yes') {
                const rad = document.querySelector('input[name="amendBudgetType"][value="increase"]');
                if (rad) rad.checked = true;
                document.getElementById('amend-add-amount').value = data.addAmount || "";
                toggleAmendBudget();
            }

            if (data.status.includes('ส่งกลับแก้ไข') || data.status.includes('ไม่อนุมัติ')) {
                feedbackBox.style.display = 'block';
                document.getElementById('amend-admin-feedback-text').innerText = data.comments || "ไม่ระบุเหตุผล";
            }

            // วาดตารางเดิม
            if (data.items && data.items.length > 0) {
                data.items.forEach(it => addAmendItemRow(it));
            } else {
                addAmendItemRow();
            }
        } catch(e) {
            console.error("JSON Parse Error:", e);
            addAmendItemRow();
        }
    } else {
        addAmendItemRow(); // สร้างแถวว่างๆ ไว้ 1 แถวเสมอ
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


  // เพิ่มแถวในตาราง
  function addAmendItemRow(itemData = null) {
      const tbody = document.getElementById('amend-items-tbody');
      const tr = document.createElement('tr');
      
      const oldN = itemData ? itemData.oldName : ""; const oldQ = itemData ? itemData.oldQty : "";
      const oldU = itemData ? itemData.oldUnit : ""; const oldP = itemData ? itemData.oldPrice : "";
      const newN = itemData ? itemData.newName : ""; const newQ = itemData ? itemData.newQty : "";
      const newU = itemData ? itemData.newUnit : ""; const newP = itemData ? itemData.newPrice : "";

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


  // กดปุ่มส่งเรื่อง
  function submitAmendmentRequest(actionType) {
    const reason = document.getElementById('amend-reason').value.trim();
    const isAddBudget = document.querySelector('input[name="amendBudgetType"]:checked').value;
    const addAmount = Number(document.getElementById('amend-add-amount').value) || 0;

    if (actionType === 'submit') {
      if (!reason) { alert('กรุณาระบุเหตุผลและความจำเป็นด้วยครับ'); return; }
      if (isAddBudget === 'increase' && addAmount <= 0) { alert('กรุณาระบุยอดเงินที่ขอเพิ่มให้ถูกต้องครับ'); return; }
    }

    // เก็บข้อมูลตาราง (มัดรวมเป็น JSON ส่งไปหลังบ้าน)
    let itemsData = [];
    const rows = document.querySelectorAll('#amend-items-tbody tr');
    rows.forEach(tr => {
       const oldN = tr.querySelector('.amend-old-name').value.trim();
       const newN = tr.querySelector('.amend-new-name').value.trim();
       if (oldN !== "" || newN !== "") {
          itemsData.push({
             oldName: oldN, oldQty: tr.querySelector('.amend-old-qty').value, oldUnit: tr.querySelector('.amend-old-unit').value, oldPrice: tr.querySelector('.amend-old-price').value,
             newName: newN, newQty: tr.querySelector('.amend-new-qty').value, newUnit: tr.querySelector('.amend-new-unit').value, newPrice: tr.querySelector('.amend-new-price').value
          });
       }
    });
    if (actionType === 'draft' && !reason && itemsData.length === 0) {
       alert("ยังไม่ได้กรอกข้อมูลคำร้อง ระบบจะไม่บันทึกทับข้อมูลเดิมครับ");
       return;
    }
    if (actionType === 'submit' && itemsData.length === 0) {
       alert("กรุณากรอกรายการตารางที่ขอเปลี่ยนแปลงอย่างน้อย 1 แถวครับ"); return;
    }

    if (actionType === 'submit' && !confirm("คุณต้องการยื่นคำร้องนี้ให้งานแผนงานพิจารณาใช่หรือไม่?")) return;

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
       status: "", // Backend จะไปเติมให้เอง
       comments: ""
    });

    const formData = {
      projectId: document.getElementById('amend-project-id').value,
      requestPayload: payloadJSON,
      action: actionType
    };

    google.script.run
      .withSuccessHandler(function(response) {
        alert(response.message); closeAmendmentModal(); loadMyProjects();
        btnDraft.disabled = false; btnDraft.innerHTML = '<i class="fas fa-save"></i> บันทึกร่างคำร้อง';
        btnSubmit.disabled = false; btnSubmit.innerHTML = '<i class="fas fa-paper-plane"></i> ยื่นคำร้อง (ผง.3)';
      })
      .withFailureHandler(function(error) {
        alert("เกิดข้อผิดพลาด: " + error.message);
        btnDraft.disabled = false; btnDraft.innerHTML = '<i class="fas fa-save"></i> บันทึกร่างคำร้อง';
        btnSubmit.disabled = false; btnSubmit.innerHTML = '<i class="fas fa-paper-plane"></i> ยื่นคำร้อง (ผง.3)';
      })
      .submitAmendmentData(formData); // Backend รับ Payload ไปเซฟแบบใหม่
  }

  

  // ==========================================
  // ระบบกลั่นกรองคำร้องขอแก้ไข (Admin Amendment Screening)
  // ==========================================
  function loadPendingAmendments() {
    const tbody = document.getElementById('amend-admin-tbody');
    if(!tbody) return;
    tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; padding: 20px;"><i class="fas fa-spinner fa-spin fa-2x" style="color:#8e44ad;"></i></td></tr>';
    
    google.script.run
      .withSuccessHandler(function(amendments) {
        if(amendments.length === 0) {
          tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color:#666;">ไม่มีคำร้องขอเปลี่ยนแปลงรายละเอียด</td></tr>`;
          return;
        }
        let html = '';
        amendments.forEach(a => {
          let btnDoc = a.url ? `<a href="${a.url}" target="_blank" style="background:#f4f6f8; color:#8e44ad; padding:4px 10px; border-radius:15px; text-decoration:none; font-size:0.85rem; border:1px solid #ebdef0;"><i class="fas fa-file-alt"></i> ดูเอกสาร</a>` : '-';
          let safeReason = encodeURIComponent(String(a.reqReason || "")).replace(/'/g, "%27");
          let safeOld = encodeURIComponent(String(a.reqOld || "")).replace(/'/g, "%27");
          let safeNew = encodeURIComponent(String(a.reqNew || "")).replace(/'/g, "%27");

          let actionBtn = `<button onclick="openAmendAdminModal('${a.id}', '${safeReason}', '${safeOld}', '${safeNew}')" style="background:#8e44ad; color:white; border:none; padding:5px 10px; border-radius:4px; cursor:pointer;"><i class="fas fa-search"></i> ตรวจสอบ</button>`;

          html += `<tr style="border-bottom: 1px solid #eee;">
                    <td style="padding: 12px; font-weight: 500; color: #8e44ad;">${a.id}</td>
                    <td style="padding: 12px;">${a.name}</td>
                    <td style="padding: 12px;">${a.owner}</td>
                    <td style="padding: 12px; font-size:0.9rem; color:#e67e22;">${a.reqReason}</td>
                    <td style="padding: 12px; text-align: center;">${btnDoc}</td>
                    <td style="padding: 12px; text-align: center;">${actionBtn}</td>
                  </tr>`;
        });
        tbody.innerHTML = html;
      })
      .withFailureHandler(function(err) { tbody.innerHTML = `<tr><td colspan="6" style="color: red;">${err.message}</td></tr>`; })
      .getPendingAmendments();
  }


  function openAmendAdminModal(projectId, encodedReason, encodedOld, encodedNew) {
    const oldModal = document.getElementById('amendAdminScreeningModal');
    if (oldModal) oldModal.remove();

    const reason = decodeURIComponent(encodedReason);
    const oldDet = decodeURIComponent(encodedOld);
    const newDet = decodeURIComponent(encodedNew);

    const modal = document.createElement('div');
    modal.id = 'amendAdminScreeningModal';
    modal.style.cssText = "position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.7); z-index:99999; display:flex; justify-content:center; align-items:center;";
    
    modal.innerHTML = `
      <div style="background:white; width:90%; max-width:600px; border-radius:10px; box-shadow:0 10px 25px rgba(0,0,0,0.3); overflow:hidden; font-family:'Kanit', sans-serif;">
        <div style="background:#8e44ad; color:white; padding:15px 20px; display:flex; justify-content:space-between; align-items:center;">
          <h3 style="margin:0; font-size:1.2rem;"><i class="fas fa-clipboard-check"></i> กลั่นกรองคำร้องขอเปลี่ยนแปลง</h3>
          <button onclick="document.getElementById('amendAdminScreeningModal').remove()" style="background:none; border:none; color:white; font-size:1.5rem; cursor:pointer;">&times;</button>
        </div>
        <div style="padding:20px; max-height:70vh; overflow-y:auto;">
          <p style="font-weight:bold; color:#8e44ad; margin-top:0;">รหัสโครงการ: ${projectId}</p>
          <div style="background:#fdf2e9; padding:10px; border-radius:5px; margin-bottom:10px;">
            <strong style="color:#d35400;">เหตุผลที่ขอแก้:</strong><br><span style="font-size:0.95rem;">${reason}</span>
          </div>
          <div style="display:flex; gap:10px; margin-bottom:15px;">
            <div style="flex:1; background:#fdf2f2; padding:10px; border-radius:5px;">
              <strong style="color:#c0392b;">รายละเอียดเดิม:</strong><br><span style="font-size:0.9rem;">${oldDet}</span>
            </div>
            <div style="flex:1; background:#eaeded; padding:10px; border-radius:5px;">
              <strong style="color:#27ae60;">รายละเอียดใหม่:</strong><br><span style="font-size:0.9rem;">${newDet}</span>
            </div>
          </div>
          <div style="margin-bottom: 10px;">
            <label style="display:block; font-weight:bold; margin-bottom:5px;">ข้อเสนอแนะแอดมิน (Admin Comment)</label>
            <textarea id="amend-admin-comment" rows="2" placeholder="พิมพ์ข้อเสนอแนะหรือเหตุผลการตีกลับ..." style="width:100%; padding:10px; border:1px solid #ccc; border-radius:4px; font-family:'Kanit'; box-sizing:border-box;"></textarea>
          </div>
        </div>
        <div style="padding:15px 20px; background:#f4f6f8; display:flex; justify-content:space-between;">
          <button onclick="document.getElementById('amendAdminScreeningModal').remove()" style="background:#bbb; color:white; border:none; padding:8px 15px; border-radius:4px; cursor:pointer;">ยกเลิก</button>
          <div style="display:flex; gap:5px;">
            <button onclick="submitAmendAdminDecision('${projectId}', 'reject')" style="background:#e74c3c; color:white; border:none; padding:8px 15px; border-radius:4px; cursor:pointer;">ไม่อนุมัติคำร้อง</button>
            <button onclick="submitAmendAdminDecision('${projectId}', 'return')" style="background:#f39c12; color:white; border:none; padding:8px 15px; border-radius:4px; cursor:pointer;">ส่งกลับแก้ไข</button>
            <button onclick="submitAmendAdminDecision('${projectId}', 'approve')" style="background:#27ae60; color:white; border:none; padding:8px 15px; border-radius:4px; cursor:pointer; font-weight:bold;">ส่งต่อ ผอ.</button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
  }


  function submitAmendAdminDecision(projectId, action) {
    const comment = document.getElementById('amend-admin-comment').value;
    if ((action === 'reject' || action === 'return') && !comment.trim()) { alert("กรุณาระบุข้อเสนอแนะหรือเหตุผล ในช่อง Admin Comment ครับ"); return; }
    let msg = action === 'approve' ? "ส่งต่อคำร้องให้ ผอ. พิจารณา" : action === 'return' ? "ตีกลับคำร้องให้ครูแก้ไข" : "ปัดตกคำร้อง";
    if(!confirm(`ยืนยันการ "${msg}" ใช่หรือไม่?`)) return;

    document.getElementById('amendAdminScreeningModal').remove(); 
    
    const loader = document.createElement('div');
    loader.id = 'amend-loader';
    loader.style.cssText = 'position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(255,255,255,0.8); z-index:100000; display:flex; flex-direction:column; justify-content:center; align-items:center;';
    loader.innerHTML = `<i class="fas fa-spinner fa-spin fa-3x" style="color:#8e44ad; margin-bottom:15px;"></i><h3 style="font-family:'Kanit';">กำลังบันทึกข้อมูล...</h3>`;
    document.body.appendChild(loader);

    google.script.run
      .withSuccessHandler(function(res) { document.body.removeChild(loader); alert(res.message); loadPendingAmendments(); })
      .withFailureHandler(function(err) { document.body.removeChild(loader); alert("ผิดพลาด: " + err.message); })
      .submitAmendmentAdminDecision({ projectId: projectId, action: action, adminComment: comment });
  }


  // ==========================================
  // ระบบพิจารณาคำร้องขอแก้ไข (A3 - Director)
  // ==========================================
  function loadA3Amendments() {
    const tbody = document.getElementById('amend-a3-tbody');
    if(!tbody) return;
    tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; padding: 20px;"><i class="fas fa-spinner fa-spin fa-2x" style="color:#27ae60;"></i></td></tr>';
    
    google.script.run
      .withSuccessHandler(function(amendments) {
        if(amendments.length === 0) { tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color:#666;">ไม่มีคำร้องขอเปลี่ยนแปลงรายละเอียด</td></tr>`; return; }
        let html = '';
        amendments.forEach(a => {
          let btnDoc = a.url ? `<a href="${a.url}" target="_blank" style="background:#f4f6f8; color:#2980b9; padding:4px 10px; border-radius:15px; text-decoration:none; font-size:0.85rem; border:1px solid #ebdef0;"><i class="fas fa-file-alt"></i> ดูเอกสาร</a>` : '-';
          let safeReason = encodeURIComponent(String(a.reqReason || "")).replace(/'/g, "%27");
          let safeOld = encodeURIComponent(String(a.reqOld || "")).replace(/'/g, "%27");
          let safeNew = encodeURIComponent(String(a.reqNew || "")).replace(/'/g, "%27");
          let safeAdminCom = encodeURIComponent(String(a.adminComment || "")).replace(/'/g, "%27");

          let adminIcon = a.adminComment ? `<span style="color:#8e44ad;" title="${a.adminComment}"><i class="fas fa-comment-dots fa-lg"></i></span>` : '-';
          let actionBtn = `<button onclick="openAmendA3Modal('${a.id}', '${safeReason}', '${safeOld}', '${safeNew}', '${safeAdminCom}')" style="background:#27ae60; color:white; border:none; padding:5px 10px; border-radius:4px; cursor:pointer;"><i class="fas fa-stamp"></i> พิจารณา</button>`;

          html += `<tr style="border-bottom: 1px solid #eee;">
                    <td style="padding: 12px; font-weight: 500; color: #27ae60;">${a.id}</td>
                    <td style="padding: 12px;">${a.name}</td>
                    <td style="padding: 12px; font-size:0.9rem; color:#e67e22;">${a.reqReason}</td>
                    <td style="padding: 12px; text-align: center; cursor:help;">${adminIcon}</td>
                    <td style="padding: 12px; text-align: center;">${btnDoc}</td>
                    <td style="padding: 12px; text-align: center;">${actionBtn}</td>
                  </tr>`;
        });
        tbody.innerHTML = html;
      })
      .withFailureHandler(function(err) { tbody.innerHTML = `<tr><td colspan="6" style="color: red;">${err.message}</td></tr>`; })
      .getPendingA3Amendments();
  }


  function openAmendA3Modal(projectId, encodedReason, encodedOld, encodedNew, encodedAdminCom) {
    const oldModal = document.getElementById('amendA3Modal');
    if (oldModal) oldModal.remove();

    const reason = decodeURIComponent(encodedReason);
    const oldDet = decodeURIComponent(encodedOld);
    const newDet = decodeURIComponent(encodedNew);
    const adminCom = decodeURIComponent(encodedAdminCom);

    const modal = document.createElement('div');
    modal.id = 'amendA3Modal';
    modal.style.cssText = "position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.7); z-index:99999; display:flex; justify-content:center; align-items:center;";
    
    modal.innerHTML = `
      <div style="background:white; width:90%; max-width:600px; border-radius:10px; box-shadow:0 10px 25px rgba(0,0,0,0.3); overflow:hidden; font-family:'Kanit', sans-serif;">
        <div style="background:#27ae60; color:white; padding:15px 20px; display:flex; justify-content:space-between; align-items:center;">
          <h3 style="margin:0; font-size:1.2rem;"><i class="fas fa-stamp"></i> อนุมัติคำร้องขอเปลี่ยนแปลง</h3>
          <button onclick="document.getElementById('amendA3Modal').remove()" style="background:none; border:none; color:white; font-size:1.5rem; cursor:pointer;">&times;</button>
        </div>
        <div style="padding:20px; max-height:75vh; overflow-y:auto;">
          <p style="font-weight:bold; color:#27ae60; margin-top:0;">รหัสโครงการ: ${projectId}</p>
          <div style="background:#fdf2e9; padding:10px; border-radius:5px; margin-bottom:10px;">
            <strong style="color:#d35400;">เหตุผลที่ขอแก้:</strong><br><span style="font-size:0.95rem;">${reason}</span>
          </div>
          <div style="display:flex; gap:10px; margin-bottom:15px;">
            <div style="flex:1; background:#fdf2f2; padding:10px; border-radius:5px;">
              <strong style="color:#c0392b;">รายละเอียดเดิม:</strong><br><span style="font-size:0.9rem;">${oldDet}</span>
            </div>
            <div style="flex:1; background:#eaeded; padding:10px; border-radius:5px;">
              <strong style="color:#27ae60;">รายละเอียดใหม่:</strong><br><span style="font-size:0.9rem;">${newDet}</span>
            </div>
          </div>
          <div style="background:#f4ecf7; padding:10px; border-left:4px solid #8e44ad; border-radius:4px; margin-bottom:15px;">
            <strong style="color:#8e44ad;"><i class="fas fa-comment-dots"></i> ความเห็นจากแอดมิน:</strong><br><span style="font-size:0.95rem;">${adminCom || "-"}</span>
          </div>
          <div style="margin-bottom: 10px;">
            <label style="display:block; font-weight:bold; margin-bottom:5px;">ข้อเสนอแนะ / ความเห็น ผอ.</label>
            <textarea id="amend-a3-comment" rows="2" placeholder="พิมพ์ข้อเสนอแนะ (บังคับกรอกกรณีส่งกลับ/ไม่อนุมัติ)..." style="width:100%; padding:10px; border:1px solid #ccc; border-radius:4px; font-family:'Kanit'; box-sizing:border-box;"></textarea>
          </div>
        </div>
        <div style="padding:15px 20px; background:#f4f6f8; display:flex; justify-content:space-between;">
          <button onclick="document.getElementById('amendA3Modal').remove()" style="background:#bbb; color:white; border:none; padding:8px 15px; border-radius:4px; cursor:pointer;">ยกเลิก</button>
          <div style="display:flex; gap:5px;">
            <button onclick="submitAmendA3Decision('${projectId}', 'reject')" style="background:#e74c3c; color:white; border:none; padding:8px 15px; border-radius:4px; cursor:pointer;">ไม่อนุมัติ</button>
            <button onclick="submitAmendA3Decision('${projectId}', 'return')" style="background:#f39c12; color:white; border:none; padding:8px 15px; border-radius:4px; cursor:pointer;">ส่งกลับแก้ไข</button>
            <button onclick="submitAmendA3Decision('${projectId}', 'approve')" style="background:#27ae60; color:white; border:none; padding:8px 15px; border-radius:4px; cursor:pointer; font-weight:bold;"><i class="fas fa-check"></i> อนุมัติ</button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
  }


  function submitAmendA3Decision(projectId, action) {
    const comment = document.getElementById('amend-a3-comment').value;
    if ((action === 'reject' || action === 'return') && !comment.trim()) { alert("กรุณาระบุข้อเสนอแนะหรือเหตุผล ในช่องความเห็น ผอ. ด้วยครับ"); return; }
    let msg = action === 'approve' ? "อนุมัติการแก้ไขโครงการ" : action === 'return' ? "ตีกลับคำร้องให้ครูแก้ไข" : "ปัดตกคำร้อง";
    if(!confirm(`ยืนยันการ "${msg}" ใช่หรือไม่?`)) return;

    document.getElementById('amendA3Modal').remove(); 
    const loader = document.createElement('div');
    loader.id = 'amend-loader';
    loader.style.cssText = 'position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(255,255,255,0.8); z-index:100000; display:flex; flex-direction:column; justify-content:center; align-items:center;';
    loader.innerHTML = `<i class="fas fa-spinner fa-spin fa-3x" style="color:#27ae60; margin-bottom:15px;"></i><h3 style="font-family:'Kanit';">กำลังบันทึกข้อมูล...</h3>`;
    document.body.appendChild(loader);

    google.script.run
      .withSuccessHandler(function(res) { document.body.removeChild(loader); alert(res.message); loadA3Amendments(); })
      .withFailureHandler(function(err) { document.body.removeChild(loader); alert("ผิดพลาด: " + err.message); })
      .submitAmendmentA3Decision({ projectId: projectId, action: action, a3Comment: comment });
  }
