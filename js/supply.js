// ==========================================================================
// 📦 Module: js/supply.js
// 📝 ระบบงานพัสดุ (ตะกร้าพัสดุ, ออกเอกสารจัดซื้อ/จัดจ้าง Word & Excel)
// ==========================================================================


// ==========================================
// 🌟 2. เชื่อมโหลดตะกร้าพัสดุเข้ากับระบบแคชใหม่ (0 วินาที)
// ==========================================
function loadSupplyDocsDashboard(forceRefresh = false) {
  if (typeof window.loadSupplyDocsInbox === 'function') {
    window.loadSupplyDocsInbox(!!forceRefresh);
  }
}

function renderSupplyDocsDashboard(dataList) {
  const tbodyPending = document.getElementById('supply-docs-pending-tbody');
  const tbodyCompleted = document.getElementById('supply-docs-completed-tbody');
  if (!tbodyPending || !tbodyCompleted) return;

  globalSupplyDocsData = dataList || [];

  // ฟังก์ชันย่อยสร้าง HTML ของแต่ละแถว (ซ่อนรายละเอียดเป็น default ทั้งหมด)
  const buildSupplyRowHtml = (item, isPending) => {
    const bills = item.bills || [];
    const allMatchedText = bills.map(b => b.matchedItems || '').join(' | ');

    let itemsListHtml = `<ul style="margin: 0; padding-left: 15px; font-size: 0.85rem; color: #2c3e50; line-height: 1.8;">`;
    if (item.items && item.items.length > 0) {
      item.items.forEach(it => {
        if (it.name === '#SYS_VAT#' || it.name === '#SYS_SHIPPING#') return;
        let srcTag = it.fundingSource
          ? ` <span style="background:#eaf2f8; color:#2980b9; padding:1px 6px; border-radius:4px; font-size:0.75rem; font-weight:bold;">${it.fundingSource}</span>`
          : '';
        let hasBillTag = (allMatchedText && allMatchedText.includes(it.name))
          ? ` <span style="background:#e9f7ef; color:#27ae60; border:1px solid #a9dfbf; padding:1px 6px; border-radius:4px; font-size:0.72rem; font-weight:bold;"><i class="fas fa-check-circle"></i> มีบิลแล้ว</span>`
          : '';
        itemsListHtml += `<li><b>${it.name}</b> <span style="color:#7f8c8d;">(${it.qty} ${it.unit} x ${Number(it.price).toLocaleString()} บ.)</span>${srcTag}${hasBillTag}</li>`;
      });
    } else {
      itemsListHtml += `<li style="color:#e74c3c;">ไม่มีข้อมูลรายการ</li>`;
    }
    itemsListHtml += '</ul>';

    let attachedBillsHtml = '';
    if (bills.length > 0) {
      let billBtns = bills.map((b, idx) => `
        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:6px; padding:6px 8px; background:#f8f9fa; border:1px solid #d5f5e3; border-radius:5px;">
          <a href="${b.url}" target="_blank" style="background:#27ae60; color:white; padding:3px 10px; border-radius:4px; text-decoration:none; font-size:0.78rem; font-weight:bold; white-space:nowrap;">
            <i class="fas fa-receipt"></i> ดูบิล ${idx + 1} (${Number(b.amount).toLocaleString()} ฿)
          </a>
          <span style="font-size:0.8rem; color:#2c3e50;"><b>จับคู่รายการ:</b> ${b.matchedItems || '-'}</span>
        </div>`).join('');

      attachedBillsHtml = `
        <div style="margin-top:10px; padding-top:8px; border-top:1px dashed #a9dfbf;">
          <div style="font-size:0.82rem; font-weight:bold; color:#27ae60; margin-bottom:6px;">
            <i class="fas fa-file-invoice-dollar"></i> บิลที่ครูแนบเข้ามาในระบบ (${bills.length} ใบ):
          </div>
          ${billBtns}
        </div>`;
    } else {
      attachedBillsHtml = `
        <div style="margin-top:8px; padding-top:6px; border-top:1px dashed #eee; font-size:0.78rem; color:#95a5a6;">
          <i class="far fa-clock"></i> ครูยังไม่ได้แนบบิลเข้ามาในระบบ
        </div>`;
    }

    let billCountBadge = bills.length > 0
      ? `<div style="margin-top:4px;"><span style="background:#27ae60; color:white; padding:2px 6px; border-radius:10px; font-size:0.7rem; font-weight:bold;"><i class="fas fa-receipt"></i> มีบิล ${bills.length} ใบ</span></div>`
      : '';

    let statuses = ['รอจัดทำเอกสาร', 'จัดทำเอกสารแล้ว', 'ยกเลิกรายการ'];
    let statusOptions = statuses.map(s => `<option value="${s}" ${(item.docStatus === s) ? 'selected' : ''}>${s}</option>`).join('');
    let bgDrop = item.docStatus === 'จัดทำเอกสารแล้ว' ? '#e9f7ef' : (item.docStatus === 'ยกเลิกรายการ' ? '#fdedec' : '#fff');
    let selectHtml = `<select onchange="toggleSupplyDocStatus('${item.reqId}', this.value)" style="padding:6px; border-radius:4px; font-family:'Kanit'; border:1px solid #bdc3c7; width:100%; font-size:0.85rem; background:${bgDrop}; cursor:pointer;">${statusOptions}</select>`;

    let actionButtons = `
      <div style="display:flex; flex-direction:column; gap:4px; width:100%;">
        <div style="display:flex; gap:4px;">
          <button onclick="exportExcelSupply('${item.reqId}')" style="flex:1; background:#27ae60; color:white; border:none; padding:6px; border-radius:4px; cursor:pointer; font-family:'Kanit'; font-weight:bold; font-size:0.75rem;"><i class="fas fa-file-excel"></i> Excel</button>
          <button onclick="printDisbursementDocument('${item.reqId}')" style="flex:1; background:#e74c3c; color:white; border:none; padding:6px; border-radius:4px; cursor:pointer; font-family:'Kanit'; font-weight:bold; font-size:0.75rem;"><i class="fas fa-print"></i> ผง.2</button>
        </div>
        <div style="display:flex; gap:4px;">
          <button onclick="openSupplyDocModal('${item.reqId}', 'จัดซื้อ')" style="flex:1; background:#2980b9; color:white; border:none; padding:6px; border-radius:4px; cursor:pointer; font-family:'Kanit'; font-weight:bold; font-size:0.75rem;"><i class="fas fa-file-word"></i> จัดซื้อ</button>
          <button onclick="openSupplyDocModal('${item.reqId}', 'จัดจ้าง')" style="flex:1; background:#8e44ad; color:white; border:none; padding:6px; border-radius:4px; cursor:pointer; font-family:'Kanit'; font-weight:bold; font-size:0.75rem;"><i class="fas fa-file-word"></i> จัดจ้าง</button>
        </div>
      </div>`;

    let actionBadge = item.actionType || "จัดซื้อ/จัดจ้าง";
    let catBadge = item.itemCategory || "วัสดุ/ครุภัณฑ์";
    let sectionText = item.projectSection || "-";
    let objectiveText = item.objective || "การดำเนินงานของโครงการ";
    let fundingText = (item.fundingSource && item.fundingSource !== '-') ? item.fundingSource : "งบประมาณที่ได้รับจัดสรร";

    let displayStyle = 'none';
    let iconClass = 'fa-chevron-down';

    return `
      <tr style="border-top: 2px solid #ecf0f1; background:${isPending ? '#fff' : '#f9fbfc'}; transition: 0.2s;">
        <td style="padding: 12px; cursor: pointer; width:10%;" onclick="toggleSupplyCard('${item.reqId}')">
          <div style="color:#7f8c8d; font-size:0.8rem;"><i class="far fa-clock"></i> ${item.timestamp.split(' ')[0]}</div>
          <div style="font-weight:bold; color:#8e44ad; font-size:0.85rem;">[${item.reqId}]</div>
          ${billCountBadge}
        </td>
        <td style="padding: 12px; cursor: pointer; width:52%; border-right: 1px dashed #eee;" colspan="2" onclick="toggleSupplyCard('${item.reqId}')">
          <div style="display:flex; justify-content: space-between; align-items: center;">
            <div>
              <div style="font-weight:bold; color:#2c3e50; font-size:1.05rem; margin-bottom:4px;">
                ${item.projectName} <span style="font-size:0.8rem; background:#f1c40f; color:#333; padding:2px 6px; border-radius:4px; margin-left:5px;">${actionBadge} ${catBadge}</span>
              </div>
              <div style="font-size:0.85rem; color:#e67e22;"><i class="fas fa-building"></i> ${sectionText} <span style="color:#bdc3c7;">|</span> <i class="fas fa-user"></i> ${item.requesterName}</div>
            </div>
            <i id="supply-icon-${item.reqId}" class="fas ${iconClass} fa-lg" style="color:#bdc3c7; transition:0.3s;"></i>
          </div>
        </td>
        <td style="padding: 12px; text-align:right; font-weight:bold; color:#c0392b; width:10%;">${Number(item.total).toLocaleString('en-US')} ฿</td>
        <td style="padding: 12px; text-align:center; width:12%;">${selectHtml}</td>
        <td style="padding: 12px; text-align:center; width:16%;">${actionButtons}</td>
      </tr>
      <tr id="supply-detail-${item.reqId}" style="display: ${displayStyle}; background: #fdfefe;">
        <td colspan="6" style="padding: 15px 20px; border-bottom: 2px solid #ecf0f1;">
          <div style="display:flex; gap: 20px; flex-wrap: wrap;">
            <div style="flex:1; min-width: 250px; background:#eaf2f8; padding:10px; border-radius:6px; border-left:4px solid #3498db;">
              <div style="font-size:0.8rem; color:#7f8c8d; font-weight:bold; margin-bottom:5px;">สรุปความประสงค์:</div>
              <div style="font-size:0.9rem; color:#34495e;">"ด้วย <b>${sectionText}</b> มีความประสงค์ขอดำเนินการ <b>${actionBadge} ${catBadge}</b> เพื่อ <b>${objectiveText}</b> ตามโครงการนี้ โดยใช้งบ <b>${fundingText}</b>"</div>
            </div>
            <div style="flex:2; min-width: 300px; background:#fff; padding:10px; border-radius:6px; border:1px solid #e0e6ed;">
              <div style="font-size:0.85rem; font-weight:bold; color:#2c3e50; margin-bottom:5px; border-bottom:1px dashed #eee; padding-bottom:5px;"><i class="fas fa-box"></i> รายการสิ่งของที่ขอเบิก:</div>
              ${itemsListHtml}
              ${attachedBillsHtml}
              <div style="font-size:0.8rem; color:#7f8c8d; margin-top:8px; padding-top:5px; border-top:1px dashed #eee;"><i class="fas fa-users"></i> กรรมการ: ${item.comm1 || '-'} | ${item.comm2 || '-'} | ${item.comm3 || '-'}</div>
            </div>
          </div>
        </td>
      </tr>`;
  };

  const pendingItems = globalSupplyDocsData.filter(item => item.docStatus === 'รอจัดทำเอกสาร' || !item.docStatus);
  const completedItems = globalSupplyDocsData.filter(item => item.docStatus && item.docStatus !== 'รอจัดทำเอกสาร');

  const pendingWithBills = pendingItems
    .filter(item => item.bills && item.bills.length > 0)
    .sort((a, b) => a.reqId.localeCompare(b.reqId));

  const pendingNoBills = pendingItems
    .filter(item => !item.bills || item.bills.length === 0)
    .sort((a, b) => a.reqId.localeCompare(b.reqId));

  completedItems.sort((a, b) => b.reqId.localeCompare(a.reqId));

  let pendingHtml = '';
  if (pendingWithBills.length > 0) {
    pendingHtml += `
      <tr style="background:#e9f7ef; border-top:2px solid #27ae60; border-bottom:2px solid #a9dfbf;">
        <td colspan="6" style="padding:10px 15px; font-weight:bold; color:#1e8449; font-size:0.95rem;">
          <i class="fas fa-receipt"></i> ส่วนที่ 1: รายการที่แนบบิลแล้ว (${pendingWithBills.length} รายการ) — เรียงตามลำดับมาก่อนอยู่บน
        </td>
      </tr>`;
    pendingWithBills.forEach(item => { pendingHtml += buildSupplyRowHtml(item, true); });
  }

  if (pendingNoBills.length > 0) {
    pendingHtml += `
      <tr style="background:#fef5e7; border-top:3px solid #e67e22; border-bottom:2px solid #fad7a0;">
        <td colspan="6" style="padding:10px 15px; font-weight:bold; color:#d35400; font-size:0.95rem;">
          <i class="far fa-clock"></i> ส่วนที่ 2: รายการที่ยังไม่ได้แนบบิล (${pendingNoBills.length} รายการ) — เรียงตามลำดับมาก่อนอยู่บน
        </td>
      </tr>`;
    pendingNoBills.forEach(item => { pendingHtml += buildSupplyRowHtml(item, true); });
  }

  let completedHtml = '';
  completedItems.forEach(item => { completedHtml += buildSupplyRowHtml(item, false); });

  tbodyPending.innerHTML = pendingHtml || '<tr><td colspan="6" style="text-align: center; padding: 30px; color:#95a5a6;">ไม่มีคิวงานรอจัดทำเอกสาร</td></tr>';
  tbodyCompleted.innerHTML = completedHtml || '<tr><td colspan="6" style="text-align: center; padding: 30px; color:#95a5a6;">ยังไม่มีงานที่ออกเอกสารแล้ว</td></tr>';
}

// ==========================================
// 🌟 3. ฟังก์ชันจองที่ไว้สำหรับ ออกเอกสารจัดซื้อ/จัดจ้าง
// ==========================================
function generatePurchaseDoc(reqId) {
    Swal.fire({
        icon: 'info',
        title: 'เตรียมพร้อม',
        text: `ระบบเตรียมพร้อมสำหรับสร้าง "เอกสารจัดซื้อ" รหัส ${reqId} แล้วครับ รอเชื่อมต่อเทมเพลตเท่านั้น`,
        customClass: { container: 'kanit-font' }
    });
}


function generateHireDoc(reqId) {
    Swal.fire({
        icon: 'info',
        title: 'เตรียมพร้อม',
        text: `ระบบเตรียมพร้อมสำหรับสร้าง "เอกสารจัดจ้าง" รหัส ${reqId} แล้วครับ รอเชื่อมต่อเทมเพลตเท่านั้น`,
        customClass: { container: 'kanit-font' }
    });
}


  // ==========================================
  // 🌟 ฟังก์ชันตอบสนองเมื่อเปลี่ยนสถานะใน Dropdown (โชว์การโหลดทั้ง 2 กล่อง)
  // ==========================================
  function toggleSupplyDocStatus(reqId, newStatus) {
     const tbodyPending = document.getElementById('supply-docs-pending-tbody');
     const tbodyCompleted = document.getElementById('supply-docs-completed-tbody');
     
     if (tbodyPending) tbodyPending.innerHTML = '<tr><td colspan="6" style="text-align: center; padding: 30px; color:#e67e22;"><i class="fas fa-spinner fa-spin fa-2x"></i><br>กำลังย้ายรายการ...</td></tr>';
     if (tbodyCompleted) tbodyCompleted.innerHTML = '<tr><td colspan="6" style="text-align: center; padding: 30px; color:#27ae60;"><i class="fas fa-spinner fa-spin fa-2x"></i><br>กำลังย้ายรายการ...</td></tr>';
     
     google.script.run
       .withSuccessHandler(function(res) { 
           loadSupplyDocsDashboard(true); 
       })
       .withFailureHandler(function(err) { 
           alert("ผิดพลาด: " + err.message);
           loadSupplyDocsDashboard(true); 
       })
       .updateSupplyDocStatus(reqId, newStatus);
  }


  // ==========================================
  // 🌟 ฟังก์ชันเปิด Modal ผง.2 (โหมด View Only - หน้าทะเบียนพัสดุ)
  // ==========================================
  function openSupplyDisbModal(index) {
     const item = globalSupplyDocsData[index];
     if (!item) return;

     const setVal = (id, val) => { const el = document.getElementById(id); if(el) el.value = val; };
     const setText = (id, text) => { const el = document.getElementById(id); if(el) el.innerText = text; };
     const hideEl = (id) => { const el = document.getElementById(id); if(el) el.style.display = 'none'; };
     const fmt = (num) => Number(num || 0).toLocaleString('en-US', { minimumFractionDigits: 2 });

     setVal('review-req-id', item.reqId);
     setText('review-project-name', `[${item.projectId}] ${item.projectName}`);
     setText('review-date', item.timestamp);
     setText('review-owner', item.requesterName); 
     
     const docLink = document.getElementById('review-doc-link');
     if (docLink) docLink.innerHTML = '<span style="color:#27ae60; font-weight:bold; font-size:0.85rem;"><i class="fas fa-check-circle"></i> คำขอผ่านการอนุมัติแล้ว</span>';

     // 🌟 คำนวณยอดเงิน (แม่นยำก่อนใบนี้จะถูกอนุมัติ) 🌟
     let allocated = Number(item.budgetReceived) || 0;
     let reqAmount = Number(item.total) || 0;
     let usedBefore = Number(item.totalUsedInBudget) || 0; 
     
     let remainingBefore = allocated - usedBefore;
     let balanceAfter = remainingBefore - reqAmount;

     setText('review-funding-source', item.fundingSource || 'ไม่ระบุ');
     setText('review-fin-allocated', fmt(allocated));
     setText('review-fin-used', fmt(usedBefore));
     setText('review-fin-balance-before', fmt(remainingBefore));
     setText('review-fin-request', fmt(reqAmount));
     
     const elBalanceAfter = document.getElementById('review-fin-balance-after');
     if (elBalanceAfter) {
        elBalanceAfter.innerText = fmt(balanceAfter);
        elBalanceAfter.style.color = balanceAfter < 0 ? '#c0392b' : '#27ae60';
     }

     // ===============================================
     // 🌟 อัปเกรดตารางรายการค่าใช้จ่าย (แสดง 4 บรรทัดเสมอ) 🌟
     // ===============================================
     const itemsTbody = document.getElementById('review-items-tbody');
     if (itemsTbody) {
       if (item.items && item.items.length > 0) {
         let sumTotal = 0; let vatAmt = 0; let shipAmt = 0; let realItems = [];

         // 1. คัดกรองตัวล่องหนออกมา
         item.items.forEach(it => {
           if (it.name === '#SYS_VAT#') vatAmt = Number(it.price);
           else if (it.name === '#SYS_SHIPPING#') shipAmt = Number(it.price);
           else {
               realItems.push(it);
               sumTotal += Number(it.qty) * Number(it.price);
           }
         });

         // ซัพพอร์ตบิลเก่าที่ยังไม่แยกระบบ
         if (!item.items.some(it => it.name === '#SYS_VAT#')) {
              let diff = reqAmount - sumTotal;
              if (diff > 0) vatAmt = diff;
         }

         // 2. วาดตารางสินค้า
         const rowsHtml = realItems.map((it, i) => {
           const total = Number(it.qty) * Number(it.price);
           return `
             <tr style="background: ${i % 2 === 0 ? '#ffffff' : '#f9fbfc'}; border-bottom: 1px solid #e0e6ed;">
               <td style="padding: 10px;"><b>${i + 1}. ${it.name}</b></td>
               <td style="padding: 10px; text-align:center;">${it.qty} ${it.unit}</td>
               <td style="padding: 10px; text-align:right;">${fmt(it.price)}</td>
               <td style="padding: 10px; text-align:right; font-weight:bold; color:#c0392b;">${fmt(total)}</td>
             </tr>`;
         }).join('');

         // 3. วาด Footer 4 บรรทัดเสมอ
         const footerHtml = `
             <tr style="background: #fdfefe; border-top: 2px solid #bdc3c7;">
            <td colspan="3" style="padding: 8px 15px; text-align:right; font-weight:bold; color:#7f8c8d;">รวมมูลค่าสินค้า</td>
            <td style="padding: 8px 15px; text-align:right; font-weight:bold; color:#34495e;">${fmt(sumTotal)}</td>
          </tr>
          <tr style="background: #fdfefe;">
            <td colspan="3" style="padding: 8px 15px; text-align:right; font-weight:bold; color:#7f8c8d;">ภาษีมูลค่าเพิ่ม (VAT)</td>
            <td style="padding: 8px 15px; text-align:right; font-weight:bold; color:#e67e22;">${fmt(vatAmt)}</td>
          </tr>
          <tr style="background: #2c3e50; color: white; border-top: 2px solid #e74c3c;">
            <td colspan="3" style="padding: 15px; text-align:right; font-size: 1.1rem; font-weight:bold;">รวมเป็นเงินทั้งสิ้น</td>
            <td style="padding: 15px; text-align:right; font-size: 1.3rem; font-weight:bold; color: #f1c40f;">${fmt(requestAmt)} ฿</td>
          </tr>`;

         itemsTbody.innerHTML = rowsHtml + footerHtml;
       } else {
         itemsTbody.innerHTML = '<tr><td colspan="4" style="text-align:center; color:red; padding:20px; font-weight:bold;">ไม่พบรายการค่าใช้จ่าย</td></tr>';
       }
     }

     const commList = document.getElementById('review-committee-list');
     if (commList) {
       let commHtml = `<li style="margin-bottom:5px;"><b>ประธานกรรมการ:</b> ${item.comm1 || '-'}</li>`;
       if (item.comm2) commHtml += `<li style="margin-bottom:5px;"><b>กรรมการคนที่ 1:</b> ${item.comm2}</li>`;
       if (item.comm3) commHtml += `<li style="margin-bottom:5px;"><b>กรรมการคนที่ 2:</b> ${item.comm3}</li>`;
       commList.innerHTML = commHtml;
     }

     // 🌟 วาดกล่องประวัติความเห็นและลายเซ็นให้ครบทุกด่าน 🌟
     let historyHtml = '';
     if (item.adminComm) historyHtml += createAuditSignatureBlock('fas fa-tasks', 'งานแผนงาน', item.adminComm, 'หัวหน้างานแผนงาน', window.currentSignatures);
     if (item.supplyComm) historyHtml += createAuditSignatureBlock('fas fa-boxes', 'งานพัสดุ', item.supplyComm, 'หัวหน้างานพัสดุ', window.currentSignatures);
     if (item.finComm) historyHtml += createAuditSignatureBlock('fas fa-coins', 'งานการเงิน', item.finComm, 'หัวหน้ากลุ่มบริหารงานงบประมาณ', window.currentSignatures);
     if (item.a2Comm) historyHtml += createAuditSignatureBlock('fas fa-user-tie', 'รองผู้อำนวยการ', item.a2Comm, 'รองผู้อำนวยการ', window.currentSignatures);
     if (item.a3Comm) historyHtml += createAuditSignatureBlock('fas fa-stamp', 'ผู้อำนวยการ', item.a3Comm, 'ผู้อำนวยการโรงเรียน', window.currentSignatures);
     
     const histContainer = document.getElementById('review-comment-history');
     if (histContainer) {
        if (historyHtml) {
           document.getElementById('history-content-blocks').innerHTML = historyHtml;
           histContainer.style.display = 'block'; 
        } else {
           histContainer.style.display = 'none';
        }
     }

     // ซ่อนแผงปุ่มสำหรับอนุมัติ (เพราะนี่คือการดูข้อมูลเฉยๆ)
     hideEl('review-plan-action-section');
     hideEl('review-supply-action-section');
     hideEl('review-finance-action-section');
     hideEl('review-a2-action-section');
     hideEl('review-a3-action-section');

     // 🌟 ปิดกล่องพิมพ์ความเห็นแบบเด็ดขาด (Bulletproof) 🌟
     const commentInput = document.getElementById('review-comment');
     if (commentInput) {
        commentInput.disabled = true; // ปิดการพิมพ์
        if (commentInput.parentElement) {
            // ซ่อนกล่อง div สีส้มที่คลุมมันอยู่
            commentInput.parentElement.style.display = 'none';
        }
     }

     // 🌟 ซ่อนปุ่ม ส่งกลับ/อนุมัติ แบบเด็ดขาด 🌟
     const modalButtons = document.querySelectorAll('#disbReviewModal button');
     modalButtons.forEach(btn => {
         const onclickAction = btn.getAttribute('onclick');
         if (onclickAction && onclickAction.includes('submitDisbReview')) {
             btn.style.display = 'none';
         }
     });

     // เปิด Modal
     const disbReviewModal = document.getElementById('disbReviewModal');
     if (disbReviewModal) disbReviewModal.style.display = 'flex';
}


  // ==========================================
  // 🌟 ฟังก์ชัน Export ข้อมูลพัสดุเป็นไฟล์ Excel
  // ==========================================
  function exportExcelSupply(reqId) {
    // ค้นหาข้อมูลคำขอจากตัวแปร Global
    const item = globalSupplyDocsData.find(d => d.reqId === reqId);
    if (!item) {
        alert("ไม่พบข้อมูลสำหรับ Export");
        return;
    }

    // 1. ดึงวันที่จากระบบ แปลงเป็น ddmmyy
    let dParts = item.timestamp.split(' ')[0].split('/');
    let ddmmyy = dParts.length === 3 ? `${dParts[0]}${dParts[1]}${dParts[2].substring(2)}` : "000000";

    // 2. ลบอักขระพิเศษที่ห้ามใช้ตั้งชื่อไฟล์ใน Windows ออก
    let safeReqName = item.requesterName.replace(/[\\/:*?"<>|]/g, '').trim();
    let safeProjName = item.projectName.replace(/[\\/:*?"<>|]/g, '').trim();

    // 3. ประกอบชื่อไฟล์ตามรูปแบบที่ต้องการ
    let finalFileName = `${ddmmyy}_${safeReqName}_${safeProjName}.xls`;

    // แหล่งงบสำรองกรณีรายการเก่ายังไม่ได้ระบุรายบรรทัด
    let fallbackSrc = (item.fundingSource && !item.fundingSource.includes(','))
        ? item.fundingSource.split('=')[0].trim()
        : "-";

    // สร้างโครงสร้างตาราง HTML เพื่อแปลงเป็น Excel (รองรับภาษาไทย)
    let tableHtml = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta charset="utf-8">
        <style>
          table { border-collapse: collapse; font-family: 'Sarabun', sans-serif; font-size: 14px; }
          th, td { border: 1px solid #000000; padding: 5px; }
          .header-row { background-color: #27ae60; color: #ffffff; font-weight: bold; text-align: center; }
          .title-row { background-color: #f2f2f2; font-weight: bold; }
          .strike-row td { color: #7f8c8d; text-decoration: line-through; background-color: #f8f9f9; }
          .added-row { background-color: #fef9e7; }
        </style>
      </head>
      <body>
        <table>
          <tr><td colspan="7" style="font-size: 18px; font-weight: bold; text-align: center;">รายละเอียดขอจัดซื้อ/จัดจ้างพัสดุ (ฉบับจัดซื้อจริง)</td></tr>
          <tr><td colspan="2" class="title-row">รหัสคำขอ:</td><td colspan="5">${item.reqId}</td></tr>
          <tr><td colspan="2" class="title-row">ชื่อโครงการ:</td><td colspan="5">${item.projectName}</td></tr>
          <tr><td colspan="2" class="title-row">สังกัด/งาน:</td><td colspan="5">${item.projectSection || '-'}</td></tr>
          <tr><td colspan="2" class="title-row">ผู้ขอเบิก:</td><td colspan="5">${item.requesterName}</td></tr>
          <tr><td colspan="2" class="title-row">ความประสงค์:</td><td colspan="5">${item.actionType || '-'} ${item.itemCategory || '-'} เพื่อ ${item.objective || '-'}</td></tr>
          <tr><td colspan="2" class="title-row">แหล่งงบประมาณ:</td><td colspan="5">${item.fundingSource || '-'}</td></tr>
          <tr><td colspan="2" class="title-row">คณะกรรมการตรวจรับ:</td><td colspan="5">1. ${item.comm1 || '-'} | 2. ${item.comm2 || '-'} | 3. ${item.comm3 || '-'}</td></tr>
          <tr><td colspan="7"></td></tr>
          <tr class="header-row">
            <th>ลำดับ</th>
            <th>รายการพัสดุ</th>
            <th>จำนวน/หน่วยนับ</th>
            <th>ราคา/หน่วย (บาท)</th>
            <th>จำนวนเงินรวม (บาท)</th>
            <th>หมายเหตุ</th>
            <th>แหล่งงบประมาณ</th>
          </tr>
    `;

    let sum = 0;
    const validItems = (item.items || []).filter(it => it.name !== '#SYS_VAT#' && it.name !== '#SYS_SHIPPING#');
    const activeItems = validItems.filter(it => it.status !== 'ยกเลิก' && it.status !== 'แจงย่อยแล้ว');
    const inactiveItems = validItems.filter(it => it.status === 'ยกเลิก' || it.status === 'แจงย่อยแล้ว');

    if (activeItems.length > 0) {
        activeItems.forEach((it, idx) => {
            let lineTotal = Number(it.qty) * Number(it.price);
            sum += lineTotal;
            let itemSrc = it.fundingSource || fallbackSrc;
            let qtyWithUnit = `${it.qty} ${it.unit || ''}`.trim();
            let rowClass = (it.status === 'เพิ่มเติม') ? ' class="added-row"' : '';
            let noteTxt = it.note || (it.status === 'เพิ่มเติม' ? 'เพิ่มรายการตอนส่งบิล' : '');
            tableHtml += `
          <tr${rowClass}>
            <td align="center">${idx + 1}</td>
            <td>${it.name}</td>
            <td align="center">${qtyWithUnit}</td>
            <td align="right">${Number(it.price).toFixed(2)}</td>
            <td align="right">${lineTotal.toFixed(2)}</td>
            <td>${noteTxt}</td>
            <td align="center">${itemSrc}</td>
          </tr>
        `;
        });
    } else {
        tableHtml += `<tr><td colspan="7" align="center">ไม่มีข้อมูลรายการสิ่งของ</td></tr>`;
    }

    tableHtml += `
          <tr>
            <td colspan="4" align="right" class="title-row">รวมเป็นเงินทั้งสิ้น (บาท)</td>
            <td align="right" class="title-row" style="color: red;">${sum.toFixed(2)}</td>
            <td class="title-row"></td>
            <td class="title-row"></td>
          </tr>
    `;

    // แสดงรายการเดิมที่ยกเลิก / แจงย่อยแล้วไว้ด้านล่าง (ขีดฆ่า + ไม่นำมารวมยอด)
    if (inactiveItems.length > 0) {
        tableHtml += `
          <tr><td colspan="7"></td></tr>
          <tr><td colspan="7" style="background-color:#eaeded; font-weight:bold; color:#566573;">รายการเดิมที่ไม่ได้จัดซื้อ / แจงย่อยแล้ว (ไม่นำมารวมยอด)</td></tr>
        `;
        inactiveItems.forEach((it) => {
            let lineTotal = Number(it.qty) * Number(it.price);
            let itemSrc = it.fundingSource || fallbackSrc;
            let qtyWithUnit = `${it.qty} ${it.unit || ''}`.trim();
            let noteTxt = `[${it.status}] ${it.note || ''}`.trim();
            tableHtml += `
          <tr class="strike-row">
            <td align="center">-</td>
            <td>${it.name}</td>
            <td align="center">${qtyWithUnit}</td>
            <td align="right">${Number(it.price).toFixed(2)}</td>
            <td align="right">${lineTotal.toFixed(2)}</td>
            <td style="text-decoration:none; color:#c0392b;">${noteTxt}</td>
            <td align="center">${itemSrc}</td>
          </tr>
        `;
        });
    }

    tableHtml += `
        </table>
      </body>
      </html>
    `;

    const blob = new Blob([tableHtml], { type: 'application/vnd.ms-excel' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = finalFileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

  // ==========================================
  // 🌟 ฟังก์ชันสลับเปิด/ปิด การ์ดรายละเอียด
  // ==========================================
  function toggleSupplyCard(reqId) {
      const detailRow = document.getElementById(`supply-detail-${reqId}`);
      const icon = document.getElementById(`supply-icon-${reqId}`);
      if (detailRow) {
          if (detailRow.style.display === 'none') {
              detailRow.style.display = 'table-row';
              icon.classList.remove('fa-chevron-down');
              icon.classList.add('fa-chevron-up');
          } else {
              detailRow.style.display = 'none';
              icon.classList.remove('fa-chevron-up');
              icon.classList.add('fa-chevron-down');
          }
      }
  }



  // ==========================================
  // 🌟 3. ระบบแสดงผลและอัปเดตหน้าตะกร้าพัสดุ (ผง.2)
  // ==========================================
  function loadSupplyDocuments() {
    const pendTbody = document.getElementById('supply-docs-pending-tbody');
    const compTbody = document.getElementById('supply-docs-completed-tbody');
    if(!pendTbody || !compTbody) return;

    pendTbody.innerHTML = '<tr><td colspan="6" style="text-align: center; padding: 40px; color:#e67e22;"><i class="fas fa-spinner fa-spin fa-2x"></i><br>กำลังดึงข้อมูล...</td></tr>';
    compTbody.innerHTML = '<tr><td colspan="6" style="text-align: center; padding: 40px; color:#27ae60;"><i class="fas fa-spinner fa-spin fa-2x"></i><br>กำลังดึงข้อมูล...</td></tr>';

    const selectedYear = typeof getDefaultYear === 'function' ? getDefaultYear() : '';

    google.script.run
      .withSuccessHandler(function(res) {
          if (!res.success) { 
              let errorMsg = `<tr><td colspan="6" style="text-align: center; color: #e74c3c; padding: 20px;"><i class="fas fa-exclamation-triangle"></i> ${res.message || 'ไม่มีสิทธิ์เข้าถึง หรือไม่พบข้อมูล'}</td></tr>`;
              pendTbody.innerHTML = errorMsg; compTbody.innerHTML = errorMsg; return; 
          }

          let pendHtml = '', compHtml = '';
          const fmt = (num) => Number(num || 0).toLocaleString('en-US', {minimumFractionDigits: 2});

          res.data.forEach(item => {
              let badge = item.supplyDocStatus === 'รอจัดทำเอกสาร' ? `<span style="background:#f39c12; color:white; padding:4px 8px; border-radius:4px; font-size:0.8rem;">รอจัดทำ</span>` : 
                          item.supplyDocStatus === 'จัดทำเรียบร้อย' ? `<span style="background:#2ecc71; color:white; padding:4px 8px; border-radius:4px; font-size:0.8rem;">จัดทำเรียบร้อย</span>` : 
                          `<span style="background:#e74c3c; color:white; padding:4px 8px; border-radius:4px; font-size:0.8rem;">ยกเลิกรายการ</span>`;

              let actionBtns = `
                  <div style="display:flex; flex-direction:column; gap:5px;">
                      <!-- หมายเหตุ: หากฟังก์ชันพิมพ์ใบปะหน้ายังไม่มี ให้เชื่อมต่อกับฟังก์ชันพิมพ์เดิมของคุณ -->
                      <button type="button" onclick="alert('ระบบกำลังเตรียมไฟล์เอกสาร โปรดรอสักครู่...');" style="background:#3498db; color:white; border:none; padding:5px; border-radius:4px; cursor:pointer; font-size:0.8rem;"><i class="fas fa-print"></i> พิมพ์ ผง.2</button>
                      ${item.supplyDocStatus === 'รอจัดทำเอกสาร' 
                        ? `<button type="button" onclick="updateSupplyDocStatus('${item.reqId}', 'จัดทำเรียบร้อย')" style="background:#27ae60; color:white; border:none; padding:5px; border-radius:4px; cursor:pointer; font-size:0.8rem;"><i class="fas fa-check"></i> เสร็จสิ้น</button>` 
                        : `<button type="button" onclick="updateSupplyDocStatus('${item.reqId}', 'รอจัดทำเอกสาร')" style="background:#f39c12; color:white; border:none; padding:5px; border-radius:4px; cursor:pointer; font-size:0.8rem;"><i class="fas fa-undo"></i> ย้ายกลับ</button>`
                      }
                  </div>`;

              let rowHtml = `
              <tr style="border-bottom: 1px solid #ecf0f1;">
                  <td style="padding: 12px; font-size: 0.9rem;">${item.timestamp}</td>
                  <td style="padding: 12px;"><b>[${item.reqId}]</b><br><span style="color:#2980b9;">${item.projectName}</span><br><small style="color:#7f8c8d;"><i class="fas fa-user"></i> ${item.requester}</small></td>
                  <td style="padding: 12px; font-size: 0.9rem;">${item.actionType} ${item.itemCategory} เพื่อ ${item.objective}</td>
                  <td style="padding: 12px; text-align: right; color: #c0392b; font-weight: bold;">${fmt(item.amount)}</td>
                  <td style="padding: 12px; text-align: center;">${badge}</td>
                  <td style="padding: 12px; text-align: center;">${actionBtns}</td>
              </tr>`;

              if (item.supplyDocStatus === 'รอจัดทำเอกสาร') pendHtml += rowHtml;
              else compHtml += rowHtml;
          });

          pendTbody.innerHTML = pendHtml || '<tr><td colspan="6" style="text-align: center; color: #7f8c8d; padding: 20px;">ไม่มีรายการรอจัดทำเอกสาร</td></tr>';
          compTbody.innerHTML = compHtml || '<tr><td colspan="6" style="text-align: center; color: #7f8c8d; padding: 20px;">ไม่มีรายการที่จัดทำเสร็จสิ้น</td></tr>';
      })
      .withFailureHandler(function(err) {
          let errorMsg = `<tr><td colspan="6" style="text-align: center; color: #e74c3c; padding: 20px;"><i class="fas fa-times-circle"></i> เกิดข้อผิดพลาด: ${err.message}</td></tr>`;
          pendTbody.innerHTML = errorMsg;
          compTbody.innerHTML = errorMsg;
      })
      .getSupplyDocumentsData(selectedYear);
  }


  function updateSupplyDocStatus(reqId, newStatus) {
      if (!confirm(`ยืนยันการเปลี่ยนสถานะเอกสารเป็น "${newStatus}" ใช่หรือไม่?`)) return;
      Swal.fire({ title: 'กำลังอัปเดตข้อมูล...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
      
      google.script.run
      .withSuccessHandler(function(res) {
          Swal.close();
          if(res.success) {
              Swal.fire({icon: 'success', title: 'สำเร็จ', text: 'เปลี่ยนสถานะเรียบร้อย', timer: 1500, showConfirmButton: false});
              loadSupplyDocuments();
          } else {
              Swal.fire({icon: 'error', title: 'ผิดพลาด', text: res.message});
          }
      })
      .setSupplyDocStatus(reqId, newStatus);
  }

// 🌟 1. ฟังก์ชันจัดการตารางพัสดุใน Modal (เพิ่มแถว และคำนวณเงิน)
function addGenItemRow(name = "", qty = 1, unit = "", price = 0) {
    const tbody = document.getElementById('gen-items-tbody');
    const tr = document.createElement('tr');
    tr.innerHTML = `
        <td style="padding:4px; border:1px solid #bdc3c7;"><input type="text" class="gen-item-name" value="${name}" style="width:100%; padding:6px; border:1px solid #ccc; font-family:'Kanit'; box-sizing:border-box;"></td>
        <td style="padding:4px; border:1px solid #bdc3c7;"><input type="number" class="gen-item-qty" value="${qty}" style="width:100%; padding:6px; border:1px solid #ccc; font-family:'Kanit'; box-sizing:border-box;" onchange="calcGenTotal()"></td>
        <td style="padding:4px; border:1px solid #bdc3c7;"><input type="text" class="gen-item-unit" value="${unit}" style="width:100%; padding:6px; border:1px solid #ccc; font-family:'Kanit'; box-sizing:border-box;"></td>
        <td style="padding:4px; border:1px solid #bdc3c7;"><input type="number" class="gen-item-price" value="${price}" style="width:100%; padding:6px; border:1px solid #ccc; font-family:'Kanit'; box-sizing:border-box;" onchange="calcGenTotal()"></td>
        <td style="padding:4px; border:1px solid #bdc3c7; text-align:center;"><button type="button" onclick="this.closest('tr').remove(); calcGenTotal();" style="background:#e74c3c; color:white; border:none; padding:4px 8px; border-radius:4px; cursor:pointer;"><i class="fas fa-trash"></i></button></td>
    `;
    tbody.appendChild(tr);
    calcGenTotal();
}


function toggleGenAutoCalc() {
    const isAuto = document.getElementById('gen-auto-calc')?.checked ?? true;
    const subEl = document.getElementById('gen-sub-total');
    const grandEl = document.getElementById('gen-grand-total');

    [subEl, grandEl].forEach(el => {
        if (!el) return;
        el.readOnly = isAuto;
        el.style.backgroundColor = isAuto ? '#e9ecef' : '#ffffff';
        el.style.cursor = isAuto ? 'not-allowed' : 'text';
    });

    if (subEl) subEl.style.color = isAuto ? '#566573' : '#2c3e50';
    if (grandEl) grandEl.style.color = isAuto ? '#7f8c8d' : '#c0392b';

    if (isAuto) {
        calcGenTotal();
    }
}


function toggleGenPayFields() {
    const method = document.getElementById('gen-pay-method')?.value;
    const payDateEl = document.getElementById('gen-pay-date');
    const hintEl = document.getElementById('gen-credit-hint');
    const isCredit = (method === 'เครดิต');

    if (payDateEl) {
        payDateEl.disabled = isCredit;
        payDateEl.style.backgroundColor = isCredit ? '#e9ecef' : '#ffffff';
        payDateEl.style.cursor = isCredit ? 'not-allowed' : 'text';
    }
    if (hintEl) hintEl.style.display = isCredit ? 'block' : 'none';
}


function calcGenTotal() {
    const isAuto = document.getElementById('gen-auto-calc')?.checked ?? true;
    if (!isAuto) return;

    let total = 0;
    const qtys = document.querySelectorAll('.gen-item-qty');
    const prices = document.querySelectorAll('.gen-item-price');
    for (let i = 0; i < qtys.length; i++) {
        total += (Number(qtys[i].value) || 0) * (Number(prices[i].value) || 0);
    }
    const subTotal = Number(total.toFixed(2));
    const vat = Number(document.getElementById('gen-vat-amount')?.value) || 0;
    const grandTotal = Number((subTotal + vat).toFixed(2));

    const subEl = document.getElementById('gen-sub-total');
    const grandEl = document.getElementById('gen-grand-total');
    if (subEl) subEl.value = subTotal;
    if (grandEl) grandEl.value = grandTotal;
}


// 🌟 2. เปิด Modal (ดึงประวัติมาแสดง และดึงรายการของต้นฉบับมาแปะ)
function getSupplyAccountGroup(src) {
  const s = String(src || "").trim();
  if (!s || s === '-' || s === 'ไม่ระบุแหล่งงบ') return "";
  if (s.includes('รายหัว')) return 'เงินอุดหนุนรายหัว';
  if (s.includes('พัฒนาผู้เรียน')) return 'เงินค่ากิจกรรมพัฒนาผู้เรียน';
  if (s.includes('รายได้')) return 'เงินรายได้สถานศึกษา';
  if (s.includes('ลูกเสือ')) return 'เงินบำรุงลูกเสือ';
  return s.replace(/^อำนวยการ-/, '').trim();
}


function openSupplyDocModal(reqId, actionType) {
  const setVal = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.value = val;
  };

  setVal('gen-req-id', reqId);
  setVal('gen-action-type', actionType || "จัดซื้อ");

  setVal('gen-vendor', "");
  const tbodyInit = document.getElementById('gen-items-tbody');
  if (tbodyInit) tbodyInit.innerHTML = '';
  setVal('gen-rec-reg-no', "");
  setVal('gen-contract-no', "");
  setVal('gen-book-no', "");
  setVal('gen-bill-no', "");
  setVal('gen-payer', "");

  Swal.fire({ title: 'กำลังดึงข้อมูล...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });

  google.script.run.withSuccessHandler(vendors => {
    const dataList = document.getElementById('vendor-options');
    if (dataList) {
      dataList.innerHTML = '';
      vendors.forEach(v => {
        let option = document.createElement('option');
        option.value = v;
        dataList.appendChild(option);
      });
    }
  }).getVendorList();

  const cachedReq = (typeof globalSupplyDocsData !== 'undefined') ? globalSupplyDocsData.find(d => d.reqId === reqId) : null;
  const sourceByName = {};
  if (cachedReq && cachedReq.items) {
    cachedReq.items.forEach(it => {
      if (it.name && it.fundingSource) sourceByName[it.name] = it.fundingSource;
    });
  }

  google.script.run
    .withSuccessHandler(data => {
      Swal.close();

      let today = new Date();
      let dReceipt = today.toISOString().split('T')[0];
      let dReq = new Date(today);
      dReq.setDate(dReq.getDate() - 7);
      let dReqStr = dReq.toISOString().split('T')[0];

      if (data && data.history) {
        setVal('gen-req-date', data.history.reqDate || dReqStr);
        setVal('gen-rec-reg-no', data.history.recRegNo || "");
        setVal('gen-vendor', data.history.vendor || "");
        setVal('gen-contract-type', data.history.contractType || "ตกลง");
        setVal('gen-contract-no', data.history.contractNo || "");
        setVal('gen-contract-date', data.history.contractDate || dReqStr);
        setVal('gen-delivery-date', data.history.deliveryDate || dReceipt);
        setVal('gen-receipt-date', data.history.dueDate || dReceipt);
        setVal('gen-receipt-type', data.history.receiptType || "ใบเสร็จรับเงิน");
        setVal('gen-book-no', data.history.bookNo || "");
        setVal('gen-bill-no', data.history.billNo || "");
        setVal('gen-pay-method', data.history.payMethod || "สำรองจ่าย");
        setVal('gen-payer', data.history.payer || "");
        setVal('gen-pay-date', data.history.payDate || dReceipt);
      } else {
        setVal('gen-req-date', dReqStr);
        setVal('gen-contract-date', dReqStr);
        setVal('gen-delivery-date', dReceipt);
        setVal('gen-receipt-date', dReceipt);
        setVal('gen-pay-method', "สำรองจ่าย");
        setVal('gen-pay-date', dReceipt);
      }

      // 1. ดึงรายการพัสดุ (เรียงลำดับ: ประวัติที่เคยแก้ -> ชีต Disbursement_Items -> ข้อมูลหน้าเว็บ)
      let itemsToLoad = [];
      if (data && data.history && data.history.items && data.history.items.length > 0) {
        itemsToLoad = data.history.items;
      } else if (data && data.original && data.original.items && data.original.items.length > 0) {
        itemsToLoad = data.original.items.filter(it => it.name !== '#SYS_VAT#' && it.name !== '#SYS_SHIPPING#');
      } else if (cachedReq && cachedReq.items && cachedReq.items.length > 0) {
        itemsToLoad = cachedReq.items.filter(it => it.name !== '#SYS_VAT#' && it.name !== '#SYS_SHIPPING#');
      }

      // 2. จัดกลุ่มบัญชีงบประมาณ
      window.currentGenItemsWithSource = itemsToLoad.map(it => {
        let rawSrc = it.fundingSource || sourceByName[it.name] || "";
        return {
          ...it,
          fundingSource: rawSrc,
          accountGroup: getSupplyAccountGroup(rawSrc)
        };
      });

      const uniqueGroups = [...new Set(window.currentGenItemsWithSource.map(it => it.accountGroup).filter(g => g))];
      const itemsTable = document.getElementById('gen-items-tbody')?.closest('table');
      let filterBox = document.getElementById('gen-source-filter-box');
      if (!filterBox && itemsTable) {
        filterBox = document.createElement('div');
        filterBox.id = 'gen-source-filter-box';
        filterBox.style.cssText = 'margin-bottom:10px; padding:10px; background:#fef9e7; border:1px solid #f7dc6f; border-radius:6px;';
        itemsTable.parentNode.insertBefore(filterBox, itemsTable);
      }

      if (filterBox) {
        if (uniqueGroups.length > 1) {
          let opts = `<option value="ALL">-- แสดงทุกรายการ (รวมทุกบัญชี) --</option>` +
            uniqueGroups.map(g => `<option value="${g}">เฉพาะบัญชี: ${g}</option>`).join('');
          filterBox.innerHTML = `
            <label style="display:block; font-size:0.85rem; font-weight:bold; color:#b7950b; margin-bottom:4px;">
              📌 คำขอนี้มีหลายบัญชีงบประมาณ — เลือกบัญชีที่ต้องการดึงรายการไปสร้างเอกสารชุดนี้:
            </label>
            <select id="gen-source-filter" onchange="filterGenItemsBySource()" style="width:100%; padding:6px 10px; border:1px solid #f1c40f; border-radius:4px; font-family:'Kanit'; font-weight:bold;">
              ${opts}
            </select>`;
          filterBox.style.display = 'block';
        } else {
          filterBox.style.display = 'none';
        }
      }

      // 3. วาดแถวรายการพัสดุลงตาราง
      if (window.currentGenItemsWithSource.length > 0) {
        window.currentGenItemsWithSource.forEach(it => addGenItemRow(it.name, it.qty, it.unit, it.price));
      } else {
        addGenItemRow();
      }

      // 4. ดึงค่า VAT (เรียงลำดับ: ประวัติที่เคยแก้ -> ชีต Disbursement_Items -> ข้อมูลหน้าเว็บ)
      let originalVat = 0;
      if (cachedReq && cachedReq.items) {
        const vatItem = cachedReq.items.find(it => it.name === '#SYS_VAT#');
        if (vatItem) originalVat = Number(vatItem.price) || 0;
      }

      const vatVal =
        (data && data.history && data.history.vat !== undefined)
          ? Number(data.history.vat) || 0
          : ((data && data.original && data.original.vat) ? Number(data.original.vat) || 0 : originalVat);
      setVal('gen-vat-amount', vatVal);

      // 5. คำนวณยอดรวมจากรายการในตารางเพื่อเช็กว่าตรงกับประวัติไหม
      let itemsSum = 0;
      const qtysNow = document.querySelectorAll('.gen-item-qty');
      const pricesNow = document.querySelectorAll('.gen-item-price');
      for (let i = 0; i < qtysNow.length; i++) {
        itemsSum += (Number(qtysNow[i].value) || 0) * (Number(pricesNow[i].value) || 0);
      }
      itemsSum = Number(itemsSum.toFixed(2));

      const autoChk = document.getElementById('gen-auto-calc');
      if (data && data.history && data.history.grandTotal) {
        const histGrand = Number(data.history.grandTotal) || 0;
        const histSub = (data.history.subTotal !== undefined && data.history.subTotal !== null && data.history.subTotal !== '')
          ? Number(data.history.subTotal)
          : Number(Math.max(0, histGrand - vatVal).toFixed(2));
        const isMatchedAuto = Math.abs((itemsSum + vatVal) - histGrand) < 0.01 && Math.abs(itemsSum - histSub) < 0.01;

        if (autoChk) autoChk.checked = isMatchedAuto;
        setVal('gen-sub-total', histSub);
        setVal('gen-grand-total', histGrand);
      } else {
        if (autoChk) autoChk.checked = true;
      }

      if (typeof toggleGenAutoCalc === 'function') toggleGenAutoCalc();
      if (typeof toggleGenPayFields === 'function') toggleGenPayFields();

      const modalEl = document.getElementById('supplyDocModal');
      if (modalEl) modalEl.style.display = 'flex';
    })
    .withFailureHandler(() => {
      Swal.close();
      Swal.fire('ข้อผิดพลาด', 'ดึงข้อมูลไม่สำเร็จ', 'error');
      const modalEl = document.getElementById('supplyDocModal');
      if (modalEl) modalEl.style.display = 'flex';
    })
    .getProcurementDataWithOriginal(reqId, actionType);
}

function filterGenItemsBySource() {
  const selectedGroup = document.getElementById('gen-source-filter')?.value || 'ALL';
  const tbody = document.getElementById('gen-items-tbody');
  if (!tbody) return;
  tbody.innerHTML = '';

  const filtered = (window.currentGenItemsWithSource || []).filter(it =>
    selectedGroup === 'ALL' || it.accountGroup === selectedGroup
  );

  if (filtered.length > 0) {
    filtered.forEach(it => {
      addGenItemRow(it.name, it.qty, it.unit, it.price);
    });
  } else {
    addGenItemRow();
  }

  calcGenTotal();
}

// สั่งสร้างเอกสาร
function executeGenerateWord() {
  const btn = document.getElementById('btn-generate-word');

  // กวาดรายการพัสดุจากตาราง
  const itemNames = document.querySelectorAll('.gen-item-name');
  const itemQtys = document.querySelectorAll('.gen-item-qty');
  const itemUnits = document.querySelectorAll('.gen-item-unit');
  const itemPrices = document.querySelectorAll('.gen-item-price');
  let itemsList = [];
  for (let i = 0; i < itemNames.length; i++) {
    if (itemNames[i].value.trim() !== '') {
      itemsList.push({
        name: itemNames[i].value.trim(),
        qty: Number(itemQtys[i].value) || 0,
        unit: itemUnits[i].value.trim(),
        price: Number(itemPrices[i].value) || 0
      });
    }
  }

  if (itemsList.length === 0) {
    Swal.fire('ข้อผิดพลาด', 'กรุณาระบุพัสดุอย่างน้อย 1 รายการ', 'warning');
    return;
  }

  btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> กำลังผสานเอกสาร...';
  btn.disabled = true;

  const reqId = document.getElementById('gen-req-id').value;
  const cachedReq = (typeof globalSupplyDocsData !== 'undefined')
    ? globalSupplyDocsData.find(d => d.reqId === reqId)
    : null;

  // ถ้ามีการเลือกกรองเฉพาะบัญชีงบประมาณ ให้ใช้ชื่อบัญชีนั้นลงในเอกสาร Word
  const selectedSourceEl = document.getElementById('gen-source-filter');
  let finalFundingSource = (cachedReq && cachedReq.fundingSource && cachedReq.fundingSource !== '-')
    ? cachedReq.fundingSource
    : "งบประมาณที่ได้รับจัดสรร";
  if (selectedSourceEl && selectedSourceEl.value && selectedSourceEl.value !== 'ALL') {
    finalFundingSource = selectedSourceEl.value;
  }

  const payload = {
    reqId: reqId,
    actionType: document.getElementById('gen-action-type').value,
    reqDate: document.getElementById('gen-req-date').value,
    recRegNo: document.getElementById('gen-rec-reg-no').value || "-",

    vendor: document.getElementById('gen-vendor').value || "...........................................",
    contractType: document.getElementById('gen-contract-type').value,
    contractNo: document.getElementById('gen-contract-no').value || "-",
    contractDate: document.getElementById('gen-contract-date').value,

    deliveryDate: document.getElementById('gen-delivery-date').value,
    receiptDate: document.getElementById('gen-receipt-date').value,

    receiptType: document.getElementById('gen-receipt-type').value,
    bookNo: document.getElementById('gen-book-no').value || "-",
    billNo: document.getElementById('gen-bill-no').value || "-",

    payMethod: document.getElementById('gen-pay-method').value,
    payer: document.getElementById('gen-payer').value || "...........................................",
    payDate: document.getElementById('gen-pay-date').value,

    subTotal: Number(document.getElementById('gen-sub-total')?.value) || 0,
    grandTotal: Number(document.getElementById('gen-grand-total').value) || 0,
    vatAmount: Number(document.getElementById('gen-vat-amount').value) || 0,
    items: itemsList,

    // แนบข้อมูลจริงของคำขอเบิกไปให้ Code.gs ใช้แทนข้อมูลจำลอง
    requester: cachedReq ? (cachedReq.requesterName || "-") : "-",
    section: cachedReq ? (cachedReq.projectSection || "-") : "-",
    projectName: cachedReq ? (cachedReq.projectName || "-") : "-",
    fundingSource: finalFundingSource,
    objective: cachedReq ? (cachedReq.objective || "การดำเนินงานของโครงการ") : "-",
    comm1: cachedReq ? (cachedReq.comm1 || "-") : "-",
    comm2: cachedReq ? (cachedReq.comm2 || "-") : "-",
    comm3: cachedReq ? (cachedReq.comm3 || "-") : "-"
  };

  google.script.run
    .withSuccessHandler(url => {
      btn.innerHTML = '<i class="fas fa-magic"></i> สร้างเอกสาร Word';
      btn.disabled = false;
      document.getElementById('supplyDocModal').style.display = 'none';
      Swal.fire('สำเร็จ!', 'ดาวน์โหลดไฟล์เรียบร้อย', 'success');
      window.location.href = url;
    })
    .withFailureHandler(err => {
      Swal.fire('ผิดพลาด', err.message, 'error');
      btn.innerHTML = '<i class="fas fa-magic"></i> สร้างเอกสาร Word';
      btn.disabled = false;
    })
    .generateProcurementWord(payload);
}
