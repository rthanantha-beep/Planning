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


  // ==========================================
  // 🌟 ฟังก์ชัน Export ข้อมูลพัสดุเป็นไฟล์ Excel
  // ==========================================
  function exportExcelSupply(reqId) {
    // ค้นหาข้อมูลคำขอจากตัวแปร Global
    const item = globalSupplyDocsData.find(d => d.reqId === reqId);
    if (!item) {
        showAppSwal("ไม่พบข้อมูลสำหรับ Export");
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
