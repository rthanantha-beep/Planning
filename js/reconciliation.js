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
    if (!form.source.value || !form.fromId.value || !form.toId.value || !form.amount.value || !form.reason.value) { alert("กรุณากรอกข้อมูลให้ครบทุกช่อง"); return; }
    if (form.fromId.value === form.toId.value) { alert("ต้นทางและปลายทางไม่สามารถเป็นโครงการเดียวกันได้"); return; }
    
    const amountStr = Number(form.amount.value).toLocaleString();
    if (!confirm(`ยืนยันการโอนเงิน ${amountStr} บาท จาก ${form.fromId.value} ไปยัง ${form.toId.value} ใช่หรือไม่?`)) return;

    const btn = document.getElementById('btn-submit-transfer');
    btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> กำลังบันทึก...';

    const formData = { source: form.source.value, fromId: form.fromId.value, toId: form.toId.value, amount: form.amount.value, reason: form.reason.value };

    google.script.run
      .withSuccessHandler(function(res) {
        alert(res.message); document.getElementById('transferBudgetModal').style.display = 'none'; form.reset();
        btn.disabled = false; btn.innerHTML = '<i class="fas fa-check-circle"></i> ยืนยันการโอนเงิน';
        loadBudgetAdminDashboard(); 
      })
      .withFailureHandler(function(err) {
        alert("ผิดพลาด: " + err.message);
        btn.disabled = false; btn.innerHTML = '<i class="fas fa-check-circle"></i> ยืนยันการโอนเงิน';
      })
      .executeBudgetTransfer(formData);
  }


  // ==========================================
  // ระบบกระทบยอดบัญชี
  // ==========================================
  function loadReconciliationDashboard() {
    const tbody = document.getElementById('recon-tbody');
    if(!tbody) return;
    tbody.innerHTML = `<tr><td colspan="5" style="text-align: center; padding: 40px; color:#7f8c8d;"><i class="fas fa-spinner fa-spin fa-2x"></i><br>กำลังดึงข้อมูลระบบบัญชี...</td></tr>`;

    google.script.run
      .withSuccessHandler(function(data) {
         globalReconData = data; isReconSortAsc = true; 
         updateSortButtonUI(); renderReconciliationTable();
      })
      .withFailureHandler(function(err) { tbody.innerHTML = `<tr><td colspan="5" style="text-align: center; color:red; padding:20px;">เกิดข้อผิดพลาด: ${err.message}</td></tr>`; })
      .getReconciliationList();
  }


  function renderReconciliationTable() {
    const tbody = document.getElementById('recon-tbody');
    if (globalReconData.length === 0) { tbody.innerHTML = `<tr><td colspan="5" style="text-align: center; padding: 30px; color:#95a5a6;">ไม่มีรายการรอการกระทบยอด</td></tr>`; return; }

    let html = '';
    globalReconData.forEach(item => {
       let reconBadgeColor = item.reconStatus === 'รอแนบบิล' ? '#f39c12' : (item.reconStatus === 'รอกระทบยอด' ? '#3498db' : '#27ae60');
       let billsHtml = '';
       if (item.bills && item.bills.length > 0) {
           item.bills.forEach((b, index) => {
               billsHtml += `<button onclick="window.open('${b.url}', '_blank')" style="background:#2980b9; color:white; border:none; padding:4px 8px; border-radius:4px; cursor:pointer; font-size:0.8rem; margin:2px;"><i class="fas fa-external-link-alt"></i> บิล ${index + 1} (${Number(b.amount).toLocaleString()} บ.)</button>`;
           });
       } else { billsHtml = `<span style="color:#e74c3c; font-size:0.85rem;"><i class="fas fa-exclamation-circle"></i> ยังไม่ส่งบิล</span>`; }

       let actionBtn = '';
       if (item.reconStatus === 'รอกระทบยอด') {
           actionBtn = `<button onclick="openReconActionModal('${item.reqId}', ${item.total})" style="background:#8e44ad; color:white; border:none; padding:6px 12px; border-radius:4px; cursor:pointer; font-weight:bold; font-family:'Kanit'; width:100%;"><i class="fas fa-tasks"></i> ตรวจสอบ</button>`;
       } else if (item.reconStatus === 'กระทบยอดแล้ว') { actionBtn = `<span style="color:#27ae60; font-weight:bold; font-size:0.9rem;"><i class="fas fa-check-circle"></i> เรียบร้อย</span>`; } 
       else { actionBtn = `<span style="color:#95a5a6; font-size:0.85rem;">รอผู้ขอเบิก</span>`; }

       html += `
         <tr style="border-bottom: 1px solid #ecf0f1;">
            <td style="padding: 12px; color:#7f8c8d; font-size:0.9rem;">${item.timestamp || '-'}</td>
            <td style="padding: 12px;"><div style="font-weight:bold; color:#2c3e50;">${item.reqId}</div><div style="font-size:0.85rem; color:#8e44ad;"><i class="fas fa-user"></i> ${item.requester}</div></td>
            <td style="padding: 12px; text-align:right; font-weight:bold; color:#c0392b;">${Number(item.total).toLocaleString()}</td>
            <td style="padding: 12px; text-align:center;"><span style="background:${reconBadgeColor}; color:white; padding:4px 10px; border-radius:12px; font-size:0.85rem; font-weight:bold;">${item.reconStatus}</span></td>
            <td style="padding: 12px; text-align:center;"><div style="display:flex; flex-wrap:wrap; justify-content:center; gap:5px;">${billsHtml}</div></td>
            <td style="padding: 12px; text-align:center;">${actionBtn}</td>
         </tr>`;
    });
    tbody.innerHTML = html;
  }


  function toggleReconSort() { isReconSortAsc = !isReconSortAsc; globalReconData.reverse(); updateSortButtonUI(); renderReconciliationTable(); }


  function updateSortButtonUI() {
    const btn = document.getElementById('btn-sort-recon');
    if(!btn) return;
    if (isReconSortAsc) { btn.innerHTML = `<i class="fas fa-sort-amount-down"></i> เรียงจาก: เก่าสุดอยู่บน`; btn.style.background = "#34495e"; } 
    else { btn.innerHTML = `<i class="fas fa-sort-amount-up"></i> เรียงจาก: ใหม่สุดอยู่บน`; btn.style.background = "#e67e22"; }
  }


  // =========================================================================
// 🌟 ส่วนหน้าต่างตรวจสอบบิล (เปลี่ยนลิงก์ให้กลายเป็นปุ่มกด)
// =========================================================================
function openReconActionModal(reqId, requestedTotal) {
   document.getElementById('recon-action-req-id').value = reqId;
   
   // ทำความสะอาดข้อความ ป้องกัน undefined และตัดลูกน้ำออกก่อนแปลงเป็นตัวเลข
   let cleanTotal = Number(String(requestedTotal || "0").replace(/,/g, '')) || 0;
   
   document.getElementById('recon-action-total-display').innerText = cleanTotal.toLocaleString('th-TH');
   
   let defaultActual = 0;
   const reqData = globalReconData.find(d => d.reqId === reqId);
   
   // 🌟 1. สร้างปุ่มลิงก์บิล 🌟
   let billsHtml = '';
   if (reqData && reqData.bills && reqData.bills.length > 0) { 
       reqData.bills.forEach((b, idx) => {
           defaultActual += (Number(b.amount) || 0);
           
           // แปลง URL ให้เป็นปุ่มพร้อมยอดเงิน
           billsHtml += `
             <a href="${b.url}" target="_blank" style="display:inline-flex; align-items:center; gap:8px; margin:5px; padding:8px 12px; background:#3498db; color:white; border-radius:6px; text-decoration:none; font-size:0.95rem; font-weight:bold; box-shadow:0 2px 4px rgba(0,0,0,0.1); transition: 0.2s;">
                <i class="fas fa-file-invoice"></i> บิลใบที่ ${idx + 1} 
                <span style="background:rgba(0,0,0,0.2); padding:2px 6px; border-radius:4px; font-size:0.85rem;">${Number(b.amount).toLocaleString()} ฿</span>
             </a>`;
       });
   } else {
       billsHtml = `<div style="color:#e74c3c; font-size:0.9rem; font-weight:bold;"><i class="fas fa-exclamation-triangle"></i> ไม่พบรูปบิลที่แนบมาในระบบ</div>`;
   }
   
   // นำปุ่มบิลไปแสดงในกล่อง
   document.getElementById('recon-bills-container').innerHTML = billsHtml;

   // 🌟 2. ดึงยอดรวมที่ครูกรอกตอนส่งบิล มาเป็นค่าตั้งต้นให้บัญชี
   document.getElementById('recon-actual-amount').value = defaultActual > 0 ? defaultActual : cleanTotal;
   document.getElementById('recon-comment').value = '';
   document.getElementById('reconActionModal').style.display = 'flex';
}


 function submitReconAction(action) {
  const reqId = document.getElementById('recon-action-req-id').value;
  
  // 🌟 แก้ไข: ดึงข้อความมาแปลงเป็น String ก่อนใช้ .replace ป้องกันบั๊ก undefined
  let displayTotalStr = document.getElementById('recon-action-total-display').innerText;
  const requestedTotal = Number(String(displayTotalStr || "0").replace(/,/g, '')) || 0;
  
  const actualAmount = Number(document.getElementById('recon-actual-amount').value);
  const comment = document.getElementById('recon-comment').value.trim();
  
  if (action === 'reject' && !comment) { 
      Swal.fire({
          icon: 'warning',
          title: 'โปรดระบุเหตุผล',
          text: 'กรุณาระบุหมายเหตุหรือเหตุผล เพื่อให้ผู้เบิกทราบว่าต้องแก้ไขอะไรครับ',
          confirmButtonColor: '#e74c3c',
          customClass: { container: 'kanit-font' }
      });
      return; 
  }

  let topupAmount = 0;
  let confirmTitle = action === 'approve' ? 'ยืนยันการกระทบยอด?' : 'ยืนยันการตีกลับ?';
  let confirmText = action === 'approve' ? `ยอดใช้จ่ายจริงคือ ${actualAmount.toLocaleString()} บาท ใช่หรือไม่?` : 'ยืนยันการตีกลับให้ผู้เบิกแก้ไขบิล ใช่หรือไม่?';
  let btnColor = action === 'approve' ? '#27ae60' : '#e74c3c';
  let btnText = action === 'approve' ? 'ใช่, กระทบยอดเลย!' : 'ใช่, ตีกลับเลย!';

  // ถ้าเป็นการอนุมัติ และ จ่ายจริง > ขอเบิก
  if (action === 'approve' && actualAmount > requestedTotal) {
      topupAmount = actualAmount - requestedTotal; 
      confirmTitle = '⚠️ ยอดเบิกเกินกว่าที่ขอไว้!';
      confirmText = `ยอดจ่ายจริง (${actualAmount.toLocaleString()} ฿) สูงกว่าที่ขอเบิกไว้ (${requestedTotal.toLocaleString()} ฿) \n\nต้องการให้ระบบดึง "งบอำนวยการกลาง" มาสมทบส่วนต่าง ${topupAmount.toLocaleString()} บาท อัตโนมัติหรือไม่?`;
      btnColor = '#f39c12';
      btnText = 'ใช่, สมทบงบและกระทบยอด!';
  }

  Swal.fire({
      title: confirmTitle,
      text: confirmText,
      icon: topupAmount > 0 ? 'warning' : 'question',
      showCancelButton: true,
      confirmButtonColor: btnColor,
      cancelButtonColor: '#bdc3c7',
      confirmButtonText: btnText,
      cancelButtonText: 'ยกเลิก',
      customClass: { container: 'kanit-font' }
  }).then((result) => {
      if (result.isConfirmed) {
          document.getElementById('reconActionModal').style.display = 'none';
          const tbody = document.getElementById('recon-tbody');
          if (tbody) {
              tbody.innerHTML = `<tr><td colspan="5" style="text-align: center; padding: 40px; color:#2980b9;"><i class="fas fa-spinner fa-spin fa-2x"></i><br>กำลังบันทึกข้อมูลและปรับปรุงงบประมาณ...</td></tr>`;
          }

          google.script.run
            .withSuccessHandler(function(res) { 
                Swal.fire({ icon: 'success', title: 'สำเร็จ', text: res.message, customClass: { container: 'kanit-font' } });
                loadReconciliationDashboard(); 
            })
            .withFailureHandler(function(err) { 
                Swal.fire({ icon: 'error', title: 'ผิดพลาด', text: err.message, customClass: { container: 'kanit-font' } });
                loadReconciliationDashboard(); 
            })
            .processReconciliationDecision(reqId, action, actualAmount, comment, topupAmount); 
      }
  });
}

// =========================================================================
// 🌟 ส่วนของบัญชี: บันทึกบิล (ลงตะกร้า)
// =========================================================================
function openFinanceInputModal() {
  document.getElementById('finance-expense-tbody').innerHTML = '';
  addFinanceRow();
  document.getElementById('financeInputModal').style.display = 'flex';
}


function addFinanceRow() {
  const tbody = document.getElementById('finance-expense-tbody');
  const tr = document.createElement('tr');
  tr.style.borderBottom = "1px dashed #e0e6ed";
  const today = new Date().toISOString().split('T')[0];

  tr.innerHTML = `
      <td style="padding:10px 5px;"><input type="date" class="f-date" value="${today}" style="width:100%; padding:8px; border:1px solid #ccc; border-radius:4px; font-family:'Kanit'; font-size:0.9rem; box-sizing: border-box;"></td>
      
      <td style="padding:10px 5px;">
        <!-- 🌟 เรียกใช้ Autocomplete จาก list="preset-expenses" -->
        <input type="text" class="f-desc" list="preset-expenses" placeholder="เลือกหรือพิมพ์ชื่อรายการ..." style="width:100%; padding:8px; border:1px solid #ccc; border-radius:4px; font-family:'Kanit'; font-size:0.95rem; box-sizing: border-box;">
      </td>
      
      <td style="padding:10px 5px;">
        <!-- 🌟 Dropdown เลือกแหล่งงบประมาณ -->
        <select class="f-source" style="width:100%; padding:8px; border:1px solid #ccc; border-radius:4px; font-family:'Kanit'; font-size:0.9rem; box-sizing: border-box;">
            <option value="">-- เลือกแหล่งงบ --</option>
            <option value="เงินอุดหนุนรายหัว">เงินอุดหนุนรายหัว</option>
            <option value="เงินรายได้สถานศึกษา">เงินรายได้สถานศึกษา</option>
            <option value="เงินอุดหนุนปัจจัยพื้นฐาน">เงินอุดหนุนปัจจัยพื้นฐาน</option>
            <option value="เงินอุดหนุนเรียนฟรี 15 ปี">เงินอุดหนุนเรียนฟรี 15 ปี</option>
            <option value="เงินค่ากิจกรรมพัฒนาผู้เรียน">เงินค่ากิจกรรมพัฒนาผู้เรียน</option>
        </select>
      </td>
      
      <td style="padding:10px 5px;"><input type="number" class="f-amt" min="0" value="0" style="width:100%; padding:8px; border:1px solid #ccc; border-radius:4px; font-family:'Kanit'; text-align:right; font-size:1rem; font-weight:bold; color:#e67e22; box-sizing: border-box;"></td>
      
      <td style="padding:10px 5px; text-align:center;"><button type="button" onclick="this.closest('tr').remove()" style="background:#e74c3c; color:white; border:none; padding:6px 12px; border-radius:4px; cursor:pointer;" title="ลบรายการนี้"><i class="fas fa-trash"></i></button></td>
  `;
  tbody.appendChild(tr);
}


// =========================================================================
// 🌟 ส่งข้อมูลรายจ่ายตรงไปบันทึกหลังบ้าน
// =========================================================================
function submitFinanceExpenses() {
  const rows = document.querySelectorAll('#finance-expense-tbody tr');
  let expenses = [];
  
  for (let r of rows) {
     let date = r.querySelector('.f-date').value;
     let desc = r.querySelector('.f-desc').value.trim();
     let source = r.querySelector('.f-source').value;
     let amt = Number(r.querySelector('.f-amt').value);
     
     if (desc && amt > 0 && source) {
         expenses.push({ date: date, desc: desc, source: source, amount: amt });
     } else if (desc || amt > 0 || source) {
         Swal.fire('ข้อมูลไม่ครบ', 'กรุณาระบุคำอธิบาย เลือกแหล่งงบ และใส่ยอดเงินให้ครบถ้วนครับ', 'warning');
         return;
     }
  }
  
  if (expenses.length === 0) { 
      Swal.fire('แจ้งเตือน', 'กรุณาระบุรายการอย่างน้อย 1 รายการ', 'warning'); 
      return; 
  }

  Swal.fire({ title: 'กำลังบันทึก...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
  
  google.script.run
    .withSuccessHandler(res => {
        if(res.success) {
            Swal.fire('สำเร็จ', res.message, 'success');
            document.getElementById('expenseModal').style.display = 'none';
        } else {
            Swal.fire('ผิดพลาด', res.message, 'error'); 
        }
    })
    .withFailureHandler(err => Swal.fire('ผิดพลาด', err.message, 'error'))
    .savePendingExpenses(expenses); // ส่ง Object ที่มี source ไปให้หลังบ้าน
}

// =========================================================================
// 🌟 ส่วนของแผนงาน: ตัดยอดบิล
// =========================================================================
let planPendingBills = [];

let planProjectOptions = '';


function openPlanAssignModal() {
  document.getElementById('planAssignModal').style.display = 'flex';
  const tbody = document.getElementById('plan-assign-tbody');
  tbody.innerHTML = '<tr><td colspan="4" style="text-align:center; padding:20px;">กำลังโหลดข้อมูล...</td></tr>';
  
  // 1. โหลดโครงการที่อนุมัติแล้วมาเตรียมไว้ทำ Dropdown
  google.script.run.withSuccessHandler(projects => {
      planProjectOptions = '<option value="">-- รอแผนงานเลือกโครงการ --</option>';
      projects.forEach(p => { planProjectOptions += `<option value="${p.id}">[${p.id}] ${p.name}</option>`; });
      
      // 2. โหลดบิลที่ค้างอยู่ในตะกร้า
      google.script.run.withSuccessHandler(bills => {
          planPendingBills = bills;
          renderPlanAssignTable();
      }).getPendingExpenses();

  }).getActiveApprovedProjects();
}



function submitPlanAssignments() {
  const rows = document.querySelectorAll('#plan-assign-tbody tr[data-expid]');
  let assignList = [];

  rows.forEach(tr => {
      const pId = tr.querySelector('.p-project').value;
      if (pId !== "") { // เอาเฉพาะรายการที่แผนงาน "เลือกโครงการแล้ว"
          assignList.push({
              expenseId: tr.getAttribute('data-expid'),
              date: tr.getAttribute('data-date'),
              desc: tr.getAttribute('data-desc'),
              amount: tr.getAttribute('data-amt'),
              projectId: pId
          });
      }
  });

  if (assignList.length === 0) {
      alert("คุณยังไม่ได้เลือกโครงการให้บิลใดเลยครับ"); return;
  }

  if(!confirm(`ยืนยันการตัดงบประมาณจำนวน ${assignList.length} รายการ เข้าโครงการที่เลือกใช่หรือไม่?`)) return;

  const btn = document.getElementById('btn-save-plan');
  btn.innerHTML = 'กำลังบันทึก...'; btn.disabled = true;

  google.script.run
      .withSuccessHandler(res => {
          alert(res.message);
          btn.innerHTML = '<i class="fas fa-check-circle"></i> ยืนยันการตัดงบ'; btn.disabled = false;
          openPlanAssignModal(); // โหลดข้อมูลที่เหลือใหม่
      })
      .withFailureHandler(err => {
          alert("Error: " + err.message);
          btn.innerHTML = '<i class="fas fa-check-circle"></i> ยืนยันการตัดงบ'; btn.disabled = false;
      })
      .assignProjectToExpenses(assignList);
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
  if (tbHistory) tbHistory.innerHTML = '<tr><td colspan="4" style="text-align:center; padding:20px;"><i class="fas fa-spinner fa-spin"></i> กำลังดึงข้อมูล...</td></tr>';
  if (tbAssign)  tbAssign.innerHTML  = '<tr><td colspan="4" style="text-align:center; padding:20px;"><i class="fas fa-spinner fa-spin"></i> กำลังดึงข้อมูล...</td></tr>';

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
  renderReconHistoryTable(historyRecon);
  renderPlanAssignTable(expensesList);
}


// =========================================================================
// 🌟 วาดตารางรอกระทบยอด (ปรับชื่อโครงการให้เด่น)
// =========================================================================
function renderReconPendingTable(data) {
  const tbody = document.getElementById('tbody-recon-pending');
  if(data.length === 0) { tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; padding:20px; color:#95a5a6;">ไม่มีรายการรอตรวจสอบ หรือรายการค้างส่งบิล</td></tr>'; return; }

  let html = '';
  data.forEach(r => {
    let cleanRequestedTotal = Number(String(r.total || "0").replace(/,/g, '')) || 0;
    let defaultActual = 0;
    let billsHtml = '';

    if (r.bills && r.bills.length > 0) {
       r.bills.forEach((b, idx) => {
           defaultActual += (Number(b.amount) || 0);
           billsHtml += `<a href="${b.url}" target="_blank" title="ใบที่ ${idx + 1}" style="display:inline-block; background:#3498db; color:white; border-radius:4px; padding:4px 8px; margin:2px; text-decoration:none; font-size:0.8rem; box-shadow:0 1px 3px rgba(0,0,0,0.1);"><i class="fas fa-file-invoice"></i> ใบที่ ${idx+1}</a>`;
       });
    } else {
       billsHtml = `<span style="color:#e74c3c; font-size:0.8rem;"><i class="fas fa-times-circle"></i> ไม่มีบิล</span>`;
    }

    let prefillActual = defaultActual > 0 ? defaultActual : cleanRequestedTotal;
    let actionHtml = '';
    let actualInputHtml = '';
    let sourceBadge = `<span style="background:#8e44ad; color:white; padding:4px 8px; border-radius:12px; font-size:0.8rem; white-space:nowrap;">${r.fundingSource}</span>`;

    // 🌟 แปลงรูปแบบวันที่ให้ดูง่ายขึ้น
    let displayDate = "-";
    if (r.timestamp) {
       let dt = new Date(r.timestamp);
       displayDate = !isNaN(dt.getTime()) ? dt.toLocaleDateString('th-TH', { year: '2-digit', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : r.timestamp;
    }

    if (r.reconStatus === 'รอกระทบยอด') {
       actualInputHtml = `<input type="number" id="actual-amt-${r.reqId}" value="${prefillActual}" style="width:90px; padding:6px; text-align:right; border:2px solid #27ae60; border-radius:6px; font-family:'Kanit'; font-weight:bold; color:#2c3e50; font-size:1rem; outline:none; box-shadow:inset 0 1px 3px rgba(0,0,0,0.1);">`;
       actionHtml = `
         <div style="display:flex; gap:5px; justify-content:center;">
           <button onclick="inlineReconAction('${r.reqId}', ${cleanRequestedTotal}, 'approve')" style="background:#27ae60; color:white; border:none; padding:6px 10px; border-radius:4px; cursor:pointer; font-size:0.9rem;" title="กระทบยอดปกติ: บิลถูกต้อง ตัดยอดเงินตามจริง (คืนเงินทอน/สมทบงบ)"><i class="fas fa-check"></i></button>
           <button onclick="inlineReconAction('${r.reqId}', ${cleanRequestedTotal}, 'change_source')" style="background:#f39c12; color:white; border:none; padding:6px 10px; border-radius:4px; cursor:pointer; font-size:0.9rem;" title="เปลี่ยนแหล่งเงิน: คืนเงินแหล่งเดิม แล้วดึงงบกลางมาจ่ายชดเชยแทน"><i class="fas fa-sync-alt"></i></button>
           <button onclick="inlineReconAction('${r.reqId}', ${cleanRequestedTotal}, 'cancel_or_reject')" style="background:#e74c3c; color:white; border:none; padding:6px 10px; border-radius:4px; cursor:pointer; font-size:0.9rem;" title="พบปัญหา: ตีกลับให้ส่งบิลใหม่ หรือ ยกเลิกบิลทิ้งเพื่อคืนเงิน"><i class="fas fa-times"></i></button>
         </div>
       `;
    } else {
       actualInputHtml = `<span style="color:#bdc3c7;">-</span>`;
       actionHtml = `<span style="color:#e74c3c; font-size:0.85rem; font-weight:bold; background:#fadbd8; padding:4px 8px; border-radius:4px;">ผู้เบิกยังไม่ส่งบิล</span>`;
    }

    html += `
      <tr style="border-bottom:1px solid #eee; background:#fff;">
        <td style="padding:12px;">
           <b style="color:#2c3e50; font-size:1.1rem; line-height:1.3; display:block; margin-bottom:4px;">${r.projectName}</b>
           <span style="font-size:0.8rem; color:#7f8c8d; background:#f4f6f8; padding:2px 6px; border-radius:4px;">รหัส: ${r.reqId}</span>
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
  let topupAmount = 0;
  let confirmTitle = 'ยืนยันการกระทบยอด?';
  let confirmText = `ยอดใช้จ่ายจริงคือ <b>${actualAmount.toLocaleString()}</b> บาท ใช่หรือไม่?`;
  let btnColor = '#27ae60';
  let btnText = 'ใช่, กระทบยอดเลย';

  if (actualAmount > requestedTotal) {
      topupAmount = actualAmount - requestedTotal;
      confirmTitle = '⚠️ ยอดใช้จริงสูงกว่าที่ขอเบิก!';
      confirmText = `ยอดจ่ายจริงแพงกว่าที่ขอเบิกไว้ <br><br>ระบบจะดึง <b>"งบอำนวยการกลาง" มาสมทบส่วนต่าง ${topupAmount.toLocaleString()} บาท</b> ให้โครงการอัตโนมัติ`;
      btnColor = '#f39c12';
      btnText = 'ใช่, สมทบและกระทบยอด';
  } else if (actualAmount < requestedTotal) {
      let refundAmount = requestedTotal - actualAmount;
      confirmText += `<br><br><span style="color:#27ae60;"><i class="fas fa-coins"></i> ระบบจะคืนเงินทอน <b>${refundAmount.toLocaleString()} บาท</b> กลับเข้าโครงการอัตโนมัติ</span>`;
  }

  Swal.fire({
      title: confirmTitle,
      html: confirmText,
      icon: topupAmount > 0 ? 'warning' : 'question',
      showCancelButton: true,
      confirmButtonColor: btnColor,
      cancelButtonColor: '#bdc3c7',
      confirmButtonText: btnText,
      cancelButtonText: 'ยกเลิก',
      customClass: { container: 'kanit-font' }
  }).then((result) => {
      if (result.isConfirmed) executeReconBackend(reqId, 'approve', actualAmount, "กระทบยอดปกติสำเร็จ", topupAmount, "");
  });
}


function executeReconBackend(reqId, action, actualAmount, comment, topupAmount, newSource) {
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
      .processReconciliationDecision(reqId, action, actualAmount, comment, topupAmount, newSource);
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

function renderReconHistoryTable(data) {
  const tbody = document.getElementById('tbody-recon-history');
  if(data.length === 0) { tbody.innerHTML = '<tr><td colspan="4" style="text-align:center; padding:20px; color:#95a5a6;">ไม่มีประวัติการทำรายการ</td></tr>'; return; }
  
  let html = '';
  data.forEach(r => {
    let badge = r.reconStatus.includes('กระทบยอดแล้ว') ? '<span style="color:#27ae60;"><i class="fas fa-check-circle"></i> กระทบยอดแล้ว</span>' : `<span style="color:#e74c3c;"><i class="fas fa-times-circle"></i> ${r.reconStatus}</span>`;
    html += `
      <tr style="border-bottom:1px solid #eee;">
        <td style="padding:10px;"><b>${r.reqId}</b><br><span style="font-size:0.8rem; color:#7f8c8d;">${r.projectId}</span></td>
        <td style="padding:10px;">${r.requesterName || r.requester || '-'}</td>
        <td style="padding:10px; text-align:right;">${r.total}</td>
        <td style="padding:10px; text-align:center;">${badge}</td>
      </tr>`;
  });
  tbody.innerHTML = html;
}


function renderPlanAssignTable(data) {
  const tbody = document.getElementById('tbody-plan-assign');
  if(data.length === 0) { tbody.innerHTML = '<tr><td colspan="4" style="text-align:center; padding:20px; color:#95a5a6;">ไม่มีบิลรายจ่ายที่ค้างกำหนดโครงการ</td></tr>'; return; }
  
  let pOptions = '<option value="">-- เลือกโครงการเพื่อตัดยอด --</option>';
  globalAssignProjects.forEach(p => { pOptions += `<option value="${p.id}">[${p.id}] ${p.name}</option>`; });

  let html = '';
  data.forEach(ex => {
    html += `
      <tr style="border-bottom:1px solid #eee;">
        <td style="padding:10px;"><b style="color:#e67e22;">${ex.id}</b><br><span style="font-size:0.8rem; color:#7f8c8d;">${ex.date}</span></td>
        <td style="padding:10px;">${ex.desc}</td>
        <td style="padding:10px; text-align:right; font-weight:bold;">${ex.amount.toLocaleString()}</td>
        <td style="padding:10px;">
          <select class="plan-assign-select" data-expid="${ex.id}" data-date="${ex.date}" data-desc="${ex.desc}" data-amount="${ex.amount}" style="width:100%; padding:6px; border:1px solid #ccc; border-radius:4px; font-family:'Kanit';">
            ${pOptions}
          </select>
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
        amount: Number(sel.getAttribute('data-amount'))
      });
    }
  });

  if(assignments.length === 0) { alert("กรุณาเลือกโครงการที่ต้องการผูกอย่างน้อย 1 รายการครับ"); return; }

  const btn = document.getElementById('btn-save-assign');
  btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> กำลังบันทึก...'; btn.disabled = true;

  google.script.run
    .withSuccessHandler(res => {
      alert(res.message);
      btn.innerHTML = '<i class="fas fa-save"></i> ยืนยันผูกโครงการตัดยอด'; btn.disabled = false;
      loadReconInbox(true); // รีโหลดตะกร้า
    })
    .withFailureHandler(err => {
      alert("ผิดพลาด: " + err.message);
      btn.innerHTML = '<i class="fas fa-save"></i> ยืนยันผูกโครงการตัดยอด'; btn.disabled = false;
    })
    .assignProjectToExpenses(assignments);
}

// ==========================================
// 🌟 ระบบภาพรวมความก้าวหน้าการเบิกจ่าย (Admin Financial Progress)
// ==========================================
let globalFinancialProgressData = [];


// 1. โหลดข้อมูลจากหลังบ้าน
function loadFinancialProgressData() {
  const tbody = document.getElementById('fp-tbody');
  if(!tbody) return;
  tbody.innerHTML = '<tr><td colspan="7" style="text-align: center; padding: 40px;"><i class="fas fa-spinner fa-spin fa-2x" style="color: #3498db;"></i><br>กำลังคำนวณข้อมูลการเงิน...</td></tr>';

  google.script.run
    .withSuccessHandler(function(data) {
       globalFinancialProgressData = data;
       renderFinancialProgressTable();
    })
    .withFailureHandler(function(err) {
       tbody.innerHTML = `<tr><td colspan="7" style="text-align: center; color: red; padding: 20px;">เกิดข้อผิดพลาด: ${err.message}</td></tr>`;
    })
    .getFinancialProgressSummary();
}


// 2. วาดตารางและคำนวณ Progress Bar
function renderFinancialProgressTable() {
  const tbody = document.getElementById('fp-tbody');
  const searchText = document.getElementById('fp-search-input').value.toLowerCase();
  const statusFilter = document.getElementById('fp-status-filter').value;
  
  let sumBudget = 0, sumSpent = 0, sumPending = 0, sumRemaining = 0;
  let html = '';

  let filteredData = globalFinancialProgressData.filter(p => {
      let matchSearch = p.id.toLowerCase().includes(searchText) || p.name.toLowerCase().includes(searchText) || p.owner.toLowerCase().includes(searchText);
      let matchStatus = true;
      let totalUsed = p.spent + p.pending;
      
      if(statusFilter === 'active') matchStatus = totalUsed > 0 && p.remaining > 0;
      else if(statusFilter === 'zero') matchStatus = totalUsed === 0;
      else if(statusFilter === 'full') matchStatus = p.remaining <= 0;

      return matchSearch && matchStatus;
  });

  if(filteredData.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" style="text-align: center; padding: 30px; color: #7f8c8d;">ไม่พบข้อมูลโครงการที่ตรงกับเงื่อนไข</td></tr>';
      document.getElementById('fp-sum-budget').innerText = "0";
      document.getElementById('fp-sum-spent').innerText = "0";
      document.getElementById('fp-sum-pending').innerText = "0";
      document.getElementById('fp-sum-remaining').innerText = "0";
      return;
  }

  filteredData.forEach(p => {
      sumBudget += p.budget;
      sumSpent += p.spent;
      sumPending += p.pending;
      sumRemaining += p.remaining;

      let percentUsed = p.budget > 0 ? ((p.spent + p.pending) / p.budget) * 100 : 0;
      if (percentUsed > 100) percentUsed = 100;
      
      let barColor = '#27ae60'; // ปกติสีเขียว
      if(percentUsed > 80) barColor = '#f39c12'; // เกิน 80% สีส้ม
      if(percentUsed >= 95) barColor = '#e74c3c'; // เกิน 95% หรือหมดแล้ว สีแดง

      html += `
        <tr style="border-bottom: 1px solid #ecf0f1; transition: 0.2s;" onmouseover="this.style.background='#fdfefe'" onmouseout="this.style.background='transparent'">
          <td style="padding: 12px; vertical-align: middle;">
             <strong style="color: #2980b9;">[${p.id}]</strong><br>
             <span style="color: #2c3e50; font-weight: 500;">${p.name}</span>
          </td>
          <td style="padding: 12px; color: #555; vertical-align: middle;"><i class="fas fa-user-circle"></i> ${p.owner}</td>
          <td style="padding: 12px; text-align: right; color: #34495e; font-weight: bold; vertical-align: middle;">${p.budget.toLocaleString()}</td>
          <td style="padding: 12px; text-align: right; color: #27ae60; vertical-align: middle;">${p.spent.toLocaleString()}</td>
          <td style="padding: 12px; text-align: right; color: #f39c12; vertical-align: middle;">${p.pending.toLocaleString()}</td>
          <td style="padding: 12px; text-align: right; color: ${p.remaining < 0 ? '#e74c3c' : '#8e44ad'}; font-weight: bold; font-size: 1.05rem; vertical-align: middle;">${p.remaining.toLocaleString()}</td>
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
  document.getElementById('fp-sum-budget').innerText = sumBudget.toLocaleString();
  document.getElementById('fp-sum-spent').innerText = sumSpent.toLocaleString();
  document.getElementById('fp-sum-pending').innerText = sumPending.toLocaleString();
  document.getElementById('fp-sum-remaining').innerText = sumRemaining.toLocaleString();
}


function filterFinancialProgress() {
  renderFinancialProgressTable();
}


// 3. ฟังก์ชัน Export เป็นไฟล์ Excel
function exportFinancialProgressExcel() {
  let tableHtml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
    <head><meta charset="utf-8"></head>
    <body>
      <table border="1">
        <tr><td colspan="7" style="font-size: 18px; font-weight: bold; text-align: center;">สรุปความก้าวหน้าการเบิกจ่ายโครงการ</td></tr>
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
    tableHtml += `
        <tr>
          <td align="center">${p.id}</td>
          <td>${p.name}</td>
          <td>${p.owner}</td>
          <td align="right">${p.budget}</td>
          <td align="right">${p.spent}</td>
          <td align="right">${p.pending}</td>
          <td align="right">${p.remaining}</td>
        </tr>`;
  });

  tableHtml += `</table></body></html>`;

  const blob = new Blob([tableHtml], { type: 'application/vnd.ms-excel' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `สรุปการเบิกจ่ายโครงการ.xls`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}


// 🌟 ตัวดักจับ Observer เมื่อเปิดหน้าให้โหลดข้อมูล
var observerFinancial = new MutationObserver((mutations) => {
  mutations.forEach((m) => { if (m.target.style.display === 'block') { loadFinancialProgressData(); } });
});

var pageFinancialNode = document.getElementById('page-financial-progress');

if (pageFinancialNode) observerFinancial.observe(pageFinancialNode, { attributes: true, attributeFilter: ['style'] });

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
  // ล้างข้อมูลตารางเดิมออกให้หมด
  if (tbody) tbody.innerHTML = '';
  
  // เพิ่มบรรทัดว่างให้ 1 บรรทัดเสมอเมื่อเปิดหน้าต่างขึ้นมา
  addFinanceRow();
  
  // แสดงหน้าต่าง Modal
  document.getElementById('expenseModal').style.display = 'flex';
}



function submitPendingExpense() {
  const date = document.getElementById('exp-date').value;
  const desc = document.getElementById('exp-desc').value;
  const amount = document.getElementById('exp-amount').value;

  if (!date || !desc || !amount) {
    alert("กรุณากรอกข้อมูลให้ครบถ้วนครับ");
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
      alert(res.message);
      document.getElementById('expenseModal').style.display = 'none';
      btn.innerHTML = '<i class="fas fa-save"></i> บันทึกข้อมูลส่งแผนงาน'; 
      btn.disabled = false;
      loadReconInbox(true); // โหลดตะกร้าใหม่ เพื่อให้แท็บ "แผนงาน" อัปเดตตัวเลข
      updateNavBadges(); // อัปเดตตัวเลขกระดิ่งแจ้งเตือน
    })
    .withFailureHandler(err => {
      alert("เกิดข้อผิดพลาด: " + err.message);
      btn.innerHTML = '<i class="fas fa-save"></i> บันทึกข้อมูลส่งแผนงาน'; 
      btn.disabled = false;
    })
    .savePendingExpenses(expenseList);
}





// ==========================================
// 🌟 สคริปต์ควบคุม Modal กระทบยอด (บัญชี)
// ==========================================

function closeReconModal() {
  document.getElementById('reconModal').style.display = 'none';
}




function submitReconDecision(action) {
  const reqId = document.getElementById('recon-req-id').value;
  const actualAmt = document.getElementById('recon-actual-amount').value;
  const comment = document.getElementById('recon-comment').value;
  
  if (action === 'approve' && (!actualAmt || Number(actualAmt) < 0)) {
    alert("กรุณาระบุยอดเงินที่อนุมัติเบิกจ่ายจริงให้ถูกต้องครับ");
    return;
  }
  
  const btnApprove = document.getElementById('btn-recon-approve');
  const btnReject = document.getElementById('btn-recon-reject');
  btnApprove.disabled = true; btnReject.disabled = true;
  
  let btnLoading = action === 'approve' ? btnApprove : btnReject;
  let originalHtml = btnLoading.innerHTML;
  btnLoading.innerHTML = '<i class="fas fa-spinner fa-spin"></i> รอสักครู่...';
  
  google.script.run
    .withSuccessHandler(function(res) {
      alert(res.message);
      closeReconModal();
      loadReconInbox(true);  // โหลดข้อมูลตารางใหม่
      updateNavBadges(); // อัปเดตตัวเลขแจ้งเตือนใหม่
      
      btnApprove.disabled = false; btnReject.disabled = false;
      btnLoading.innerHTML = originalHtml;
    })
    .withFailureHandler(function(err) {
      alert("ผิดพลาด: " + err.message);
      btnApprove.disabled = false; btnReject.disabled = false;
      btnLoading.innerHTML = originalHtml;
    })
    .processReconciliationDecision(reqId, action, Number(actualAmt), comment);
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
