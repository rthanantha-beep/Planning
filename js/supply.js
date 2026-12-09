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
// 🌟 ระบบเตรียมข้อมูลพัสดุสำหรับก๊อปวาง e-GP (B1–B7) + ดาวน์โหลด Excel (.xls)
// ==========================================
window._supplyEgpExcelState = { item: null, copiedSet: new Set() };

function escSupplyHtml_(str) {
  return String(str === undefined || str === null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function copySupplyText_(text) {
  if (navigator.clipboard && window.isSecureContext) {
    return navigator.clipboard.writeText(text);
  }
  return new Promise((resolve, reject) => {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      resolve();
    } catch (err) {
      reject(err);
    }
  });
}

function getSupplyEgpItems_(item, selectedGroup) {
  const rawItems = Array.isArray(item.items) ? item.items : [];
  const fallbackRaw = (item.fundingSource && !String(item.fundingSource).includes(','))
    ? String(item.fundingSource).split('=')[0].trim()
    : '';
  let vatAmount = 0;
  const activeItems = [];
  const inactiveItems = [];

  rawItems.forEach(it => {
    const nm = String(it.name || '').trim();
    if (!nm) return;
    if (nm === '#SYS_VAT#') {
      vatAmount += Number(it.price) || 0;
      return;
    }
    if (nm === '#SYS_SHIPPING#') return;

    const rawSrc = String(it.fundingSource || '').trim() || fallbackRaw || '-';
    const srcGroup = (typeof getSupplyAccountGroup === 'function')
      ? getSupplyAccountGroup(rawSrc)
      : (rawSrc.replace(/^อำนวยการ-/, '').trim() || 'ไม่ระบุแหล่งงบ');

    const obj = {
      name: nm,
      qty: Number(it.qty) || 1,
      unit: String(it.unit || 'รายการ').trim(),
      price: Number(it.price) || 0,
      status: String(it.status || 'ปกติ').trim(),
      note: String(it.note || '').trim(),
      fundingSource: rawSrc,
      sourceGroup: srcGroup
    };

    if (obj.status === 'ยกเลิก' || obj.status === 'แจงย่อยแล้ว') {
      inactiveItems.push(obj);
      return;
    }
    if (selectedGroup && selectedGroup !== '__ALL__' && srcGroup !== selectedGroup) {
      return;
    }
    activeItems.push(obj);
  });

  return { activeItems, inactiveItems, vatAmount };
}

function ensureSupplyEgpExcelModal_() {
  if (document.getElementById('supplyEgpExcelModal')) return;

  const modal = document.createElement('div');
  modal.id = 'supplyEgpExcelModal';
  modal.style.cssText = "display:none; position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.58); z-index:9999; justify-content:center; align-items:center; padding:14px; box-sizing:border-box; font-family:'Kanit', sans-serif;";
  modal.innerHTML = `
    <div style="background:#fff; width:100%; max-width:920px; max-height:94vh; border-radius:12px; overflow:hidden; display:flex; flex-direction:column; box-shadow:0 14px 38px rgba(0,0,0,0.28);">
      <!-- Header -->
      <div style="background:linear-gradient(135deg, #1e8449, #148f77); color:#fff; padding:14px 20px; display:flex; justify-content:space-between; align-items:center; gap:10px;">
        <div>
          <div style="font-size:1.12rem; font-weight:600; display:flex; align-items:center; gap:8px;">
            <i class="fas fa-file-excel"></i> เตรียมข้อมูลพัสดุ — ก๊อปวาง e-GP (B1–B7) &amp; ดาวน์โหลด Excel
          </div>
          <div id="segp-modal-subtitle" style="font-size:0.82rem; opacity:0.92; margin-top:2px;">-</div>
        </div>
        <button type="button" onclick="closeSupplyEgpExcelModal()" style="background:rgba(255,255,255,0.2); color:#fff; border:none; width:34px; height:34px; border-radius:50%; cursor:pointer; font-size:1.1rem; flex-shrink:0;">
          <i class="fas fa-times"></i>
        </button>
      </div>

      <!-- Control Bar -->
      <div style="background:#f4fcfb; border-bottom:1px solid #a3e4d7; padding:12px 20px; display:grid; grid-template-columns:repeat(auto-fit, minmax(165px, 1fr)); gap:10px; align-items:end;">
        <div>
          <label style="display:block; font-size:0.78rem; font-weight:600; color:#0e6251; margin-bottom:3px;">ประเภทเอกสาร</label>
          <select id="segp-action-type" onchange="refreshSupplyEgpFields()" style="width:100%; padding:7px 9px; border:1px solid #76d7c4; border-radius:7px; font-family:'Kanit'; font-size:0.86rem; background:#fff; color:#1c2833;">
            <option value="จัดซื้อ">จัดซื้อ</option>
            <option value="จัดจ้าง">จัดจ้าง</option>
          </select>
        </div>
        <div>
          <label style="display:block; font-size:0.78rem; font-weight:600; color:#0e6251; margin-bottom:3px;">กรองแหล่งงบประมาณ</label>
          <select id="segp-source-filter" onchange="refreshSupplyEgpFields()" style="width:100%; padding:7px 9px; border:1px solid #76d7c4; border-radius:7px; font-family:'Kanit'; font-size:0.86rem; background:#fff; color:#1c2833;">
            <option value="__ALL__">ทุกแหล่งงบรวมกัน</option>
          </select>
        </div>
        <div>
          <label style="display:block; font-size:0.78rem; font-weight:600; color:#0e6251; margin-bottom:3px;">ฐานวงเงิน (B6)</label>
          <select id="segp-amount-basis" onchange="refreshSupplyEgpFields()" style="width:100%; padding:7px 9px; border:1px solid #76d7c4; border-radius:7px; font-family:'Kanit'; font-size:0.86rem; background:#fff; color:#1c2833;">
            <option value="billed">ยอดบิลจริงรวม</option>
            <option value="requested">ยอดขอเบิก (ผง.2)</option>
            <option value="custom">ระบุวงเงินเอง</option>
          </select>
        </div>
        <div id="segp-custom-amt-wrap" style="display:none;">
          <label style="display:block; font-size:0.78rem; font-weight:600; color:#c0392b; margin-bottom:3px;">ระบุวงเงินเอง (บาท)</label>
          <input type="number" id="segp-custom-amount" step="0.01" min="0" oninput="refreshSupplyEgpFields()" placeholder="0.00" style="width:100%; padding:7px 9px; border:1.5px solid #e67e22; border-radius:7px; font-family:'Kanit'; font-size:0.88rem; font-weight:bold; text-align:right; box-sizing:border-box;">
        </div>
        <div>
          <label style="display:block; font-size:0.78rem; font-weight:600; color:#0e6251; margin-bottom:3px;">กำหนดส่งมอบ (วันทำการ)</label>
          <input type="number" id="segp-delivery-days" min="1" value="5" oninput="refreshSupplyEgpFields()" style="width:100%; padding:7px 9px; border:1px solid #76d7c4; border-radius:7px; font-family:'Kanit'; font-size:0.86rem; text-align:center; box-sizing:border-box;">
        </div>
        <div>
          <label style="display:block; font-size:0.78rem; font-weight:600; color:#0e6251; margin-bottom:3px;">รูปแบบรายการ (B5)</label>
          <select id="segp-b5-mode" onchange="refreshSupplyEgpFields()" style="width:100%; padding:7px 9px; border:1px solid #76d7c4; border-radius:7px; font-family:'Kanit'; font-size:0.86rem; background:#fff; color:#1c2833;">
            <option value="detailed">แจกแจงครบทุกรายการ</option>
            <option value="summary">แบบย่อ (ตามรายละเอียดแนบ)</option>
          </select>
        </div>
      </div>

      <!-- Body -->
      <div style="padding:16px 20px; overflow-y:auto; flex:1; background:#f8f9fa;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:12px; font-size:0.82rem; color:#566573;">
          <span><i class="fas fa-lightbulb" style="color:#f39c12;"></i> แก้ไขข้อความในกล่องได้ก่อนคัดลอกหรือโหลด Excel • ช่องที่คัดลอกแล้วจะเปลี่ยนเป็นสีเขียวกันหลง</span>
          <span id="segp-copied-progress" style="background:#eafaf1; color:#1e8449; border:1px solid #a9dfbf; padding:2px 10px; border-radius:14px; font-weight:600;">คัดลอกแล้ว 0/7 ช่อง</span>
        </div>

        <div id="segp-fields-container" style="display:flex; flex-direction:column; gap:10px;"></div>

        <!-- คณะกรรมการตรวจรับพัสดุ -->
        <div style="margin-top:14px; background:#fff; border:1px solid #d5dbdb; border-left:4px solid #8e44ad; border-radius:10px; padding:12px 14px;">
          <div style="font-size:0.9rem; font-weight:600; color:#6c3483; margin-bottom:8px;">
            <i class="fas fa-users"></i> คณะกรรมการตรวจรับพัสดุ (แตะชื่อเพื่อคัดลอกวางในหน้าเพิ่มกรรมการ e-GP)
          </div>
          <div id="segp-committee-container" style="display:flex; flex-wrap:wrap; gap:8px;"></div>
        </div>

        <!-- ตารางพรีวิวรายการพัสดุสำหรับ Excel -->
        <details style="margin-top:12px; background:#fff; border:1px solid #d5dbdb; border-radius:10px; padding:10px 14px;">
          <summary style="cursor:pointer; font-size:0.9rem; font-weight:600; color:#1e8449; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px;">
            <span><i class="fas fa-table"></i> ดูตารางรายการพัสดุที่จะส่งออก Excel (<span id="segp-item-count">0</span> รายการ)</span>
            <button type="button" onclick="event.preventDefault(); event.stopPropagation(); copySupplyItemsTableTsv();" style="background:#eafaf1; color:#1e8449; border:1px solid #82e0aa; padding:4px 11px; border-radius:6px; cursor:pointer; font-family:'Kanit'; font-size:0.78rem; font-weight:600;">
              <i class="fas fa-copy"></i> คัดลอกตาราง (วางใน Excel/Word)
            </button>
          </summary>
          <div id="segp-items-preview" style="margin-top:10px; overflow-x:auto;"></div>
        </details>
      </div>

      <!-- Footer -->
      <div style="padding:12px 20px; background:#f4f6f7; border-top:1px solid #d5dbdb; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button type="button" onclick="downloadSupplyExcelWithEgp()" style="background:#1e8449; color:#fff; border:none; padding:9px 16px; border-radius:8px; cursor:pointer; font-family:'Kanit'; font-size:0.88rem; font-weight:600; box-shadow:0 2px 6px rgba(30,132,73,0.28);">
            <i class="fas fa-file-excel"></i> ดาวน์โหลดไฟล์ Excel (.xls)
          </button>
          <button type="button" onclick="copyAllSupplyEgpFields()" style="background:#148f77; color:#fff; border:none; padding:9px 15px; border-radius:8px; cursor:pointer; font-family:'Kanit'; font-size:0.86rem; font-weight:600;">
            <i class="fas fa-copy"></i> คัดลอกรวม B1–B7
          </button>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button type="button" onclick="resetSupplyEgpMarks()" style="background:#fff; color:#566573; border:1px solid #bdc3c7; padding:8px 13px; border-radius:8px; cursor:pointer; font-family:'Kanit'; font-size:0.84rem;">
            <i class="fas fa-eraser"></i> ล้างสีคัดลอก
          </button>
          <button type="button" onclick="closeSupplyEgpExcelModal()" style="background:#7f8c8d; color:#fff; border:none; padding:8px 18px; border-radius:8px; cursor:pointer; font-family:'Kanit'; font-weight:500;">
            ปิดหน้าต่าง
          </button>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
}

function updateSupplyEgpProgress_() {
  const el = document.getElementById('segp-copied-progress');
  if (!el) return;
  const cnt = ['B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'B7'].filter(k => window._supplyEgpExcelState.copiedSet.has(k)).length;
  el.textContent = `คัดลอกแล้ว ${cnt}/7 ช่อง`;
  el.style.background = cnt === 7 ? '#27ae60' : '#eafaf1';
  el.style.color = cnt === 7 ? '#fff' : '#1e8449';
}

function exportExcelSupply(reqId) {
  const list = (typeof globalSupplyDocsData !== 'undefined' && Array.isArray(globalSupplyDocsData))
    ? globalSupplyDocsData
    : (Array.isArray(window.globalSupplyDocsData) ? window.globalSupplyDocsData : []);
  const item = list.find(d => d.reqId === reqId);
  if (!item) {
    if (typeof showAppSwal === 'function') showAppSwal("ไม่พบข้อมูลสำหรับเตรียมเอกสาร");
    else Swal.fire("ไม่พบข้อมูล", "ไม่พบข้อมูลสำหรับเตรียมเอกสาร", "warning");
    return;
  }

  ensureSupplyEgpExcelModal_();
  window._supplyEgpExcelState = { item: item, copiedSet: new Set() };

  const subEl = document.getElementById('segp-modal-subtitle');
  if (subEl) {
    subEl.textContent = `${item.reqId} • [${item.projectId}] ${item.projectName} • ผู้เบิก: ${item.requesterName}`;
  }

  const actSel = document.getElementById('segp-action-type');
  if (actSel) {
    const actRaw = String(item.actionType || '').trim();
    actSel.value = (actRaw.includes('จ้าง') && !actRaw.includes('ซื้อ')) ? 'จัดจ้าง' : 'จัดซื้อ';
  }

  const srcSel = document.getElementById('segp-source-filter');
  if (srcSel) {
    const groupSet = new Set();
    const { activeItems } = getSupplyEgpItems_(item, '__ALL__');
    activeItems.forEach(it => { if (it.sourceGroup) groupSet.add(it.sourceGroup); });
    if (groupSet.size === 0 && item.fundingSource && item.fundingSource !== '-') {
      String(item.fundingSource).split(',').forEach(part => {
        const raw = part.split('=')[0].trim();
        const g = (typeof getSupplyAccountGroup === 'function') ? getSupplyAccountGroup(raw) : raw;
        if (g) groupSet.add(g);
      });
    }
    const groups = Array.from(groupSet);
    let opts = `<option value="__ALL__">ทุกแหล่งงบรวมกัน (${groups.length > 0 ? groups.join(' + ') : 'ไม่ระบุ'})</option>`;
    groups.forEach(g => {
      opts += `<option value="${escSupplyHtml_(g)}">เฉพาะ: ${escSupplyHtml_(g)}</option>`;
    });
    srcSel.innerHTML = opts;
    srcSel.value = '__ALL__';
  }

  const basisSel = document.getElementById('segp-amount-basis');
  const customWrap = document.getElementById('segp-custom-amt-wrap');
  const customInp = document.getElementById('segp-custom-amount');
  const billedAmt = Number(item.totalBilledAmount) || 0;
  const reqAmt = Number(item.grandTotal) || 0;
  if (basisSel) {
    basisSel.options[0].textContent = `ยอดบิลจริงรวม (${billedAmt.toLocaleString('en-US', { minimumFractionDigits: 2 })} บ.)`;
    basisSel.options[1].textContent = `ยอดขอเบิก ผง.2 (${reqAmt.toLocaleString('en-US', { minimumFractionDigits: 2 })} บ.)`;
    basisSel.value = billedAmt > 0 ? 'billed' : 'requested';
  }
  if (customWrap) customWrap.style.display = 'none';
  if (customInp) customInp.value = billedAmt > 0 ? billedAmt : reqAmt;

  const daysInp = document.getElementById('segp-delivery-days');
  if (daysInp) daysInp.value = '5';
  const b5Sel = document.getElementById('segp-b5-mode');
  if (b5Sel) b5Sel.value = 'detailed';

  refreshSupplyEgpFields();

  const modal = document.getElementById('supplyEgpExcelModal');
  if (modal) modal.style.display = 'flex';
}

function closeSupplyEgpExcelModal() {
  const modal = document.getElementById('supplyEgpExcelModal');
  if (modal) modal.style.display = 'none';
}

function resetSupplyEgpMarks() {
  window._supplyEgpExcelState.copiedSet = new Set();
  refreshSupplyEgpFields();
}

function refreshSupplyEgpFields() {
  const st = window._supplyEgpExcelState;
  if (!st || !st.item) return;
  const item = st.item;

  const actionType = document.getElementById('segp-action-type')?.value || 'จัดซื้อ';
  const isHire = (actionType === 'จัดจ้าง');
  const verbShort = isHire ? 'จ้าง' : 'ซื้อ';
  const selectedGroup = document.getElementById('segp-source-filter')?.value || '__ALL__';
  const amountBasis = document.getElementById('segp-amount-basis')?.value || 'billed';
  const customWrap = document.getElementById('segp-custom-amt-wrap');
  if (customWrap) customWrap.style.display = (amountBasis === 'custom') ? 'block' : 'none';

  const deliveryDays = Math.max(1, parseInt(document.getElementById('segp-delivery-days')?.value, 10) || 5);
  const b5Mode = document.getElementById('segp-b5-mode')?.value || 'detailed';

  const { activeItems, inactiveItems, vatAmount } = getSupplyEgpItems_(item, selectedGroup);
  const itemsSubtotal = Number(activeItems.reduce((acc, it) => acc + (it.qty * it.price), 0).toFixed(2));
  const effectiveVat = (selectedGroup === '__ALL__') ? vatAmount : 0;
  const filteredTotal = Number((itemsSubtotal + effectiveVat).toFixed(2));

  let finalAmount = 0;
  if (amountBasis === 'custom') {
    finalAmount = Number(document.getElementById('segp-custom-amount')?.value) || 0;
  } else if (selectedGroup !== '__ALL__') {
    finalAmount = filteredTotal;
  } else if (amountBasis === 'billed' && (Number(item.totalBilledAmount) || 0) > 0) {
    finalAmount = Number(item.totalBilledAmount);
  } else {
    finalAmount = Number(item.grandTotal) || filteredTotal;
  }

  const fmtAmt = finalAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const bahtText = (typeof ThaiBahtText === 'function')
    ? ThaiBahtText(finalAmount)
    : `${fmtAmt} บาท`;

  let sourceLabel = '';
  if (selectedGroup !== '__ALL__') {
    sourceLabel = selectedGroup;
  } else {
    const uniqGroups = Array.from(new Set(activeItems.map(it => it.sourceGroup).filter(Boolean)));
    if (uniqGroups.length > 0) {
      sourceLabel = uniqGroups.join(', ');
    } else if (item.fundingSource && item.fundingSource !== '-') {
      sourceLabel = String(item.fundingSource).split(',').map(p => {
        const raw = p.split('=')[0].trim();
        return (typeof getSupplyAccountGroup === 'function') ? getSupplyAccountGroup(raw) : raw;
      }).join(', ');
    } else {
      sourceLabel = 'งบประมาณสถานศึกษา';
    }
  }

  const fyPrefix = String(item.projectId || '').substring(0, 2);
  const fyThai = /^\d{2}$/.test(fyPrefix) ? ('25' + fyPrefix) : '2570';
  const sectionName = (item.projectSection && item.projectSection !== '-') ? item.projectSection : 'งานพัสดุ';
  const categoryName = (item.itemCategory && item.itemCategory !== '-') ? item.itemCategory : (isHire ? 'จ้างเหมาบริการ' : 'วัสดุ');
  const objClean = String(item.objective || '').replace(/^เพื่อ\s*/, '').trim();
  const projClean = String(item.projectName || '').replace(/^โครงการ\s*/, '').trim();

  const b1Text = 'โรงเรียนโสภณศิริราษฎร์ สำนักงานเขตพื้นที่การศึกษามัธยมศึกษาราชบุรี';
  const b2Text = `รายงานขอ${verbShort}${categoryName}${objClean ? ' เพื่อ' + objClean : ''} ตามโครงการ${projClean} โดยวิธีเฉพาะเจาะจง`;
  const b3Text = 'ผู้อำนวยการโรงเรียนโสภณศิริราษฎร์';
  const b4Text = `ด้วย ${sectionName} โรงเรียนโสภณศิริราษฎร์ มีความประสงค์จะดำเนินการ${actionType}${categoryName}${objClean ? ' เพื่อ' + objClean : ''} ตามโครงการ${projClean} ประจำปีงบประมาณ พ.ศ. ${fyThai} เพื่อให้การดำเนินงานเป็นไปอย่างมีประสิทธิภาพและบรรลุวัตถุประสงค์ตามแผนปฏิบัติการประจำปี`;

  let b5Text = '';
  if (b5Mode === 'summary' || activeItems.length === 0) {
    b5Text = `${actionType}${categoryName}${objClean ? ' เพื่อ' + objClean : ''} จำนวน ${activeItems.length || 1} รายการ รายละเอียดตามเอกสารแนบท้ายรายงานขอ${verbShort}ฉบับนี้`;
  } else {
    const lines = activeItems.map((it, idx) => {
      const lineSum = Number((it.qty * it.price).toFixed(2));
      return `${idx + 1}. ${it.name} จำนวน ${it.qty} ${it.unit} ราคาหน่วยละ ${it.price.toLocaleString('en-US', { minimumFractionDigits: 2 })} บาท เป็นเงิน ${lineSum.toLocaleString('en-US', { minimumFractionDigits: 2 })} บาท`;
    });
    if (effectiveVat > 0) {
      lines.push(`ภาษีมูลค่าเพิ่ม (VAT) เป็นเงิน ${effectiveVat.toLocaleString('en-US', { minimumFractionDigits: 2 })} บาท`);
    }
    lines.push(`รวมเป็นเงินทั้งสิ้น ${fmtAmt} บาท (${bahtText})`);
    b5Text = lines.join('\n');
  }

  const b6Text = `${fmtAmt} บาท (${bahtText}) โดยเบิกจ่ายจาก${sourceLabel}`;
  const b7Text = `ภายใน ${deliveryDays} วันทำการ นับถัดจากวันลงนามใน${isHire ? 'ใบสั่งจ้าง/ข้อตกลงจ้าง' : 'ใบสั่งซื้อ/ข้อตกลงซื้อ'}`;

  const fields = [
    { key: 'B1', label: 'ส่วนราชการ / หน่วยงาน', rows: 1, maxLen: 200, val: b1Text },
    { key: 'B2', label: 'เรื่อง (ชื่อเรื่องรายงานขอซื้อ/ขอจ้าง)', rows: 2, maxLen: 400, val: b2Text },
    { key: 'B3', label: 'เรียน', rows: 1, maxLen: 150, val: b3Text },
    { key: 'B4', label: 'เหตุผลความจำเป็นที่ต้องซื้อหรือจ้าง', rows: 3, maxLen: 1000, val: b4Text },
    { key: 'B5', label: `รายละเอียดของพัสดุที่จะ${verbShort} (${activeItems.length} รายการ)`, rows: Math.min(7, Math.max(3, activeItems.length + 1)), maxLen: 4000, val: b5Text },
    { key: 'B6', label: 'วงเงินที่จะซื้อหรือจ้าง (ตัวเลข + ตัวอักษร + แหล่งงบ)', rows: 2, maxLen: 400, val: b6Text, extraNum: fmtAmt, extraNumPlain: finalAmount.toFixed(2) },
    { key: 'B7', label: 'กำหนดเวลาที่ต้องการใช้พัสดุ / ให้งานแล้วเสร็จ', rows: 2, maxLen: 300, val: b7Text }
  ];

  const container = document.getElementById('segp-fields-container');
  if (container) {
    container.innerHTML = fields.map(f => {
      const isCopied = st.copiedSet.has(f.key);
      const curLen = f.val.length;
      const isOver = curLen > f.maxLen;
      const extraBtns = f.key === 'B6'
        ? `<button type="button" onclick="copySupplyEgpRawNumber('${escSupplyHtml_(f.extraNumPlain)}', this)" style="background:#ebf5fb; color:#1f618d; border:1px solid #aed6f1; padding:4px 10px; border-radius:6px; cursor:pointer; font-family:'Kanit'; font-size:0.78rem; font-weight:600;">
             <i class="fas fa-hashtag"></i> คัดลอกเฉพาะตัวเลข (${escSupplyHtml_(f.extraNum)})
           </button>`
        : '';

      return `
        <div id="segp-card-${f.key}" style="background:${isCopied ? '#f4fcf7' : '#fff'}; border:1.5px solid ${isCopied ? '#82e0aa' : '#dce1e7'}; border-radius:10px; padding:10px 13px;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:6px;">
            <div style="display:flex; align-items:center; gap:7px; flex-wrap:wrap;">
              <span style="background:${isCopied ? '#27ae60' : '#0e6251'}; color:#fff; padding:2px 9px; border-radius:6px; font-size:0.8rem; font-weight:700;">${f.key}</span>
              <strong style="font-size:0.9rem; color:#1c2833;">${f.label}</strong>
              <span id="segp-len-${f.key}" style="font-size:0.74rem; color:${isOver ? '#c0392b' : '#7f8c8d'}; font-weight:${isOver ? '700' : '400'};">(${curLen}/${f.maxLen} ตัวอักษร${isOver ? ' ⚠ ยาวเกินเกณฑ์' : ''})</span>
            </div>
            <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
              ${extraBtns}
              <button type="button" id="segp-btn-${f.key}" onclick="copySupplyEgpField('${f.key}')" style="background:${isCopied ? '#27ae60' : '#148f77'}; color:#fff; border:none; padding:5px 12px; border-radius:6px; cursor:pointer; font-family:'Kanit'; font-size:0.8rem; font-weight:600; display:inline-flex; align-items:center; gap:5px;">
                <i class="fas ${isCopied ? 'fa-check' : 'fa-copy'}"></i> ${isCopied ? 'คัดลอกแล้ว' : 'คัดลอก ' + f.key}
              </button>
            </div>
          </div>
          <textarea id="segp-txt-${f.key}" rows="${f.rows}" oninput="updateSupplyEgpCharCount('${f.key}', ${f.maxLen})" style="width:100%; padding:8px 10px; border:1px solid #d5dbdb; border-radius:7px; font-family:'Kanit'; font-size:0.88rem; color:#2c3e50; line-height:1.45; box-sizing:border-box; resize:vertical; background:#fff;">${escSupplyHtml_(f.val)}</textarea>
        </div>`;
    }).join('');
  }

  // คณะกรรมการตรวจรับพัสดุ
  const commWrap = document.getElementById('segp-committee-container');
  if (commWrap) {
    const comms = [
      { role: 'ประธานกรรมการ', name: String(item.comm1 || '').trim() },
      { role: 'กรรมการคนที่ 1', name: String(item.comm2 || '').trim() },
      { role: 'กรรมการคนที่ 2', name: String(item.comm3 || '').trim() }
    ].filter(c => c.name && c.name !== '-');

    commWrap.innerHTML = comms.length === 0
      ? `<span style="font-size:0.84rem; color:#95a5a6;">ไม่ได้ระบุรายชื่อกรรมการในคำขอนี้</span>`
      : comms.map(c => `
          <button type="button" onclick="copySupplyEgpCommittee('${escSupplyHtml_(c.name)}', this)" style="background:#f5eef8; color:#4a235a; border:1px solid #d2b4de; padding:6px 12px; border-radius:8px; cursor:pointer; font-family:'Kanit'; font-size:0.84rem; display:inline-flex; align-items:center; gap:6px;">
            <i class="fas fa-user-check" style="color:#8e44ad;"></i>
            <span><b>${c.role}:</b> ${escSupplyHtml_(c.name)}</span>
            <i class="fas fa-copy" style="color:#8e44ad; font-size:0.78rem;"></i>
          </button>`).join('');
  }

  // พรีวิวตารางรายการสำหรับ Excel
  const cntEl = document.getElementById('segp-item-count');
  if (cntEl) cntEl.textContent = activeItems.length;
  const previewEl = document.getElementById('segp-items-preview');
  if (previewEl) {
    if (activeItems.length === 0) {
      previewEl.innerHTML = `<div style="font-size:0.84rem; color:#95a5a6; text-align:center; padding:12px;">ไม่มีรายการพัสดุในแหล่งงบที่เลือก</div>`;
    } else {
      previewEl.innerHTML = `
        <table style="width:100%; border-collapse:collapse; font-size:0.82rem;">
          <thead>
            <tr style="background:#eafaf1; color:#1e8449;">
              <th style="border:1px solid #a9dfbf; padding:6px; width:45px;">ที่</th>
              <th style="border:1px solid #a9dfbf; padding:6px; text-align:left;">รายการพัสดุ</th>
              <th style="border:1px solid #a9dfbf; padding:6px; width:95px;">จำนวน/หน่วย</th>
              <th style="border:1px solid #a9dfbf; padding:6px; text-align:right; width:95px;">ราคา/หน่วย</th>
              <th style="border:1px solid #a9dfbf; padding:6px; text-align:right; width:105px;">รวม (บาท)</th>
              <th style="border:1px solid #a9dfbf; padding:6px; width:130px;">แหล่งงบ</th>
            </tr>
          </thead>
          <tbody>
            ${activeItems.map((it, idx) => `
              <tr style="background:${it.status === 'เพิ่มเติม' ? '#fef9e7' : '#fff'};">
                <td style="border:1px solid #dce1e7; padding:5px; text-align:center;">${idx + 1}</td>
                <td style="border:1px solid #dce1e7; padding:5px;">${escSupplyHtml_(it.name)}</td>
                <td style="border:1px solid #dce1e7; padding:5px; text-align:center;">${it.qty} ${escSupplyHtml_(it.unit)}</td>
                <td style="border:1px solid #dce1e7; padding:5px; text-align:right;">${it.price.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                <td style="border:1px solid #dce1e7; padding:5px; text-align:right; font-weight:600;">${(it.qty * it.price).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                <td style="border:1px solid #dce1e7; padding:5px; text-align:center; font-size:0.76rem;">${escSupplyHtml_(it.sourceGroup)}</td>
              </tr>`).join('')}
            ${effectiveVat > 0 ? `
              <tr>
                <td colspan="4" style="border:1px solid #dce1e7; padding:5px; text-align:right; font-weight:600;">ภาษีมูลค่าเพิ่ม (VAT)</td>
                <td style="border:1px solid #dce1e7; padding:5px; text-align:right; font-weight:600;">${effectiveVat.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                <td style="border:1px solid #dce1e7; padding:5px;"></td>
              </tr>` : ''}
            <tr style="background:#f8f9fa; font-weight:700;">
              <td colspan="4" style="border:1px solid #dce1e7; padding:6px; text-align:right;">รวมตามรายการที่แสดง</td>
              <td style="border:1px solid #dce1e7; padding:6px; text-align:right; color:#c0392b;">${filteredTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
              <td style="border:1px solid #dce1e7; padding:6px;"></td>
            </tr>
          </tbody>
        </table>
        ${inactiveItems.length > 0 ? `<div style="font-size:0.75rem; color:#7f8c8d; margin-top:6px;">* มีรายการเดิมที่ยกเลิก/แจงย่อยแล้ว ${inactiveItems.length} รายการ จะถูกแยกไว้ท้ายตารางในไฟล์ Excel โดยไม่รวมยอด</div>` : ''}`;
    }
  }

  updateSupplyEgpProgress_();
}

function updateSupplyEgpCharCount(key, maxLen) {
  const ta = document.getElementById('segp-txt-' + key);
  const lenEl = document.getElementById('segp-len-' + key);
  if (!ta || !lenEl) return;
  const len = ta.value.length;
  const isOver = len > maxLen;
  lenEl.textContent = `(${len}/${maxLen} ตัวอักษร${isOver ? ' ⚠ ยาวเกินเกณฑ์' : ''})`;
  lenEl.style.color = isOver ? '#c0392b' : '#7f8c8d';
  lenEl.style.fontWeight = isOver ? '700' : '400';
}

function copySupplyEgpField(key) {
  const ta = document.getElementById('segp-txt-' + key);
  if (!ta) return;
  copySupplyText_(ta.value).then(() => {
    window._supplyEgpExcelState.copiedSet.add(key);
    const card = document.getElementById('segp-card-' + key);
    const btn = document.getElementById('segp-btn-' + key);
    if (card) { card.style.background = '#f4fcf7'; card.style.borderColor = '#82e0aa'; }
    if (btn) {
      btn.style.background = '#27ae60';
      btn.innerHTML = `<i class="fas fa-check"></i> คัดลอกแล้ว`;
    }
    updateSupplyEgpProgress_();
    Swal.fire({
      toast: true, position: 'top-end', icon: 'success',
      title: `คัดลอกช่อง ${key} เรียบร้อย`, timer: 1300, showConfirmButton: false,
      customClass: { container: 'kanit-font' }
    });
  });
}

function copySupplyEgpRawNumber(numStr, btnEl) {
  copySupplyText_(numStr).then(() => {
    window._supplyEgpExcelState.copiedSet.add('B6');
    updateSupplyEgpProgress_();
    const orig = btnEl.innerHTML;
    btnEl.innerHTML = `<i class="fas fa-check"></i> คัดลอกตัวเลขแล้ว`;
    setTimeout(() => { btnEl.innerHTML = orig; }, 1600);
    Swal.fire({
      toast: true, position: 'top-end', icon: 'success',
      title: `คัดลอกวงเงิน ${numStr} เรียบร้อย`, timer: 1300, showConfirmButton: false,
      customClass: { container: 'kanit-font' }
    });
  });
}

function copySupplyEgpCommittee(name, btnEl) {
  copySupplyText_(name).then(() => {
    btnEl.style.background = '#eafaf1';
    btnEl.style.borderColor = '#82e0aa';
    btnEl.style.color = '#1e8449';
    Swal.fire({
      toast: true, position: 'top-end', icon: 'success',
      title: `คัดลอกชื่อ "${name}" เรียบร้อย`, timer: 1300, showConfirmButton: false,
      customClass: { container: 'kanit-font' }
    });
  });
}

function copyAllSupplyEgpFields() {
  const keys = ['B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'B7'];
  const labels = {
    B1: 'ส่วนราชการ',
    B2: 'เรื่อง',
    B3: 'เรียน',
    B4: 'เหตุผลความจำเป็น',
    B5: 'รายละเอียดพัสดุ',
    B6: 'วงเงินงบประมาณ',
    B7: 'กำหนดเวลาส่งมอบ'
  };
  const combined = keys.map(k => {
    const ta = document.getElementById('segp-txt-' + k);
    return `[${k} - ${labels[k]}]\n${ta ? ta.value : ''}`;
  }).join('\n\n');

  copySupplyText_(combined).then(() => {
    keys.forEach(k => window._supplyEgpExcelState.copiedSet.add(k));
    refreshSupplyEgpFields();
    Swal.fire({
      toast: true, position: 'top-end', icon: 'success',
      title: 'คัดลอกข้อมูล B1–B7 ทั้งหมดเรียบร้อย', timer: 1800, showConfirmButton: false,
      customClass: { container: 'kanit-font' }
    });
  });
}

function copySupplyItemsTableTsv() {
  const st = window._supplyEgpExcelState;
  if (!st || !st.item) return;
  const selectedGroup = document.getElementById('segp-source-filter')?.value || '__ALL__';
  const { activeItems, vatAmount } = getSupplyEgpItems_(st.item, selectedGroup);
  const rows = [['ลำดับ', 'รายการพัสดุ', 'จำนวน', 'หน่วยนับ', 'ราคา/หน่วย (บาท)', 'จำนวนเงินรวม (บาท)', 'แหล่งงบประมาณ']];
  activeItems.forEach((it, idx) => {
    rows.push([
      idx + 1,
      it.name,
      it.qty,
      it.unit,
      it.price.toFixed(2),
      (it.qty * it.price).toFixed(2),
      it.sourceGroup
    ]);
  });
  if (selectedGroup === '__ALL__' && vatAmount > 0) {
    rows.push(['', 'ภาษีมูลค่าเพิ่ม (VAT)', '', '', '', vatAmount.toFixed(2), '']);
  }
  const tsv = rows.map(r => r.join('\t')).join('\n');
  copySupplyText_(tsv).then(() => {
    Swal.fire({
      toast: true, position: 'top-end', icon: 'success',
      title: `คัดลอกตาราง ${activeItems.length} รายการแล้ว (กด Ctrl+V วางใน Excel ได้เลย)`, timer: 2000, showConfirmButton: false,
      customClass: { container: 'kanit-font' }
    });
  });
}

function downloadSupplyExcelWithEgp() {
  const st = window._supplyEgpExcelState;
  if (!st || !st.item) return;
  const item = st.item;

  const selectedGroup = document.getElementById('segp-source-filter')?.value || '__ALL__';
  const { activeItems, inactiveItems, vatAmount } = getSupplyEgpItems_(item, selectedGroup);
  const effectiveVat = (selectedGroup === '__ALL__') ? vatAmount : 0;

  let dParts = String(item.timestamp || '').split(' ')[0].split('/');
  let ddmmyy = dParts.length === 3 ? `${dParts[0]}${dParts[1]}${dParts[2].substring(2)}` : "000000";
  let safeReqName = String(item.requesterName || '').replace(/[\\/:*?"<>|]/g, '').trim();
  let safeProjName = String(item.projectName || '').replace(/[\\/:*?"<>|]/g, '').trim();
  let srcSuffix = (selectedGroup !== '__ALL__')
    ? '_' + selectedGroup.replace(/[\\/:*?"<>|]/g, '').trim()
    : '';
  let finalFileName = `${ddmmyy}_${safeReqName}_${safeProjName}${srcSuffix}.xls`;

  const egpMeta = [
    { key: 'B1', label: 'B1 ส่วนราชการ' },
    { key: 'B2', label: 'B2 เรื่อง' },
    { key: 'B3', label: 'B3 เรียน' },
    { key: 'B4', label: 'B4 เหตุผลความจำเป็น' },
    { key: 'B5', label: 'B5 รายละเอียดพัสดุ' },
    { key: 'B6', label: 'B6 วงเงินและแหล่งงบ' },
    { key: 'B7', label: 'B7 กำหนดเวลาส่งมอบ' }
  ];

  const egpRowsHtml = egpMeta.map(m => {
    const val = document.getElementById('segp-txt-' + m.key)?.value || '';
    const htmlVal = escSupplyHtml_(val).replace(/\n/g, '<br style="mso-data-placement:same-cell;">');
    return `<tr><td colspan="2" class="egp-key">${m.label}</td><td colspan="5">${htmlVal}</td></tr>`;
  }).join('');

  let tableHtml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <meta charset="utf-8">
      <style>
        table { border-collapse: collapse; font-family: 'Sarabun', sans-serif; font-size: 14px; }
        th, td { border: 1px solid #000000; padding: 5px; vertical-align: top; }
        .header-row { background-color: #27ae60; color: #ffffff; font-weight: bold; text-align: center; }
        .egp-header { background-color: #148f77; color: #ffffff; font-weight: bold; text-align: center; }
        .egp-key { background-color: #e8f8f5; font-weight: bold; color: #0e6251; }
        .title-row { background-color: #f2f2f2; font-weight: bold; }
        .strike-row td { color: #7f8c8d; text-decoration: line-through; background-color: #f8f9f9; }
        .added-row { background-color: #fef9e7; }
      </style>
    </head>
    <body>
      <table>
        <tr><td colspan="7" style="font-size: 18px; font-weight: bold; text-align: center;">รายละเอียดขอจัดซื้อ/จัดจ้างพัสดุ &amp; ชุดข้อความพร้อมวางลง e-GP (B1–B7)</td></tr>
        <tr><td colspan="2" class="title-row">รหัสคำขอ:</td><td colspan="5">${escSupplyHtml_(item.reqId)}</td></tr>
        <tr><td colspan="2" class="title-row">ชื่อโครงการ:</td><td colspan="5">${escSupplyHtml_(item.projectName)}</td></tr>
        <tr><td colspan="2" class="title-row">สังกัด/งาน:</td><td colspan="5">${escSupplyHtml_(item.projectSection || '-')}</td></tr>
        <tr><td colspan="2" class="title-row">ผู้ขอเบิก:</td><td colspan="5">${escSupplyHtml_(item.requesterName)}</td></tr>
        <tr><td colspan="2" class="title-row">ความประสงค์:</td><td colspan="5">${escSupplyHtml_(item.actionType || '-')} ${escSupplyHtml_(item.itemCategory || '-')} เพื่อ ${escSupplyHtml_(item.objective || '-')}</td></tr>
        <tr><td colspan="2" class="title-row">แหล่งงบประมาณ:</td><td colspan="5">${escSupplyHtml_(selectedGroup === '__ALL__' ? (item.fundingSource || '-') : selectedGroup)}</td></tr>
        <tr><td colspan="2" class="title-row">คณะกรรมการตรวจรับ:</td><td colspan="5">1. ${escSupplyHtml_(item.comm1 || '-')} | 2. ${escSupplyHtml_(item.comm2 || '-')} | 3. ${escSupplyHtml_(item.comm3 || '-')}</td></tr>
        <tr><td colspan="7"></td></tr>
        <tr><td colspan="7" class="egp-header">ชุดข้อความพร้อมก๊อปวางลงเว็บ e-GP (รายงานขอซื้อ/ขอจ้าง B1–B7)</td></tr>
        ${egpRowsHtml}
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
  if (activeItems.length > 0) {
    activeItems.forEach((it, idx) => {
      let lineTotal = Number(it.qty) * Number(it.price);
      sum += lineTotal;
      let qtyWithUnit = `${it.qty} ${it.unit || ''}`.trim();
      let rowClass = (it.status === 'เพิ่มเติม') ? ' class="added-row"' : '';
      let noteTxt = it.note || (it.status === 'เพิ่มเติม' ? 'เพิ่มรายการตอนส่งบิล' : '');
      tableHtml += `
        <tr${rowClass}>
          <td align="center">${idx + 1}</td>
          <td>${escSupplyHtml_(it.name)}</td>
          <td align="center">${escSupplyHtml_(qtyWithUnit)}</td>
          <td align="right">${Number(it.price).toFixed(2)}</td>
          <td align="right">${lineTotal.toFixed(2)}</td>
          <td>${escSupplyHtml_(noteTxt)}</td>
          <td align="center">${escSupplyHtml_(it.fundingSource || '-')}</td>
        </tr>`;
    });
  } else {
    tableHtml += `<tr><td colspan="7" align="center">ไม่มีข้อมูลรายการสิ่งของ</td></tr>`;
  }

  if (effectiveVat > 0) {
    sum += effectiveVat;
    tableHtml += `
      <tr>
        <td colspan="4" align="right" class="title-row">ภาษีมูลค่าเพิ่ม (VAT)</td>
        <td align="right" class="title-row">${effectiveVat.toFixed(2)}</td>
        <td class="title-row"></td>
        <td class="title-row"></td>
      </tr>`;
  }

  tableHtml += `
        <tr>
          <td colspan="4" align="right" class="title-row">รวมเป็นเงินทั้งสิ้น (บาท)</td>
          <td align="right" class="title-row" style="color: red;">${sum.toFixed(2)}</td>
          <td class="title-row"></td>
          <td class="title-row"></td>
        </tr>`;

  if (inactiveItems.length > 0) {
    tableHtml += `
      <tr><td colspan="7"></td></tr>
      <tr><td colspan="7" style="background-color:#eaeded; font-weight:bold; color:#566573;">รายการเดิมที่ไม่ได้จัดซื้อ / แจงย่อยแล้ว (ไม่นำมารวมยอด)</td></tr>`;
    inactiveItems.forEach(it => {
      let lineTotal = Number(it.qty) * Number(it.price);
      let qtyWithUnit = `${it.qty} ${it.unit || ''}`.trim();
      let noteTxt = `[${it.status}] ${it.note || ''}`.trim();
      tableHtml += `
        <tr class="strike-row">
          <td align="center">-</td>
          <td>${escSupplyHtml_(it.name)}</td>
          <td align="center">${escSupplyHtml_(qtyWithUnit)}</td>
          <td align="right">${Number(it.price).toFixed(2)}</td>
          <td align="right">${lineTotal.toFixed(2)}</td>
          <td style="text-decoration:none; color:#c0392b;">${escSupplyHtml_(noteTxt)}</td>
          <td align="center">${escSupplyHtml_(it.fundingSource || '-')}</td>
        </tr>`;
    });
  }

  tableHtml += `
      </table>
    </body>
    </html>`;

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
