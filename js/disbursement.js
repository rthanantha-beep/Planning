// ==========================================================================
// 📦 Module: js/disbursement.js
// 📝 ระบบเบิกจ่าย (เบิกจ่ายของฉัน, อนุมัติ 5 ด่าน, ประวัติเบิกจ่าย, แนบบิล & พิมพ์ ผง.2)
// ==========================================================================

// 🌟 ฟังก์ชันอัปเดต Preview สดๆ
// 🌟 ฟังก์ชันอัปเดต Preview สดๆ
function updateSentencePreview() {
   const section = document.getElementById('disb-project-section').value || "[สังกัด/งาน]";
   
   // ดึงค่าจาก Checkbox ที่ถูกติ๊ก แล้วเอามาต่อกันด้วย "/"
   const actions = Array.from(document.querySelectorAll('input[name="actionType"]:checked')).map(cb => cb.value);
   const actionText = actions.length > 0 ? actions.join('/') : "[ระบุกระบวนการ]";

   const categories = Array.from(document.querySelectorAll('input[name="itemCategory"]:checked')).map(cb => cb.value);
   const catText = categories.length > 0 ? categories.join('/') : "[ระบุประเภท]";

   const objective = document.getElementById('disb-objective').value || "[ระบุเหตุผล]";
   
   // ดึงชื่อโครงการจาก Span ที่ซ่อนไว้มาแสดง
   const projName = document.getElementById('hidden-project-name').innerText || "[รอเลือกโครงการ]";
   const totalText = document.getElementById('disb-grandtotal').innerText.replace(/,/g, '');
   
   document.getElementById('preview-section').innerText = section;
   document.getElementById('preview-action').innerText = `${actionText} ${catText}`;
   document.getElementById('preview-objective').innerText = objective;
   document.getElementById('preview-project').innerText = projName; 
   
   const total = Number(totalText) || 0;
   document.getElementById('preview-money').innerText = `${total.toLocaleString('en-US', {minimumFractionDigits: 2})} บาท (${ThaiBahtText(total)})`;
}


// ผูก Event Listener เพิ่มเติม เพื่อดักจับการติ๊ก Checkbox
document.addEventListener('change', function(e) {
  if (e.target.name === 'actionType' || e.target.name === 'itemCategory') {
    updateSentencePreview();
  }
});


  // ==========================================
  // ลอจิกหน้าตะกร้าพิจารณา ผง.2 (Inbox 5 ด่าน)
  // ==========================================
function loadDisbApproveInbox(forceRefresh = false) {
  const tbody = document.getElementById('disb-approve-tbody');
  if (!tbody) return;

  // ⚡ ถ้าโหลดล่วงหน้าไว้แล้ว และไม่ได้กดรีเฟรชใหม่ -> แสดงผลทันทีไม่ต้องรอโหลดซ้ำ
  if (!forceRefresh && window.AppCache && window.AppCache.disbApproveInbox) {
    renderDisbApproveInbox(window.AppCache.disbApproveInbox);
    return;
  }

  tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; padding: 30px;"><i class="fas fa-spinner fa-spin fa-2x"></i><br>กำลังตรวจสอบคิวงาน...</td></tr>';

  google.script.run
    .withSuccessHandler(function(res) {
      window.AppCache = window.AppCache || {};
      window.AppCache.disbApproveInbox = res;
      renderDisbApproveInbox(res);
    })
    .withFailureHandler(function(err) {
      console.error("❌ [STEP 2 FAIL] Server คืนค่า Error:", err);
      tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: red; padding: 20px; font-weight:bold;">เกิดข้อผิดพลาดจากระบบ: ${err.message}</td></tr>`;
    })
    .getDisbApproveInbox();
}


function renderDisbApproveInbox(res) {
  const tbody = document.getElementById('disb-approve-tbody');
  const roleDisplay = document.getElementById('disb-approver-role-display');
  if (!tbody) return;

  try {
    if (!res) {
      throw new Error("Server คืนค่าเป็น null/undefined");
    }

    window.currentDisbInboxData = res.data || [];
    window.currentSignatures = res.signatures || {};
    window.currentCentralBudget = res.centralBudget || 0;

    let roleName = "ผู้ตรวจสอบ";
    let userRole = String(res.role || window.userRole || '').toLowerCase();

    if (userRole.includes('admin')) {
      roleName = "หัวหน้างานแผน (ด่าน 1)";
    } else if (userRole.includes('supply') || userRole.includes('พัสดุ')) {
      roleName = "หัวหน้างานพัสดุ (ด่าน 2)";
    } else if (userRole.includes('finance') || userRole.includes('financial') || userRole.includes('การเงิน')) {
      roleName = "หัวหน้ากลุ่มบริหารงานงบประมาณ (ด่าน 3)";
    } else if (userRole.includes('approver2') || userRole.includes('a2')) {
      roleName = "รองผู้อำนวยการ (ด่าน 4)";
    } else if (userRole.includes('approver3') || userRole.includes('a3')) {
      roleName = "ผู้อำนวยการ (ด่าน 5)";
    }

    if (roleDisplay) {
      roleDisplay.innerText = roleName;
    }

    if (!res.data || res.data.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; padding: 40px; color: #27ae60;"><i class="fas fa-check-circle fa-3x" style="margin-bottom:15px;"></i><br><span style="font-size:1.1rem; font-weight:bold;">เยี่ยมมาก! ตะกร้างานของคุณว่างเปล่า</span><br><span style="font-size:0.9rem; color:#7f8c8d;">ไม่มีคำขอเบิกจ่ายที่รอคิวคุณพิจารณาในขณะนี้</span></td></tr>`;

      if (typeof hideLoading === 'function') hideLoading();
      const overlay = document.getElementById('loading-overlay') || document.getElementById('spinner');
      if (overlay) overlay.style.display = 'none';
      return;
    }

    let html = '';
    res.data.forEach((item, index) => {
      let itemsListHtml = '';

      let realItemCount = 0;
      if (item.items && Array.isArray(item.items)) {
        item.items.forEach(it => {
          if (it.name !== '#SYS_SHIPPING#' && it.name !== '#SYS_VAT#') realItemCount++;
        });
      }

      if (item.items && item.items.length > 0) {
        itemsListHtml = `
          <div style="margin-top: 5px; padding: 15px; border-top: 1px dashed #e0e6ed; background: #fdfefe; border-radius: 8px;">
            <div style="font-weight:bold; color:#8e44ad; margin-bottom:10px;"><i class="fas fa-boxes"></i> รายการที่ขอเบิก (${realItemCount} รายการ)</div>
            <table style="width: 100%; font-size: 0.95rem; border-collapse: collapse; background: #fff; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">
              <thead>
                <tr style="background: #f4f6f8; color: #555; border-bottom: 2px solid #bdc3c7;">
                  <th style="padding: 10px; text-align: left; width: 45%;">รายการ</th>
                  <th style="padding: 10px; text-align: center; width: 15%;">จำนวน</th>
                  <th style="padding: 10px; text-align: right; width: 20%;">ราคา/หน่วย</th>
                  <th style="padding: 10px; text-align: right; width: 20%;">รวม (บ.)</th>
                </tr>
              </thead>
              <tbody>`;

        const rawProjSrc = String(item.fundingSource || '').trim();
        const fallbackSingleSrc = (rawProjSrc && !rawProjSrc.includes(',')) ? rawProjSrc.split('=')[0].trim() : '';

        item.items.forEach(it => {
          let itemName = it.name || '-';
          let qtyText = `${Number(it.qty) || 0} ${it.unit || ''}`;
          let price = Number(it.price) || 0;
          let sum = (Number(it.qty) || 0) * price;
          let isSysRow = false;

          if (itemName === '#SYS_VAT#') {
            itemName = 'ภาษีมูลค่าเพิ่ม (VAT)';
            qtyText = '-';
            sum = price;
            isSysRow = true;
          } else if (itemName === '#SYS_SHIPPING#') {
            itemName = 'ค่าจัดส่ง';
            qtyText = '-';
            sum = price;
            isSysRow = true;
          }

          const itemSrcLabel = !isSysRow ? (String(it.fundingSource || '').trim() || fallbackSingleSrc) : '';
          const srcTagHtml = itemSrcLabel
            ? `<div style="margin-top:3px;"><span style="display:inline-block; background:#e9ecef; color:#6c757d; border:1px solid #ced4da; border-radius:4px; padding:1px 7px; font-size:0.74rem;"><i class="fas fa-lock" style="font-size:0.65rem;"></i> ใช้เงิน: ${itemSrcLabel}</span></div>`
            : '';

          let priceDisplay = price > 0 ? price.toLocaleString() : '-';
          let sumDisplay = sum > 0 ? sum.toLocaleString() : '0.00';

          itemsListHtml += `
                <tr style="border-bottom: 1px solid #f0f0f0;">
                  <td style="padding: 10px; color: #333;">${itemName}${srcTagHtml}</td>
                  <td style="padding: 10px; text-align: center; color: #666;">${qtyText}</td>
                  <td style="padding: 10px; text-align: right; color: #666;">${priceDisplay}</td>
                  <td style="padding: 10px; text-align: right; font-weight: bold; color: #c0392b;">${sumDisplay}</td>
                </tr>`;
        });

        itemsListHtml += `
                <tr style="background: #fdf2e9; border-top: 2px solid #e67e22;">
                  <td colspan="3" style="padding: 10px; text-align: right; font-weight: bold; color: #d35400;">รวมเป็นเงินทั้งสิ้น</td>
                  <td style="padding: 10px; text-align: right; font-weight: bold; color: #c0392b; font-size: 1.05rem;">${Number(item.grandTotal || 0).toLocaleString('en-US', {minimumFractionDigits: 2})}</td>
                </tr>`;

        const inboxComms = [
          item.comm1 && String(item.comm1).trim() !== '-' ? `<b>ประธาน:</b> ${item.comm1}` : '',
          item.comm2 && String(item.comm2).trim() !== '-' ? `<b>กรรมการ 1:</b> ${item.comm2}` : '',
          item.comm3 && String(item.comm3).trim() !== '-' ? `<b>กรรมการ 2:</b> ${item.comm3}` : ''
        ].filter(Boolean);
        const inboxCommHtml = inboxComms.length > 0
          ? `<div style="margin-top:10px; padding:8px 12px; background:#f4f9fd; border:1px solid #d6eaf8; border-left:3px solid #2980b9; border-radius:6px; font-size:0.85rem; color:#1f618d;">
               <i class="fas fa-users"></i> <b>คณะกรรมการตรวจรับ:</b> ${inboxComms.join(' &nbsp;|&nbsp; ')}
             </div>`
          : '';

        itemsListHtml += `
              </tbody>
            </table>
            ${inboxCommHtml}
          </div>`;
      } else {
        itemsListHtml = `<div style="font-size: 0.9rem; color: #e74c3c; margin-top: 10px; padding: 10px; background: #fdf2e9; border-radius: 6px;"><i class="fas fa-exclamation-circle"></i> ไม่พบรายละเอียดรายการพัสดุ</div>`;
      }

      let timestamp = item.timestamp || '-';
      let projectName = item.projectName || '-';
      let projectId = item.projectId || '-';
      let reqId = item.reqId || '-';
      let requesterName = item.requesterName || item.ownerName || '-';
      let grandTotal = Number(item.grandTotal) || 0;
      let status = item.status || '-';

      html += `
        <tr style="border-bottom: 1px solid #eee; background: #fff; transition: 0.2s;" onmouseover="this.style.background='#f9fbfc'" onmouseout="this.style.background='#fff'">
          <td style="padding: 12px; font-size: 0.9rem; color:#555; vertical-align: middle; cursor: pointer;" onclick="toggleDisbApproveCard('${reqId}')">
             ${timestamp.split(' ')[0]}<br><span style="font-size:0.8rem; color:#95a5a6;"><i class="far fa-clock"></i> ${timestamp.split(' ')[1] || ''}</span>
          </td>
          <td style="padding: 12px; vertical-align: middle; cursor: pointer;" onclick="toggleDisbApproveCard('${reqId}')">
             <div style="font-weight: bold; color: #2c3e50; font-size: 1.05rem;">${projectName}</div>
             <div style="font-size:0.85rem; color:#7f8c8d;">[รหัสโครงการ: ${projectId}] | [รหัสคำขอ: <b>${reqId}</b>]</div>
             <div style="font-size: 0.85rem; color: #3498db; margin-top: 6px; font-weight:bold;"><i class="fas fa-chevron-down"></i> คลิกรถเข็นเพื่อกางรายการพัสดุ</div>
          </td>
          <td style="padding: 12px; font-size: 0.95rem; font-weight: bold; color:#2980b9; vertical-align: middle;"><i class="fas fa-user-circle"></i> ${requesterName}</td>
          <td style="padding: 12px; text-align: right; font-weight: bold; color: #c0392b; font-size: 1.1rem; vertical-align: middle;">${grandTotal.toLocaleString(undefined, {minimumFractionDigits: 2})}</td>
          <td style="padding: 12px; text-align: center; vertical-align: middle;"><span style="background: #f39c12; color: white; padding: 6px 12px; border-radius: 20px; font-size: 0.85rem; font-weight:bold; display: inline-block;">${status}</span></td>
          <td style="padding: 12px; text-align: center; vertical-align: middle;">
            <button onclick="openDisbReviewModal(${index})" style="background: #8e44ad; color: white; border: none; padding: 8px 16px; border-radius: 6px; cursor: pointer; font-family: 'Kanit'; font-weight:bold; box-shadow: 0 2px 4px rgba(0,0,0,0.1);"><i class="fas fa-search"></i> ตรวจสอบ</button>
          </td>
        </tr>
        <tr id="disb-app-detail-${reqId}" style="display: none; background: #fdfefe;">
          <td colspan="6" style="padding: 0 20px 20px 20px; border-bottom: 2px solid #bdc3c7;">
             ${itemsListHtml}
          </td>
        </tr>`;
    });

    tbody.innerHTML = html;
  } catch (renderError) {
    console.error("❌ [STEP 3 ERROR] เกิดข้อผิดพลาดขณะแสดงผล UI:", renderError);
    tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: red; padding: 20px; font-weight:bold;">เกิดข้อผิดพลาดในการแสดงผล: ${renderError.message}</td></tr>`;
  }
}

function filterDisbAdminTable() {
  const input = document.getElementById('search-disb-admin');
  const filter = input.value.toLowerCase();
  const tbody = document.getElementById('disb-approve-tbody');
  
  if (!tbody) return;
  const trs = tbody.getElementsByTagName('tr');

  for (let i = 0; i < trs.length; i++) {
    // ข้ามแถวที่เป็น Loading หรือแถวที่บอกว่าตะกร้างานว่างเปล่า
    if (trs[i].innerText.includes('กำลังตรวจสอบคิวงาน') || trs[i].innerText.includes('ตะกร้างานว่างเปล่า') || trs[i].innerText.includes('เกิดข้อผิดพลาด')) {
      continue;
    }
    
    // ดึงข้อความทั้งหมดในแถวนั้นมาเช็ค
    const textContent = trs[i].innerText.toLowerCase();
    
    // ถ้าเจอคำค้นหา ให้แสดงแถวไว้ ถ้าไม่เจอให้ซ่อน
    if (textContent.includes(filter)) {
      trs[i].style.display = '';
    } else {
      trs[i].style.display = 'none';
    }
  }
}

// ==========================================
// สร้างกล่องแสดงประวัติความเห็น (Audit Trail)
// ==========================================
function createAuditSignatureBlock(icon, roleName, commentText, position, signs) {
  if (!commentText || commentText === '-') return '';
  
  let nameStr = "ผู้ตรวจสอบ";
  let dateStr = "";
  let cleanComment = commentText;
  
  // 1. แยกชื่อ และวันที่ ออกจากข้อความ
  const match = commentText.match(/^\((.*?)\s*-\s*(.*?)\):\s*([\s\S]*)/);
  if (match) {
    nameStr = match[1].trim();
    dateStr = match[2].trim();
    cleanComment = match[3].trim();
  }

  // 2. เช็คว่าเป็นการปฏิเสธหรือไม่
  const isRejected = cleanComment.includes('✗') || cleanComment.includes('ไม่อนุมัติ') || cleanComment.includes('ส่งกลับ') || cleanComment.includes('ไม่เห็นควร');

  // 3. 🌟 ดึงรูปลายเซ็นมาโชว์ พร้อมเติม Prefix ให้ Base64 🌟
  let signHtml = '';
  if (isRejected) {
     signHtml = `<div style="text-align:right; margin-top:10px; color:#e74c3c; font-size:0.85rem; font-weight:bold;"><i class="fas fa-times-circle"></i> ตีกลับ / ไม่อนุมัติ<br><span style="font-size:0.8rem; color:#7f8c8d; font-weight:normal;">(${nameStr})<br>${position}</span></div>`;
  } 
  else if (nameStr && signs && signs[nameStr] && signs[nameStr].trim() !== '') {
     
     // 💡 จุดสำคัญ: เช็คและเติม data:image ให้ถ้ามันแหว่งไป เบราว์เซอร์จะได้อ่านเป็นรูปภาพได้
     let rawSig = signs[nameStr].trim();
     let imgSrc = rawSig.startsWith('data:image') ? rawSig : `data:image/png;base64,${rawSig}`;
     
     signHtml = `<div style="text-align:right; margin-top:10px;">
                   <img src="${imgSrc}" style="max-height:45px;" onerror="this.style.display='none'"/>
                   <br><span style="font-size:0.8rem; color:#7f8c8d;">(${nameStr})<br>${position}</span>
                 </div>`;
  } 
  else {
     // ถ้าไม่มีข้อมูลลายเซ็น ให้โชว์แค่ชื่อ
     signHtml = `<div style="text-align:right; margin-top:10px; font-size:0.85rem; color:#7f8c8d;">(${nameStr})<br>${position}</div>`;
  }
  
  return `
  <div style="background:white; border-left:4px solid ${isRejected ? '#e74c3c' : '#27ae60'}; border-radius:6px; padding:12px; margin-bottom:10px; box-shadow:0 1px 3px rgba(0,0,0,0.05);">
     <div style="display:flex; justify-content:space-between; margin-bottom:8px; border-bottom:1px dashed #eee; padding-bottom:5px;">
        <b style="color:${isRejected ? '#e74c3c' : '#2c3e50'}; font-size:0.95rem;"><i class="${icon}"></i> ${roleName}</b>
        <span style="font-size:0.8rem; color:#95a5a6;"><i class="far fa-clock"></i> ${dateStr}</span>
     </div>
     <div style="font-size:0.9rem; color:#34495e; line-height:1.5; white-space:pre-wrap;">${cleanComment}</div>
     ${signHtml}
  </div>`;
}


// ==========================================
// แสดงหน้าต่างรายละเอียดคำขอ (สำหรับแอดมิน 5 ด่าน)
// ==========================================
function openDisbReviewModal(index) {
  const item = window.currentDisbInboxData?.[index];
  if (!item) return;

  const el = (id) => document.getElementById(id);
  const fmt = (num) => Number(num || 0).toLocaleString('en-US', { minimumFractionDigits: 2 });
  const roleText = el('disb-approver-role-display')?.innerText || '';
  const isPlanRole = roleText.includes('แผน');

  // แกะรายชื่อแหล่งเงินทั้งหมดของโครงการ
  let projectSources = [];
  let rawSrc = String(item.fundingSource || "").trim();
  if (rawSrc.includes('=')) {
    rawSrc.split(',').forEach(s => {
      let name = s.split('=')[0].trim();
      if (name && !projectSources.includes(name)) projectSources.push(name);
    });
  } else if (rawSrc && rawSrc !== '-' && rawSrc !== 'ไม่ระบุแหล่งงบ') {
    projectSources.push(rawSrc);
  }
  if (projectSources.length === 0) projectSources.push('ไม่ระบุแหล่งงบ');

  // --- 1. ข้อมูลทั่วไป ---
  if (el('review-req-id')) el('review-req-id').value = item.reqId || '';
  if (el('review-project-name')) el('review-project-name').innerText = `[${item.projectId || '-'}] ${item.projectName || '-'}`;
  if (el('review-date')) el('review-date').innerText = item.timestamp || '-';
  if (el('review-owner')) el('review-owner').innerText = item.ownerName || '-';

  // --- 2. ประกอบประโยคความประสงค์ ---
  if (el('review-objective-text')) {
    let actionType = item.actionType || 'จัดซื้อ/จัดจ้าง';
    let category = item.itemCategory || 'วัสดุ/ครุภัณฑ์';
    let objText = (item.objective && String(item.objective).trim() !== '' && String(item.objective).trim() !== '-')
      ? String(item.objective).trim() : "การดำเนินงานตามแผน";

    let secText = String(item.projectSection || '-').trim();
    if (/^\d+$/.test(secText) && typeof globalConfigData !== 'undefined' && globalConfigData.sections) {
      let foundSec = globalConfigData.sections.find(s => String(s.code) === secText);
      if (foundSec) secText = foundSec.name;
    }

    el('review-objective-text').innerHTML = `ด้วย <b>${secText}</b> มีความประสงค์ขอดำเนินการ <b>${actionType} ${category}</b> เพื่อ <b>${objText}</b> ตามโครงการ <b>${item.projectName}</b> จึงขออนุมัติงบประมาณ จำนวน <b>${fmt(item.grandTotal)} บาท</b>`;
  }

  // --- 3. ลิงก์เอกสารแนบ ---
  const docLink = el('review-doc-link');
  if (docLink) {
    let linksHtml = '';
    const btnStyle = "display:inline-block; padding:6px 15px; border-radius:20px; text-decoration:none; font-size:0.85rem; margin-bottom:5px; margin-right:5px; font-weight:bold; box-shadow:0 2px 4px rgba(0,0,0,0.1);";
    if (item.projectUrl && item.projectUrl.startsWith('http')) {
      linksHtml += `<a href="${item.projectUrl}" target="_blank" style="${btnStyle} background:#f4f6f8; color:#2c3e50; border:1px solid #bdc3c7;"><i class="fas fa-file-word" style="color:#2980b9;"></i> เอกสารโครงการ (ผง.1)</a>`;
    }
    if (item.quotationUrl && item.quotationUrl.startsWith('http')) {
      linksHtml += `<a href="${item.quotationUrl}" target="_blank" style="${btnStyle} background:#3498db; color:white; border:1px solid #2980b9;"><i class="fas fa-file-pdf"></i> ใบเสนอราคา (ผง.2)</a>`;
    }
    docLink.innerHTML = linksHtml || '<span style="color:#e74c3c; font-weight:bold; font-size:0.85rem;"><i class="fas fa-times-circle"></i> ไม่มีเอกสารแนบ</span>';
  }

  // --- 4. ข้อมูลงบประมาณโครงการ ---
  const allocated = Number(item.allocatedBudget) || 0;
  const used = Number(item.usedBudget) || 0;
  const balanceBefore = Number(item.remainingBalance) || 0;
  const requestAmt = Number(item.grandTotal) || 0;
  const balanceAfter = balanceBefore - requestAmt;

  if (el('review-funding-source')) el('review-funding-source').innerText = item.fundingSource || 'ไม่ระบุ';
  if (el('review-fin-allocated')) el('review-fin-allocated').innerText = fmt(allocated);

  let balanceBeforeTr = el('review-fin-balance-before')?.parentElement;
  if (balanceBeforeTr && !el('review-fin-used')) {
    let usedTr = document.createElement('tr');
    usedTr.innerHTML = `<td style="padding:4px 0; color:#7f8c8d;">เบิกไปแล้ว:</td> <td style="text-align:right; font-weight:bold; color:#e74c3c;" id="review-fin-used">${fmt(used)}</td>`;
    balanceBeforeTr.parentNode.insertBefore(usedTr, balanceBeforeTr);
  } else if (el('review-fin-used')) {
    el('review-fin-used').innerText = fmt(used);
  }

  if (el('review-fin-balance-before')) el('review-fin-balance-before').innerText = fmt(balanceBefore);
  if (el('review-fin-request')) el('review-fin-request').innerText = fmt(requestAmt);

  let requestTr = el('review-fin-request')?.parentElement;
  if (requestTr && !el('review-fin-balance-after')) {
    let afterTr = document.createElement('tr');
    afterTr.style.background = '#f4f6f8';
    afterTr.innerHTML = `<td style="padding:8px 10px; color:#2c3e50; font-weight:bold; border-radius:4px 0 0 4px; border-top: 1px solid #d9e2ec;">คงเหลือหลังเบิก:</td> 
                         <td style="text-align: right; font-weight: bold; padding: 8px 10px; border-radius: 0px 4px 4px 0px; font-size: 1.1rem; border-top: 1px solid #d9e2ec;" id="review-fin-balance-after"></td>`;
    requestTr.parentNode.appendChild(afterTr);
  }

  if (el('review-fin-balance-after')) {
    el('review-fin-balance-after').innerText = fmt(balanceAfter);
    el('review-fin-balance-after').style.color = balanceAfter < 0 ? '#c0392b' : '#27ae60';
  }

  // --- 5. จัดการระบบตัดยอด และ ดึงงบส่วนกลาง ---
  let topupAmt = 0;
  if (item.adminComm?.includes('งบอำนวยการสมทบ')) {
    const matchTopup = item.adminComm.match(/งบอำนวยการสมทบ\s*([\d,.]+)/);
    if (matchTopup) topupAmt = Number(matchTopup[1].replace(/,/g, ''));
  } else if (balanceAfter < 0) {
    topupAmt = balanceBefore <= 0 ? requestAmt : requestAmt - balanceBefore;
  }

  const topupBox = el('review-topup-box');
  const normalBox = el('review-normal-box');
  if (topupAmt > 0) {
    if (normalBox) normalBox.style.display = 'none';
    if (topupBox) {
      topupBox.style.display = 'block';
      el('review-fin-from-proj').innerText = fmt(balanceBefore > 0 ? balanceBefore : 0) + " บาท";
      el('review-fin-topup').innerText = fmt(topupAmt) + " บาท";
    }
  } else {
    if (topupBox) topupBox.style.display = 'none';
    if (normalBox) normalBox.style.display = 'block';
  }

  // --- 6. ตารางรายการค่าใช้จ่าย (พร้อม Dropdown เลือกแหล่งเงินรายบรรทัดสำหรับงานแผนงาน) ---
  const itemsTbody = el('review-items-tbody') || document.getElementById('review-items-tbody');
  if (itemsTbody) {
    if (item.items?.length > 0) {
      let sumTotal = 0; let vatAmt = 0; let realItems = [];

      item.items.forEach(it => {
        if (it.name === '#SYS_VAT#') vatAmt = Number(it.price);
        else if (it.name === '#SYS_SHIPPING#') { /* ignore */ }
        else {
          realItems.push(it);
          sumTotal += Number(it.qty) * Number(it.price);
        }
      });

      if (!item.items.some(it => it.name === '#SYS_VAT#')) {
        let diff = requestAmt - sumTotal;
        if (diff > 0) vatAmt = diff;
      }

      const rowsHtml = realItems.map((it, i) => {
        const total = Number(it.qty) * Number(it.price);
        let sourceControlHtml = '';
        if (isPlanRole) {
          let selectedSrc = it.fundingSource || projectSources[0];
          let opts = projectSources.map(s => `<option value="${s}" ${s === selectedSrc ? 'selected' : ''}>${s}</option>`).join('');
          sourceControlHtml = `
            <div style="margin-top:6px;">
              <select class="item-funding-select" data-index="${i}" data-name="${it.name.replace(/"/g, '&quot;')}" data-amount="${total}"
                onchange="updateItemSourceSummary()"
                style="padding:4px 8px; font-size:0.82rem; border:1px solid #3498db; border-radius:4px; background:#eaf2f8; color:#2980b9; font-family:'Kanit'; font-weight:bold; max-width:100%;">
                ${opts}
              </select>
            </div>`;
        } else {
          const lockedSrc = String(it.fundingSource || '').trim() || (projectSources.length === 1 ? projectSources[0] : 'ยังไม่ระบุแหล่งงบ');
          sourceControlHtml = `
            <div style="margin-top:6px;">
              <select disabled title="กำหนดโดยงานแผนงาน (ดูได้อย่างเดียว ไม่สามารถแก้ไขได้)"
                style="padding:4px 8px; font-size:0.82rem; border:1px solid #ced4da; border-radius:4px; background:#e9ecef; color:#6c757d; font-family:'Kanit'; font-weight:500; max-width:100%; cursor:not-allowed; opacity:0.95;">
                <option selected>🔒 ใช้เงิน: ${lockedSrc}</option>
              </select>
            </div>`;
        }

        return `
          <tr style="background: ${i % 2 === 0 ? '#ffffff' : '#f9fbfc'}; border-bottom: 1px solid #e0e6ed;">
            <td style="padding: 12px 15px; color:#2c3e50; font-size: 1.05rem;">
              <b>${i + 1}. ${it.name}</b>
              ${sourceControlHtml}
            </td>
            <td style="padding: 12px 15px; text-align:center; font-size: 1rem; color:#555;">${it.qty} ${it.unit}</td>
            <td style="padding: 12px 15px; text-align:right; font-size: 1rem; color:#555;">${fmt(it.price)}</td>
            <td style="padding: 12px 15px; text-align:right; font-weight:bold; color:#c0392b; font-size: 1.1rem; background: #fdf2e9; border-left: 1px solid #fad7a1;">${fmt(total)}</td>
          </tr>`;
      }).join('');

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
      itemsTbody.innerHTML = '<tr><td colspan="4" style="text-align:center; color:red; padding:20px; font-size:1.1rem; font-weight:bold;"><i class="fas fa-exclamation-triangle"></i> ไม่พบรายการค่าใช้จ่าย</td></tr>';
    }
  }

  // --- 7. คณะกรรมการ ---
  const commList = el('review-committee-list');
  if (commList) {
    commList.innerHTML = `
      <li style="margin-bottom:5px;"><b>ประธานกรรมการ:</b> ${item.comm1 || '-'}</li>
      ${item.comm2 ? `<li style="margin-bottom:5px;"><b>กรรมการคนที่ 1:</b> ${item.comm2}</li>` : ''}
      ${item.comm3 ? `<li style="margin-bottom:5px;"><b>กรรมการคนที่ 2:</b> ${item.comm3}</li>` : ''}
    `;
  }

  // --- 8. Audit Trail ---
  const signs = window.currentSignatures || {};
  let historyHtml = '';
  if (typeof createAuditSignatureBlock === 'function') {
    if (item.ownerComm) historyHtml += createAuditSignatureBlock('fas fa-user-check', 'เจ้าของโครงการ', item.ownerComm, 'เจ้าของโครงการ', signs);
    if (item.adminComm) historyHtml += createAuditSignatureBlock('fas fa-clipboard-check', 'งานแผนงาน', item.adminComm, 'หัวหน้างานแผนงาน', signs);
    if (item.supplyComm) historyHtml += createAuditSignatureBlock('fas fa-boxes', 'งานพัสดุ', item.supplyComm, 'หัวหน้างานพัสดุ', signs);
    if (item.finComm) historyHtml += createAuditSignatureBlock('fas fa-coins', 'งานการเงิน', item.finComm, 'หัวหน้ากลุ่มบริหารงานงบประมาณ', signs);
    if (item.a2Comm) historyHtml += createAuditSignatureBlock('fas fa-user-tie', 'รองผู้อำนวยการ', item.a2Comm, 'รองผู้อำนวยการฯ', signs);
    if (item.a3Comm) historyHtml += createAuditSignatureBlock('fas fa-stamp', 'ผู้อำนวยการ', item.a3Comm, 'ผู้อำนวยการ', signs);
  }

  const histContainer = el('review-comment-history');
  if (histContainer) {
    if (historyHtml) {
      el('history-content-blocks').innerHTML = historyHtml;
      histContainer.style.display = 'block';
    } else {
      histContainer.style.display = 'none';
    }
  }

  // --- 9. ควบคุมการแสดงผลฟอร์มตามสิทธิ์ผู้ใช้ ---
  const allSections = [
    'review-plan-action-section',
    'review-supply-action-section',
    'review-finance-action-section',
    'review-a2-action-section',
    'review-a3-action-section'
  ];
  allSections.forEach(id => { if (el(id)) el(id).style.display = 'none'; });

  if (isPlanRole) {
  if (el('review-plan-action-section')) el('review-plan-action-section').style.display = 'block';

  // 🌟 รีเซ็ตและตั้งค่าสถานะงบประมาณ + ยอดสมทบอัตโนมัติตามยอดคงเหลือจริง
  const chkExist = el('chk-plan-exist');
  const chkOk = el('chk-budget-ok');
  const chkNotOk = el('chk-budget-not-ok');
  if (chkExist) chkExist.checked = true;
  if (topupAmt > 0) {
    if (chkNotOk) chkNotOk.checked = true;
  } else {
    if (chkOk) chkOk.checked = true;
  }
  togglePlanTopup();

  // 🌟 กล่องสรุปยอดแยกตามแหล่งเงินอัตโนมัติ (คำนวณจาก Dropdown ท้ายแต่ละรายการด้านบน)
  let splitBox = el('plan-split-container');
  if (!splitBox) {
    splitBox = document.createElement('div');
    splitBox.id = 'plan-split-container';
    splitBox.style.cssText = 'margin:10px 0; padding:12px; background:#eaf2f8; border-radius:6px; border-left:4px solid #2980b9;';
    el('review-plan-action-section').insertBefore(splitBox, el('review-plan-action-section').firstChild);
  }
  updateItemSourceSummary();
}
  else if (roleText.includes('พัสดุ')) { if (el('review-supply-action-section')) el('review-supply-action-section').style.display = 'block'; }
  else if (roleText.includes('งบประมาณ') || roleText.includes('การเงิน')) { if (el('review-finance-action-section')) el('review-finance-action-section').style.display = 'block'; }
  else if (roleText.includes('รอง')) { if (el('review-a2-action-section')) el('review-a2-action-section').style.display = 'block'; }
  else if (roleText.includes('ผอ') && !roleText.includes('รอง')) { if (el('review-a3-action-section')) el('review-a3-action-section').style.display = 'block'; }

  const commentInput = el('review-comment');
  if (commentInput) {
    commentInput.value = '';
    commentInput.disabled = false;
    if (commentInput.parentElement) commentInput.parentElement.style.display = 'block';
  }

  // --- 10. ปุ่มด้านล่าง ---
  const footerBtnContainer = document.querySelector('#disbReviewModal .fa-undo')?.closest('div');
  if (footerBtnContainer) {
    let cancelBtnHtml = isPlanRole
      ? `<button onclick="submitDisbReview('cancel')" style="background:#c0392b; color:white; border:none; padding:10px 15px; border-radius:6px; cursor:pointer; font-family:'Kanit'; font-weight:bold; font-size:1rem;"><i class="fas fa-trash-alt"></i> ยกเลิกคำขอ</button>`
      : '';
    footerBtnContainer.innerHTML = `
      ${cancelBtnHtml}
      <button onclick="submitDisbReview('return')" style="background:#e67e22; color:white; border:none; padding:10px 15px; border-radius:6px; cursor:pointer; font-family:'Kanit'; font-weight:bold; font-size:1rem;"><i class="fas fa-undo"></i> ส่งกลับแก้ไข</button>
      <button onclick="submitDisbReview('approve')" style="background:#27ae60; color:white; border:none; padding:10px 20px; border-radius:6px; cursor:pointer; font-family:'Kanit'; font-weight:bold; font-size:1rem;"><i class="fas fa-check-circle"></i> อนุมัติ / ส่งต่อ</button>
    `;
  }

  if (el('disbReviewModal')) el('disbReviewModal').style.display = 'flex';
}

function updateItemSourceSummary() {
  const splitBox = document.getElementById('plan-split-container');
  if (!splitBox) return;

  const selects = document.querySelectorAll('.item-funding-select');
  let totals = {};
  let sumItems = 0;

  selects.forEach(sel => {
    let src = sel.value;
    let amt = Number(sel.getAttribute('data-amount')) || 0;
    totals[src] = (totals[src] || 0) + amt;
    sumItems += amt;
  });

  // ถ้ายอดขอเบิกรวม (มี VAT/ค่าส่ง) มากกว่าผลรวมสินค้า ให้บวกส่วนต่างเข้ากองแรกอัตโนมัติ
  const reqTotal = Number(String(document.getElementById('review-fin-request')?.innerText || '0').replace(/,/g, '')) || 0;
  const extraDiff = Number((reqTotal - sumItems).toFixed(2));
  const keys = Object.keys(totals);
  if (extraDiff > 0 && keys.length > 0) {
    totals[keys[0]] += extraDiff;
  }

  let html = `<div style="font-size:0.9rem; font-weight:bold; color:#2980b9; margin-bottom:6px;">
                📌 สรุปยอดตัดงบอัตโนมัติ (เลือกแหล่งเงินที่ท้ายแต่ละรายการด้านบน):
              </div>`;
  keys.forEach(k => {
    html += `<div style="display:flex; justify-content:space-between; font-size:0.88rem; color:#2c3e50; padding:3px 0; border-bottom:1px dashed #d6eaf8;">
               <span>• ${k}</span>
               <b>${totals[k].toLocaleString('en-US', { minimumFractionDigits: 2 })} บาท</b>
             </div>`;
  });
  html += `<div style="font-size:0.78rem; color:#27ae60; margin-top:6px;">
             ✓ หากกองใดเงินโครงการไม่พอ ระบบจะดึงงบอำนวยการประเภทเดียวกันมาสมทบอัตโนมัติเมื่อ ผอ. อนุมัติ
           </div>`;
  splitBox.innerHTML = html;
}

function updatePlanSplitSum(targetTotal) {
  let sum = 0;
  document.querySelectorAll('.plan-split-input').forEach(inp => { sum += Number(inp.value) || 0; });
  const statusEl = document.getElementById('plan-split-sum-status');
  if (!statusEl) return;
  const diff = Number((targetTotal - sum).toFixed(2));
  if (Math.abs(diff) < 0.01) {
    statusEl.style.color = '#27ae60';
    statusEl.innerText = `✓ ยอดรวมตรงกับคำขอ (${sum.toLocaleString('en-US', { minimumFractionDigits: 2 })} บาท) — หากกองใดไม่พอ ระบบจะดึงงบอำนวยการประเภทเดียวกันมาสมทบอัตโนมัติ`;
  } else {
    statusEl.style.color = '#e74c3c';
    statusEl.innerText = `⚠ ยอดรวมยังไม่ตรง (${sum.toLocaleString('en-US', { minimumFractionDigits: 2 })} / ${targetTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })} บาท | ต่างกัน ${diff.toLocaleString('en-US', { minimumFractionDigits: 2 })} บาท)`;
  }
}


  // ==========================================
// 🌟 ฟังก์ชันส่งข้อมูลพิจารณาและดึงตัวเลือก
// ==========================================
function submitDisbReview(action) {
  const reqId = document.getElementById('review-req-id').value;
  let comment = document.getElementById('review-comment').value.trim();

  const roleDisplay = document.getElementById('disb-approver-role-display');
  const roleText = roleDisplay ? roleDisplay.innerText : '';
  let topupAmount = 0;
  let itemSources = [];

  // 1. ด่านงานแผนงาน
  if (roleText.includes('แผน')) {
    if (action === 'approve') {
      let planOpinion = "[บันทึกความเห็นจากงานแผนงาน] \n";

      // 🌟 เก็บแหล่งงบประมาณรายบรรทัด + รวมยอดแยกกองอัตโนมัติ
      const selects = document.querySelectorAll('.item-funding-select');
      let totals = {};
      let sumItems = 0;

      selects.forEach(sel => {
        let src = sel.value;
        let name = sel.getAttribute('data-name');
        let amt = Number(sel.getAttribute('data-amount')) || 0;
        itemSources.push({ name: name, source: src });
        totals[src] = (totals[src] || 0) + amt;
        sumItems += amt;
      });

      const reqTotal = Number(String(document.getElementById('review-fin-request')?.innerText || '0').replace(/,/g, '')) || 0;
      const extraDiff = Number((reqTotal - sumItems).toFixed(2));
      const keys = Object.keys(totals);
      if (extraDiff > 0 && keys.length > 0) {
        totals[keys[0]] += extraDiff;
      }

      if (keys.length > 0) {
        let splitParts = keys.map(k => `${k}=${Number(totals[k].toFixed(2))}`);
        planOpinion += `[แผนการตัดงบ: ${splitParts.join(', ')}] \n`;
      }

      if (document.getElementById('chk-plan-exist') && document.getElementById('chk-plan-exist').checked) planOpinion += "✓ มีโครงการในแผนปฏิบัติการ \n";
      if (document.getElementById('chk-budget-ok') && document.getElementById('chk-budget-ok').checked) planOpinion += "✓ งบประมาณเพียงพอ \n";
      if (document.getElementById('chk-budget-not-ok') && document.getElementById('chk-budget-not-ok').checked) {
        topupAmount = Number(document.getElementById('plan-topup-amount')?.value) || 0;
        if (topupAmount <= 0) {
          Swal.fire({
            icon: 'warning',
            title: 'กรุณาระบุยอดงบสมทบ',
            text: 'คุณเลือก "งบประมาณไม่เพียงพอ" กรุณาระบุยอดงบอำนวยการสมทบให้มากกว่า 0 บาทครับ',
            confirmButtonColor: '#e74c3c'
          });
          return;
        }
        planOpinion += `⚠ งบประมาณไม่เพียงพอ (เสนอขอใช้งบอำนวยการสมทบ ${topupAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} บาท) \n`;
      }
      comment = planOpinion + (comment ? "\nหมายเหตุเพิ่มเติม: " + comment : "");
    } else if (action === 'return' || action === 'cancel') {
      let prefix = action === 'return' ? "✗ ตีกลับให้แก้ไข\n" : "✗ ยกเลิกคำขอ\n";
      comment = "[บันทึกความเห็นจากงานแผนงาน]\n" + prefix + (comment ? "เหตุผล: " + comment : "");
    }
  }

  // 2. ด่านงานพัสดุ
  if (roleText.includes('พัสดุ')) {
    const chkOk = document.getElementById('chk-supply-ok');
    const chkNotOk = document.getElementById('chk-supply-not-ok');
    if (action === 'approve' && chkNotOk && chkNotOk.checked) {
      Swal.fire({ icon: 'warning', title: 'ปุ่มไม่สอดคล้อง', text: "คุณติ๊กเลือก 'ไม่เห็นควรอนุมัติ' กรุณากดปุ่มสีแดง 'ส่งกลับไปแก้ไข' แทนครับ!", confirmButtonColor: '#e74c3c', customClass: { container: 'kanit-font' } }); return;
    }
    if (action === 'return' && chkOk && chkOk.checked) {
      Swal.fire({ icon: 'warning', title: 'ปุ่มไม่สอดคล้อง', text: "คุณกดปุ่มตีกลับ แต่ยังไม่ได้ติ๊กเลือก 'ไม่เห็นควรอนุมัติ' กรุณาเปลี่ยนตัวเลือกก่อนครับ!", confirmButtonColor: '#e74c3c', customClass: { container: 'kanit-font' } }); return;
    }
    let supplyOpinion = "[ความเห็นงานพัสดุ] \n";
    if (chkOk && chkOk.checked) supplyOpinion += "✓ เห็นควรอนุมัติให้ดำเนินการได้ตามระเบียบ \n";
    else if (chkNotOk && chkNotOk.checked) {
      supplyOpinion += "✗ ไม่เห็นควรอนุมัติให้ดำเนินการ \n";
      if (!comment) {
        Swal.fire({ icon: 'warning', title: 'โปรดระบุเหตุผล', text: "กรุณาระบุเหตุผลในช่องข้อเสนอแนะด้วยครับ ว่าทำไมถึงไม่อนุมัติ", confirmButtonColor: '#e74c3c', customClass: { container: 'kanit-font' } }); return;
      }
    }
    comment = supplyOpinion + (comment ? "\nเหตุผลประกอบ: " + comment : "");
  }

  // 3. ด่านงานการเงิน
  if (roleText.includes('งบประมาณ') || roleText.includes('ด่าน 3')) {
    const chkOk = document.getElementById('chk-finance-ok');
    const chkNotOk = document.getElementById('chk-finance-not-ok');
    if (action === 'approve' && chkNotOk && chkNotOk.checked) {
      Swal.fire({ icon: 'warning', title: 'ปุ่มไม่สอดคล้อง', text: "คุณติ๊กเลือก 'ไม่เห็นควรให้ดำเนินการ' กรุณากดปุ่มสีแดง 'ส่งกลับไปแก้ไข' แทนครับ!", confirmButtonColor: '#e74c3c', customClass: { container: 'kanit-font' } }); return;
    }
    if (action === 'return' && chkOk && chkOk.checked) {
      Swal.fire({ icon: 'warning', title: 'ปุ่มไม่สอดคล้อง', text: "คุณกดปุ่มตีกลับ แต่ยังไม่ได้ติ๊กเลือก 'ไม่เห็นควรให้ดำเนินการ' กรุณาเปลี่ยนตัวเลือกก่อนครับ!", confirmButtonColor: '#e74c3c', customClass: { container: 'kanit-font' } }); return;
    }
    let finOpinion = "[ความเห็นงานการเงิน] \n";
    if (chkOk && chkOk.checked) finOpinion += "✓ เห็นควรให้ดำเนินการ \n";
    else if (chkNotOk && chkNotOk.checked) {
      finOpinion += "✗ ไม่เห็นควรให้ดำเนินการ \n";
      if (!comment) {
        Swal.fire({ icon: 'warning', title: 'โปรดระบุเหตุผล', text: "กรุณาระบุเหตุผลในช่องข้อเสนอแนะด้วยครับ ว่าทำไมถึงไม่เห็นควรให้ดำเนินการ", confirmButtonColor: '#e74c3c', customClass: { container: 'kanit-font' } }); return;
      }
    }
    comment = finOpinion + (comment ? "\nเหตุผลประกอบ: " + comment : "");
  }

  // 4. ด่านรองผู้อำนวยการ (A2)
  if (roleText.includes('รอง') || roleText.includes('ด่าน 4')) {
    const chkOk = document.getElementById('chk-a2-ok');
    const chkNotOk = document.getElementById('chk-a2-not-ok');
    if (action === 'approve' && chkNotOk && chkNotOk.checked) {
      Swal.fire({ icon: 'warning', title: 'ปุ่มไม่สอดคล้อง', text: "คุณติ๊กเลือก 'ไม่เห็นควรอนุมัติ' กรุณากดปุ่มสีแดง 'ส่งกลับไปแก้ไข' แทนครับ!", confirmButtonColor: '#e74c3c', customClass: { container: 'kanit-font' } }); return;
    }
    if (action === 'return' && chkOk && chkOk.checked) {
      Swal.fire({ icon: 'warning', title: 'ปุ่มไม่สอดคล้อง', text: "คุณกดปุ่มตีกลับ แต่ยังไม่ได้ติ๊กเลือก 'ไม่เห็นควรอนุมัติ' กรุณาเปลี่ยนตัวเลือกก่อนครับ!", confirmButtonColor: '#e74c3c', customClass: { container: 'kanit-font' } }); return;
    }
    let a2Opinion = "[ความเห็นรองผู้อำนวยการ] \n";
    if (chkOk && chkOk.checked) a2Opinion += "✓ เห็นควรอนุมัติ \n";
    else if (chkNotOk && chkNotOk.checked) {
      a2Opinion += "✗ ไม่เห็นควรอนุมัติ \n";
      if (!comment) {
        Swal.fire({ icon: 'warning', title: 'โปรดระบุเหตุผล', text: "กรุณาระบุเหตุผลในช่องข้อเสนอแนะด้วยครับ ว่าทำไมถึงไม่เห็นควรอนุมัติ", confirmButtonColor: '#e74c3c', customClass: { container: 'kanit-font' } }); return;
      }
    }
    comment = a2Opinion + (comment ? "\nเหตุผลประกอบ: " + comment : "");
  }

  // 5. ด่านผู้อำนวยการ (A3)
  if ((roleText.includes('ผอ') || roleText.includes('ด่าน 5')) && !roleText.includes('รอง')) {
    const chkOk = document.getElementById('chk-a3-ok');
    const chkNotOk = document.getElementById('chk-a3-not-ok');
    if (action === 'approve' && chkNotOk && chkNotOk.checked) {
      Swal.fire({ icon: 'warning', title: 'ปุ่มไม่สอดคล้อง', text: "คุณติ๊กเลือก 'ไม่อนุมัติ' กรุณากดปุ่มสีแดง 'ส่งกลับไปแก้ไข' แทนครับ!", confirmButtonColor: '#e74c3c', customClass: { container: 'kanit-font' } }); return;
    }
    if (action === 'return' && chkOk && chkOk.checked) {
      Swal.fire({ icon: 'warning', title: 'ปุ่มไม่สอดคล้อง', text: "คุณกดปุ่มตีกลับ แต่ยังไม่ได้ติ๊กเลือก 'ไม่อนุมัติ' กรุณาเปลี่ยนตัวเลือกก่อนครับ!", confirmButtonColor: '#e74c3c', customClass: { container: 'kanit-font' } }); return;
    }
    let a3Opinion = "[คำสั่งผู้อำนวยการ] \n";
    if (chkOk && chkOk.checked) a3Opinion += "✓ อนุมัติ \n";
    else if (chkNotOk && chkNotOk.checked) {
      a3Opinion += "✗ ไม่อนุมัติ \n";
      if (!comment) {
        Swal.fire({ icon: 'warning', title: 'โปรดระบุเหตุผล', text: "กรุณาระบุเหตุผลในช่องข้อเสนอแนะด้วยครับ ว่าทำไมถึงไม่อนุมัติ", confirmButtonColor: '#e74c3c', customClass: { container: 'kanit-font' } }); return;
      }
    }
    comment = a3Opinion + (comment ? "\nเหตุผลประกอบ: " + comment : "");
  }

  if ((action === 'return' || action === 'cancel') && !comment) {
    Swal.fire({ icon: 'warning', title: 'ขาดข้อมูลเหตุผล', text: "กรุณาระบุเหตุผลที่ตีกลับหรือยกเลิก ลงในช่องบันทึกความเห็นด้านล่างครับ", confirmButtonColor: '#e74c3c', customClass: { container: 'kanit-font' } });
    return;
  }

  let swalTitle = action === 'approve' ? 'ยืนยันการผ่านเรื่อง/อนุมัติ?' : (action === 'cancel' ? 'ยืนยันการยกเลิกคำขอนี้ถาวร?' : 'ยืนยันการส่งกลับแก้ไข/ไม่อนุมัติ?');
  let btnColor = action === 'approve' ? '#27ae60' : (action === 'cancel' ? '#c0392b' : '#e67e22');
  let confirmText = action === 'approve' ? 'ใช่, อนุมัติ/ส่งต่อ' : (action === 'cancel' ? 'ใช่, ยกเลิกคำขอ (คืนเงิน)' : 'ใช่, ตีกลับเลย');

  Swal.fire({
    title: swalTitle,
    text: action === 'cancel' ? "หากยกเลิกแล้วยอดเงินจะถูกคืนกลับเข้าโครงการอัตโนมัติ และคำขอนี้จะไม่สามารถนำกลับมาแก้ไขได้อีก ยืนยันหรือไม่?" : "คุณตรวจสอบความถูกต้องครบถ้วนแล้วใช่หรือไม่?",
    icon: action === 'cancel' ? 'warning' : 'question',
    showCancelButton: true,
    confirmButtonColor: btnColor,
    cancelButtonColor: '#bdc3c7',
    confirmButtonText: confirmText,
    cancelButtonText: 'ปิด',
    customClass: { container: 'kanit-font' }
  }).then((result) => {
    if (result.isConfirmed) {
      document.getElementById('disbReviewModal').style.display = 'none';
      const tbody = document.getElementById('disb-approve-tbody');
      if (tbody) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; padding: 40px;"><i class="fas fa-spinner fa-spin fa-3x" style="color: #8e44ad; margin-bottom: 15px;"></i><br><span style="font-size: 1.1rem; color: #333;">กำลังประมวลผลคำสั่งและแจ้งเตือน...</span></td></tr>';
      }

      google.script.run
        .withSuccessHandler(function(res) {
          if (window.AppCache) {
            window.AppCache.disbApproveInbox = null;
            window.AppCache.supplyDocs = null;
          }
          window._SupplyDocsCache = {};
          try { sessionStorage.removeItem('SOPON_SUPPLY_INBOX_70'); sessionStorage.removeItem('SOPON_SUPPLY_INBOX_69'); } catch (e) {}
          Swal.fire({ icon: 'success', title: 'สำเร็จ!', text: res.message, confirmButtonColor: '#27ae60', customClass: { container: 'kanit-font' } }).then(() => { loadDisbApproveInbox(true); });
        })
        .withFailureHandler(function(err) {
          Swal.fire({ icon: 'error', title: 'เกิดข้อผิดพลาด', text: "ไม่สามารถบันทึกข้อมูลได้: " + err.message, confirmButtonColor: '#e74c3c', customClass: { container: 'kanit-font' } }).then(() => { loadDisbApproveInbox(true); });
        })
        .processDisbursementReview({ reqId: reqId, action: action, comment: comment, topupAmount: topupAmount, itemSources: itemSources });
    }
  });
}


  // ==========================================
// 🌟 ฟังก์ชันอัปเดตช่องกรอกเงินสมทบให้อัตโนมัติ (ตอนแอดมินแผนงานติ๊ก)
// ==========================================
function togglePlanTopup() {
  const topupSection = document.getElementById('plan-topup-section');
  const topupInput = document.getElementById('plan-topup-amount');
  const chkNotOk = document.getElementById('chk-budget-not-ok');

  const elBalBefore = document.getElementById('review-fin-balance-before');
  const elReq = document.getElementById('review-fin-request');

  if (chkNotOk && topupSection && topupInput) {
    if (chkNotOk.checked) {
      topupSection.style.display = 'block';
      if (elBalBefore && elReq) {
        const balBefore = Number(String(elBalBefore.innerText || '0').replace(/,/g, '')) || 0;
        const reqAmt = Number(String(elReq.innerText || '0').replace(/,/g, '')) || 0;

        // 🌟 ลอจิกแนะนำยอดสมทบอัตโนมัติ (ปัดเศษ 2 ตำแหน่ง)
        let suggestedTopup = 0;
        if (balBefore <= 0) suggestedTopup = reqAmt;
        else if (balBefore < reqAmt) suggestedTopup = reqAmt - balBefore;

        topupInput.value = Number(suggestedTopup.toFixed(2));
      }
    } else {
      topupSection.style.display = 'none';
      topupInput.value = 0;
    }
  }
}

// ==========================================
// 🌟 โหลดคิวงานสำหรับเจ้าของโครงการ (Co-Disbursement Inbox)
// ==========================================
function loadOwnerPendingApprovals() {
  const section = document.getElementById('owner-approval-section');
  const tbody = document.getElementById('owner-approval-tbody');
  if(!section || !tbody) return;

  google.script.run
    .withSuccessHandler(function(reqs) {
       if(reqs.length === 0) {
          section.style.display = 'none';
          return;
       }
       
       section.style.display = 'block';
       let html = '';
       reqs.forEach(r => {
          // ดึงรายการสิ่งของมาโชว์ให้เจ้าของโครงการดู
          let itemsText = r.items.map(it => `&bull; ${it.name} <span style="color:#7f8c8d;">(${it.qty} ${it.unit} x ${Number(it.price).toLocaleString()} บ.)</span>`).join('<br>');
          
          html += `
            <tr style="border-bottom:1px solid #eee;">
              <td style="padding:12px; vertical-align:top;">
                <strong style="color:#2980b9; font-size:1.05rem;">${r.reqId}</strong><br>
                <span style="font-size:0.8rem; color:#7f8c8d;"><i class="far fa-clock"></i> ${r.timestamp}</span>
              </td>
              <td style="padding:12px; vertical-align:top;">
                <strong style="color:#34495e;"><i class="fas fa-user"></i> ${r.requesterEmail}</strong>
                <div style="font-size:0.85rem; color:#555; margin-top:8px; background:#f4f6f8; padding:8px; border-radius:4px;">${itemsText}</div>
              </td>
              <td style="padding:12px; text-align:right; font-weight:bold; color:#c0392b; font-size:1.1rem; vertical-align:top;">
                ${r.total.toLocaleString()} ฿
              </td>
              <td style="padding:12px; text-align:center; vertical-align:top;">
                <button onclick="processOwnerApproval('${r.reqId}', 'approve')" style="background:#27ae60; color:white; border:none; padding:8px 12px; border-radius:4px; cursor:pointer; font-weight:bold; margin-bottom:5px; width:100%; box-shadow:0 2px 4px rgba(0,0,0,0.1);"><i class="fas fa-check"></i> รับทราบ & ส่งต่อแผน</button>
                <button onclick="processOwnerApproval('${r.reqId}', 'reject')" style="background:#e74c3c; color:white; border:none; padding:8px 12px; border-radius:4px; cursor:pointer; font-weight:bold; width:100%;"><i class="fas fa-times"></i> ตีกลับให้ผู้เบิกแก้ไข</button>
              </td>
            </tr>
          `;
       });
       tbody.innerHTML = html;
    })
    .getPendingOwnerApprovals();
}


// ==========================================
// 🌟 โหลดคิวงานสำหรับเจ้าของโครงการ (Co-Disbursement Inbox)
// ==========================================
function processOwnerApproval(reqId, action) {
   const isReject = action === 'reject';
   Swal.fire({
      icon: isReject ? 'warning' : 'question',
      title: isReject ? 'ตีกลับคำขอเบิกจ่าย?' : 'ยืนยันรับทราบและส่งต่อ?',
      text: isReject ? 'กรุณาระบุเหตุผลที่ตีกลับ (ผู้ขอเบิกจะเห็นข้อความนี้)' : 'ยืนยันรับทราบ และอนุญาตให้ส่งคำขอนี้เข้าสู่งานแผนงาน ใช่หรือไม่?',
      input: isReject ? 'textarea' : undefined,
      inputPlaceholder: isReject ? 'ระบุเหตุผลที่ตีกลับ...' : undefined,
      showCancelButton: true,
      confirmButtonText: isReject ? 'ยืนยันตีกลับ' : 'ยืนยันส่งต่อแผนงาน',
      cancelButtonText: 'ยกเลิก',
      confirmButtonColor: isReject ? '#e74c3c' : '#27ae60',
      cancelButtonColor: '#bdc3c7',
      customClass: { container: 'kanit-font' },
      preConfirm: isReject ? (val) => {
         if (!val || !val.trim()) {
            Swal.showValidationMessage('ต้องระบุเหตุผลเมื่อตีกลับคำขอครับ');
            return false;
         }
         return val.trim();
      } : undefined
   }).then(result => {
      if (!result.isConfirmed) return;
      const comment = isReject ? (result.value || '') : '';
      const tbody = document.getElementById('owner-approval-tbody');
      if (tbody) tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; padding:20px;"><i class="fas fa-spinner fa-spin fa-2x" style="color:#e67e22;"></i><br>กำลังประมวลผล...</td></tr>`;

      google.script.run
        .withSuccessHandler(function(res) {
           Swal.fire({ icon: 'success', title: 'สำเร็จ!', text: res.message, customClass: { container: 'kanit-font' } });
           if (typeof loadOwnerPendingApprovals === 'function') loadOwnerPendingApprovals();
        })
        .withFailureHandler(function(err) {
           Swal.fire({ icon: 'error', title: 'ผิดพลาด', text: err.message, customClass: { container: 'kanit-font' } });
           if (typeof loadOwnerPendingApprovals === 'function') loadOwnerPendingApprovals();
        })
        .processOwnerDisbursementApproval(reqId, action, comment);
   });
}

// ==========================================
// 🌟 ฟังก์ชันโหลดและกรองตารางประวัติเบิกจ่ายทั้งหมด (Admin) - อัปเดตดัก Error
// ==========================================
let globalAllDisbAdminData = [];

// ==========================================
// 🌟 ฟังก์ชันค้นหาและวาดตารางประวัติเบิกจ่ายทั้งหมด (มีตัวเลขครบ)
// ==========================================
function ensureAllDisbCommitteeHeader_(tbody) {
   const table = tbody ? tbody.closest('table') : null;
   const headerRow = table ? table.querySelector('thead tr') : null;
   if (!headerRow) return 10;

   if (!headerRow.querySelector('#th-alldisb-comm')) {
       const th = document.createElement('th');
       th.id = 'th-alldisb-comm';
       th.style.cssText = 'padding: 12px; text-align: left; min-width: 170px;';
       th.innerHTML = '<i class="fas fa-users"></i> กรรมการตรวจรับ';

       // แทรกก่อนคอลัมน์สุดท้าย ("สถานะ") เพื่อให้อยู่ถัดจาก "รายการสิ่งของ"
       const lastTh = headerRow.lastElementChild;
       if (lastTh) headerRow.insertBefore(th, lastTh);
       else headerRow.appendChild(th);
   }
   return headerRow.children.length || 10;
}

function filterAllDisbursementsAdmin() {
   const tbody = document.getElementById('alldisb-admin-tbody');
   if (!tbody) return;

   const colCount = ensureAllDisbCommitteeHeader_(tbody);

   const searchInput = document.getElementById('search-alldisb-admin');
   const searchTxt = searchInput ? String(searchInput.value || "").toLowerCase() : "";

   const statusFilterElem = document.getElementById('filter-alldisb-status');
   const statusFilter = statusFilterElem ? statusFilterElem.value : "all";

   if (!globalAllDisbAdminData || globalAllDisbAdminData.length === 0) {
       tbody.innerHTML = `<tr><td colspan="${colCount}" style="text-align: center; padding: 30px; color: #95a5a6; font-size:1.1rem;">ไม่มีข้อมูลการเบิกจ่ายในระบบ</td></tr>`;
       return;
   }

   let html = '';
   let count = 0;

   globalAllDisbAdminData.forEach(item => {
       let safeReqId = String(item.reqId || "").toLowerCase();
       let safeProj = String(item.projectName || "").toLowerCase();
       let safeReq = String(item.requester || "").toLowerCase();
       let safeCommSearch = [item.comm1, item.comm2, item.comm3].filter(Boolean).join(' ').toLowerCase();
       let safeStatus = String(item.status || "");
       let safeSup = String(item.supplyStatus || "-");
       let safeRec = String(item.reconStatus || "-");

       let matchSearch = searchTxt === "" ||
                         safeReqId.includes(searchTxt) ||
                         safeProj.includes(searchTxt) ||
                         safeReq.includes(searchTxt) ||
                         safeCommSearch.includes(searchTxt);

       let matchStatus = true;
       if (statusFilter === 'รอ') {
           matchStatus = safeStatus.includes('รอ');
       } else if (statusFilter === 'อนุมัติ') {
           matchStatus = safeStatus.includes('อนุมัติ') && !safeStatus.includes('ไม่อนุมัติ');
       } else if (statusFilter === 'ตีกลับ') {
           matchStatus = safeStatus.includes('ส่งกลับ') || safeStatus.includes('ไม่อนุมัติ');
       } else if (statusFilter === 'ค้าง') {
           let twoDaysAgo = Date.now() - (48 * 60 * 60 * 1000);
           matchStatus = safeStatus.includes('รอ') && (item.timeVal < twoDaysAgo);
       }

       if (matchSearch && matchStatus) {
           count++;

           let mainStatusColor = '#95a5a6';
           if (safeStatus.includes('อนุมัติ') && !safeStatus.includes('ไม่อนุมัติ')) mainStatusColor = '#27ae60';
           else if (safeStatus.includes('รอ')) mainStatusColor = '#f39c12';
           else if (safeStatus.includes('ตีกลับ') || safeStatus.includes('ไม่อนุมัติ')) mainStatusColor = '#e74c3c';

           let supColor = safeSup === 'จัดทำเอกสารแล้ว' ? '#27ae60' : (safeSup === 'รอจัดทำเอกสาร' ? '#f39c12' : '#95a5a6');
           let recColor = safeRec === 'กระทบยอดแล้ว' ? '#27ae60' : (safeRec === 'รอแนบบิล' ? '#e74c3c' : '#3498db');

           let itemsListHtml = '';
           if (item.items && item.items.length > 0) {
              const displayItems = item.items.map(it => {
                 if (it.name === '#SYS_VAT#') return { label: 'ภาษีมูลค่าเพิ่ม (VAT)', meta: `${Number(it.price || 0).toLocaleString()} บ.` };
                 if (it.name === '#SYS_SHIPPING#') return { label: 'ค่าจัดส่ง', meta: `${Number(it.price || 0).toLocaleString()} บ.` };
                 return { label: it.name, meta: `${it.qty} ${it.unit}` };
              });
              itemsListHtml = `<details style="cursor:pointer; background:#fdfefe; border:1px solid #ecf0f1; border-radius:4px; padding:4px;">
                 <summary style="font-weight:bold; color:#2980b9; outline:none; user-select:none;"><i class="fas fa-box-open"></i> กางดู ${displayItems.length} รายการ</summary>
                 <ul style="margin:5px 0 0 0; padding-left:15px; color:#555; list-style-type:square;">`;
              displayItems.forEach(it => {
                 itemsListHtml += `<li>${it.label} <span style="font-size:0.75rem; color:#95a5a6;">(${it.meta})</span></li>`;
              });
              itemsListHtml += `</ul></details>`;
           } else {
              itemsListHtml = '<span style="color:#e74c3c; font-size:0.8rem;">ไม่มีรายการ</span>';
           }

           // 🌟 แสดงรายชื่อคณะกรรมการตรวจรับ (ประธาน + กรรมการ 1-2)
           const commLines = [];
           const c1 = String(item.comm1 || '').trim();
           const c2 = String(item.comm2 || '').trim();
           const c3 = String(item.comm3 || '').trim();
           if (c1 && c1 !== '-') {
              commLines.push(`<div style="margin-bottom:3px; line-height:1.35;"><span style="background:#eaf2f8; color:#1f618d; font-size:0.7rem; font-weight:bold; padding:1px 5px; border-radius:4px; margin-right:4px;">ประธาน</span><span style="color:#2c3e50; font-size:0.82rem; font-weight:500;">${c1}</span></div>`);
           }
           if (c2 && c2 !== '-') {
              commLines.push(`<div style="margin-bottom:2px; line-height:1.35; font-size:0.82rem; color:#555;"><span style="color:#95a5a6; font-size:0.75rem;">2.</span> ${c2}</div>`);
           }
           if (c3 && c3 !== '-') {
              commLines.push(`<div style="line-height:1.35; font-size:0.82rem; color:#555;"><span style="color:#95a5a6; font-size:0.75rem;">3.</span> ${c3}</div>`);
           }
           const committeeHtml = commLines.length > 0
              ? `<div style="min-width:155px;">${commLines.join('')}</div>`
              : `<span style="color:#bdc3c7; font-size:0.8rem;">- ไม่ระบุ -</span>`;

           let remainColor = item.remaining < 0 ? '#e74c3c' : '#27ae60';

           html += `<tr style="border-bottom: 1px solid #ecf0f1; transition: 0.2s; vertical-align:top;" onmouseover="this.style.background='#f9fbfc'" onmouseout="this.style.background='transparent'">
               <td style="padding: 12px;">
                  <div style="font-weight: bold; color: #8e44ad;">${item.reqId}</div>
                  <div style="color: #7f8c8d; font-size: 0.8rem; margin-top: 3px;"><i class="far fa-clock"></i> ${item.timestamp}</div>
               </td>
               <td style="padding: 12px;">
                  <div style="font-weight: 500; color: #2c3e50; line-height: 1.3; margin-bottom: 5px;">${item.projectName}</div>
                  <div style="font-size: 0.8rem; color: #95a5a6; margin-bottom: 2px;">[รหัส: ${item.projectId}]</div>
                  <div style="font-size: 0.85rem; color: #2980b9;"><i class="fas fa-user"></i> ${item.requester}</div>
               </td>
               <td style="padding: 12px;">
                  <span style="background: #f4f6f8; color: #34495e; padding: 3px 8px; border-radius: 12px; font-size: 0.8rem; border: 1px solid #bdc3c7; display: inline-block; line-height:1.2;">${item.source}</span>
               </td>
               <td style="padding: 12px; text-align: right; color: #34495e; font-weight:bold;">${Number(item.allocated).toLocaleString('en-US', {minimumFractionDigits:2})}</td>
               <td style="padding: 12px; text-align: right; color: #7f8c8d;">${Number(item.usedBefore).toLocaleString('en-US', {minimumFractionDigits:2})}</td>
               <td style="padding: 12px; text-align: right; font-weight: bold; color: #c0392b; font-size:1.05rem;">${Number(item.total).toLocaleString('en-US', {minimumFractionDigits:2})}</td>
               <td style="padding: 12px; text-align: right; font-weight: bold; color: ${remainColor}; font-size:1.05rem;">${Number(item.remaining).toLocaleString('en-US', {minimumFractionDigits:2})}</td>
               <td style="padding: 12px;">${itemsListHtml}</td>
               <td style="padding: 12px;">${committeeHtml}</td>
               <td style="padding: 12px; text-align: center;">
                  <div style="margin-bottom:3px;"><span style="background:${mainStatusColor}; color:white; padding:4px 8px; border-radius:12px; font-size:0.75rem; display:inline-block; line-height:1.3;">${safeStatus}</span></div>
                  <div style="font-size:0.75rem; color:${supColor}; margin-bottom:2px;"><i class="fas fa-box"></i> ${safeSup}</div>
                  <div style="font-size:0.75rem; color:${recColor};"><i class="fas fa-coins"></i> ${safeRec}</div>
               </td>
           </tr>`;
       }
   });

   if (count === 0) {
       html = `<tr><td colspan="${colCount}" style="text-align: center; padding: 30px; color: #e74c3c; font-weight:bold; font-size:1.1rem;">ไม่พบข้อมูลที่ตรงกับเงื่อนไขการค้นหา</td></tr>`;
   }
   tbody.innerHTML = html;
}


function loadAllDisbursementsAdmin() {
   const tbody = document.getElementById('alldisb-admin-tbody');
   const yearSelect = document.getElementById('alldisb-year-filter');

   // ถ้ากล่องไม่มีค่า ให้ถือว่าเป็น 'all' เพื่อดึงข้อมูลทั้งหมดมาก่อน
   let year = yearSelect ? yearSelect.value : 'all';
   if (!year || year.trim() === '') year = 'all';

   if (!tbody) return;

   const colCount = ensureAllDisbCommitteeHeader_(tbody);
   tbody.innerHTML = `<tr><td colspan="${colCount}" style="text-align: center; padding: 40px; color:#3498db;"><i class="fas fa-spinner fa-spin fa-2x"></i><br>กำลังประมวลผลข้อมูลการเบิกจ่ายทั้งหมด...</td></tr>`;

   google.script.run
     .withSuccessHandler(function(data) {
         try {
             globalAllDisbAdminData = data || [];
             filterAllDisbursementsAdmin();
         } catch(e) {
             console.error("Render Error:", e);
             tbody.innerHTML = `<tr><td colspan="${colCount}" style="text-align: center; color: #e74c3c; padding: 20px; font-weight:bold;">เกิดข้อผิดพลาดในการวาดตาราง: ${e.message}</td></tr>`;
         }
     })
     .withFailureHandler(function(err) {
         tbody.innerHTML = `<tr><td colspan="${colCount}" style="text-align: center; color: red; padding: 20px; font-weight:bold;">โหลดข้อมูลไม่สำเร็จ: ${err.message}</td></tr>`;
     })
     .getAllDisbursementHistoryAdmin(year);
}

// ==========================================
// 🌟 ระบบ Popup แนบบิล (Clearance) ด้วย SweetAlert2
// ==========================================
// ==========================================
// 🌟 ระบบ Popup แนบบิล (รองรับแนบบิลปกติ + ปรับรายการ + งานจ้างไม่มีบิลร้านค้า + แปลงรูป iPhone HEIC)
// ==========================================
function openBillPopup(reqId, projectName, totalAmount, itemsJsonStr) {
   let parsedItems = [];
   try { parsedItems = JSON.parse(decodeURIComponent(itemsJsonStr)); } catch(e) { parsedItems = []; }

   const realItems = parsedItems.filter(it => it.name !== '#SYS_VAT#' && it.name !== '#SYS_SHIPPING#');
   const previewListHtml = realItems.length > 0
     ? `<div style="text-align:left; background:#f8f9f9; border:1px solid #e5e8e8; border-radius:8px; padding:10px 12px; margin:12px 0; max-height:150px; overflow-y:auto; font-size:0.84rem; color:#2c3e50;">
          <div style="font-weight:bold; color:#7f8c8d; margin-bottom:5px; font-size:0.78rem;">รายการที่เสนอขอไว้ (${realItems.length} รายการ | ยอดรวมขอเบิก ${fmtDeskBillCur2_(totalAmount)} บ.):</div>
          ${realItems.map((it, i) => `<div style="margin-bottom:3px;">${i + 1}. ${it.name} <span style="color:#7f8c8d;">(${it.qty} ${it.unit} = <b>${fmtDeskBillCur_(getDeskItemTotal_(it))} บ.</b>)</span></div>`).join('')}
        </div>`
     : '';

   // ขั้นตอนที่ 1: หน้าต่างถามนำ 3 รูปแบบชัดเจน
   Swal.fire({
      title: 'ตรวจสอบรายการก่อนแจ้งเบิก / แนบบิล',
      icon: 'question',
      width: 560,
      showConfirmButton: false,
      showCancelButton: false,
      customClass: { container: 'kanit-font' },
      html: `
        <div style="font-size:0.96rem; color:#8e44ad; font-weight:bold; margin-bottom:4px;">${projectName}</div>
        <div style="font-size:0.86rem; color:#34495e; margin-top:6px;">
          เลือกรูปแบบการดำเนินการของคำขอเบิกนี้:
        </div>
        ${previewListHtml}
        <div style="display:flex; flex-direction:column; gap:8px; margin-top:12px;">
          <button type="button" id="desk-choice-match" style="width:100%; padding:11px 14px; border:none; border-radius:8px; background:#27ae60; color:#fff; font-family:'Kanit'; font-size:0.94rem; font-weight:bold; cursor:pointer; box-shadow:0 2px 6px rgba(39,174,96,0.25);">
            ✅ มีบิลร้านค้า — ตรงตามรายการที่เสนอทั้งหมด
          </button>
          <button type="button" id="desk-choice-modify" style="width:100%; padding:11px 14px; border:none; border-radius:8px; background:#8e44ad; color:#fff; font-family:'Kanit'; font-size:0.94rem; font-weight:bold; cursor:pointer; box-shadow:0 2px 6px rgba(142,68,173,0.25);">
            ✏️ มีบิลร้านค้า — ปรับจำนวน / ยกเลิก / แจงย่อย / ซื้อเพิ่ม (รองรับ Excel)
          </button>
          <button type="button" id="desk-choice-nobill" style="width:100%; padding:11px 14px; border:none; border-radius:8px; background:#148f77; color:#fff; font-family:'Kanit'; font-size:0.94rem; font-weight:bold; cursor:pointer; box-shadow:0 2px 6px rgba(20,143,119,0.25);">
            📄 ไม่มีบิลร้านค้า — งานจ้างซ่อม / จ้างเหมา (ยืนยันยอดดำเนินการจริง)
          </button>
          <button type="button" onclick="openHelpTopicFloating('bills')" style="width:100%; text-align:center; padding:8px 12px; border-radius:8px; background:#eafaf1; border:1px solid #a9dfbf; color:#1e8449; font-family:'Kanit'; font-size:0.84rem; font-weight:600; cursor:pointer; margin-top:2px;">
            <i class="fas fa-book-open"></i> อ่านคู่มือการแนบบิล / งานจ้างไม่มีบิล (เปิดคู่มือลอย)
          </button>
          <button type="button" id="desk-choice-cancel" style="width:100%; padding:8px 14px; border:1px solid #d5dbdb; border-radius:8px; background:#f8f9fa; color:#566573; font-family:'Kanit'; font-size:0.88rem; cursor:pointer; margin-top:2px;">
            ยกเลิก
          </button>
        </div>
      `,
      didOpen: () => {
         document.getElementById('desk-choice-match').addEventListener('click', () => {
            Swal.close();
            openBillUploadModal_(reqId, projectName, totalAmount, parsedItems, 'normal');
         });
         document.getElementById('desk-choice-modify').addEventListener('click', () => {
            Swal.close();
            openBillUploadModal_(reqId, projectName, totalAmount, parsedItems, 'modify');
         });
         document.getElementById('desk-choice-nobill').addEventListener('click', () => {
            Swal.close();
            openBillUploadModal_(reqId, projectName, totalAmount, parsedItems, 'no_bill');
         });
         document.getElementById('desk-choice-cancel').addEventListener('click', () => Swal.close());
      }
   });
}


function fmtDeskBillCur_(n) {
   const num = Number(n) || 0;
   return (Math.abs(num % 1) < 0.005)
     ? num.toLocaleString('th-TH', { maximumFractionDigits: 0 })
     : num.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function fmtDeskBillCur2_(n) {
   return (Number(n) || 0).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function getDeskItemTotal_(it) {
   return Number(((parseFloat(it.qty) || 0) * (parseFloat(it.price) || 0)).toFixed(2));
}

function calcExpectedForSelectedDesk_(selectedSet, linkableItems, reqVatAmount, totalAmount) {
   const itemTotalMap = {};
   (linkableItems || []).forEach(it => { itemTotalMap[it.name] = getDeskItemTotal_(it); });
   const selArr = Array.from(selectedSet || []);
   if (selArr.length === 0) return 0;
   const itemsSum = Number(selArr.reduce((acc, nm) => acc + (itemTotalMap[nm] || 0), 0).toFixed(2));
   const allSelected = (linkableItems || []).length > 0 && selArr.length === linkableItems.length;
   if (allSelected && (Number(reqVatAmount) || 0) > 0) {
      return Number((itemsSum + (Number(reqVatAmount) || 0)).toFixed(2));
   }
   return itemsSum;
}

function calcDeskBillExpectedStats_(selectedNames, itemsList, extraRowsOrStr, reqVatAmount) {
   const itemTotalMap = {};
   (itemsList || []).forEach(it => { itemTotalMap[it.name] = getDeskItemTotal_(it); });

   const selArr = Array.from(selectedNames || []);
   const selSum = Number(selArr.reduce((acc, nm) => acc + (itemTotalMap[nm] || 0), 0).toFixed(2));

   let extraSum = 0;
   let extraCount = 0;
   let hasLegacyExtraStr = false;

   if (Array.isArray(extraRowsOrStr)) {
      extraRowsOrStr.forEach(er => {
         const nm = String(er && er.name || '').trim();
         const q = parseFloat(er && er.qty) || 0;
         const p = parseFloat(er && er.price) || 0;
         if (nm || p > 0) {
            extraCount++;
            extraSum += q * p;
         }
      });
      extraSum = Number(extraSum.toFixed(2));
   } else if (typeof extraRowsOrStr === 'string') {
      const legacyArr = extraRowsOrStr.split(',').map(s => s.trim()).filter(Boolean);
      extraCount = legacyArr.length;
      hasLegacyExtraStr = extraCount > 0;
   }

   const allSelected = (itemsList || []).length > 0 && selArr.length === (itemsList || []).length;
   const vatIncluded = (allSelected && (Number(reqVatAmount) || 0) > 0) ? (Number(reqVatAmount) || 0) : 0;
   const expectedSum = Number((selSum + extraSum + vatIncluded).toFixed(2));

   return { selCount: selArr.length, selSum, extraCount, extraSum, vatIncluded, expectedSum, hasLegacyExtraStr };
}

function buildDeskBillCompareHtml_(selectedNames, itemsList, billAmountRaw, extraRowsOrStr, reqVatAmount) {
   const st = calcDeskBillExpectedStats_(selectedNames, itemsList, extraRowsOrStr, reqVatAmount);
   const billAmt = parseFloat(billAmountRaw);
   const hasBillAmt = !isNaN(billAmt) && billAmt > 0;

   if (st.selCount === 0 && st.extraCount === 0) {
      return `<div style="margin-top:6px; padding:5px 8px; border-radius:6px; background:#f8fafc; border:1px dashed #cbd5e1; font-size:0.75rem; color:#64748b;">
        <i class="fas fa-balance-scale"></i> เลือกรายการด้านล่าง หรือเพิ่มรายการทำเพิ่ม เพื่อเทียบยอดกับบิลจริง
      </div>`;
   }

   if (st.selCount === 0 && st.hasLegacyExtraStr) {
      return `<div style="margin-top:6px; padding:5px 8px; border-radius:6px; background:#f5eef8; border:1px solid #d2b4de; font-size:0.76rem; color:#6c3483;">
        <i class="fas fa-plus-circle"></i> รายการนี้ผูกเฉพาะ <b>รายการเพิ่มเติมที่ไม่ได้ขออนุมัติไว้</b>${hasBillAmt ? ` — ยอดจริง <b>${fmtDeskBillCur2_(billAmt)} บ.</b>` : ''}
      </div>`;
   }

   let statusBadge = `<span style="color:#64748b; font-size:0.74rem;">กรอกยอดจ่ายจริงเพื่อเทียบส่วนต่าง</span>`;
   let bg = '#f8fafc', bd = '#cbd5e1';

   if (hasBillAmt) {
      const diff = Number((billAmt - st.expectedSum).toFixed(2));
      if (Math.abs(diff) < 0.01) {
         bg = '#eafaf1'; bd = '#82e0aa';
         statusBadge = `<span style="background:#27ae60; color:#fff; padding:1px 7px; border-radius:8px; font-size:0.73rem; font-weight:bold;"><i class="fas fa-check"></i> ตรงยอดพอดี</span>`;
      } else if (diff < 0) {
         bg = '#eafaf1'; bd = '#a9dfbf';
         statusBadge = `<span style="background:#16a085; color:#fff; padding:1px 7px; border-radius:8px; font-size:0.73rem; font-weight:bold;">↓ ประหยัดลง ${fmtDeskBillCur2_(Math.abs(diff))} บ.</span>`;
      } else {
         bg = '#fff4e5'; bd = '#f5b041';
         statusBadge = `<span style="background:#e67e22; color:#fff; padding:1px 7px; border-radius:8px; font-size:0.73rem; font-weight:bold;">⚠ สูงกว่าผลรวมรายการ +${fmtDeskBillCur2_(diff)} บ.</span>`;
      }
   }

   const extraTag = st.extraCount > 0
      ? (st.hasLegacyExtraStr
          ? ' <span style="color:#8e44ad; font-weight:bold;">(+เพิ่มเติม)</span>'
          : ` <span style="color:#8e44ad; font-weight:bold;">(+รายการทำเพิ่ม ${st.extraCount} รายการ = ${fmtDeskBillCur2_(st.extraSum)} บ.)</span>`)
      : '';

   const vatNote = (Number(reqVatAmount) || 0) > 0 && st.vatIncluded === 0
      ? `<div style="font-size:0.7rem; color:#7f8c8d; margin-top:3px;">* ยอดขอรายรายการยังไม่รวม VAT ของคำขอนี้ (${fmtDeskBillCur2_(reqVatAmount)} บ.)</div>`
      : '';

   return `<div style="margin-top:6px; padding:6px 9px; border-radius:7px; background:${bg}; border:1px solid ${bd};">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:5px; font-size:0.78rem;">
         <span style="color:#334155;">รวมรายการที่ผูกไว้ (${st.selCount + st.extraCount} รายการ): <b>${fmtDeskBillCur2_(st.expectedSum)} บ.</b>${extraTag}</span>
         ${statusBadge}
      </div>
      ${vatNote}
   </div>`;
}

function buildDeskOverageGuardHtml_(bill, itemsList, reqVatAmount) {
   const billAmt = parseFloat(bill.amount);
   if (isNaN(billAmt) || billAmt <= 0) return '';
   const st = calcDeskBillExpectedStats_(bill.selectedItems, itemsList, bill.extraRows || [], reqVatAmount);
   if (st.selCount === 0 && st.extraCount === 0) return '';
   const diff = Number((billAmt - st.expectedSum).toFixed(2));
   if (diff <= 1) return '';

   const checked = bill.priceIncreaseConfirmed ? 'checked' : '';
   return `<div style="margin-top:7px; padding:9px 11px; border-radius:8px; background:#fff8eb; border:1.5px solid #f39c12; font-size:0.79rem; color:#7e5109;">
      <div style="font-weight:bold; color:#c0392b; margin-bottom:5px;">
        <i class="fas fa-exclamation-triangle"></i> ยอดบิลจริงสูงกว่าผลรวมรายการอยู่ <b>+${fmtDeskBillCur2_(diff)} บาท</b> — โปรดระบุสาเหตุ (เพื่อให้งานพัสดุดึงรายการลง Excel/e-GP ได้ครบ):
      </div>
      <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center; margin-bottom:6px;">
        <button type="button" class="btn-add-bill-extra" data-id="${bill.id}" style="background:#8e44ad; color:#fff; border:none; border-radius:6px; padding:5px 10px; font-family:'Kanit'; font-size:0.78rem; font-weight:bold; cursor:pointer;">
          <i class="fas fa-plus-circle"></i> มีรายการทำเพิ่ม / ซื้อของเพิ่ม (คลิกเพิ่มรายการ)
        </button>
        <label style="display:inline-flex; align-items:center; gap:5px; cursor:pointer; font-weight:600; color:#7e5109; background:#fff; border:1px solid #f5cba7; padding:4px 9px; border-radius:6px;">
          <input type="checkbox" class="chk-bill-price-up" data-id="${bill.id}" ${checked} style="accent-color:#e67e22;">
          ยืนยันว่าเป็นรายการเดิมทั้งหมด แต่ราคาสินค้า/ค่าแรงปรับขึ้น
        </label>
      </div>
      ${bill.priceIncreaseConfirmed ? `
        <input type="text" class="inp-bill-price-reason" data-id="${bill.id}" value="${String(bill.priceIncreaseReason || '').replace(/"/g, '&quot;')}"
          placeholder="ระบุเหตุผลสั้น ๆ เช่น ราคาหน้าร้านปรับขึ้นจากใบเสนอราคา (ไม่บังคับ)"
          style="width:100%; padding:4px 8px; border:1px solid #f5b041; border-radius:5px; background:#fff; font-family:'Kanit'; font-size:0.78rem; box-sizing:border-box;">
      ` : ''}
   </div>`;
}

// ขั้นตอนที่ 2: หน้าต่างแนบบิล / ยืนยันยอดงานจ้างไม่มีบิล (รองรับ HEIC จาก iPhone + เทียบยอดรายใบ + ล็อก 1 รายการต่อ 1 บิล)
function openBillUploadModal_(reqId, projectName, totalAmount, parsedItems, mode) {
   const isNoBillMode = (mode === 'no_bill');
   const isModifiedMode = (mode === true || mode === 'modify');

   const vatObj = (parsedItems || []).find(it => it.name === '#SYS_VAT#');
   const reqVatAmount = vatObj ? (Number(vatObj.price) || 0) : 0;

   const originalItems = (parsedItems || [])
     .filter(it => it.name !== '#SYS_VAT#' && it.name !== '#SYS_SHIPPING#')
     .map((it, idx) => ({
       uid: 'orig_' + idx,
       name: String(it.name || '').trim(),
       qty: Number(it.qty) || 1,
       origQty: Number(it.qty) || 1,
       unit: String(it.unit || '').trim(),
       price: Number(it.price) || 0,
       origPrice: Number(it.price) || 0,
       status: it.status || 'ปกติ',
       note: it.note || '',
       isEditingQtyPrice: false,
       isOriginal: (it.status !== 'เพิ่มเติม')
     }));

   let addedItems = [];
   let addedCounter = 0;
   let billList = [];
   let uidCounter = 0;
   let isAdjustOpen = !!isModifiedMode;
   let importedBillAssignMap = {}; // { 1: ['itemA', ...], 2: ['itemB', ...] }
   let itemBillTagMap = {};        // { 'itemA': 1, 'itemB': 2 }
   let excelStatusBannerHtml = '';

   const buildCurrentItemBillMap_ = () => {
       const map = Object.assign({}, itemBillTagMap);
       billList.forEach((b, idx) => {
           b.selectedItems.forEach(nm => { map[nm] = idx + 1; });
       });
       return map;
   };

   const applyImportedBillsToExistingCards_ = () => {
       const billNos = Object.keys(importedBillAssignMap);
       if (billNos.length === 0 || billList.length === 0) return;
       const activeNames = new Set(getActiveLinkableItems().map(it => it.name));
       const assignedAlready = new Set();
       billList.forEach((b, idx) => {
           const targetList = importedBillAssignMap[idx + 1];
           if (Array.isArray(targetList) && targetList.length > 0) {
               b.selectedItems.clear();
               targetList.forEach(nm => {
                   if (activeNames.has(nm) && !assignedAlready.has(nm)) {
                       b.selectedItems.add(nm);
                       assignedAlready.add(nm);
                   }
               });
           }
       });
   };

   const getPreselectSetForNewBillNo_ = (billNo) => {
       const targetList = importedBillAssignMap[billNo];
       if (!Array.isArray(targetList) || targetList.length === 0) return new Set();
       const activeNames = new Set(getActiveLinkableItems().map(it => it.name));
       const usedInOthers = new Set();
       billList.forEach(b => b.selectedItems.forEach(nm => usedInOthers.add(nm)));
       const sel = new Set();
       targetList.forEach(nm => {
           if (activeNames.has(nm) && !usedInOthers.has(nm)) sel.add(nm);
       });
       return sel;
   };

   const getActiveLinkableItems = () => {
       const activeOrig = originalItems.filter(it => it.status !== 'ยกเลิก' && it.status !== 'แจงย่อยแล้ว');
       const activeAdded = addedItems.filter(it => String(it.name || '').trim() !== '');
       return [...activeOrig, ...activeAdded];
   };

   const createNoBillEntry = (preselectRemaining) => {
       uidCounter++;
       const linkable = getActiveLinkableItems();
       const usedInOthers = new Set();
       billList.forEach(b => b.selectedItems.forEach(nm => usedInOthers.add(nm)));
       const nextBillNo = billList.length + 1;
       const importedSel = getPreselectSetForNewBillNo_(nextBillNo);
       const sel = new Set();
       if (importedSel.size > 0) {
           importedSel.forEach(nm => sel.add(nm));
       } else if (preselectRemaining) {
           linkable.forEach(it => { if (!usedInOthers.has(it.name)) sel.add(it.name); });
       }
       const expAmt = sel.size > 0
         ? calcExpectedForSelectedDesk_(sel, linkable, reqVatAmount, totalAmount)
         : (Number(totalAmount) || 0);
       billList.push({
           id: uidCounter,
           isNoBill: true,
           file: null,
           previewUrl: '',
           matchChoice: 'exact',
           amount: expAmt > 0 ? String(expAmt) : '',
           contractorNote: '',
           selectedItems: sel,
           extraRows: [],
           priceIncreaseConfirmed: false,
           priceIncreaseReason: ''
       });
   };

   // ถ้าเปิดด้วยโหมด "ไม่มีบิลร้านค้า" -> สร้างการ์ดงานจ้างไม่มีบิลรอไว้ให้ทันที
   if (isNoBillMode) {
       createNoBillEntry(true);
   }

   const updateSummaryBar = () => {
       const countEl = document.getElementById('billTotalCount');
       const sumEl = document.getElementById('billRunningSum');
       const total = billList.reduce((acc, b) => acc + (parseFloat(b.amount) || 0), 0);
       if (countEl) countEl.textContent = billList.length;
       if (sumEl) {
           sumEl.textContent = fmtDeskBillCur2_(total);
           sumEl.style.color = total > totalAmount ? '#e74c3c' : '#27ae60';
       }
       const overHint = document.getElementById('billOverageHint');
       if (overHint) {
           if (total > totalAmount) {
               const diff = total - totalAmount;
               overHint.innerHTML = `<i class="fas fa-info-circle"></i> ยอดจ่ายจริงรวมสูงกว่าที่ขออนุมัติไว้ <b>+${fmtDeskBillCur2_(diff)} บ.</b> — บันทึกส่งได้ปกติ งานบัญชีจะหักส่วนต่างจากงบโครงการตอนกระทบยอดครับ`;
               overHint.style.display = 'block';
           } else {
               overHint.style.display = 'none';
           }
       }
   };

   const isOrigModifiedQtyPrice_ = (it) => (
       it.isOriginal && (Math.abs((parseFloat(it.qty) || 0) - (Number(it.origQty) || 0)) > 0.0001 || Math.abs((parseFloat(it.price) || 0) - (Number(it.origPrice) || 0)) > 0.005)
   );

   const renderAdjustPanel = () => {
       const wrapper = document.getElementById('billAdjustWrapper');
       const panel = document.getElementById('billAdjustBody');
       const badge = document.getElementById('billAdjustBadge');
       const topExcelBanner = document.getElementById('billExcelStatusBannerTop');
       if (topExcelBanner) topExcelBanner.innerHTML = excelStatusBannerHtml;
       if (!panel || !wrapper) return;

       wrapper.style.display = isAdjustOpen ? 'block' : 'none';
       const quickSwitch = document.getElementById('quickSwitchToAdjust');
       if (quickSwitch) quickSwitch.style.display = isAdjustOpen ? 'none' : 'block';

       const changedCount = originalItems.filter(it => it.status === 'ยกเลิก' || it.status === 'แจงย่อยแล้ว' || isOrigModifiedQtyPrice_(it)).length + addedItems.length;
       if (badge) {
           badge.textContent = changedCount > 0 ? `ปรับปรุงแล้ว ${changedCount} รายการ` : 'แก้จำนวน/ราคา • ยกเลิก • แจงย่อย • เพิ่มใหม่';
           badge.style.background = changedCount > 0 ? '#8e44ad' : '#eef2f7';
           badge.style.color = changedCount > 0 ? '#fff' : '#566573';
       }

       if (!isAdjustOpen) return;

       const origHtml = originalItems.map((it) => {
           const isStrike = (it.status === 'ยกเลิก' || it.status === 'แจงย่อยแล้ว');
           const isQtyPriceAdj = !isStrike && isOrigModifiedQtyPrice_(it);
           const statusTag = it.status === 'ยกเลิก'
               ? `<span style="background:#fdedec; color:#c0392b; font-size:0.72rem; padding:1px 6px; border-radius:4px; margin-left:4px;">ไม่ได้จัดซื้อ</span>`
               : (it.status === 'แจงย่อยแล้ว'
                   ? `<span style="background:#ebf5fb; color:#2471a3; font-size:0.72rem; padding:1px 6px; border-radius:4px; margin-left:4px;">แจงย่อยแล้ว</span>`
                   : (isQtyPriceAdj
                       ? `<span style="background:#fef5e7; color:#b95800; border:1px solid #f5cba7; font-size:0.71rem; font-weight:bold; padding:1px 6px; border-radius:4px; margin-left:4px;">ปรับซื้อจริง (เดิม ${it.origQty} × ${fmtDeskBillCur_(it.origPrice)})</span>`
                       : ''));

           const billTagNo = !isStrike ? itemBillTagMap[it.name] : null;
           const billTagHtml = billTagNo
               ? `<span style="background:#e8f8f5; color:#117864; border:1px solid #a3e4d7; font-size:0.7rem; font-weight:bold; padding:1px 6px; border-radius:6px; margin-left:4px;">บิลที่ ${billTagNo}</span>`
               : '';

           const inlineEditBox = (!isStrike && (it.isEditingQtyPrice || isQtyPriceAdj))
               ? `<div style="margin-top:5px; padding:6px 8px; background:#fffdf2; border:1px solid #f7dc6f; border-radius:6px; display:flex; align-items:center; flex-wrap:wrap; gap:6px; font-size:0.76rem; color:#7d6608;">
                    <span>ซื้อจริง:</span>
                    <input type="number" step="any" min="0" class="inp-orig-qty" data-uid="${it.uid}" value="${it.qty}" style="width:64px; padding:3px 5px; border:1px solid #d4ac0d; border-radius:4px; text-align:center; font-family:'Kanit'; font-size:0.8rem; font-weight:bold;">
                    <span>${it.unit || 'หน่วย'} ×</span>
                    <input type="number" step="0.01" min="0" class="inp-orig-price" data-uid="${it.uid}" value="${it.price}" style="width:84px; padding:3px 5px; border:1px solid #d4ac0d; border-radius:4px; text-align:right; font-family:'Kanit'; font-size:0.8rem; font-weight:bold;">
                    <span>บ. = <b id="orig-sub-${it.uid}" style="color:#c0392b;">${fmtDeskBillCur2_(getDeskItemTotal_(it))} บ.</b></span>
                    <button type="button" class="btn-reset-orig-qp" data-uid="${it.uid}" style="margin-left:auto; background:#fff; color:#7f8c8d; border:1px solid #cbd5e1; border-radius:4px; padding:2px 7px; font-size:0.72rem; cursor:pointer; font-family:'Kanit';">↺ คืนค่าเดิม</button>
                  </div>`
               : '';

           return `
             <div style="padding:6px 8px; border-bottom:1px solid #eee; background:${isStrike ? '#f8f9f9' : (isQtyPriceAdj ? '#fffef8' : '#fff')};">
               <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap;">
                 <div style="flex:1; min-width:220px; font-size:0.82rem; color:${isStrike ? '#95a5a6' : '#2c3e50'}; ${isStrike ? 'text-decoration:line-through;' : ''}">
                   ${it.name} <span style="font-size:0.75rem; color:#7f8c8d;">(${it.qty} ${it.unit} × ${fmtDeskBillCur_(it.price)} = <b>${fmtDeskBillCur_(getDeskItemTotal_(it))} บ.</b>)</span>${statusTag}${billTagHtml}
                 </div>
                 <div style="display:flex; gap:4px; flex-shrink:0;">
                   ${!isStrike ? `
                     <button type="button" class="btn-edit-orig-qp" data-uid="${it.uid}" style="background:#fef9e7; color:#b7950b; border:1px solid #f7dc6f; border-radius:5px; padding:2px 7px; font-size:0.73rem; cursor:pointer; font-family:'Kanit'; font-weight:600;">✏️ ปรับจำนวน/ราคา</button>
                     <button type="button" class="btn-split-orig" data-uid="${it.uid}" style="background:#ebf5fb; color:#2980b9; border:1px solid #aed6f1; border-radius:5px; padding:2px 7px; font-size:0.73rem; cursor:pointer; font-family:'Kanit';">↳ แจงย่อย</button>
                     <button type="button" class="btn-cancel-orig" data-uid="${it.uid}" style="background:#fdedec; color:#e74c3c; border:1px solid #f5b7b1; border-radius:5px; padding:2px 7px; font-size:0.73rem; cursor:pointer; font-family:'Kanit';">✕ ไม่ได้ซื้อ</button>
                   ` : `
                     <button type="button" class="btn-restore-orig" data-uid="${it.uid}" style="background:#eafaf1; color:#27ae60; border:1px solid #a9dfbf; border-radius:5px; padding:2px 7px; font-size:0.73rem; cursor:pointer; font-family:'Kanit';">↺ คืนค่า</button>
                   `}
                 </div>
               </div>
               ${inlineEditBox}
             </div>`;
       }).join('');

       const addedHtml = addedItems.map((ad) => `
         <div style="display:grid; grid-template-columns: 2.2fr 0.7fr 0.8fr 1fr auto; gap:5px; align-items:center; padding:6px; background:#fef9e7; border:1px solid #f9e79f; border-radius:6px; margin-top:6px;">
           <input type="text" class="inp-add-name" data-id="${ad.id}" value="${String(ad.name).replace(/"/g, '&quot;')}" placeholder="ชื่อรายการที่ซื้อจริง *" style="padding:4px 6px; border:1px solid #ccc; border-radius:4px; font-size:0.8rem; font-family:'Kanit';">
           <input type="number" step="any" min="0" class="inp-add-qty" data-id="${ad.id}" value="${ad.qty}" placeholder="จำนวน" style="padding:4px 5px; border:1px solid #ccc; border-radius:4px; font-size:0.8rem; font-family:'Kanit';">
           <input type="text" class="inp-add-unit" data-id="${ad.id}" value="${String(ad.unit).replace(/"/g, '&quot;')}" placeholder="หน่วย" style="padding:4px 5px; border:1px solid #ccc; border-radius:4px; font-size:0.8rem; font-family:'Kanit';">
           <input type="number" step="0.01" min="0" class="inp-add-price" data-id="${ad.id}" value="${ad.price}" placeholder="ราคา/หน่วย" style="padding:4px 5px; border:1px solid #ccc; border-radius:4px; font-size:0.8rem; font-family:'Kanit';">
           <button type="button" class="btn-del-add" data-id="${ad.id}" style="background:#e74c3c; color:#fff; border:none; border-radius:4px; padding:4px 7px; font-size:0.75rem; cursor:pointer;">✕</button>
           <div style="grid-column: 1 / -1; font-size:0.72rem; color:#9a7d0a; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:4px;">
             <span>หมายเหตุ: ${ad.note}</span>
             ${(ad.billNo || itemBillTagMap[ad.name]) ? `<span style="background:#e8f8f5; color:#117864; border:1px solid #a3e4d7; font-size:0.7rem; font-weight:bold; padding:0 6px; border-radius:6px;">บิลที่ ${ad.billNo || itemBillTagMap[ad.name]}</span>` : ''}
           </div>
         </div>
       `).join('');

       panel.innerHTML = `
         <div style="border:1px solid #e5e8e8; border-radius:6px; overflow:hidden; margin-bottom:8px;">
           ${origHtml || '<div style="padding:8px; font-size:0.8rem; color:#95a5a6;">ไม่มีรายการเดิม</div>'}
         </div>
         ${addedHtml}
         <button type="button" id="btnAddNewActualItem" style="margin-top:8px; width:100%; padding:6px; background:#fef9e7; color:#b7950b; border:1px dashed #f1c40f; border-radius:6px; font-size:0.82rem; font-weight:bold; cursor:pointer; font-family:'Kanit';">
           + เพิ่มรายการที่จัดซื้อจริง (เพิ่มเติม / ทดแทน)
         </button>`;

       panel.querySelectorAll('.btn-cancel-orig').forEach(btn => {
           btn.addEventListener('click', () => {
               const it = originalItems.find(x => x.uid === btn.dataset.uid);
               if (it) {
                   it.status = 'ยกเลิก';
                   it.note = 'ไม่ได้จัดซื้อ';
                   billList.forEach(b => b.selectedItems.delete(it.name));
                   renderAdjustPanel();
                   renderBillList();
               }
           });
       });
       panel.querySelectorAll('.btn-split-orig').forEach(btn => {
           btn.addEventListener('click', () => {
               const it = originalItems.find(x => x.uid === btn.dataset.uid);
               if (it) {
                   it.status = 'แจงย่อยแล้ว';
                   it.note = 'แจงรายละเอียดรายการย่อยตอนส่งบิล';
                   billList.forEach(b => b.selectedItems.delete(it.name));
                   addedCounter++;
                   addedItems.push({ id: addedCounter, name: '', qty: 1, unit: 'ชิ้น', price: '', note: `แจงย่อยจาก: ${it.name}` });
                   renderAdjustPanel();
                   renderBillList();
               }
           });
       });
       panel.querySelectorAll('.btn-edit-orig-qp').forEach(btn => {
           btn.addEventListener('click', () => {
               const it = originalItems.find(x => x.uid === btn.dataset.uid);
               if (it) {
                   it.isEditingQtyPrice = !it.isEditingQtyPrice;
                   renderAdjustPanel();
               }
           });
       });
       panel.querySelectorAll('.btn-reset-orig-qp').forEach(btn => {
           btn.addEventListener('click', () => {
               const it = originalItems.find(x => x.uid === btn.dataset.uid);
               if (it) {
                   it.qty = it.origQty;
                   it.price = it.origPrice;
                   it.isEditingQtyPrice = false;
                   if (String(it.note || '').startsWith('ปรับซื้อจริง')) it.note = '';
                   renderAdjustPanel();
                   renderBillList();
               }
           });
       });
       panel.querySelectorAll('.inp-orig-qty').forEach(inp => {
           inp.addEventListener('input', () => {
               const it = originalItems.find(x => x.uid === inp.dataset.uid);
               if (!it) return;
               it.qty = inp.value === '' ? 0 : parseFloat(inp.value);
               const subEl = document.getElementById('orig-sub-' + it.uid);
               if (subEl) subEl.textContent = fmtDeskBillCur2_(getDeskItemTotal_(it)) + ' บ.';
               renderBillList();
           });
       });
       panel.querySelectorAll('.inp-orig-price').forEach(inp => {
           inp.addEventListener('input', () => {
               const it = originalItems.find(x => x.uid === inp.dataset.uid);
               if (!it) return;
               it.price = inp.value === '' ? 0 : parseFloat(inp.value);
               const subEl = document.getElementById('orig-sub-' + it.uid);
               if (subEl) subEl.textContent = fmtDeskBillCur2_(getDeskItemTotal_(it)) + ' บ.';
               renderBillList();
           });
       });
       panel.querySelectorAll('.btn-restore-orig').forEach(btn => {
           btn.addEventListener('click', () => {
               const it = originalItems.find(x => x.uid === btn.dataset.uid);
               if (it) {
                   it.status = 'ปกติ';
                   it.qty = it.origQty;
                   it.price = it.origPrice;
                   it.isEditingQtyPrice = false;
                   it.note = '';
                   renderAdjustPanel();
                   renderBillList();
               }
           });
       });

       const bindAddInput = (selector, field) => {
           panel.querySelectorAll(selector).forEach(inp => {
               inp.addEventListener('input', () => {
                   const ad = addedItems.find(x => x.id === Number(inp.dataset.id));
                   if (ad) ad[field] = inp.value;
                   if (field === 'name' || field === 'qty' || field === 'price') renderBillList();
               });
           });
       };
       bindAddInput('.inp-add-name', 'name');
       bindAddInput('.inp-add-qty', 'qty');
       bindAddInput('.inp-add-unit', 'unit');
       bindAddInput('.inp-add-price', 'price');

       panel.querySelectorAll('.btn-del-add').forEach(btn => {
           btn.addEventListener('click', () => {
               const delObj = addedItems.find(x => x.id === Number(btn.dataset.id));
               if (delObj) billList.forEach(b => b.selectedItems.delete(delObj.name));
               addedItems = addedItems.filter(x => x.id !== Number(btn.dataset.id));
               renderAdjustPanel();
               renderBillList();
           });
       });

       const btnAddNew = document.getElementById('btnAddNewActualItem');
       if (btnAddNew) {
           btnAddNew.addEventListener('click', () => {
               addedCounter++;
               addedItems.push({ id: addedCounter, name: '', qty: 1, unit: 'รายการ', price: '', note: 'เพิ่มรายการตอนส่งบิล' });
               renderAdjustPanel();
           });
       }


   };

   const renderBillList = () => {
       const container = document.getElementById('billCardsContainer');
       if (!container) return;

       const linkableItems = getActiveLinkableItems();

       if (billList.length === 0) {
           const bKeys = Object.keys(importedBillAssignMap).map(Number).sort((a, b) => a - b);
           const importBillHint = bKeys.length > 0
             ? `<div style="margin-top:8px; display:inline-block; background:#e8f8f5; border:1px solid #a3e4d7; color:#0e6251; padding:5px 10px; border-radius:8px; font-size:0.78rem;">
                  <i class="fas fa-magic"></i> พร้อมจับคู่อัตโนมัติจาก Excel: ${bKeys.map(k => `<b>บิลที่ ${k}</b> (${importedBillAssignMap[k].length} รายการ)`).join(' • ')} — แค่เลือกรูปบิลตามลำดับได้เลย!
                </div>`
             : '';
           container.innerHTML = `
             <div style="text-align:center; padding:20px 10px; color:#95a5a6; border:1px dashed #d5dbdb; border-radius:10px; background:#fafafa;">
               <i class="fas fa-receipt" style="font-size:1.8rem; margin-bottom:6px; color:#bdc3c7;"></i><br>
               ยังไม่มีรายการบิล กรุณาเลือกรูปบิลด้านบน หรือกดปุ่ม <b>"+ งานจ้างไม่มีบิลร้านค้า"</b>
               ${importBillHint}
             </div>`;
           updateSummaryBar();
           return;
       }

       // 🔒 สร้างแผนที่เจ้าของรายการ (1 รายการต่อ 1 บิลตามหลักการพัสดุ)
       const itemOwnerMap = {};
       billList.forEach((b, bIdx) => {
           b.selectedItems.forEach(nm => {
               if (!itemOwnerMap[nm]) itemOwnerMap[nm] = bIdx + 1;
           });
       });

       container.innerHTML = billList.map((bill, idx) => {
           const billNo = idx + 1;
           const isNoBill = !!bill.isNoBill;

           // ซิงก์ยอดอัตโนมัติสำหรับโหมดงานจ้างไม่มีบิลเมื่อเลือก "ตรงตามยอดที่ขอไว้"
           const expectedForThis = bill.selectedItems.size > 0
             ? calcExpectedForSelectedDesk_(bill.selectedItems, linkableItems, reqVatAmount, totalAmount)
             : (Number(totalAmount) || 0);
           if (isNoBill && bill.matchChoice === 'exact') {
               bill.amount = expectedForThis > 0 ? String(expectedForThis) : '';
           }

           let chipsHtml = '';
           if (linkableItems.length === 0) {
               chipsHtml = `<span style="font-size:0.78rem; color:#95a5a6;">ไม่มีรายการเดิม (สามารถพิมพ์รายการเพิ่มเติมด้านล่างได้)</span>`;
           } else {
               const availItems = linkableItems.filter(it => !itemOwnerMap[it.name] || itemOwnerMap[it.name] === billNo);
               const allAvailSelected = availItems.length > 0 && availItems.every(it => bill.selectedItems.has(it.name));
               const noAvail = availItems.length === 0;

               chipsHtml = `
                 <div style="display:flex; flex-wrap:wrap; gap:5px; margin-top:4px;">
                   <button type="button" class="btn-chip-all" data-id="${bill.id}" ${noAvail ? 'disabled' : ''}
                     style="padding:3px 9px; border-radius:14px; font-size:0.75rem; cursor:${noAvail ? 'not-allowed' : 'pointer'}; font-family:'Kanit'; border:1px solid ${noAvail ? '#cbd5e1' : '#2980b9'}; background:${noAvail ? '#f1f5f9' : (allAvailSelected ? '#2980b9' : '#fff')}; color:${noAvail ? '#94a3b8' : (allAvailSelected ? '#fff' : '#2980b9')}; font-weight:bold;">
                     ${noAvail ? 'เลือกครบในใบอื่นแล้ว' : (allAvailSelected ? '✓ ทั้งหมด' : '+ เลือกที่เหลือทั้งหมด')}
                   </button>
                   ${linkableItems.map((it) => {
                       const active = bill.selectedItems.has(it.name);
                       const ownerNo = itemOwnerMap[it.name];
                       const lockedByOther = !!ownerNo && ownerNo !== billNo;
                       const isNew = !it.isOriginal;
                       const amtTxt = fmtDeskBillCur_(getDeskItemTotal_(it));

                       if (lockedByOther) {
                           return `<button type="button" disabled style="padding:3px 9px; border-radius:14px; font-size:0.75rem; cursor:not-allowed; font-family:'Kanit'; border:1px solid #dce1e7; background:#eef1f4; color:#94a3b8;">
                             🔒 ${it.name} <span style="font-size:0.7rem;">(ชุดที่ ${ownerNo})</span>
                           </button>`;
                       }

                       const borderCol = active ? (isNoBill ? '#148f77' : '#8e44ad') : (isNew ? '#f39c12' : '#ccd1d1');
                       return `<button type="button" class="btn-chip-item" data-id="${bill.id}" data-item="${String(it.name).replace(/"/g, '&quot;')}" style="padding:3px 9px; border-radius:14px; font-size:0.75rem; cursor:pointer; font-family:'Kanit'; border:1px solid ${borderCol}; background:${active ? (isNoBill ? '#148f77' : '#8e44ad') : (isNew ? '#fef9e7' : '#fff')}; color:${active ? '#fff' : '#2c3e50'};">
                         ${active ? '✓ ' : (isNew ? '★ ' : '')}${it.name} <span style="font-size:0.71rem; opacity:0.88;">(${amtTxt} บ.)</span>
                       </button>`;
                   }).join('')}
                 </div>`;
           }

           if (!Array.isArray(bill.extraRows)) bill.extraRows = [];
           const compareHtml = buildDeskBillCompareHtml_(bill.selectedItems, linkableItems, bill.amount, bill.extraRows, reqVatAmount);
           const overageGuardHtml = buildDeskOverageGuardHtml_(bill, linkableItems, reqVatAmount);

           const extraRowsSectionHtml = `
             <div style="margin-top:8px; padding:8px 10px; border:1px dashed #bb8fce; border-radius:8px; background:#fbf6fd;">
               <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:${bill.extraRows.length ? '6px' : '0'};">
                 <span style="font-size:0.76rem; font-weight:bold; color:#6c3483;">
                   <i class="fas fa-plus-circle"></i> รายการทำเพิ่ม / ซื้อเพิ่มในบิลนี้ (บันทึกลงชีตและส่งเข้า Excel พัสดุอัตโนมัติ)
                 </span>
                 <button type="button" class="btn-add-bill-extra" data-id="${bill.id}" style="background:#8e44ad; color:#fff; border:none; border-radius:6px; padding:3px 10px; font-family:'Kanit'; font-size:0.75rem; font-weight:bold; cursor:pointer;">
                   + เพิ่มรายการทำเพิ่ม/ซื้อเพิ่ม
                 </button>
               </div>
               ${bill.extraRows.map((er, eIdx) => {
                   const eSub = (parseFloat(er.qty) || 0) * (parseFloat(er.price) || 0);
                   return `
                     <div style="display:grid; grid-template-columns: 2.3fr 0.65fr 0.75fr 0.95fr 0.85fr auto; gap:5px; align-items:center; margin-top:5px; background:#fff; border:1px solid #e8daef; border-radius:6px; padding:5px;">
                       <input type="text" class="inp-bex-name" data-bid="${bill.id}" data-eid="${er.eid}" value="${String(er.name || '').replace(/"/g, '&quot;')}" placeholder="ชื่อรายการที่ทำเพิ่ม/ซื้อเพิ่ม *" style="padding:4px 6px; border:1px solid #cbd5e1; border-radius:4px; font-size:0.78rem; font-family:'Kanit';">
                       <input type="number" step="any" min="0" class="inp-bex-qty" data-bid="${bill.id}" data-eid="${er.eid}" value="${er.qty}" placeholder="จำนวน" style="padding:4px 5px; border:1px solid #cbd5e1; border-radius:4px; font-size:0.78rem; font-family:'Kanit'; text-align:center;">
                       <input type="text" class="inp-bex-unit" data-bid="${bill.id}" data-eid="${er.eid}" value="${String(er.unit || '').replace(/"/g, '&quot;')}" placeholder="หน่วย" style="padding:4px 5px; border:1px solid #cbd5e1; border-radius:4px; font-size:0.78rem; font-family:'Kanit';">
                       <input type="number" step="0.01" min="0" class="inp-bex-price" data-bid="${bill.id}" data-eid="${er.eid}" value="${er.price}" placeholder="ราคา/หน่วย *" style="padding:4px 5px; border:1px solid #cbd5e1; border-radius:4px; font-size:0.78rem; font-family:'Kanit'; text-align:right;">
                       <span id="bex-sub-${bill.id}-${er.eid}" style="font-size:0.76rem; font-weight:bold; color:#c0392b; text-align:right; white-space:nowrap;">${fmtDeskBillCur2_(eSub)} ฿</span>
                       <button type="button" class="btn-del-bill-extra" data-bid="${bill.id}" data-eid="${er.eid}" style="background:#fdedec; color:#e74c3c; border:1px solid #f5b7b1; border-radius:4px; padding:3px 7px; font-size:0.74rem; cursor:pointer;">✕</button>
                     </div>`;
               }).join('')}
             </div>`;

           if (isNoBill) {
               const isExact = bill.matchChoice !== 'changed';
               return `
                 <div style="border:2px solid #76d7c4; border-radius:10px; padding:12px 14px; margin-bottom:10px; background:#f4fcfb; text-align:left;">
                   <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:8px;">
                     <div style="display:flex; align-items:center; gap:8px;">
                       <span style="width:36px; height:36px; border-radius:8px; background:#148f77; color:#fff; display:inline-flex; align-items:center; justify-content:center; font-size:1rem; flex-shrink:0;"><i class="fas fa-file-signature"></i></span>
                       <div>
                         <div style="font-weight:bold; color:#0e6251; font-size:0.92rem;">ชุดที่ ${billNo}: งานจ้าง / ไม่มีบิลร้านค้า</div>
                         <div style="font-size:0.74rem; color:#117864;">ไม่ต้องแนบไฟล์บิล — ส่งให้งานพัสดุออกใบสำคัญรับเงินและบัญชีกระทบยอด</div>
                       </div>
                     </div>
                     <button type="button" class="btn-del-bill" data-id="${bill.id}" style="background:#fdedec; color:#e74c3c; border:1px solid #f5b7b1; border-radius:6px; padding:2px 8px; font-size:0.74rem; cursor:pointer; flex-shrink:0;">ลบ</button>
                   </div>

                   <div style="background:#fff; border:1px solid #a3e4d7; border-radius:8px; padding:10px 12px; margin-bottom:8px;">
                     <div style="font-size:0.82rem; font-weight:bold; color:#0e6251; margin-bottom:6px;">
                       ยอดที่ดำเนินการจริง ตรงตามยอดที่ขอจัดจ้างไว้หรือไม่? <span style="color:#e74c3c;">*</span>
                     </div>
                     <div style="display:flex; gap:10px; flex-wrap:wrap; margin-bottom:8px;">
                       <label style="flex:1; min-width:210px; display:flex; align-items:center; gap:7px; padding:7px 10px; border-radius:7px; cursor:pointer; border:1.5px solid ${isExact ? '#27ae60' : '#d5dbdb'}; background:${isExact ? '#eafaf1' : '#fff'}; font-size:0.83rem; font-weight:${isExact ? 'bold' : 'normal'}; color:#1e8449;">
                         <input type="radio" class="inp-nobill-choice" name="nobill_choice_${bill.id}" data-id="${bill.id}" value="exact" ${isExact ? 'checked' : ''} style="accent-color:#27ae60;">
                         ✅ ตรงตามยอดที่ขอไว้ (${fmtDeskBillCur2_(expectedForThis)} บ.)
                       </label>
                       <label style="flex:1; min-width:210px; display:flex; align-items:center; gap:7px; padding:7px 10px; border-radius:7px; cursor:pointer; border:1.5px solid ${!isExact ? '#e67e22' : '#d5dbdb'}; background:${!isExact ? '#fef5e7' : '#fff'}; font-size:0.83rem; font-weight:${!isExact ? 'bold' : 'normal'}; color:#b95800;">
                         <input type="radio" class="inp-nobill-choice" name="nobill_choice_${bill.id}" data-id="${bill.id}" value="changed" ${!isExact ? 'checked' : ''} style="accent-color:#e67e22;">
                         ✏️ ไม่ตรงยอด (ระบุยอดจ่ายจริง)
                       </label>
                     </div>

                     <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                       <label style="font-size:0.8rem; font-weight:bold; color:#2c3e50; white-space:nowrap;">ยอดจ่ายจริง:</label>
                       <input type="number" step="0.01" min="0" class="inp-bill-amt" data-id="${bill.id}" value="${bill.amount}" ${isExact ? 'readonly' : ''} placeholder="ระบุยอดจ่ายจริง (บาท)"
                         style="flex:1; max-width:170px; padding:5px 9px; border:1.5px solid ${isExact ? '#a9dfbf' : '#e67e22'}; border-radius:6px; font-family:'Kanit'; font-size:0.9rem; font-weight:bold; color:${isExact ? '#1e8449' : '#c0392b'}; background:${isExact ? '#f4fcf7' : '#fff'};">
                       <span style="font-size:0.78rem; color:#7f8c8d;">บาท</span>
                     </div>
                     <div id="bill-cmp-${bill.id}">${compareHtml}</div>
                     <div id="bill-guard-${bill.id}">${overageGuardHtml}</div>
                   </div>

                   <div style="margin-bottom:8px;">
                     <label style="display:block; font-size:0.76rem; font-weight:bold; color:#0e6251; margin-bottom:3px;">
                       ชื่อผู้รับจ้าง / ช่าง หรือหมายเหตุเพิ่มเติม ${!isExact ? '(แนะนำให้ระบุเหตุผลที่ยอดต่างจากเดิม)' : '(ถ้ามี)'}:
                     </label>
                     <input type="text" class="inp-nobill-note" data-id="${bill.id}" value="${String(bill.contractorNote || '').replace(/"/g, '&quot;')}"
                       placeholder="เช่น นายสมชาย ช่างซ่อมแอร์ / เปลี่ยนอะไหล่เพิ่มเติม..."
                       style="width:100%; padding:5px 8px; border:1px solid #a3e4d7; border-radius:6px; background:#fff; font-family:'Kanit'; font-size:0.82rem; box-sizing:border-box;">
                   </div>

                   <div style="padding-top:6px; border-top:1px dashed #a3e4d7;">
                     <div style="font-size:0.76rem; color:#117864;">รายการจัดจ้างที่ดำเนินการเสร็จแล้ว <span style="color:#566573;">(1 รายการต่อ 1 ชุด)</span>:</div>
                     ${chipsHtml}
                     ${extraRowsSectionHtml}
                   </div>
                 </div>`;
           }

           const isImgFile = typeof window.isImageLikeFile_ === 'function'
             ? window.isImageLikeFile_(bill.file)
             : (bill.file && String(bill.file.type || '').startsWith('image/'));
           const thumbHtml = !isImgFile
               ? `<div style="width:52px; height:52px; border-radius:8px; background:#fdedec; color:#e74c3c; display:flex; align-items:center; justify-content:center; font-size:1.4rem; flex-shrink:0; border:1px solid #fadbd8;"><i class="fas fa-file-pdf"></i></div>`
               : `<img src="${bill.previewUrl}" style="width:52px; height:52px; object-fit:cover; border-radius:8px; flex-shrink:0; border:1px solid #d5dbdb;">`;

           return `
             <div style="border:1px solid #d5dbdb; border-radius:10px; padding:10px 12px; margin-bottom:10px; background:#fff; text-align:left;">
               <div style="display:flex; gap:10px; align-items:center;">
                 ${thumbHtml}
                 <div style="flex:1; min-width:0;">
                   <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
                     <span style="font-weight:bold; color:#8e44ad; font-size:0.88rem; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                       บิลที่ ${billNo}: <span style="font-weight:normal; color:#566573; font-size:0.8rem;">${bill.file.name}</span>
                     </span>
                     <button type="button" class="btn-del-bill" data-id="${bill.id}" style="background:#fdedec; color:#e74c3c; border:1px solid #f5b7b1; border-radius:6px; padding:2px 8px; font-size:0.74rem; cursor:pointer; flex-shrink:0;">ลบ</button>
                   </div>
                   <div style="display:flex; align-items:center; gap:8px; margin-top:5px;">
                     <label style="font-size:0.8rem; font-weight:bold; color:#2c3e50; white-space:nowrap;">ยอดบิลนี้:</label>
                     <input type="number" step="0.01" min="0" class="inp-bill-amt" data-id="${bill.id}" value="${bill.amount}" placeholder="ระบุยอดเงิน (บาท)" style="flex:1; max-width:160px; padding:4px 8px; border:1px solid #bdc3c7; border-radius:6px; font-family:'Kanit'; font-size:0.86rem;">
                     <span style="font-size:0.78rem; color:#7f8c8d;">บาท</span>
                   </div>
                 </div>
               </div>
               <div id="bill-cmp-${bill.id}">${compareHtml}</div>
               <div id="bill-guard-${bill.id}">${overageGuardHtml}</div>
               <div style="margin-top:8px; padding-top:6px; border-top:1px dashed #eaeded;">
                 <div style="font-size:0.76rem; color:#7f8c8d;">เชื่อมโยงรายการค่าใช้จ่ายของบิลใบนี้ <span style="color:#95a5a6;">(1 รายการต่อ 1 บิล)</span>:</div>
                 ${chipsHtml}
                 ${extraRowsSectionHtml}
               </div>
             </div>`;
       }).join('');

       container.querySelectorAll('.btn-del-bill').forEach(btn => {
           btn.addEventListener('click', () => {
               billList = billList.filter(b => b.id !== Number(btn.dataset.id));
               renderBillList();
           });
       });
       container.querySelectorAll('.inp-nobill-choice').forEach(rad => {
           rad.addEventListener('change', () => {
               const bill = billList.find(b => b.id === Number(rad.dataset.id));
               if (!bill) return;
               bill.matchChoice = rad.value;
               if (rad.value === 'exact') {
                   const expAmt = bill.selectedItems.size > 0
                     ? calcExpectedForSelectedDesk_(bill.selectedItems, linkableItems, reqVatAmount, totalAmount)
                     : (Number(totalAmount) || 0);
                   bill.amount = expAmt > 0 ? String(expAmt) : '';
               }
               renderBillList();
           });
       });
       container.querySelectorAll('.inp-nobill-note').forEach(inp => {
           inp.addEventListener('input', () => {
               const bill = billList.find(b => b.id === Number(inp.dataset.id));
               if (bill) bill.contractorNote = inp.value;
           });
       });
       const refreshBillLiveBox = (bill) => {
           const cmpEl = document.getElementById('bill-cmp-' + bill.id);
           if (cmpEl) cmpEl.innerHTML = buildDeskBillCompareHtml_(bill.selectedItems, linkableItems, bill.amount, bill.extraRows, reqVatAmount);
           const guardEl = document.getElementById('bill-guard-' + bill.id);
           if (guardEl) {
               guardEl.innerHTML = buildDeskOverageGuardHtml_(bill, linkableItems, reqVatAmount);
               bindGuardEvents(guardEl);
           }
           updateSummaryBar();
       };

       const bindGuardEvents = (scopeEl) => {
           scopeEl.querySelectorAll('.btn-add-bill-extra').forEach(btn => {
               btn.addEventListener('click', () => {
                   const bill = billList.find(b => b.id === Number(btn.dataset.id));
                   if (!bill) return;
                   if (!Array.isArray(bill.extraRows)) bill.extraRows = [];
                   const newEid = Date.now() + Math.floor(Math.random() * 1000);
                   bill.extraRows.push({ eid: newEid, name: '', qty: 1, unit: 'งาน', price: '' });
                   renderBillList();
                   const focusEl = container.querySelector(`.inp-bex-name[data-bid="${bill.id}"][data-eid="${newEid}"]`);
                   if (focusEl) focusEl.focus();
               });
           });
           scopeEl.querySelectorAll('.chk-bill-price-up').forEach(chk => {
               chk.addEventListener('change', () => {
                   const bill = billList.find(b => b.id === Number(chk.dataset.id));
                   if (!bill) return;
                   bill.priceIncreaseConfirmed = chk.checked;
                   refreshBillLiveBox(bill);
               });
           });
           scopeEl.querySelectorAll('.inp-bill-price-reason').forEach(inp => {
               inp.addEventListener('input', () => {
                   const bill = billList.find(b => b.id === Number(inp.dataset.id));
                   if (bill) bill.priceIncreaseReason = inp.value;
               });
           });
       };

       bindGuardEvents(container);

       container.querySelectorAll('.inp-bill-amt').forEach(inp => {
           inp.addEventListener('input', () => {
               const bill = billList.find(b => b.id === Number(inp.dataset.id));
               if (!bill) return;
               bill.amount = inp.value;
               refreshBillLiveBox(bill);
           });
       });

       const bindExtraRowField = (selector, field) => {
           container.querySelectorAll(selector).forEach(inp => {
               inp.addEventListener('input', () => {
                   const bill = billList.find(b => b.id === Number(inp.dataset.bid));
                   if (!bill || !Array.isArray(bill.extraRows)) return;
                   const er = bill.extraRows.find(x => x.eid === Number(inp.dataset.eid));
                   if (!er) return;
                   er[field] = inp.value;
                   if (field === 'qty' || field === 'price') {
                       const subEl = document.getElementById(`bex-sub-${bill.id}-${er.eid}`);
                       if (subEl) subEl.textContent = fmtDeskBillCur2_((parseFloat(er.qty) || 0) * (parseFloat(er.price) || 0)) + ' ฿';
                   }
                   refreshBillLiveBox(bill);
               });
           });
       };
       bindExtraRowField('.inp-bex-name', 'name');
       bindExtraRowField('.inp-bex-qty', 'qty');
       bindExtraRowField('.inp-bex-unit', 'unit');
       bindExtraRowField('.inp-bex-price', 'price');

       container.querySelectorAll('.btn-del-bill-extra').forEach(btn => {
           btn.addEventListener('click', () => {
               const bill = billList.find(b => b.id === Number(btn.dataset.bid));
               if (!bill || !Array.isArray(bill.extraRows)) return;
               bill.extraRows = bill.extraRows.filter(x => x.eid !== Number(btn.dataset.eid));
               renderBillList();
           });
       });
       container.querySelectorAll('.btn-chip-all').forEach(btn => {
           btn.addEventListener('click', () => {
               const billIdx = billList.findIndex(b => b.id === Number(btn.dataset.id));
               if (billIdx === -1) return;
               const bill = billList[billIdx];
               const billNo = billIdx + 1;
               const avail = linkableItems.filter(it => !itemOwnerMap[it.name] || itemOwnerMap[it.name] === billNo);
               const allSelected = avail.length > 0 && avail.every(it => bill.selectedItems.has(it.name));
               if (allSelected) bill.selectedItems.clear();
               else avail.forEach(it => bill.selectedItems.add(it.name));
               renderBillList();
           });
       });
       container.querySelectorAll('.btn-chip-item').forEach(btn => {
           btn.addEventListener('click', () => {
               const billIdx = billList.findIndex(b => b.id === Number(btn.dataset.id));
               if (billIdx === -1) return;
               const bill = billList[billIdx];
               const itemName = btn.dataset.item;
               if (bill.selectedItems.has(itemName)) {
                   bill.selectedItems.delete(itemName);
               } else {
                   const ownerNo = itemOwnerMap[itemName];
                   if (ownerNo && ownerNo !== (billIdx + 1)) return;
                   bill.selectedItems.add(itemName);
               }
               renderBillList();
           });
       });

       updateSummaryBar();
   };

   const modalTitle = isNoBillMode
     ? 'ยืนยันผลดำเนินการ (งานจ้างไม่มีบิลร้านค้า)'
     : (isModifiedMode ? 'ปรับปรุงรายการ & แนบบิลเบิกจ่าย' : 'แนบบิลเบิกจ่าย (แยกรายการตามบิล)');

   const uploadTriggerHtml = isNoBillMode
     ? `<div style="display:flex; gap:8px; margin-bottom:10px; flex-wrap:wrap;">
          <button type="button" id="btnAddNoBillCard" style="flex:1; padding:8px 10px; border:1.5px solid #148f77; border-radius:8px; background:#e8f8f5; color:#0e6251; font-family:'Kanit'; font-size:0.84rem; font-weight:bold; cursor:pointer;">
            <i class="fas fa-plus-circle"></i> เพิ่มชุดงานจ้างไม่มีบิล
          </button>
          <label for="multiBillFileInput" style="flex:1; padding:8px 10px; border:1.5px dashed #3498db; border-radius:8px; background:#ebf5fb; color:#2471a3; font-family:'Kanit'; font-size:0.84rem; font-weight:bold; cursor:pointer; text-align:center;">
            <i class="fas fa-paperclip"></i> แนบรูปบิล/รูปหน้างานเพิ่ม (ไม่บังคับ)
            <input type="file" id="multiBillFileInput" accept="image/*,.heic,.heif,.pdf" multiple style="display:none;">
          </label>
        </div>`
     : `<div style="display:flex; gap:8px; margin-bottom:10px; flex-wrap:wrap; align-items:stretch;">
          <label for="multiBillFileInput" style="flex:2; min-width:240px; padding:11px; border:2px dashed #3498db; border-radius:10px; background:#ebf5fb; color:#2980b9; font-weight:bold; cursor:pointer; box-sizing:border-box; font-size:0.88rem; display:flex; align-items:center; justify-content:center; gap:6px;">
            <i class="fas fa-cloud-upload-alt"></i> ${isModifiedMode ? '2. ' : ''}คลิกเลือกรูปบิล / iPhone HEIC / PDF (เลือกหลายใบได้)
            <input type="file" id="multiBillFileInput" accept="image/*,.heic,.heif,.pdf" multiple style="display:none;">
          </label>
          <button type="button" id="btnAddNoBillCard" style="flex:1; min-width:170px; padding:8px 10px; border:2px dashed #148f77; border-radius:10px; background:#e8f8f5; color:#0e6251; font-family:'Kanit'; font-size:0.82rem; font-weight:bold; cursor:pointer;">
            <i class="fas fa-file-signature"></i> + งานจ้างไม่มีบิลร้านค้า
          </button>
        </div>`;

   Swal.fire({
      title: modalTitle,
      width: 780,
      html: `
        <div style="font-size:0.96rem; color:#8e44ad; font-weight:bold; margin-bottom:2px;">${projectName}</div>
        <div style="display:inline-block; background:#fff3cd; color:#c0392b; border:2px solid #f39c12; border-radius:8px; padding:4px 16px; font-size:1.15rem; font-weight:bold; letter-spacing:1px; margin:4px 0 10px 0;">
          📌 รหัสคำขอเบิก: ${reqId}
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:6px;">
          <button type="button" onclick="openHelpTopicFloating('bills')" style="font-size:0.78rem; color:#1e8449; background:#eafaf1; border:1px solid #a9dfbf; padding:3px 10px; border-radius:14px; font-family:'Kanit'; font-weight:600; cursor:pointer;">
            <i class="fas fa-question-circle"></i> คู่มือการแนบบิล
          </button>
          <div id="quickSwitchToAdjust" style="display:${isModifiedMode ? 'none' : 'block'};">
            <button type="button" id="btnSwitchToAdjust" style="background:none; border:none; color:#8e44ad; font-size:0.8rem; cursor:pointer; text-decoration:underline; font-family:'Kanit';">
              ✏️ ต้องการปรับปรุงรายการ / แจงรายการย่อย
            </button>
          </div>
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; padding:7px 10px; margin-bottom:8px; background:#eef7f2; border:1.5px solid #82e0aa; border-radius:8px; text-align:left;">
          <span style="font-size:0.78rem; color:#1e8449; font-weight:600;">
            <i class="fas fa-file-excel"></i> ปรับรายการด้วย Excel (มี Dropdown สถานะ / แก้จำนวน-ราคา / ระบุบิลที่):
          </span>
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            <button type="button" id="btnExportBillAdjustXlsx" style="background:#1e8449; color:#fff; border:none; border-radius:6px; padding:5px 11px; font-family:'Kanit'; font-size:0.78rem; font-weight:bold; cursor:pointer;">
              <i class="fas fa-file-download"></i> ส่งออก Excel (.xlsx)
            </button>
            <label for="inpImportBillAdjustXlsx" style="background:#2980b9; color:#fff; border-radius:6px; padding:5px 11px; font-family:'Kanit'; font-size:0.78rem; font-weight:bold; cursor:pointer; display:inline-flex; align-items:center; gap:4px;">
              <i class="fas fa-file-upload"></i> นำเข้า Excel (.xlsx)
              <input type="file" id="inpImportBillAdjustXlsx" accept=".xlsx,.xls" style="display:none;">
            </label>
          </div>
        </div>
        <div id="billExcelStatusBannerTop" style="text-align:left;"></div>

        <div id="billAdjustWrapper" style="border:2px solid #d2b4de; border-radius:10px; margin-bottom:10px; overflow:hidden; text-align:left; display:${isModifiedMode ? 'block' : 'none'};">
          <div style="padding:8px 12px; background:#f5eef8; display:flex; justify-content:space-between; align-items:center; font-size:0.86rem; font-weight:bold; color:#6c3483;">
            <span>1. ปรับปรุงรายการจัดซื้อจริง (ปรับจำนวน-ราคา / ยกเลิก / แจงย่อย / เพิ่มใหม่)</span>
            <span id="billAdjustBadge" style="padding:2px 8px; border-radius:10px; font-size:0.74rem; font-weight:normal;"></span>
          </div>
          <div id="billAdjustBody" style="padding:10px; background:#fff; border-top:1px solid #e8daef; max-height:240px; overflow-y:auto;"></div>
        </div>

        ${uploadTriggerHtml}
        <div id="billHeicStatus" style="display:none; background:#ebf5fb; border:1px solid #85c1e9; border-radius:8px; padding:7px 10px; margin-bottom:8px; font-size:0.82rem; color:#1b4f72; font-weight:600;">
          <i class="fas fa-spinner fa-spin"></i> กำลังแปลงรูปจาก iPhone (HEIC) เป็น JPG...
        </div>

        <div style="background:#eafaf1; border:1px solid #a9dfbf; border-radius:8px; padding:7px 12px; margin-bottom:10px; display:flex; justify-content:space-between; flex-wrap:wrap; gap:6px; font-size:0.85rem;">
          <span>รายการบิล/งานจ้าง: <b id="billTotalCount">0</b> ชุด</span>
          <span>ขอเบิกไว้: <b>${fmtDeskBillCur2_(totalAmount)}</b> บ.</span>
          <span>รวมยอดจ่ายจริง: <b id="billRunningSum" style="color:#27ae60;">0.00</b> บ.</span>
        </div>
        <div id="billOverageHint" style="display:none; background:#fff4e5; border:1px solid #f5b041; border-radius:8px; padding:7px 10px; margin-bottom:10px; font-size:0.8rem; color:#b95800; text-align:left;"></div>

        <div id="billCardsContainer" style="max-height:44vh; overflow-y:auto; padding-right:4px;"></div>
      `,
      showCancelButton: true,
      confirmButtonText: isNoBillMode ? 'ยืนยันบันทึกผลดำเนินการ' : 'บันทึกบิลทั้งหมด',
      cancelButtonText: 'ยกเลิก',
      confirmButtonColor: isNoBillMode ? '#148f77' : '#27ae60',
      customClass: { container: 'kanit-font' },
      didOpen: () => {
         renderAdjustPanel();
         renderBillList();

         const btnExpXlsx = document.getElementById('btnExportBillAdjustXlsx');
         if (btnExpXlsx) {
             btnExpXlsx.addEventListener('click', async () => {
                 if (!window.BillItemsExcel) {
                     Swal.showValidationMessage('ไม่พบโมดูลส่งออก Excel กรุณากด Ctrl+Shift+R รีเฟรชหน้าเว็บครับ');
                     return;
                 }
                 const origTxt = btnExpXlsx.innerHTML;
                 btnExpXlsx.disabled = true;
                 btnExpXlsx.innerHTML = '<i class="fas fa-spinner fa-spin"></i> กำลังสร้าง...';
                 try {
                     const res = await window.BillItemsExcel.exportTemplate({
                         reqId,
                         projectName,
                         totalAmount,
                         vatAmount: reqVatAmount,
                         originalItems,
                         addedItems,
                         itemBillMap: buildCurrentItemBillMap_(),
                         allowEditOrigNumbers: true
                     });
                     excelStatusBannerHtml = `<div style="margin-bottom:8px; padding:6px 10px; border-radius:6px; background:#eafaf1; border:1px solid #82e0aa; color:#1e8449; font-size:0.78rem;">
                       <i class="fas fa-check-circle"></i> ดาวน์โหลดไฟล์ <b>${res.fileName}</b> แล้ว — กรอกเสร็จให้กดปุ่มสีฟ้า <b>"นำเข้า Excel (.xlsx)"</b> ได้เลยครับ
                     </div>`;
                     const bEl = document.getElementById('billExcelStatusBannerTop');
                     if (bEl) bEl.innerHTML = excelStatusBannerHtml;
                 } catch (err) {
                     Swal.showValidationMessage('ส่งออก Excel ไม่สำเร็จ: ' + err.message);
                 } finally {
                     btnExpXlsx.disabled = false;
                     btnExpXlsx.innerHTML = origTxt;
                 }
             });
         }

         const inpImpXlsx = document.getElementById('inpImportBillAdjustXlsx');
         if (inpImpXlsx) {
             inpImpXlsx.addEventListener('change', async (e) => {
                 const file = e.target.files && e.target.files[0];
                 inpImpXlsx.value = '';
                 if (!file) return;
                 if (!window.BillItemsExcel) {
                     Swal.showValidationMessage('ไม่พบโมดูลนำเข้า Excel กรุณากด Ctrl+Shift+R รีเฟรชหน้าเว็บครับ');
                     return;
                 }
                 try {
                     Swal.resetValidationMessage();
                     const parsed = await window.BillItemsExcel.importFile(file, {
                         reqId,
                         originalItems,
                         defaultAddedNote: 'เพิ่มรายการตอนส่งบิล'
                     });

                     const updMap = {};
                     parsed.originalUpdates.forEach(u => { updMap[u.name] = u; });
                     originalItems.forEach(it => {
                         const u = updMap[it.name];
                         if (u) {
                             it.status = u.status;
                             it.note = u.note;
                             if (u.qty !== undefined && u.qty > 0) it.qty = u.qty;
                             if (u.unit) it.unit = u.unit;
                             if (u.price !== undefined && u.price >= 0) it.price = u.price;
                             if (u.qtyPriceChanged) it.isEditingQtyPrice = true;
                             if (it.status === 'ยกเลิก' || it.status === 'แจงย่อยแล้ว') {
                                 billList.forEach(b => b.selectedItems.delete(it.name));
                             }
                         }
                     });

                     addedItems = parsed.addedItems.map(ad => {
                         addedCounter++;
                         return {
                             id: addedCounter,
                             name: ad.name,
                             qty: ad.qty,
                             unit: ad.unit,
                             price: ad.price,
                             note: ad.note,
                             billNo: ad.billNo || null
                         };
                     });

                     importedBillAssignMap = parsed.billAssignments || {};
                     itemBillTagMap = parsed.itemBillMap || {};
                     applyImportedBillsToExistingCards_();

                     const parts = [];
                     if (parsed.summary.adjustedQtyPriceCount > 0) parts.push(`ปรับจำนวน/ราคา ${parsed.summary.adjustedQtyPriceCount} รายการ`);
                     if (parsed.summary.splitOrigCount > 0) parts.push(`แจงย่อย ${parsed.summary.splitOrigCount} รายการ`);
                     if (parsed.summary.cancelledCount > 0) parts.push(`ยกเลิก ${parsed.summary.cancelledCount} รายการ`);
                     if (parsed.summary.addedCount > 0) parts.push(`รายการใหม่/แจงย่อย ${parsed.summary.addedCount} รายการ`);
                     if (parsed.summary.billGroupCount > 0) parts.push(`จัดกลุ่มบิลไว้ ${parsed.summary.billGroupCount} บิล (ติ๊กจับคู่ให้อัตโนมัติ)`);

                     const autoFlipTxt = parsed.autoFlippedOriginals.length > 0
                         ? `<div style="margin-top:3px; color:#7d6608;"><i class="fas fa-magic"></i> ปรับสถานะรายการเดิมที่ถูกแจงย่อยให้อัตโนมัติ: <b>${parsed.autoFlippedOriginals.join(', ')}</b></div>`
                         : '';

                     excelStatusBannerHtml = `<div style="margin-bottom:8px; padding:7px 10px; border-radius:6px; background:#eafaf1; border:1.5px solid #27ae60; color:#145a32; font-size:0.78rem; line-height:1.45;">
                       <b><i class="fas fa-check-circle"></i> นำเข้าข้อมูลจาก Excel สำเร็จ:</b> ${parts.join(' • ') || 'อัปเดตเรียบร้อย'}${autoFlipTxt}
                     </div>`;

                     isAdjustOpen = true;
                     renderAdjustPanel();
                     renderBillList();
                 } catch (err) {
                     excelStatusBannerHtml = `<div style="margin-bottom:8px; padding:7px 10px; border-radius:6px; background:#fdedec; border:1px solid #f5b7b1; color:#c0392b; font-size:0.78rem; white-space:pre-line;">
                       <b><i class="fas fa-exclamation-triangle"></i> นำเข้าไม่สำเร็จ:</b> ${err.message}
                     </div>`;
                     const bEl = document.getElementById('billExcelStatusBannerTop');
                     if (bEl) bEl.innerHTML = excelStatusBannerHtml;
                 }
             });
         }
         const btnSwitch = document.getElementById('btnSwitchToAdjust');
         if (btnSwitch) {
             btnSwitch.addEventListener('click', () => {
                 isAdjustOpen = true;
                 renderAdjustPanel();
             });
         }
         const btnAddNoBill = document.getElementById('btnAddNoBillCard');
         if (btnAddNoBill) {
             btnAddNoBill.addEventListener('click', () => {
                 createNoBillEntry(true);
                 renderBillList();
             });
         }
         const fileInput = document.getElementById('multiBillFileInput');
         if (fileInput) {
             fileInput.addEventListener('change', async (e) => {
                 const picked = Array.from(e.target.files || []);
                 fileInput.value = '';
                 if (picked.length === 0) return;

                 const heicStatusEl = document.getElementById('billHeicStatus');
                 const hasHeic = picked.some(f => typeof window.isHeicFile_ === 'function' && window.isHeicFile_(f));
                 if (hasHeic && heicStatusEl) heicStatusEl.style.display = 'block';

                 for (let f of picked) {
                     try {
                         const normFile = (typeof window.normalizeUploadFile_ === 'function')
                           ? await window.normalizeUploadFile_(f)
                           : f;
                         uidCounter++;
                         const isImg = typeof window.isImageLikeFile_ === 'function'
                           ? window.isImageLikeFile_(normFile)
                           : String(normFile.type || '').startsWith('image/');
                         const previewUrl = isImg ? URL.createObjectURL(normFile) : '';
                         const nextBillNo = billList.length + 1;
                         const preSel = getPreselectSetForNewBillNo_(nextBillNo);
                         billList.push({
                             id: uidCounter,
                             isNoBill: false,
                             file: normFile,
                             previewUrl,
                             amount: '',
                             selectedItems: preSel,
                             extraRows: [],
                             priceIncreaseConfirmed: false,
                             priceIncreaseReason: ''
                         });
                     } catch (convErr) {
                         Swal.showValidationMessage(convErr.message);
                     }
                 }
                 if (heicStatusEl) heicStatusEl.style.display = 'none';
                 renderBillList();
             });
         }
      },
      preConfirm: () => {
         for (let i = 0; i < addedItems.length; i++) {
             const ad = addedItems[i];
             if (!String(ad.name || '').trim()) {
                 isAdjustOpen = true; renderAdjustPanel();
                 Swal.showValidationMessage(`รายการที่เพิ่มใหม่แถวที่ ${i + 1}: กรุณากรอกชื่อรายการ (หรือกด ✕ ลบออก)`);
                 return false;
             }
             if (ad.price === '' || isNaN(parseFloat(ad.price))) {
                 isAdjustOpen = true; renderAdjustPanel();
                 Swal.showValidationMessage(`รายการ "${ad.name}": กรุณาระบุราคาต่อหน่วย`);
                 return false;
             }
         }

         if (billList.length === 0) {
             Swal.showValidationMessage('กรุณาเลือกรูปบิล หรือเพิ่มรายการแบบไม่มีบิลอย่างน้อย 1 ชุด');
             return false;
         }

         const linkableNow = getActiveLinkableItems();
         const activeItemsCount = linkableNow.length;
         const usedItemsCheck = {};
         const allBillExtraAddedItems = [];

         for (let i = 0; i < billList.length; i++) {
             const b = billList[i];
             const label = b.isNoBill ? `ชุดที่ ${i + 1} (ไม่มีบิลร้านค้า)` : `บิลที่ ${i + 1} (${b.file.name})`;
             const amt = parseFloat(b.amount);
             const extraRows = Array.isArray(b.extraRows) ? b.extraRows : [];

             if (isNaN(amt) || amt <= 0) {
                 Swal.showValidationMessage(`${label}: กรุณาระบุยอดเงินจ่ายจริง`);
                 return false;
             }

             // ตรวจสอบแถวรายการทำเพิ่ม/ซื้อเพิ่มในบิลนี้
             for (let j = 0; j < extraRows.length; j++) {
                 const er = extraRows[j];
                 const eName = String(er.name || '').trim();
                 const eQty = parseFloat(er.qty);
                 const ePrice = parseFloat(er.price);
                 if (!eName) {
                     Swal.showValidationMessage(`${label} (รายการทำเพิ่มแถวที่ ${j + 1}): กรุณากรอกชื่อรายการ (หรือกด ✕ ลบออก)`);
                     return false;
                 }
                 if (isNaN(eQty) || eQty <= 0) {
                     Swal.showValidationMessage(`${label} ("${eName}"): กรุณาระบุจำนวนให้มากกว่า 0`);
                     return false;
                 }
                 if (er.price === '' || isNaN(ePrice) || ePrice < 0) {
                     Swal.showValidationMessage(`${label} ("${eName}"): กรุณาระบุราคาต่อหน่วยให้ถูกต้อง`);
                     return false;
                 }
                 allBillExtraAddedItems.push({
                     name: eName,
                     qty: eQty,
                     unit: String(er.unit || 'รายการ').trim() || 'รายการ',
                     price: ePrice,
                     note: `เพิ่มรายการตอนส่งบิล (${label})`
                 });
             }

             if (activeItemsCount > 0 && b.selectedItems.size === 0 && extraRows.length === 0) {
                 Swal.showValidationMessage(`${label}: กรุณากดเลือกรายการค่าใช้จ่าย หรือกด "+ เพิ่มรายการทำเพิ่ม/ซื้อเพิ่ม" อย่างน้อย 1 รายการ`);
                 return false;
             }

             // 🛡️ Smart Over-Budget Guard: ถ้ายอดบิลจริงสูงกว่าผลรวมรายการที่เลือกไว้เกิน 1 บาท
             const cmpStats = calcDeskBillExpectedStats_(b.selectedItems, linkableNow, extraRows, reqVatAmount);
             const overDiff = Number((amt - cmpStats.expectedSum).toFixed(2));
             if (overDiff > 1 && !b.priceIncreaseConfirmed) {
                 Swal.showValidationMessage(`${label}: ยอดบิลสูงกว่าผลรวมรายการอยู่ +${fmtDeskBillCur2_(overDiff)} บ. — กรุณากด "+ เพิ่มรายการทำเพิ่ม/ซื้อเพิ่ม" (เพื่อส่งเข้า Excel พัสดุ) หรือติ๊กยืนยันว่าเป็นรายการเดิมที่ราคาปรับขึ้นครับ`);
                 return false;
             }

             for (const nm of b.selectedItems) {
                 if (usedItemsCheck[nm]) {
                     Swal.showValidationMessage(`รายการ "${nm}" ถูกเลือกซ้ำในชุดที่ ${usedItemsCheck[nm]} และชุดที่ ${i + 1} (ตามหลักการพัสดุ 1 รายการต่อ 1 บิลเท่านั้น)`);
                     return false;
                 }
                 usedItemsCheck[nm] = i + 1;
             }
         }

         const compressFileToBase64 = async (rawFile) => {
             const file = (typeof window.normalizeUploadFile_ === 'function')
               ? await window.normalizeUploadFile_(rawFile)
               : rawFile;
             return new Promise((resolve, reject) => {
                 const reader = new FileReader();
                 reader.onerror = () => reject(new Error("อ่านไฟล์ไม่สำเร็จ: " + file.name));
                 reader.onload = (e) => {
                     const isImg = typeof window.isImageLikeFile_ === 'function'
                       ? window.isImageLikeFile_(file)
                       : String(file.type || '').startsWith('image/');
                     if (!isImg) {
                         const splitBase = e.target.result.split(',');
                         resolve({ base64: splitBase[1], mimeType: file.type || 'application/pdf', name: file.name });
                         return;
                     }
                     const img = new Image();
                     img.onerror = () => reject(new Error("แปลงรูปไม่สำเร็จ: " + file.name + " (หากเป็นรูปจาก iPhone กรุณาแปลงเป็น JPG ก่อนครับ)"));
                     img.onload = () => {
                         const MAX_DIM = 1400;
                         let w = img.width, h = img.height;
                         if (w > MAX_DIM || h > MAX_DIM) {
                             if (w > h) { h = Math.round(h * MAX_DIM / w); w = MAX_DIM; }
                             else { w = Math.round(w * MAX_DIM / h); h = MAX_DIM; }
                         }
                         const canvas = document.createElement('canvas');
                         canvas.width = w; canvas.height = h;
                         canvas.getContext('2d').drawImage(img, 0, 0, w, h);
                         const dataUrl = canvas.toDataURL('image/jpeg', 0.75);
                         resolve({
                             base64: dataUrl.split(',')[1],
                             mimeType: 'image/jpeg',
                             name: file.name.replace(/\.[^/.]+$/, '') + '.jpg'
                         });
                     };
                     img.src = e.target.result;
                 };
                 reader.readAsDataURL(file);
             });
         };

         const modifiedOriginals = originalItems
           .filter(it => it.isOriginal)
           .map(it => {
               const qpChanged = isOrigModifiedQtyPrice_(it);
               let finalNote = String(it.note || '').trim();
               if (it.status === 'ปกติ' && qpChanged && !finalNote.includes('เดิม')) {
                   const origTag = `ปรับซื้อจริง (เดิม ${it.origQty} ${it.unit} × ${fmtDeskBillCur_(it.origPrice)} บ.)`;
                   finalNote = finalNote ? `${origTag} • ${finalNote}` : origTag;
               }
               return {
                   name: it.name,
                   qty: Number(it.qty) || 1,
                   unit: it.unit,
                   price: Number(it.price) || 0,
                   status: it.status,
                   note: finalNote
               };
           });

         const mergedAddedItems = [...addedItems, ...allBillExtraAddedItems];

         return Promise.all(billList.map(b => {
             const extraRows = Array.isArray(b.extraRows) ? b.extraRows : [];
             const extraNames = extraRows.map(er => String(er.name || '').trim()).filter(Boolean);
             const combinedParts = [...Array.from(b.selectedItems), ...extraNames];

             if (b.priceIncreaseConfirmed) {
                 const reasonClean = String(b.priceIncreaseReason || '').replace(/,/g, ' ').trim();
                 combinedParts.push(reasonClean ? `[ยืนยันราคาปรับขึ้น: ${reasonClean}]` : '[ยืนยันรายการเดิมทั้งหมด-ราคาปรับขึ้น]');
             }

             if (b.isNoBill) {
                 const expStats = calcDeskBillExpectedStats_(b.selectedItems, linkableNow, extraRows, reqVatAmount);
                 const expAmt = (expStats.selCount > 0 || expStats.extraCount > 0) ? expStats.expectedSum : (Number(totalAmount) || 0);
                 const actAmt = parseFloat(b.amount) || 0;
                 const diff = Number((actAmt - expAmt).toFixed(2));
                 let matchText = 'ตรงตามยอดขอจัดจ้าง';
                 if (b.matchChoice === 'changed' || Math.abs(diff) >= 0.01) {
                     const sign = diff > 0 ? '+' : '-';
                     matchText = `ไม่ตรงยอดขอ (${sign}${fmtDeskBillCur2_(Math.abs(diff))} บ.)`;
                 }
                 const cleanNote = String(b.contractorNote || '').replace(/,/g, ' ').trim();
                 const noBillTag = cleanNote
                   ? `[งานจ้างไม่มีบิล: ${matchText} • ${cleanNote}]`
                   : `[งานจ้างไม่มีบิล: ${matchText}]`;
                 combinedParts.push(noBillTag);

                 return Promise.resolve({
                     noBill: true,
                     file: null,
                     actualAmount: actAmt,
                     matchedItems: combinedParts.join(', ')
                 });
             }

             return compressFileToBase64(b.file).then(fileObj => ({
                 noBill: false,
                 file: fileObj,
                 actualAmount: parseFloat(b.amount),
                 matchedItems: combinedParts.length > 0 ? combinedParts.join(', ') : "ไม่ได้ระบุ"
             }));
         })).then(bills => ({
             bills,
             hasAnyFileBill: bills.some(b => !b.noBill),
             itemUpdates: {
                 hasChanges: originalItems.some(it => it.status === 'ยกเลิก' || it.status === 'แจงย่อยแล้ว' || isOrigModifiedQtyPrice_(it)) || mergedAddedItems.length > 0,
                 modifiedOriginals,
                 addedItems: mergedAddedItems
             }
         })).catch(err => {
             Swal.showValidationMessage(err.message);
             return false;
         });
      }
   }).then(async (result) => {
      if (result.isConfirmed) {
          const { bills, hasAnyFileBill, itemUpdates } = result.value;
          Swal.fire({
              title: 'กำลังบันทึกข้อมูล...',
              text: 'กำลังเตรียมบันทึกรายการ...',
              allowOutsideClick: false,
              didOpen: () => Swal.showLoading()
          });

          const callGas = (fnName, ...args) => new Promise((resolve, reject) => {
              google.script.run
                .withSuccessHandler(res => (res && res.success) ? resolve(res) : reject(new Error(res?.message || 'บันทึกไม่สำเร็จ')))
                .withFailureHandler(err => reject(err))
                [fnName](...args);
          });

          try {
              if (itemUpdates.hasChanges) {
                  const textEl = Swal.getHtmlContainer();
                  if (textEl) textEl.textContent = 'กำลังอัปเดตรายการพัสดุที่ปรับปรุง...';
                  await callGas('updateDisbursementItemsForClearance', reqId, itemUpdates);
              }

              for (let i = 0; i < bills.length; i++) {
                  const textEl = Swal.getHtmlContainer();
                  if (textEl) textEl.textContent = bills[i].noBill
                    ? `กำลังบันทึกผลดำเนินการชุดที่ ${i + 1} จาก ${bills.length}...`
                    : `กำลังส่งบิลใบที่ ${i + 1} จาก ${bills.length} ใบ...`;
                  await callGas('saveDisbursementBills', reqId, [bills[i]]);
              }

              if (hasAnyFileBill) {
                  Swal.fire({
                      icon: 'success',
                      title: 'บันทึกบิลเรียบร้อยแล้ว!',
                      html: `
                        <div style="margin:10px 0; padding:14px; background:#fff3cd; border:2px dashed #e67e22; border-radius:12px;">
                          <div style="font-size:0.9rem; color:#7f6000; margin-bottom:6px;">📌 กรุณาเขียนรหัสนี้ด้วยดินสอลงมุมขวาบนของบิลตัวจริง</div>
                          <div style="font-size:1.9rem; font-weight:bold; color:#c0392b; letter-spacing:2px; margin:4px 0;">${reqId}</div>
                          <div style="font-size:0.85rem; color:#566573;">ก่อนนำส่งงานพัสดุครับ</div>
                        </div>
                      `,
                      confirmButtonText: 'รับทราบ',
                      confirmButtonColor: '#27ae60',
                      customClass: { container: 'kanit-font' }
                  }).then(() => loadDisbursementDashboardData());
              } else {
                  Swal.fire({
                      icon: 'success',
                      title: 'บันทึกผลดำเนินการเรียบร้อย!',
                      html: `
                        <div style="margin:10px 0; padding:14px; background:#e8f8f5; border:2px solid #76d7c4; border-radius:12px; color:#0e6251; font-size:0.92rem; line-height:1.5;">
                          <div style="font-weight:bold; font-size:1.05rem; margin-bottom:4px;">📄 รหัสคำขอ: ${reqId} (งานจ้างไม่มีบิลร้านค้า)</div>
                          ระบบส่งเรื่องเข้า <b>ตะกร้างานพัสดุ</b> เพื่อจัดทำใบสำคัญรับเงิน และส่งต่อ <b>งานบัญชี</b> เพื่อกระทบยอดเรียบร้อยแล้วครับ
                        </div>
                      `,
                      confirmButtonText: 'รับทราบ',
                      confirmButtonColor: '#148f77',
                      customClass: { container: 'kanit-font' }
                  }).then(() => loadDisbursementDashboardData());
              }
          } catch (err) {
              Swal.fire('ผิดพลาด', err.message || 'บันทึกไม่สำเร็จ กรุณาลองใหม่อีกครั้ง', 'error');
          }
      }
   });
}

         
function openEditBillsPopup(reqId, projectName, itemsJsonStr) {
  let parsedItems = [];
  try { parsedItems = JSON.parse(decodeURIComponent(itemsJsonStr)); } catch(e) { parsedItems = []; }
  const vatObj = parsedItems.find(it => it.name === '#SYS_VAT#');
  const reqVatAmount = vatObj ? (Number(vatObj.price) || 0) : 0;

  const realItems = parsedItems.filter(it =>
    it.name !== '#SYS_VAT#' &&
    it.name !== '#SYS_SHIPPING#' &&
    it.status !== 'ยกเลิก' &&
    it.status !== 'แจงย่อยแล้ว'
  );
  const realItemNameSet = new Set(realItems.map(it => String(it.name || '').trim()));

  Swal.fire({ title: 'กำลังโหลดรายการบิล...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });

  google.script.run
    .withSuccessHandler(bills => {
      if (!bills || bills.length === 0) {
        Swal.fire('ไม่พบบิล', 'ยังไม่มีบิลหรือรายการแจ้งผลสำหรับคำขอนี้ครับ', 'info');
        return;
      }

      let cardsHtml = bills.map((b, idx) => {
        const isNoBill = !b.url || b.url === 'NO_BILL' || !String(b.url).startsWith('http');
        const matchedList = String(b.matchedItems || '').split(',').map(s => s.trim()).filter(Boolean);
        const existingExtras = matchedList
          .filter(m => m !== '-' && m !== 'ไม่ได้ระบุ' && !realItemNameSet.has(m))
          .map(m => m.replace(/^\[เพิ่มเติม\]\s*/, ''));

        let chkHtml = '';
        if (realItems.length > 0) {
          chkHtml = `<div style="max-height:125px; overflow-y:auto; background:#fff; border:1px solid #e0e6ed; border-radius:6px; padding:8px; margin-top:6px;">`;
          realItems.forEach((it, iIdx) => {
            const checked = matchedList.includes(it.name) ? 'checked' : '';
            const amtTxt = fmtDeskBillCur_(getDeskItemTotal_(it));
            chkHtml += `
              <div style="margin-bottom:5px; text-align:left; display:flex; align-items:center; gap:6px;">
                <input type="checkbox" class="edit-bill-item-${idx} edit-bill-any-cb" data-bill-idx="${idx}" value="${String(it.name).replace(/"/g, '&quot;')}" id="eb_${idx}_${iIdx}" ${checked}>
                <label for="eb_${idx}_${iIdx}" id="eb_lbl_${idx}_${iIdx}" style="font-size:0.84rem; color:#2c3e50; cursor:pointer; flex:1;">
                  ${it.name} <span style="color:#64748b; font-size:0.78rem;">(${amtTxt} บ.)</span>
                  <span class="eb-lock-tag" id="eb_lock_${idx}_${iIdx}" style="display:none; margin-left:4px; background:#eef1f4; color:#7f8c8d; font-size:0.72rem; padding:1px 6px; border-radius:6px;"></span>
                </label>
              </div>`;
          });
          chkHtml += `</div>
            <div style="margin-top:8px;">
              <label style="display:block; font-size:0.78rem; font-weight:bold; color:#8e44ad; margin-bottom:3px;">
                <i class="fas fa-plus-circle"></i> รายการเพิ่มเติม / หมายเหตุงานจ้าง (ถ้ามี):
              </label>
              <input type="text" id="edit-bill-extra-${idx}" value="${String(existingExtras.join(', ')).replace(/"/g, '&quot;')}"
                placeholder="พิมพ์รายการเพิ่มเติม (หลายรายการคั่นด้วย , )"
                style="width:100%; padding:6px 8px; border:1px dashed #bb8fce; border-radius:6px; background:#fbf6fd; font-family:'Kanit'; font-size:0.84rem; color:#4a235a; box-sizing:border-box;">
            </div>`;
        } else {
          chkHtml = `<input type="text" id="edit-bill-text-${idx}" value="${String(b.matchedItems || '').replace(/"/g, '&quot;')}" style="width:100%; padding:6px 8px; border:1px solid #ccc; border-radius:6px; font-family:'Kanit'; margin-top:6px; box-sizing:border-box;">`;
        }

        const topBadgeHtml = isNoBill
          ? `<span style="background:#e8f8f5; color:#117864; border:1px solid #a3e4d7; padding:4px 10px; border-radius:6px; font-size:0.82rem; font-weight:bold;"><i class="fas fa-file-signature"></i> งานจ้างไม่มีบิล (ชุดที่ ${idx + 1})</span>`
          : `<a href="${b.url}" target="_blank" style="background:#2980b9; color:white; padding:4px 10px; border-radius:6px; text-decoration:none; font-size:0.82rem; font-weight:bold;"><i class="fas fa-file-invoice"></i> ดูรูปบิลใบที่ ${idx + 1}</a>`;

        return `
          <div class="edit-bill-card" data-bill-id="${b.billId}" style="border:1px solid #d5d8dc; border-radius:10px; padding:12px; margin-bottom:12px; background:#f8f9fa; text-align:left;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px; flex-wrap:wrap; gap:6px;">
              ${topBadgeHtml}
              <label style="color:#e74c3c; font-size:0.82rem; font-weight:bold; cursor:pointer; display:flex; align-items:center; gap:5px;">
                <input type="checkbox" id="edit-bill-del-${idx}"> ลบรายการนี้
              </label>
            </div>
            <div style="font-size:0.85rem; font-weight:bold; color:#34495e;">ยอดจ่ายจริง (บาท):</div>
            <input type="number" id="edit-bill-amt-${idx}" value="${Number(b.actualAmount) || 0}" step="0.01" style="width:100%; padding:7px 10px; border:1px solid #bdc3c7; border-radius:6px; font-family:'Kanit'; font-size:0.95rem; margin:4px 0 4px 0; box-sizing:border-box;">
            <div id="edit-bill-cmp-${idx}"></div>
            <div style="font-size:0.85rem; font-weight:bold; color:#34495e; margin-top:8px;">รายการสินค้าที่ตรงกับชุดนี้ <span style="font-weight:normal; color:#7f8c8d; font-size:0.78rem;">(1 รายการต่อ 1 บิล)</span>:</div>
            ${chkHtml}
          </div>`;
      }).join('');

      const syncDesktopEditBillsUI = () => {
        if (realItems.length === 0) return;
        const ownerMap = {};
        for (let idx = 0; idx < bills.length; idx++) {
          const isDel = document.getElementById(`edit-bill-del-${idx}`)?.checked;
          if (isDel) continue;
          document.querySelectorAll(`.edit-bill-item-${idx}:checked`).forEach(cb => {
            if (!ownerMap[cb.value]) ownerMap[cb.value] = idx + 1;
          });
        }
        for (let idx = 0; idx < bills.length; idx++) {
          const billNo = idx + 1;
          const isDel = document.getElementById(`edit-bill-del-${idx}`)?.checked;
          const selectedHere = [];
          realItems.forEach((it, iIdx) => {
            const cb = document.getElementById(`eb_${idx}_${iIdx}`);
            const lbl = document.getElementById(`eb_lbl_${idx}_${iIdx}`);
            const tag = document.getElementById(`eb_lock_${idx}_${iIdx}`);
            if (!cb) return;
            const ownerNo = ownerMap[it.name];
            const lockedByOther = !isDel && !!ownerNo && ownerNo !== billNo;
            if (cb.checked && !lockedByOther) selectedHere.push(it.name);
            cb.disabled = lockedByOther;
            if (lbl) {
              lbl.style.color = lockedByOther ? '#94a3b8' : '#2c3e50';
              lbl.style.cursor = lockedByOther ? 'not-allowed' : 'pointer';
            }
            if (tag) {
              if (lockedByOther) {
                tag.textContent = `🔒 ชุดที่ ${ownerNo}`;
                tag.style.display = 'inline-block';
              } else {
                tag.style.display = 'none';
              }
            }
          });
          const amtVal = document.getElementById(`edit-bill-amt-${idx}`)?.value || '';
          const extraVal = document.getElementById(`edit-bill-extra-${idx}`)?.value || '';
          const cmpEl = document.getElementById(`edit-bill-cmp-${idx}`);
          if (cmpEl) cmpEl.innerHTML = buildDeskBillCompareHtml_(selectedHere, realItems, amtVal, extraVal, reqVatAmount);
        }
      };

      Swal.fire({
        title: 'แก้ไขบิล / รายการที่แจ้งผลไว้',
        html: `
          <div style="font-size:0.95rem; color:#8e44ad; font-weight:bold; margin-bottom:4px;">${projectName}</div>
          <div style="font-size:0.8rem; color:#7f8c8d; margin-bottom:12px;">รหัสคำขอ: ${reqId}</div>
          <div style="max-height:55vh; overflow-y:auto; padding-right:4px;">${cardsHtml}</div>
        `,
        width: 580,
        showCancelButton: true,
        confirmButtonText: '<i class="fas fa-save"></i> บันทึกการแก้ไข',
        cancelButtonText: 'ยกเลิก',
        confirmButtonColor: '#8e44ad',
        customClass: { container: 'kanit-font' },
        didOpen: () => {
          syncDesktopEditBillsUI();
          document.querySelectorAll('.edit-bill-any-cb').forEach(cb => cb.addEventListener('change', syncDesktopEditBillsUI));
          for (let idx = 0; idx < bills.length; idx++) {
            const delCb = document.getElementById(`edit-bill-del-${idx}`);
            const amtInp = document.getElementById(`edit-bill-amt-${idx}`);
            const extInp = document.getElementById(`edit-bill-extra-${idx}`);
            if (delCb) delCb.addEventListener('change', syncDesktopEditBillsUI);
            if (amtInp) amtInp.addEventListener('input', syncDesktopEditBillsUI);
            if (extInp) extInp.addEventListener('input', syncDesktopEditBillsUI);
          }
        },
        preConfirm: () => {
          const updates = [];
          const usedItemsCheck = {};
          for (let idx = 0; idx < bills.length; idx++) {
            const del = document.getElementById(`edit-bill-del-${idx}`).checked;
            const amt = document.getElementById(`edit-bill-amt-${idx}`).value;
            let matched = '';
            if (realItems.length > 0) {
              const checkedVals = Array.from(document.querySelectorAll(`.edit-bill-item-${idx}:checked`)).map(cb => cb.value);
              const extraRaw = document.getElementById(`edit-bill-extra-${idx}`)?.value || '';
              const extraVals = extraRaw.split(',').map(s => s.trim()).filter(Boolean).map(x => (x.startsWith('[เพิ่มเติม]') || x.startsWith('[งานจ้างไม่มีบิล:')) ? x : `[เพิ่มเติม] ${x}`);
              matched = [...checkedVals, ...extraVals].join(', ');
              if (!del && !matched) {
                Swal.showValidationMessage(`กรุณาเลือกรายการสินค้า หรือพิมพ์รายการเพิ่มเติมสำหรับชุดที่ ${idx + 1} อย่างน้อย 1 รายการ`);
                return false;
              }
              if (!del) {
                for (const nm of checkedVals) {
                  if (usedItemsCheck[nm]) {
                    Swal.showValidationMessage(`รายการ "${nm}" ถูกเลือกซ้ำในชุดที่ ${usedItemsCheck[nm]} และชุดที่ ${idx + 1} (ตามหลักการพัสดุ 1 รายการต่อ 1 บิลเท่านั้น)`);
                    return false;
                  }
                  usedItemsCheck[nm] = idx + 1;
                }
              }
            } else {
              const txtEl = document.getElementById(`edit-bill-text-${idx}`);
              matched = txtEl ? txtEl.value.trim() : '-';
            }
            updates.push({
              billId: bills[idx].billId,
              actualAmount: Number(amt) || 0,
              matchedItems: matched || '-',
              _delete: del
            });
          }
          return updates;
        }
      }).then(result => {
        if (!result.isConfirmed) return;
        Swal.fire({ title: 'กำลังบันทึกการแก้ไข...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
        google.script.run
          .withSuccessHandler(res => {
            Swal.fire('สำเร็จ', res.message, 'success').then(() => {
              if (typeof loadDisbursementDashboardData === 'function') loadDisbursementDashboardData();
              else if (typeof loadMobileData === 'function') loadMobileData();
              else location.reload();
            });
          })
          .withFailureHandler(err => Swal.fire('ผิดพลาด', err.message, 'error'))
          .updateDisbursementBills(reqId, result.value);
      });
    })
    .withFailureHandler(err => Swal.fire('ผิดพลาด', err.message, 'error'))
    .getDisbursementBillsByReqId(reqId);
}

function toggleSelectAll(selectAllCheckbox) {
    document.querySelectorAll('.item-checkbox').forEach(cb => { cb.checked = selectAllCheckbox.checked; });
}

function printDisbursementDocument(reqId) {
    let clientUid = new URLSearchParams(window.location.search).get('uid') || localStorage.getItem('nongPhaenDee_lineUid') || "";
    let printWindow = window.open('', '_blank', 'width=900,height=1000');

    if (!printWindow) {
        Swal.fire({
            icon: 'warning',
            title: 'ถูกบล็อกป๊อปอัป (Pop-up)',
            text: 'เบราว์เซอร์ของคุณบล็อกหน้าต่างใหม่ กรุณากดอนุญาต (Allow pop-ups) ที่มุมขวาบนของช่อง URL ก่อนครับ',
            customClass: { container: 'kanit-font' }
        });
        return;
    }

    printWindow.document.write('<html><body style="font-family: sans-serif; text-align: center; padding-top: 50px; color: #333;"><h2>⏳ ระบบกำลังดึงข้อมูล จัดหน้ากระดาษและลายเซ็น...<br>กรุณารอสักครู่ครับ</h2></body></html>');

    // ดึงข้อมูลแหล่งงบรายบรรทัดที่โหลดไว้ในตะกร้าพัสดุ (ใช้เสริมกรณีฝั่ง Server ยังไม่ได้ส่งมา)
    const cachedReq = (typeof globalSupplyDocsData !== 'undefined') ? globalSupplyDocsData.find(d => d.reqId === reqId) : null;
    const cachedSourceByName = {};
    if (cachedReq && cachedReq.items) {
        cachedReq.items.forEach(it => {
            if (it.name && it.fundingSource) cachedSourceByName[it.name] = it.fundingSource;
        });
    }

    // ฟังก์ชันแปลงชื่อแหล่งงบเป็นชื่อเล่นสั้นๆ
    const getFundingNickname = (src) => {
        const s = String(src || "").trim();
        if (!s || s === '-' || s === 'ไม่ระบุแหล่งงบ') return '';
        if (s.includes('พัฒนาผู้เรียน')) return 'กิจกรรม';
        if (s.includes('รายหัว')) return 'รายหัว';
        if (s.includes('รายได้')) return 'รายได้';
        if (s.includes('ลูกเสือ')) return 'ลูกเสือ';
        return s;
    };

    google.script.run
        .withSuccessHandler(function(data) {
            let itemsHtml = '';
            let sumTotal = 0;
            let vatAmt = 0;
            let shipAmt = 0;
            let realItems = [];

            if (data.items && Array.isArray(data.items)) {
                data.items.forEach(it => {
                    if (it.name === '#SYS_VAT#') vatAmt = Number(it.price) || 0;
                    else if (it.name === '#SYS_SHIPPING#') shipAmt = Number(it.price) || 0;
                    else realItems.push(it);
                });
            }

            const fCur = (n) => Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
            const singleFallbackSrc = (data.source && !String(data.source).includes(','))
                ? String(data.source).split('=')[0].trim()
                : "";

            if (realItems.length > 0) {
                realItems.forEach((it, idx) => {
                    let lineTotal = Number(it.qty) * Number(it.price);
                    sumTotal += lineTotal;

                    let rawSrc = it.fundingSource || cachedSourceByName[it.name] || singleFallbackSrc;
                    let nick = getFundingNickname(rawSrc);
                    let displayName = nick ? `${it.name} (${nick})` : it.name;

                    itemsHtml += `
                   <tr>
                       <td style="text-align:center; border: 1px solid #000; padding: 6px;">${idx + 1}</td>
                       <td style="border: 1px solid #000; padding: 6px;">${displayName}</td>
                       <td style="text-align:center; border: 1px solid #000; padding: 6px;">${it.qty}</td>
                       <td style="text-align:center; border: 1px solid #000; padding: 6px;">${it.unit}</td>
                       <td style="text-align:right; border: 1px solid #000; padding: 6px;">${fCur(it.price)}</td>
                       <td style="text-align:right; border: 1px solid #000; padding: 6px;">${fCur(lineTotal)}</td>
                   </tr>`;
                });
            } else {
                itemsHtml = '<tr><td colspan="6" style="text-align:center; border: 1px solid #000; padding: 6px;">ไม่มีรายการสิ่งของ</td></tr>';
            }

            if (vatAmt > 0) {
                itemsHtml += `<tr><td colspan="5" style="text-align:right; font-weight:bold; border: 1px solid #000; padding: 6px;">ภาษีมูลค่าเพิ่ม (VAT)</td><td style="text-align:right; font-weight:bold; border: 1px solid #000; padding: 6px;">${fCur(vatAmt)}</td></tr>`;
            }
            if (shipAmt > 0) {
                itemsHtml += `<tr><td colspan="5" style="text-align:right; font-weight:bold; border: 1px solid #000; padding: 6px;">ค่าจัดส่ง</td><td style="text-align:right; font-weight:bold; border: 1px solid #000; padding: 6px;">${fCur(shipAmt)}</td></tr>`;
            }

            let isTopup = data.centralTopup > 0;
            let projDeduct = isTopup ? (data.requestAmount - data.centralTopup) : data.requestAmount;
            let remainAfter = data.allocated - data.usedBefore - projDeduct;

            const extractCleanComment = (obj) => {
                if (!obj || !obj.cmt || obj.cmt === "-") return "-";
                let cleanCmt = String(obj.cmt)
                    .replace(/^\(.*?\):\s*/, '')
                    .replace(/\[บันทึกความเห็นจากงานแผนงาน\]\s*/g, '')
                    .replace(/\[ความเห็นงานพัสดุ\]\s*/g, '')
                    .replace(/\[ความเห็นงานการเงิน\]\s*/g, '')
                    .replace(/\[ความเห็นรองผู้อำนวยการ\]\s*/g, '')
                    .replace(/\[คำสั่งผู้อำนวยการ\]\s*/g, '')
                    .trim();
                return cleanCmt || "-";
            };

            let cAdmin = extractCleanComment(data.admin);
            let cSupply = extractCleanComment(data.supply);
            let cFin = extractCleanComment(data.finance);
            let cA2 = extractCleanComment(data.a2);
            let cA3 = extractCleanComment(data.a3);

            let docHtml = `
         <html>
         <head>
           <title>แบบ ผง. 2 - ${data.reqId}</title>
           <style>
             @font-face {
               font-family: 'TH Sarabun New';
               src: url('https://cdn.jsdelivr.net/gh/lazywasabi/thai-web-fonts@7/fonts/ThSarabunNew/ThSarabunNew.woff2') format('woff2');
               font-weight: normal;
               font-style: normal;
             }
             @font-face {
               font-family: 'TH Sarabun New';
               src: url('https://cdn.jsdelivr.net/gh/lazywasabi/thai-web-fonts@7/fonts/ThSarabunNew/ThSarabunNew_Bold.woff2') format('woff2');
               font-weight: bold;
               font-style: normal;
             }
             @page { size: A4; margin: 20mm; }
             body { font-family: 'TH Sarabun New', sans-serif; font-size: 16pt; line-height: 1.2; color: #000; margin: 0; padding: 0; }
             .center { text-align: center; } .right { text-align: right; } .bold { font-weight: bold; }
             .indent { text-indent: 40px; }
             table { width: 100%; border-collapse: collapse; margin-top: 10px; color: #000; }
             .bordered-td { border: 1px solid #000; padding: 4px 8px; font-size: 15pt; }
             .step-box { border: 1px solid #000; border-radius: 8px; margin-bottom: 8px; display: flex; page-break-inside: avoid; background-color: #fff; }
             .step-left { width: 65%; border-right: 1px dashed #000; padding: 10px 15px; }
             .step-right { width: 35%; text-align: center; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; padding: 10px; }
             .step-title { font-weight: bold; font-size: 16pt; margin-bottom: 5px; color: #000; }
             .sig-img { max-height: 45px; margin-bottom: 2px; }
             .budget-table { width: 100%; font-size: 15pt; margin-top: 10px; color: #000; }
             .budget-table td { padding: 2px 5px; border: 1px dotted #000; }
             .comment-text { color: #000; font-size: 15pt; min-height: 25px; white-space: pre-wrap; }
           </style>
         </head>
         <body>
           <div style="position:absolute; top:0px; right:0px; font-weight:bold; font-size: 15pt;">แบบ ผง. 2</div>
           <h3 class="center bold" style="margin-bottom: 10px; margin-top: 0; font-size: 22pt;">บันทึกข้อความ</h3>
           
           <div style="display:flex; justify-content:space-between; margin-bottom: 5px;">
             <div><b>ส่วนราชการ:</b> โรงเรียนโสภณศิริราษฎร์</div>
           </div>
           <div style="display:flex; justify-content:space-between; margin-bottom: 5px;">
             <div><b>ที่:</b> ..........................................................................</div>
             <div><b>วันที่:</b> ${data.dateStr}</div>
           </div>
           <div style="margin-bottom: 5px;"><b>เรื่อง:</b> ขออนุมัติเบิกจ่ายงบประมาณและแต่งตั้งคณะกรรมการตรวจรับพัสดุ</div>
           <div style="margin-bottom: 15px;"><b>เรียน:</b> ผู้อำนวยการโรงเรียนโสภณศิริราษฎร์</div>
           
           <div class="indent" style="text-align:justify; margin-bottom: 15px;">
             ด้วย <b>${data.section || 'กลุ่มงาน...................'}</b> มีความประสงค์ขอดำเนินการ <b>${data.actionType} ${data.category}</b> เพื่อ <b>${data.objective}</b> 
             ตามโครงการ <b>${data.projectName}</b> ซึ่งได้รับจัดสรรงบประมาณตามแผนปฏิบัติการ (แหล่งงบประมาณ: ${data.source}) 
             จึงขออนุมัติงบประมาณ จำนวน <b>${fCur(data.requestAmount)} บาท (${ThaiBahtText(data.requestAmount)})</b>
             ดังรายละเอียดแนบท้าย
           </div>

           <!-- บล็อกที่ 1: ผู้ขออนุมัติ -->
           <div class="step-box">
             <div class="step-left">
               <div class="step-title">1. ผู้ขออนุมัติ</div>
               <div class="comment-text">จึงเรียนมาเพื่อโปรดพิจารณาอนุมัติ</div>
             </div>
             <div class="step-right">
               ${data.requesterSig ? `<img src="${data.requesterSig}" class="sig-img">` : `<div style="height:45px;"></div>`}
               ( ${data.requesterName} )<br>ผู้รับผิดชอบโครงการ
             </div>
           </div>

           <!-- บล็อกที่ 2: งานแผนงาน -->
           <div class="step-box">
             <div class="step-left">
               <div class="step-title">2. ความเห็นหัวหน้างานแผนงาน</div>
               <div class="comment-text"><b>ความเห็น:</b><br>${cAdmin !== '-' ? cAdmin : "ตรวจสอบโครงการและงบประมาณเรียบร้อยแล้ว"}</div>
               <table class="budget-table">
                  <tr><td style="width:55%;">งบประมาณที่ได้รับจัดสรร</td><td class="right">${fCur(data.allocated)}</td><td class="center" style="width:15%;">บาท</td></tr>
                  <tr><td>เบิกจ่ายไปแล้ว</td><td class="right">${fCur(data.usedBefore)}</td><td class="center">บาท</td></tr>
                  <tr><td class="bold">ขอเบิกจ่ายครั้งนี้</td><td class="right bold">${fCur(projDeduct)}</td><td class="center">บาท</td></tr>
                  ${isTopup ? `<tr><td>สมทบจากงบอำนวยการกลาง</td><td class="right">${fCur(data.centralTopup)}</td><td class="center">บาท</td></tr>` : ''}
                  <tr><td class="bold">คงเหลือ</td><td class="right bold">${fCur(remainAfter)}</td><td class="center">บาท</td></tr>
               </table>
             </div>
             <div class="step-right">
               ${(data.admin && data.admin.sig) ? `<img src="${data.admin.sig}" class="sig-img">` : `<div style="height:45px;"></div>`}
               ( ${(data.admin && data.admin.name) || 'นายรัตนปกรณ์ ธนันทา'} )<br>หัวหน้างานแผนงาน
             </div>
           </div>

           <!-- บล็อกที่ 3: งานพัสดุ -->
           <div class="step-box">
             <div class="step-left">
               <div class="step-title">3. ความเห็นหัวหน้างานพัสดุ</div>
               <div class="comment-text"><b>ความเห็น:</b><br>${cSupply !== '-' ? cSupply : "................................................................................"}</div>
             </div>
             <div class="step-right">
               ${(data.supply && data.supply.sig) ? `<img src="${data.supply.sig}" class="sig-img">` : `<div style="height:45px;"></div>`}
               ( ${(data.supply && data.supply.name) || 'น.ส.พนาวรรณ อุดมโภชน์'} )<br>เจ้าหน้าที่พัสดุ
             </div>
           </div>

           <!-- บล็อกที่ 4: งานงบประมาณ -->
           <div class="step-box">
             <div class="step-left">
               <div class="step-title">4. ความเห็นบริหารงบประมาณ</div>
               <div class="comment-text"><b>ความเห็น:</b><br>${cFin !== '-' ? cFin : "................................................................................"}</div>
             </div>
             <div class="step-right">
               ${(data.finance && data.finance.sig) ? `<img src="${data.finance.sig}" class="sig-img">` : `<div style="height:45px;"></div>`}
               ( ${(data.finance && data.finance.name) || 'น.ส.วรัญชลี นรินทร์'} )<br>หัวหน้ากลุ่มบริหารงานงบประมาณ
             </div>
           </div>

           <!-- บล็อกที่ 5: รองผู้อำนวยการ -->
           <div class="step-box">
             <div class="step-left">
               <div class="step-title">5. ความเห็นรองผู้อำนวยการโรงเรียน</div>
               <div class="comment-text"><b>ความเห็น:</b><br>${cA2 !== '-' ? cA2 : "................................................................................"}</div>
             </div>
             <div class="step-right">
               ${(data.a2 && data.a2.sig) ? `<img src="${data.a2.sig}" class="sig-img">` : `<div style="height:45px;"></div>`}
               ( ${(data.a2 && data.a2.name) || 'นายธนวันต์ เข็มทอง'} )<br>รองผู้อำนวยการโรงเรียน
             </div>
           </div>

           <!-- บล็อกที่ 6: ผู้อำนวยการ -->
           <div class="step-box" style="border: 2px solid #000; background-color: #fff;">
             <div class="step-left">
               <div class="step-title">6. คำสั่งผู้อำนวยการโรงเรียน</div>
               <div class="comment-text"><b>ความเห็น/คำสั่ง:</b><br>${cA3 !== '-' ? cA3 : "......................................................................................"}</div>
             </div>
             <div class="step-right">
               ${(data.a3 && data.a3.sig) ? `<img src="${data.a3.sig}" class="sig-img">` : `<div style="height:45px;"></div>`}
               ( ${(data.a3 && data.a3.name) || 'นางปิยนุช โรจนกุล'} )<br>ผู้อำนวยการโรงเรียนโสภณศิริราษฎร์
             </div>
           </div>

           <div style="page-break-before: always;"></div>
           
           <h3 class="center bold" style="margin-bottom:10px; margin-top:20px; font-size: 17pt;">รายละเอียดแนบท้ายรายงานขออนุมัติจัดซื้อ/จัดจ้าง</h3>
           <table>
             <thead style="background:#fff;">
               <tr>
                 <th class="bordered-td" style="width:8%;">ที่</th>
                 <th class="bordered-td" style="width:38%;">รายการ</th>
                 <th class="bordered-td" style="width:12%;">จำนวน</th>
                 <th class="bordered-td" style="width:12%;">หน่วย</th>
                 <th class="bordered-td" style="width:15%;">ราคา/หน่วย</th>
                 <th class="bordered-td" style="width:15%;">รวมเงิน (บาท)</th>
               </tr>
             </thead>
             <tbody>${itemsHtml}</tbody>
             <tfoot>
               <tr>
                 <td colspan="5" class="right bold bordered-td">( ${ThaiBahtText(data.requestAmount)} ) รวมทั้งสิ้น</td>
                 <td class="right bold bordered-td">${fCur(data.requestAmount)}</td>
               </tr>
             </tfoot>
           </table>

           <div style="margin-top: 20px; font-size: 16pt;">
             <b>เสนอรายชื่อกรรมการตรวจรับพัสดุ ดังนี้:</b><br>
             <div style="padding-left: 30px; margin-top: 5px;">
                1. ${data.comm1 || "....................................................... "} &nbsp;&nbsp; ประธานกรรมการ<br>
                2. ${data.comm2 || "....................................................... "} &nbsp;&nbsp; กรรมการ<br>
                3. ${data.comm3 || "....................................................... "} &nbsp;&nbsp; กรรมการ
             </div>
           </div>

           <div style="margin-top: 30px; font-size: 12pt; color: #000; text-align: right;">
             <i>* เอกสารฉบับนี้จัดทำจากระบบงานแผนงานออนไลน์ (รหัสอ้างอิง: ${data.reqId})</i>
           </div>
           
           <script>
               window.onload = function() { 
                   setTimeout(function() { window.print(); }, 1000); 
               };
           <\/script>
         </body>
         </html>
       `;

            printWindow.document.open();
            printWindow.document.write(docHtml);
            printWindow.document.close();
        })
        .withFailureHandler(function(err) {
            printWindow.close();
            Swal.fire('ผิดพลาด', err.message, 'error');
        })
        .getDisbursementPrintData(reqId, clientUid);
}

// ==========================================
// 🌟 ฟังก์ชันเปิด/ปิด ตารางรายการพัสดุ (แนวนอนเต็มจอ)
// ==========================================
function toggleDisbApproveCard(reqId) {
    const detailRow = document.getElementById(`disb-app-detail-${reqId}`);
    if (detailRow) {
        detailRow.style.display = detailRow.style.display === 'none' ? 'table-row' : 'none';
    }
}

// ==========================================
// 🌟 โหลดหน้า "เบิกจ่ายของฉัน" (เปลี่ยนมาใช้เวอร์ชันตารางปกติที่เสถียรที่สุด)
// ==========================================
function loadDisbursementDashboardData() {
  const container = document.getElementById('disbursement-container');
  if (!container) return;
  
  const selectElem = document.getElementById('mydisb-year-filter');
  const selectedYear = selectElem ? selectElem.value : "";

  // ซ่อนกล่องส้มไว้ก่อนระหว่างโหลด
  const ownerSec = document.getElementById('owner-approval-section');
  if (ownerSec) ownerSec.style.display = 'none';

  if (window.AppCache && window.AppCache.disbProjects && window.AppCache.disbHistory) {
      renderDisbursementDashboard(window.AppCache.disbProjects, window.AppCache.disbHistory);
  } else {
      container.innerHTML = `<div style="text-align: center; padding: 50px; color: #7f8c8d;"><i class="fas fa-spinner fa-spin fa-3x"></i><p>กำลังโหลดประวัติการเบิกจ่าย...</p></div>`;
  }

  google.script.run
    .withSuccessHandler(function(projectsData) {
       window.AppCache = window.AppCache || {};
       window.AppCache.disbProjects = projectsData; 
       
       google.script.run
         .withSuccessHandler(function(historyData) {
            window.AppCache.disbHistory = historyData;
            window.globalDisbursementsData = historyData; 
            renderDisbursementDashboard(projectsData, historyData); 
            
            // 🌟 พระเอกอยู่ตรงนี้: สั่งไปดึงงานที่รออนุมัติมาโชว์
            if (typeof renderOwnerApprovals === 'function') {
                google.script.run
                  .withSuccessHandler(renderOwnerApprovals)
                  .getOwnerPendingApprovals(selectedYear);
            }
         })
         .getMyDisbursements(selectedYear); 
    })
    .withFailureHandler(function(err) {
       container.innerHTML = `<div style="text-align:center; color:red;">เกิดข้อผิดพลาด: ${err.message}</div>`;
    })
    .getDisbursementProjectSummary(selectedYear); 
}

// ==========================================
// 🌟 1. ฟังก์ชันโหลดแบบฟอร์ม Excel (Export Template)
// ==========================================
function downloadDisbTemplate() {
  // สร้างโครงสร้างข้อมูลพร้อมตัวอย่าง
  const ws_data = [
    ["ลำดับ", "ชื่อรายการ", "จำนวน", "หน่วยนับ", "ราคา/หน่วย"],
    [1, "กระดาษ A4 (ตัวอย่าง แทนที่ข้อความนี้ได้เลย)", 5, "รีม", 120],
    [2, "ปากกาน้ำเงิน (ตัวอย่าง แทนที่ข้อความนี้ได้เลย)", 10, "ด้าม", 5]
  ];
  
  const ws = XLSX.utils.aoa_to_sheet(ws_data);
  
  // ปรับความกว้างคอลัมน์ให้สวยงาม
  ws['!cols'] = [{wch: 8}, {wch: 40}, {wch: 10}, {wch: 15}, {wch: 15}];
  
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "รายการจัดซื้อ");
  
  // สั่งดาวน์โหลด
  XLSX.writeFile(wb, "แบบฟอร์มรายการจัดซื้อจัดจ้าง_ผง2.xlsx");
}


// ==========================================
// 🌟 2. ฟังก์ชันนำเข้าข้อมูลจาก Excel (Import)
// ==========================================
function handleImportDisbExcel(event) {
  const file = event.target.files[0];
  if (!file) return;

  Swal.fire({ title: 'กำลังอ่านไฟล์ Excel...', allowOutsideClick: false, didOpen: () => Swal.showLoading(), customClass: { container: 'kanit-font' } });

  const reader = new FileReader();
  reader.onload = function(e) {
    try {
      const data = new Uint8Array(e.target.result);
      const workbook = XLSX.read(data, {type: 'array'});
      const firstSheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[firstSheetName];
      
      // แปลงข้อมูลเป็น Array (header: 1 หมายถึงอ่านเป็นบรรทัดๆ โดยเริ่มที่แถว 1)
      const json = XLSX.utils.sheet_to_json(worksheet, {header: 1});
      
      if (json.length <= 1) {
          Swal.fire('ข้อผิดพลาด', 'ไม่พบข้อมูลรายการในไฟล์ Excel ครับ', 'error');
          document.getElementById('import-excel-file').value = '';
          return;
      }

      // ล้างตารางเดิมให้เกลี้ยงก่อนเอาของใหม่ใส่
      const tbody = document.getElementById('disb-items-tbody');
      tbody.innerHTML = ''; 
      
      let importCount = 0;

      // วนลูปอ่านข้อมูลตั้งแต่แถวที่ 2 เป็นต้นไป (ข้ามหัวตาราง)
      for (let i = 1; i < json.length; i++) {
         const row = json[i];
         
         // ดักจับแถวว่าง (เช็คว่ามีชื่อรายการไหม ในคอลัมน์ที่ 2 หรือ index 1)
         if (row && row[1]) {
            const itemName = String(row[1]).replace(/(\(ตัวอย่าง ไม่ต้องลบแถวที่ 1-2\))/g, '').trim(); // ลบคำว่าตัวอย่างทิ้งถ้าครูเผลอไม่แก้
            const qty = Number(row[2]) || 0;
            const unit = row[3] ? String(row[3]).trim() : '';
            const price = Number(row[4]) || 0;

            if (itemName !== "") {
                // 1. จำลองการกดปุ่ม "เพิ่ม 1 แถว"
                addDisbursementItemRow();
                
                // 2. ดึงแถวล่าสุดที่เพิ่งสร้างขึ้นมา
                const lastRow = tbody.lastElementChild;
                
                // 3. หยอดข้อมูลลงในช่อง Input
                lastRow.querySelector('.item-name').value = itemName;
                lastRow.querySelector('.item-qty').value = qty;
                lastRow.querySelector('.item-unit').value = unit;
                lastRow.querySelector('.item-price').value = price;
                
                importCount++;
            }
         }
      }

      // สั่งคำนวณยอดเงินรวมใหม่ทั้งหมดทันที
      calculateDisbursementTotal();
      
      // เคลียร์ค่าไฟล์ เผื่อครูกดอัปโหลดไฟล์เดิมซ้ำจะได้ทำงานได้
      document.getElementById('import-excel-file').value = ''; 
      Swal.fire({ icon: 'success', title: 'สำเร็จ!', text: `นำเข้าข้อมูลเรียบร้อยจำนวน ${importCount} รายการ`, customClass: { container: 'kanit-font' }});

    } catch (error) {
      Swal.fire('เกิดข้อผิดพลาด', 'รูปแบบไฟล์ไม่ถูกต้อง หรืออ่านไฟล์ไม่ได้ครับ: ' + error.message, 'error');
      document.getElementById('import-excel-file').value = '';
    }
  };
  
  reader.readAsArrayBuffer(file);
}

// ==========================================
// 🌟 ฟังก์ชันสร้าง Progress Bar สถานะเอกสาร (ผง.2)
// ==========================================
function generateStatusStepper(status) {
    let step = 0;
    let isRejected = status.includes('ส่งกลับ') || status.includes('ไม่อนุมัติ') || status.includes('ไม่ผ่าน');

    // 🌟 แก้บัค: ดักจับคำว่า "รอเจ้าของโครงการ" ไม่ให้ไปตีกับคำว่า "อนุมัติ"
    if (status.includes('รอแนบบิล') || status.includes('รอกระทบยอด') || status.includes('กระทบยอดแล้ว') || (status.includes('อนุมัติ') && !status.includes('รอเจ้าของ') && !isRejected)) { 
        step = 6; isRejected = false; 
    }
    else if (status.includes('รอ ผอ.') || (status.includes('ผอ.') && !status.includes('รอง'))) step = 5;
    else if (status.includes('รอรอง ผอ.') || status.includes('รอง ผอ.')) step = 4;
    else if (status.includes('รอการเงิน') || status.includes('การเงิน')) step = 3;
    else if (status.includes('รอพัสดุ') || status.includes('พัสดุ')) step = 2;
    else if (status.includes('รอเจ้าของ')) step = 0; // เพิ่งเริ่ม ยังไม่ถึงด่านแผนงาน (step 1)
    else step = 1;

    const stepsData = [
        { id: 1, label: 'แผน', icon: 'fas fa-sitemap' },
        { id: 2, label: 'พัสดุ', icon: 'fas fa-boxes' },
        { id: 3, label: 'การเงิน', icon: 'fas fa-coins' },
        { id: 4, label: 'รองฯ', icon: 'fas fa-user-tie' },
        { id: 5, label: 'ผอ.', icon: 'fas fa-user-shield' }
    ];

    // 3. เริ่มวาด HTML
    let html = `<div style="display:flex; justify-content:space-between; position:relative; margin: 15px 0 10px 0; max-width: 100%; overflow-x: auto; padding-bottom: 5px;">`;
    
    // เส้นพื้นหลังสีเทา (ยาวสุด)
    html += `<div style="position:absolute; top:18px; left:10%; right:10%; height:4px; background:#ecf0f1; z-index:1; border-radius:2px;"></div>`;

    // เส้นสีวิ่งตามความคืบหน้า
    let progressWidth = step > 0 ? ((Math.min(step, 5) - 1) / 4) * 80 : 0;
    if (step === 6) progressWidth = 80; // เต็มหลอด
    let lineColor = isRejected ? '#e74c3c' : '#27ae60'; // ถ้าโดนตีกลับเส้นจะเป็นสีแดง
    
    html += `<div style="position:absolute; top:18px; left:10%; width:${progressWidth}%; height:4px; background:${lineColor}; z-index:1; transition: 0.5s ease; border-radius:2px;"></div>`;

    // 4. วาด Avatar แต่ละด่าน
    stepsData.forEach((s) => {
        let bgColor = '#fff', borderColor = '#d9e2ec', iconColor = '#bdc3c7', labelColor = '#95a5a6';
        let displayIcon = s.icon;
        let shadow = 'none';

        if (step === 6) {
            // กรณีจบปิ๊ง (อนุมัติหมดแล้ว) -> เป็นสีเขียวติ๊กถูกทั้งหมด
            bgColor = '#27ae60'; borderColor = '#27ae60'; iconColor = '#fff'; labelColor = '#27ae60';
            displayIcon = s.id === 5 ? 'fas fa-check-double' : 'fas fa-check';
        } 
        else if (s.id < step) {
            // ด่านที่ผ่านไปแล้ว -> สีเขียวติ๊กถูก
            bgColor = '#27ae60'; borderColor = '#27ae60'; iconColor = '#fff'; labelColor = '#27ae60';
            displayIcon = 'fas fa-check';
        } 
        else if (s.id === step) {
            // ด่านปัจจุบันที่กำลังรออยู่
            if (isRejected) {
                // โดนตีกลับ -> สีแดง กากบาท
                bgColor = '#e74c3c'; borderColor = '#e74c3c'; iconColor = '#fff'; labelColor = '#e74c3c';
                displayIcon = 'fas fa-times';
                shadow = '0 0 8px rgba(231, 76, 60, 0.4)';
            } else {
                // รอตรวจปกติ -> สีฟ้า กระพริบเบาๆ (Pulse)
                bgColor = '#eaf2f8'; borderColor = '#3498db'; iconColor = '#3498db'; labelColor = '#3498db';
                shadow = '0 0 10px rgba(52, 152, 219, 0.3)';
            }
        }

        html += `
        <div style="position:relative; z-index:2; display:flex; flex-direction:column; align-items:center; flex:1; min-width:55px;">
            <div style="width:40px; height:40px; border-radius:50%; background:${bgColor}; border:3px solid ${borderColor}; display:flex; justify-content:center; align-items:center; color:${iconColor}; font-size:16px; box-shadow: ${shadow}; transition:0.3s; background-clip: padding-box;">
                <i class="${displayIcon}"></i>
            </div>
            <div style="font-size:0.75rem; font-weight:bold; color:${labelColor}; margin-top:6px; text-align:center; font-family:'Kanit'; line-height:1.1; word-break: keep-all;">${s.label}</div>
        </div>`;
    });

    html += `</div>`;
    return html;
}


// ==========================================
// 🌟 ฟังก์ชันสร้างไทม์ไลน์ช่วงที่ 2: เบิกจ่ายและเคลียร์บิล (4 ด่านหลัง ผอ. อนุมัติ)
//    ด่าน 1: รอแนบบิล -> ด่าน 2: รอเบิกจ่าย (พัสดุ) -> ด่าน 3: รอกระทบยอด (บัญชี) -> ด่าน 4: กระทบยอดสำเร็จ
// ==========================================
function isDisbApprovedByDirector_(status, reconStatus) {
    const st = String(status || '').trim();
    const rc = String(reconStatus || '').trim();
    const isRejectedOrCancel = st.includes('ส่งกลับ') || st.includes('ไม่อนุมัติ') || st.includes('ไม่ผ่าน') || st.includes('ยกเลิก') || st === 'แบบร่าง';
    if (isRejectedOrCancel) return false;
    return (
        st.includes('รอแนบบิล') ||
        st.includes('รอกระทบยอด') ||
        st.includes('กระทบยอดแล้ว') ||
        rc === 'รอกระทบยอด' ||
        rc.includes('กระทบยอดแล้ว') ||
        (st.includes('อนุมัติ') && !st.includes('รอเจ้าของ'))
    );
}

function getClearanceStageInfo_(reconStatus, supplyDocStatus) {
    const rc = String(reconStatus || '').trim();
    const sup = String(supplyDocStatus || '').trim();

    if (rc.includes('กระทบยอดแล้ว') || rc.includes('เสร็จสิ้น')) {
        return {
            stage: 5,
            badgeText: 'กระทบยอดสำเร็จ',
            badgeColor: '#27ae60',
            isSupplyHold: false,
            hintHtml: ''
        };
    }

    const isSupplyDone = sup.includes('เสร็จสิ้น') || sup.includes('ทำเอกสารแล้ว') || sup.includes('เบิกจ่ายแล้ว');
    const isSupplyHold = sup.includes('รอบิลเพิ่มเติม');

    if (rc === 'รอกระทบยอด') {
        if (isSupplyDone) {
            return {
                stage: 3,
                badgeText: 'รอกระทบยอด (บัญชี)',
                badgeColor: '#8e44ad',
                isSupplyHold: false,
                hintHtml: `<div style="margin-top:8px; padding:6px 10px; border-radius:6px; background:#f5eef8; border:1px solid #d2b4de; color:#6c3483; font-size:0.8rem; text-align:center;">
                  <i class="fas fa-calculator"></i> งานพัสดุจัดทำเอกสารเบิกจ่ายแล้ว — อยู่ระหว่างงานบัญชีตรวจสอบกระทบยอด
                </div>`
            };
        }
        if (isSupplyHold) {
            return {
                stage: 1,
                badgeText: 'พัสดุขอแนบบิลเพิ่ม',
                badgeColor: '#e67e22',
                isSupplyHold: true,
                hintHtml: `<div style="margin-top:8px; padding:7px 10px; border-radius:6px; background:#fff3e0; border:1.5px solid #f39c12; color:#b95800; font-size:0.82rem; font-weight:bold; text-align:center;">
                  <i class="fas fa-exclamation-triangle"></i> งานพัสดุแจ้ง "รอบิลเพิ่มเติม" — กรุณากดปุ่ม "แนบบิลเพิ่ม" หรือ "แก้ไขบิล" ด้านล่างครับ
                </div>`
            };
        }
        return {
            stage: 2,
            badgeText: 'รอเบิกจ่าย (พัสดุ)',
            badgeColor: '#2980b9',
            isSupplyHold: false,
            hintHtml: `<div style="margin-top:8px; padding:6px 10px; border-radius:6px; background:#eaf2f8; border:1px solid #aed6f1; color:#1f618d; font-size:0.8rem; text-align:center;">
              <i class="fas fa-box-open"></i> แนบบิลเรียบร้อยแล้ว — อยู่ระหว่างงานพัสดุจัดทำเอกสารเบิกจ่าย (ยังสามารถแนบเพิ่ม/แก้ไขบิลได้)
            </div>`
        };
    }

    return {
        stage: 1,
        badgeText: 'รอแนบบิล',
        badgeColor: '#e67e22',
        isSupplyHold: false,
        hintHtml: `<div style="margin-top:8px; padding:7px 10px; border-radius:6px; background:#fff3e0; border:1.5px solid #f39c12; color:#c0392b; font-size:0.83rem; font-weight:bold; text-align:center;">
          <i class="fas fa-camera"></i> ถึงคิวเจ้าของโครงการ! กรุณาแนบบิลหรือแจ้งผลดำเนินการที่ปุ่มสีส้มด้านล่าง เพื่อให้พัสดุดำเนินการเบิกจ่ายต่อ
        </div>`
    };
}

function generateClearanceStepper(status, reconStatus, supplyDocStatus, actualAmount) {
    if (!isDisbApprovedByDirector_(status, reconStatus)) return '';

    const info = getClearanceStageInfo_(reconStatus, supplyDocStatus);
    const step = info.stage; // 1=รอแนบบิล, 2=รอเบิกจ่าย, 3=รอกระทบยอด, 5=กระทบยอดสำเร็จครบ

    const stepsData = [
        { id: 1, label: 'รอแนบบิล', sub: 'เจ้าของโครงการ', icon: 'fas fa-camera' },
        { id: 2, label: 'รอเบิกจ่าย', sub: 'งานพัสดุ', icon: 'fas fa-file-invoice-dollar' },
        { id: 3, label: 'รอกระทบยอด', sub: 'งานบัญชี', icon: 'fas fa-calculator' },
        { id: 4, label: 'กระทบยอดสำเร็จ', sub: 'ปิดรายการ', icon: 'fas fa-check-double' }
    ];

    let progressWidth = 0;
    if (step >= 5) progressWidth = 75;
    else if (step === 3) progressWidth = 50;
    else if (step === 2) progressWidth = 25;
    else progressWidth = 0;

    let lineColor = step >= 5 ? '#27ae60' : (step === 1 ? '#e67e22' : '#2980b9');
    let actualTag = (Number(actualAmount) > 0)
        ? `<span style="background:#eafaf1; color:#1e8449; border:1px solid #a9dfbf; padding:1px 8px; border-radius:10px; font-size:0.75rem; font-weight:bold; margin-left:6px;">ยอดบิลจริง ${Number(actualAmount).toLocaleString('en-US', {minimumFractionDigits:2})} บ.</span>`
        : '';

    let html = `
      <div style="margin-top: 12px; padding-top: 10px; border-top: 1px dashed #cbd5e1;">
        <div style="text-align: center; font-size: 0.82rem; color: #34495e; font-weight: bold; margin-bottom: 4px;">
          <i class="fas fa-receipt" style="color:${info.badgeColor};"></i> ช่วงที่ 2 — ความคืบหน้าเบิกจ่ายและเคลียร์บิล:
          <span style="color:${info.badgeColor};">${info.badgeText}</span>${actualTag}
        </div>
        <div style="display:flex; justify-content:space-between; position:relative; margin: 12px 0 6px 0; max-width: 100%; overflow-x: auto; padding-bottom: 4px;">
          <div style="position:absolute; top:17px; left:12.5%; right:12.5%; height:4px; background:#ecf0f1; z-index:1; border-radius:2px;"></div>
          <div style="position:absolute; top:17px; left:12.5%; width:${progressWidth}%; height:4px; background:${lineColor}; z-index:1; transition: 0.5s ease; border-radius:2px;"></div>`;

    stepsData.forEach((s) => {
        let bgColor = '#fff', borderColor = '#d9e2ec', iconColor = '#bdc3c7', labelColor = '#95a5a6', subColor = '#b0bec5';
        let displayIcon = s.icon;
        let shadow = 'none';

        if (step >= 5) {
            bgColor = '#27ae60'; borderColor = '#27ae60'; iconColor = '#fff'; labelColor = '#27ae60'; subColor = '#27ae60';
            displayIcon = s.id === 4 ? 'fas fa-check-double' : 'fas fa-check';
        } else if (s.id < step) {
            bgColor = '#27ae60'; borderColor = '#27ae60'; iconColor = '#fff'; labelColor = '#27ae60'; subColor = '#7f8c8d';
            displayIcon = 'fas fa-check';
        } else if (s.id === step) {
            if (s.id === 1) {
                bgColor = '#fff3e0'; borderColor = '#e67e22'; iconColor = '#d35400'; labelColor = '#d35400'; subColor = '#c0392b';
                shadow = '0 0 0 4px rgba(230, 126, 34, 0.25)';
            } else if (s.id === 2) {
                bgColor = '#eaf2f8'; borderColor = '#2980b9'; iconColor = '#2980b9'; labelColor = '#2980b9'; subColor = '#5d6d7e';
                shadow = '0 0 0 4px rgba(41, 128, 185, 0.2)';
            } else {
                bgColor = '#f5eef8'; borderColor = '#8e44ad'; iconColor = '#8e44ad'; labelColor = '#8e44ad'; subColor = '#5d6d7e';
                shadow = '0 0 0 4px rgba(142, 68, 173, 0.2)';
            }
        }

        html += `
          <div style="position:relative; z-index:2; display:flex; flex-direction:column; align-items:center; flex:1; min-width:70px;">
            <div style="width:36px; height:36px; border-radius:50%; background:${bgColor}; border:3px solid ${borderColor}; display:flex; justify-content:center; align-items:center; color:${iconColor}; font-size:14px; box-shadow:${shadow}; transition:0.3s; background-clip:padding-box;">
              <i class="${displayIcon}"></i>
            </div>
            <div style="font-size:0.76rem; font-weight:bold; color:${labelColor}; margin-top:5px; text-align:center; font-family:'Kanit'; line-height:1.15;">${s.label}</div>
            <div style="font-size:0.66rem; color:${subColor}; text-align:center; font-family:'Kanit'; margin-top:1px;">${s.sub}</div>
          </div>`;
    });

    html += `</div>${info.hintHtml}</div>`;
    return html;
}


// ==========================================
// 🌟 แถบสรุปความคืบหน้าเคลียร์บิลระดับโครงการ (บนหัวการ์ดโครงการ)
// ==========================================
function buildProjectClearanceSummaryBar(projHistory, allocatedBudget) {
    if (!Array.isArray(projHistory) || projHistory.length === 0) return '';

    const activeReqs = projHistory.filter(h => {
        const st = String(h.status || '').trim();
        return st !== 'แบบร่าง' && !st.includes('ยกเลิก') && !st.includes('ไม่อนุมัติ');
    });
    if (activeReqs.length === 0) return '';

    let waitingApproval = 0;
    let waitingBill = 0;
    let waitingSupply = 0;
    let waitingRecon = 0;
    let reconciled = 0;
    let totalActualCleared = 0;

    activeReqs.forEach(h => {
        if (!isDisbApprovedByDirector_(h.status, h.reconStatus)) {
            waitingApproval++;
            return;
        }
        const info = getClearanceStageInfo_(h.reconStatus, h.supplyDocStatus);
        if (info.stage >= 5) {
            reconciled++;
            totalActualCleared += (Number(h.actualAmount) || Number(h.grandTotal) || Number(h.total) || 0);
        } else if (info.stage === 3) {
            waitingRecon++;
        } else if (info.stage === 2) {
            waitingSupply++;
        } else {
            waitingBill++;
        }
    });

    const totalActive = activeReqs.length;
    const pct = Math.round((reconciled / totalActive) * 100);
    const allCleared = (reconciled === totalActive);

    const pills = [];
    if (waitingApproval > 0) pills.push(`<span style="background:#eef2f7; color:#566573; padding:2px 8px; border-radius:10px; font-size:0.75rem; font-weight:600;">รออนุมัติ ผง.2: ${waitingApproval}</span>`);
    if (waitingBill > 0) pills.push(`<span style="background:#fff3e0; color:#d35400; border:1px solid #f5b041; padding:2px 8px; border-radius:10px; font-size:0.75rem; font-weight:bold;"><i class="fas fa-camera"></i> รอแนบบิล: ${waitingBill}</span>`);
    if (waitingSupply > 0) pills.push(`<span style="background:#eaf2f8; color:#2471a3; padding:2px 8px; border-radius:10px; font-size:0.75rem; font-weight:600;">รอเบิกจ่าย: ${waitingSupply}</span>`);
    if (waitingRecon > 0) pills.push(`<span style="background:#f5eef8; color:#6c3483; padding:2px 8px; border-radius:10px; font-size:0.75rem; font-weight:600;">รอกระทบยอด: ${waitingRecon}</span>`);

    const rightBadge = allCleared
        ? `<span style="background:#27ae60; color:#fff; padding:4px 11px; border-radius:14px; font-size:0.78rem; font-weight:bold; display:inline-flex; align-items:center; gap:5px;"><i class="fas fa-check-circle"></i> เคลียร์บิลครบทุกคำขอ — พร้อมทำรายงานผล</span>`
        : (waitingBill > 0
            ? `<span style="background:#e67e22; color:#fff; padding:4px 11px; border-radius:14px; font-size:0.78rem; font-weight:bold; display:inline-flex; align-items:center; gap:5px;"><i class="fas fa-bell"></i> มี ${waitingBill} คำขอที่รอคุณแนบบิล</span>`
            : `<span style="background:#3498db; color:#fff; padding:4px 11px; border-radius:14px; font-size:0.78rem; font-weight:bold;">กำลังดำเนินการเคลียร์บิล</span>`);

    const actualTxt = totalActualCleared > 0
        ? ` <span style="color:#566573; font-weight:normal;">(กระทบยอดจริงแล้ว ${totalActualCleared.toLocaleString()} / ${Number(allocatedBudget || 0).toLocaleString()} บ.)</span>`
        : '';

    return `
      <div style="background:${allCleared ? '#eafaf1' : (waitingBill > 0 ? '#fffaf2' : '#f8fafc')}; padding:11px 20px; border-bottom:1px solid #d9e2ec; font-size:0.86rem;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:6px;">
          <div style="font-weight:bold; color:#2c3e50;">
            <i class="fas fa-tasks" style="color:${allCleared ? '#27ae60' : '#e67e22'};"></i>
            ความคืบหน้าเคลียร์บิลโครงการ: <span style="color:${allCleared ? '#1e8449' : '#2980b9'};">กระทบยอดแล้ว ${reconciled}/${totalActive} คำขอ (${pct}%)</span>${actualTxt}
          </div>
          ${rightBadge}
        </div>
        <div style="width:100%; height:7px; background:#e2e8f0; border-radius:10px; overflow:hidden; margin-bottom:${pills.length ? '7px' : '0'};">
          <div style="width:${pct}%; height:100%; background:${allCleared ? '#27ae60' : '#3498db'}; border-radius:10px; transition:width 0.4s ease;"></div>
        </div>
        ${pills.length ? `<div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">${pills.join('')}</div>` : ''}
      </div>`;
}


   // ==========================================
   // 🌟 ฟังก์ชันย่อย: เช็คเอกสารค้างเกินกำหนด (SLA)
   // ==========================================
   function checkOverdue(dateString, currentStatus) {
       const finishedStatuses = ['อนุมัติ', 'เสร็จสิ้น', 'กระทบยอดแล้ว', 'ไม่อนุมัติ', 'ตีกลับ', 'ส่งกลับแก้ไข', 'แบบร่าง'];
       const isFinished = finishedStatuses.some(s => currentStatus.includes(s));
       if (isFinished) return { isOverdue: false, badgeHtml: '' };

       try {
           let submitDate;
           if (dateString.includes('T') || dateString.includes('-')) {
               submitDate = new Date(dateString);
           } else {
               let parts = dateString.split(' ');
               let dmy = parts[0].split('/');
               let time = parts[1] || '00:00:00';
               submitDate = new Date(`${dmy[2]}-${dmy[1]}-${dmy[0]}T${time}`); 
           }
           
           let diffDays = Math.floor((new Date() - submitDate) / (1000 * 60 * 60 * 24));
           if (diffDays >= 2) {
               return {
                   isOverdue: true,
                   badgeHtml: `<div style="background:#e74c3c; color:white; padding:4px 8px; border-radius:12px; font-size:0.75rem; font-weight:bold; display:inline-block; margin-top:6px; animation: pulse-alert 1.5s infinite; box-shadow: 0 2px 4px rgba(231,76,60,0.3);"><i class="fas fa-exclamation-triangle"></i> ค้างมา ${diffDays} วัน</div>`
               };
           }
       } catch (e) { console.error("Parse date error:", e); }
       
       return { isOverdue: false, badgeHtml: '' };
   }

// 🌟 1. ฟังก์ชันวาดตารางตะกร้างานเจ้าของโครงการ
function renderOwnerApprovals(approvals) {
    const section = document.getElementById('owner-approval-section');
    const tbody = document.getElementById('owner-approval-tbody');
    if (!section || !tbody) return;
    
    if (!approvals || approvals.length === 0) {
        section.style.display = 'none'; 
        return;
    }
    
    section.style.display = 'block'; 
    let html = '';
    approvals.forEach(a => {
        // 🌟 สร้างปุ่มดูเอกสารแนบ (ถ้าผู้ขอเบิกแนบมา)
        let attachHtml = a.docUrl ? `<div style="margin-top:8px;"><a href="${a.docUrl}" target="_blank" style="display:inline-block; background:#eaf2f8; color:#2980b9; padding:4px 8px; border-radius:4px; text-decoration:none; font-size:0.8rem; border:1px solid #d9e2ec;"><i class="fas fa-paperclip"></i> เปิดดูเอกสารแนบ</a></div>` : '';
        
        // 🌟 สร้างปุ่มเปิดดูใบ ผง.2 เต็มรูปแบบ
        let printBtnHtml = `<button onclick="printDisbursementDocument('${a.reqId}')" style="background:#f39c12; color:white; border:none; padding:6px 12px; border-radius:4px; cursor:pointer; font-family:'Kanit'; font-size:0.85rem; width:100%; margin-bottom: 5px; box-shadow:0 2px 4px rgba(0,0,0,0.1);"><i class="fas fa-file-pdf"></i> ดูใบ ผง.2 เพื่อตรวจสอบ</button>`;
        
        html += `
        <tr style="border-bottom: 1px dashed #ecf0f1; background:#fffdf5;">
            <td style="padding: 15px; width: 25%;">
                <div style="font-weight:bold; color:#2980b9;">${a.reqId}</div>
                <div style="font-size:0.8rem; color:#7f8c8d;">${a.timestamp}</div>
                <div style="font-size:0.85rem; color:#8e44ad; font-weight:bold; margin-top:5px;"><i class="fas fa-folder"></i> ${a.projectName}</div>
            </td>
            <td style="padding: 15px; width: 40%;">
                <div style="font-weight:bold; color:#2c3e50;"><i class="fas fa-user-circle"></i> ผู้ขอเบิก: <span style="color:#d35400;">${a.requester}</span></div>
                <div style="font-size:0.85rem; color:#555; margin-top:5px;"><i class="fas fa-info-circle"></i> <b>รายการ:</b> ${a.detail}</div>
                ${(() => {
                    const cs = [
                        a.comm1 && String(a.comm1).trim() !== '-' ? `ประธาน: <b>${a.comm1}</b>` : '',
                        a.comm2 && String(a.comm2).trim() !== '-' ? `กรรมการ 1: ${a.comm2}` : '',
                        a.comm3 && String(a.comm3).trim() !== '-' ? `กรรมการ 2: ${a.comm3}` : ''
                    ].filter(Boolean);
                    return cs.length > 0
                        ? `<div style="font-size:0.82rem; color:#1f618d; background:#f4f9fd; border-left:3px solid #2980b9; padding:5px 8px; border-radius:4px; margin-top:6px;"><i class="fas fa-users"></i> <b>กรรมการตรวจรับ:</b> ${cs.join(' | ')}</div>`
                        : '';
                })()}
                ${attachHtml}
            </td>
            <td style="padding: 15px; text-align: right; width: 15%;">
                <span style="font-weight:bold; color:#c0392b; font-size:1.15rem;">${a.total.toLocaleString()}</span> บ.
            </td>
            <td style="padding: 15px; text-align: center; width: 20%;">
                <div style="display:flex; flex-direction:column; width:100%;">
                    ${printBtnHtml}
                    <div style="display:flex; gap:5px; justify-content:center; width:100%;">
                        <button onclick="actionProjectOwnerApproval('${a.reqId}', 'approve')" style="flex:1; background:#27ae60; color:white; border:none; padding:6px 5px; border-radius:4px; cursor:pointer; font-family:'Kanit'; font-size:0.85rem; box-shadow:0 2px 4px rgba(39,174,96,0.3);"><i class="fas fa-check-circle"></i> อนุมัติ</button>
                        <button onclick="actionProjectOwnerApproval('${a.reqId}', 'return')" style="flex:1; background:#fff; color:#e74c3c; border:1px solid #e74c3c; padding:6px 5px; border-radius:4px; cursor:pointer; font-family:'Kanit'; font-size:0.85rem; transition:0.2s;"><i class="fas fa-undo"></i> ตีกลับ</button>
                    </div>
                </div>
            </td>
        </tr>
        `;
    });
    tbody.innerHTML = html;
}


// 🌟 2. ฟังก์ชันจับจังหวะกดปุ่มอนุมัติ/ตีกลับ
function actionProjectOwnerApproval(reqId, action) {
    let title = action === 'approve' ? '<span style="color:#27ae60;"><i class="fas fa-check-circle"></i> ยืนยันอนุมัติเบิกจ่าย?</span>' : '<span style="color:#e74c3c;"><i class="fas fa-undo"></i> ตีกลับให้แก้ไข?</span>';
    let confirmText = action === 'approve' ? 'อนุมัติรายการนี้' : 'ยืนยันการตีกลับ';
    let btnColor = action === 'approve' ? '#27ae60' : '#e74c3c';
    
    Swal.fire({
        title: title,
        html: `
            <div style="text-align:left; font-size:0.95rem; margin-bottom:10px; color:#2c3e50;">รหัสคำขอ: <b>${reqId}</b></div>
            <textarea id="owner-comment" class="swal2-textarea" style="font-family:'Kanit'; font-size:0.95rem; margin:0; width:100%; box-sizing:border-box;" placeholder="พิมพ์ข้อความ/เหตุผลเพิ่มเติม ${action==='return' ? '(บังคับ)' : '(ถ้ามี)'}..."></textarea>
        `,
        showCancelButton: true,
        confirmButtonColor: btnColor,
        cancelButtonColor: '#bdc3c7',
        confirmButtonText: confirmText,
        cancelButtonText: 'ยกเลิก',
        customClass: { container: 'kanit-font' },
        preConfirm: () => {
            const comment = document.getElementById('owner-comment').value.trim();
            if (action === 'return' && !comment) {
                Swal.showValidationMessage('กรุณาระบุเหตุผลที่ตีกลับให้ชัดเจนด้วยครับ');
                return false;
            }
            return comment;
        }
    }).then(result => {
        if(result.isConfirmed) {
            Swal.fire({ title: 'กำลังบันทึก...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
            google.script.run
                .withSuccessHandler(res => {
                    Swal.fire('สำเร็จ', res.message, 'success').then(() => {
                        loadDisbursementDashboardData(); // รีเฟรชหน้าเว็บใหม่
                    });
                })
                .withFailureHandler(err => Swal.fire('ผิดพลาด', err.message, 'error'))
                .processDisbursementReview({ reqId: reqId, action: action, comment: result.value });
        }
    });
}
