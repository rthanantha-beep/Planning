// ==========================================================================
// 📦 Module: js/supply-items-sync.js
// 📝 หน้าต่างดาวน์โหลด Excel งานพัสดุแบบกระชับ (ตัดส่วนคัดลอก e-GP B1–B7 ออกทั้งหมด)
//    + แถบตรวจสอบยอดบิลจริง vs ผลรวมรายการในชีต (Disbursement_Items)
//    + หน้าต่างเพิ่ม/ปรับรายการซื้อจริง และดาวน์โหลด Excel (.xls) / คัดลอกตาราง TSV
// ==========================================================================

(function () {
  if (window.__SUPPLY_CLEAN_EXCEL_LOADED__) return;
  window.__SUPPLY_CLEAN_EXCEL_LOADED__ = true;

  function escSup_(s) {
    return String(s === undefined || s === null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function fmtSup2_(n) {
    return Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function getGroupName_(rawSrc) {
    if (typeof getSupplyAccountGroup === 'function') {
      return getSupplyAccountGroup(rawSrc);
    }
    const s = String(rawSrc || '').trim();
    if (!s || s === '-') return 'ไม่ระบุแหล่งงบ';
    return s.replace(/^อำนวยการ-/, '').trim() || s;
  }

  function parseSupplyItems_(item, selectedGroup) {
    if (typeof getSupplyEgpItems_ === 'function') {
      return getSupplyEgpItems_(item, selectedGroup);
    }
    const rawItems = Array.isArray(item.items) ? item.items : [];
    const fallbackRaw = (item.fundingSource && !String(item.fundingSource).includes(','))
      ? String(item.fundingSource).split('=')[0].trim()
      : '';
    let vatAmount = 0;
    const activeItems = [];
    const inactiveItems = [];

    rawItems.forEach(it => {
      const nm = String(it && it.name || '').trim();
      if (!nm) return;
      if (nm === '#SYS_VAT#') { vatAmount += Number(it.price) || 0; return; }
      if (nm === '#SYS_SHIPPING#') return;

      const rawSrc = String(it.fundingSource || '').trim() || fallbackRaw || '-';
      const srcGroup = getGroupName_(rawSrc);
      const obj = {
        name: nm,
        qty: Number(it.qty) || 1,
        unit: String(it.unit || 'รายการ').trim(),
        price: Number(it.price) || 0,
        status: String(it.status || 'ปกติ').trim() || 'ปกติ',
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

  function findSupplyItemByReqId_(reqId) {
    const pools = [];
    if (typeof globalSupplyDocsData !== 'undefined' && Array.isArray(globalSupplyDocsData)) {
      pools.push(globalSupplyDocsData);
    }
    if (Array.isArray(window.globalSupplyDocsData)) {
      pools.push(window.globalSupplyDocsData);
    }
    const cache = window.supplyDocsDataCache;
    if (cache && typeof cache === 'object') {
      ['actionNeeded', 'waitingBill', 'completed', 'data'].forEach(k => {
        if (Array.isArray(cache[k])) pools.push(cache[k]);
      });
    }
    for (let i = 0; i < pools.length; i++) {
      const found = pools[i].find(d => d && String(d.reqId).trim() === String(reqId).trim());
      if (found) return found;
    }
    return null;
  }

  // ==========================================================================
  // 1. ล้างป้ายข้อความ "e-GP" บนปุ่มในหน้างานพัสดุให้เหลือแค่ "ดาวน์โหลด Excel"
  // ==========================================================================
  function cleanSupplyPageEgpLabels_() {
    const page = document.getElementById('page-supply-docs');
    if (!page) return;
    page.querySelectorAll('button[onclick*="exportExcelSupply"]').forEach(btn => {
      if (/e-?GP/i.test(btn.textContent || '')) {
        btn.innerHTML = '<i class="fas fa-file-excel"></i> ดาวน์โหลด Excel';
        btn.title = 'ตรวจสอบรายการและดาวน์โหลดไฟล์ Excel';
      }
    });
  }

  function installSupplyLabelObserver_() {
    const page = document.getElementById('page-supply-docs');
    if (!page || page.dataset.cleanExcelObs === '1') return;
    page.dataset.cleanExcelObs = '1';
    cleanSupplyPageEgpLabels_();
    const obs = new MutationObserver(() => cleanSupplyPageEgpLabels_());
    obs.observe(page, { childList: true, subtree: true });
  }

  installSupplyLabelObserver_();
  document.addEventListener('DOMContentLoaded', installSupplyLabelObserver_);

  // ==========================================================================
  // 2. หน้าต่าง "ดาวน์โหลดไฟล์ Excel พัสดุ" แบบสะอาด กระชับ (ไม่มีส่วนก็อปปี้ e-GP)
  // ==========================================================================
  window._supplyExcelCleanState = null;

  function ensureSupplyCleanExcelModalDom_() {
    // ซ่อน/ลบ Modal e-GP เดิมหากเคยถูกสร้างไว้
    const oldEgpModal = document.getElementById('supplyEgpExcelModal');
    if (oldEgpModal) oldEgpModal.style.display = 'none';

    let modal = document.getElementById('supplyCleanExcelModal');
    if (modal) return modal;

    modal = document.createElement('div');
    modal.id = 'supplyCleanExcelModal';
    modal.style.cssText = "display:none; position:fixed; inset:0; background:rgba(15,23,42,0.68); z-index:100010; justify-content:center; align-items:center; padding:14px; box-sizing:border-box;";
    modal.innerHTML = `
      <div style="background:#fff; width:100%; max-width:940px; max-height:92vh; border-radius:12px; overflow:hidden; display:flex; flex-direction:column; font-family:'Kanit', sans-serif; box-shadow:0 16px 40px rgba(0,0,0,0.3);">
        <!-- Header -->
        <div style="background:linear-gradient(135deg, #1e8449, #27ae60); color:#fff; padding:14px 18px; display:flex; justify-content:space-between; align-items:center; gap:10px;">
          <div>
            <h3 style="margin:0; font-size:1.14rem; display:flex; align-items:center; gap:8px;">
              <i class="fas fa-file-excel"></i> ตรวจสอบรายการและดาวน์โหลด Excel งานพัสดุ
            </h3>
            <div id="sce-subtitle" style="font-size:0.8rem; opacity:0.92; margin-top:2px;">-</div>
          </div>
          <button type="button" onclick="closeSupplyCleanExcelModal()" style="background:rgba(255,255,255,0.22); color:#fff; border:none; border-radius:8px; width:34px; height:34px; font-size:1.3rem; cursor:pointer;">&times;</button>
        </div>

        <!-- Body -->
        <div style="padding:14px 18px; overflow-y:auto; flex:1; background:#f7f9fc;">
          <!-- แถบเลือกแหล่งงบ + ข้อมูลสรุปย่อ -->
          <div style="background:#fff; border:1px solid #e2e8f0; border-radius:10px; padding:11px 14px; margin-bottom:12px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
            <div id="sce-meta-info" style="font-size:0.84rem; color:#334155; line-height:1.5;"></div>
            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
              <label for="sce-source-filter" style="font-size:0.82rem; font-weight:600; color:#475569;">แยกแหล่งงบ:</label>
              <select id="sce-source-filter" onchange="refreshSupplyCleanExcelView()" style="padding:6px 10px; border:1.5px solid #27ae60; border-radius:7px; font-family:'Kanit'; font-size:0.85rem; color:#1e8449; font-weight:600; background:#f4fcf7;"></select>
            </div>
          </div>

          <!-- แถบตรวจสอบยอดบิลจริง vs ผลรวมรายการ -->
          <div id="sce-balance-guard-box" style="margin-bottom:12px;"></div>

          <!-- ตารางรายการพัสดุที่จะส่งออก Excel -->
          <div style="background:#fff; border:1px solid #d5dbdb; border-radius:10px; overflow:hidden;">
            <div style="background:#f4f6f8; padding:9px 12px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; border-bottom:1px solid #e2e8f0;">
              <span style="font-weight:700; color:#2c3e50; font-size:0.9rem;">
                <i class="fas fa-table" style="color:#27ae60;"></i> รายการพัสดุที่จะส่งออกเข้าไฟล์ Excel (<span id="sce-item-count">0</span> รายการ)
              </span>
              <button type="button" onclick="copySupplyCleanItemsTsv()" style="background:#fff; color:#1f618d; border:1px solid #aed6f1; padding:4px 11px; border-radius:7px; cursor:pointer; font-family:'Kanit'; font-size:0.8rem; font-weight:600;">
                <i class="fas fa-copy"></i> คัดลอกตารางวางใน Excel
              </button>
            </div>
            <div style="overflow-x:auto;">
              <table style="width:100%; border-collapse:collapse; font-size:0.84rem; min-width:680px;">
                <thead>
                  <tr style="background:#eafaf1; color:#145a32; border-bottom:1.5px solid #a9dfbf;">
                    <th style="padding:8px 6px; text-align:center; width:6%;">ลำดับ</th>
                    <th style="padding:8px 8px; text-align:left; width:34%;">รายการพัสดุ</th>
                    <th style="padding:8px 6px; text-align:center; width:13%;">จำนวน/หน่วย</th>
                    <th style="padding:8px 8px; text-align:right; width:12%;">ราคา/หน่วย</th>
                    <th style="padding:8px 8px; text-align:right; width:13%;">รวมเงิน (บาท)</th>
                    <th style="padding:8px 8px; text-align:left; width:12%;">หมายเหตุ</th>
                    <th style="padding:8px 6px; text-align:center; width:10%;">แหล่งงบ</th>
                  </tr>
                </thead>
                <tbody id="sce-items-tbody"></tbody>
              </table>
            </div>
          </div>

          <!-- รายการเดิมที่ยกเลิก/แจงย่อยแล้ว (พับเก็บได้) -->
          <div id="sce-inactive-box" style="margin-top:10px;"></div>
        </div>

        <!-- Footer -->
        <div style="background:#eef2f7; padding:12px 18px; border-top:1px solid #dce1e7; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
          <button type="button" onclick="closeSupplyCleanExcelModal()" style="background:#95a5a6; color:#fff; border:none; padding:9px 18px; border-radius:8px; cursor:pointer; font-family:'Kanit'; font-weight:600;">ปิดหน้าต่าง</button>
          <div style="display:flex; gap:10px; flex-wrap:wrap;">
            <button type="button" onclick="openSupplyItemsEditorModal()" style="background:#8e44ad; color:#fff; border:none; padding:10px 16px; border-radius:8px; cursor:pointer; font-family:'Kanit'; font-weight:700;">
              <i class="fas fa-edit"></i> เพิ่ม/ปรับรายการซื้อจริง
            </button>
            <button type="button" onclick="downloadSupplyCleanExcel()" style="background:linear-gradient(135deg, #1e8449, #27ae60); color:#fff; border:none; padding:10px 22px; border-radius:8px; cursor:pointer; font-family:'Kanit'; font-weight:700; box-shadow:0 3px 8px rgba(39,174,96,0.32);">
              <i class="fas fa-file-excel"></i> ดาวน์โหลดไฟล์ Excel (.xls)
            </button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    return modal;
  }

  // 🌟 แทนที่ฟังก์ชัน exportExcelSupply ของ supply.js ด้วยหน้าต่าง Excel แบบกระชับ (ไม่มี e-GP)
  window.exportExcelSupply = function (reqId) {
    const item = findSupplyItemByReqId_(reqId);
    if (!item) {
      if (typeof showAppSwal === 'function') showAppSwal("ไม่พบข้อมูลสำหรับดาวน์โหลด Excel", "warning");
      else Swal.fire("ไม่พบข้อมูล", "ไม่พบข้อมูลสำหรับดาวน์โหลด Excel", "warning");
      return;
    }

    const modal = ensureSupplyCleanExcelModalDom_();
    window._supplyExcelCleanState = { item: item };
    window._supplyEgpExcelState = { item: item }; // เผื่อโค้ดอื่นอ้างอิง

    document.getElementById('sce-subtitle').textContent =
      `${item.reqId} • [${item.projectId}] ${item.projectName} • ผู้ขอเบิก: ${item.requesterName}`;

    // Populate แหล่งงบในตัวกรอง
    const srcSel = document.getElementById('sce-source-filter');
    if (srcSel) {
      const groupSet = new Set();
      const { activeItems } = parseSupplyItems_(item, '__ALL__');
      activeItems.forEach(it => { if (it.sourceGroup) groupSet.add(it.sourceGroup); });
      if (groupSet.size === 0 && item.fundingSource && item.fundingSource !== '-') {
        String(item.fundingSource).split(',').forEach(part => {
          const g = getGroupName_(part.split('=')[0].trim());
          if (g) groupSet.add(g);
        });
      }
      const groups = Array.from(groupSet);
      let opts = `<option value="__ALL__">ทุกแหล่งงบรวมกัน (${groups.length > 0 ? groups.join(' + ') : 'ไม่ระบุ'})</option>`;
      groups.forEach(g => {
        opts += `<option value="${escSup_(g)}">เฉพาะ: ${escSup_(g)}</option>`;
      });
      srcSel.innerHTML = opts;
      srcSel.value = '__ALL__';
    }

    window.refreshSupplyCleanExcelView();
    modal.style.display = 'flex';
  };

  window.closeSupplyCleanExcelModal = function () {
    const modal = document.getElementById('supplyCleanExcelModal');
    if (modal) modal.style.display = 'none';
  };

  window.refreshSupplyCleanExcelView = function () {
    const st = window._supplyExcelCleanState;
    if (!st || !st.item) return;
    const item = st.item;

    const selectedGroup = document.getElementById('sce-source-filter')?.value || '__ALL__';
    const { activeItems, inactiveItems, vatAmount } = parseSupplyItems_(item, selectedGroup);
    const effectiveVat = (selectedGroup === '__ALL__') ? (Number(vatAmount) || 0) : 0;
    const itemsSubtotal = Number(activeItems.reduce((acc, it) => acc + ((Number(it.qty) || 0) * (Number(it.price) || 0)), 0).toFixed(2));
    const itemsTotal = Number((itemsSubtotal + effectiveVat).toFixed(2));
    const billedAmt = Number(item.totalBilledAmount) || 0;
    const reqAmt = Number(item.grandTotal) || 0;

    // 1. ข้อมูลสรุปย่อ
    const metaEl = document.getElementById('sce-meta-info');
    if (metaEl) {
      const comms = [item.comm1, item.comm2, item.comm3].filter(c => c && c !== '-').join(' | ') || '-';
      metaEl.innerHTML = `
        <div><b>ความประสงค์:</b> ${escSup_(item.actionType || '-')} ${escSup_(item.itemCategory || '-')} เพื่อ ${escSup_(item.objective || '-')}</div>
        <div style="font-size:0.78rem; color:#64748b;"><b>กรรมการตรวจรับ:</b> ${escSup_(comms)}</div>`;
    }

    // 2. แถบตรวจสอบยอดบิลจริง vs ผลรวมรายการในตาราง
    const guardBox = document.getElementById('sce-balance-guard-box');
    if (guardBox) {
      const diff = Number((billedAmt - itemsTotal).toFixed(2));
      const isMismatch = (selectedGroup === '__ALL__' && billedAmt > 0 && Math.abs(diff) > 0.01);

      if (isMismatch) {
        const sign = diff > 0 ? '+' : '-';
        const hintText = diff > 0
          ? `ยอดบิลจริงสูงกว่าผลรวมรายการในตารางอยู่ <b>${sign}${fmtSup2_(Math.abs(diff))} บ.</b> (อาจมีรายการทำเพิ่ม/ซื้อเพิ่มหน้างานที่ยังไม่ได้บันทึกแยกรายการ)`
          : `ยอดบิลจริงต่ำกว่าผลรวมรายการในตารางอยู่ <b>${fmtSup2_(Math.abs(diff))} บ.</b> (อาจมีรายการที่ไม่ได้ซื้อหรือราคาลดลง)`;

        guardBox.innerHTML = `
          <div style="background:#fff4e5; border:2px solid #f39c12; border-left:6px solid #e67e22; border-radius:10px; padding:11px 14px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
            <div style="flex:1; min-width:250px;">
              <div style="font-weight:700; color:#c0392b; font-size:0.92rem; margin-bottom:2px;">
                <i class="fas fa-exclamation-triangle"></i> ยอดบิลจริงไม่ตรงกับผลรวมรายการในตาราง (Disbursement_Items)
              </div>
              <div style="font-size:0.82rem; color:#7e5109; line-height:1.45;">
                ยอดบิลจริง: <b>${fmtSup2_(billedAmt)} บ.</b> | ผลรวมรายการในตาราง (${activeItems.length} รายการ): <b>${fmtSup2_(itemsTotal)} บ.</b><br>
                ${hintText}
              </div>
            </div>
            <button type="button" onclick="openSupplyItemsEditorModal()" style="background:linear-gradient(135deg, #8e44ad, #6c3483); color:#fff; border:none; padding:9px 15px; border-radius:8px; cursor:pointer; font-family:'Kanit'; font-size:0.85rem; font-weight:700; box-shadow:0 2px 6px rgba(142,68,173,0.3); white-space:nowrap;">
              <i class="fas fa-edit"></i> เพิ่ม/ปรับรายการซื้อจริง
            </button>
          </div>`;
      } else {
        const okMsg = billedAmt > 0
          ? `ยอดบิลจริง (${fmtSup2_(billedAmt)} บ.) ตรงกับผลรวมรายการในตาราง (${fmtSup2_(itemsTotal)} บ.) พร้อมดาวน์โหลด Excel`
          : `รายการในตาราง ${activeItems.length} รายการ รวม ${fmtSup2_(itemsTotal)} บ. (ยอดขอเบิก ผง.2: ${fmtSup2_(reqAmt)} บ.)`;

        guardBox.innerHTML = `
          <div style="background:#eafaf1; border:1px solid #a9dfbf; border-radius:8px; padding:9px 12px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <div style="font-size:0.84rem; color:#1e8449; font-weight:600;">
              <i class="fas fa-check-circle"></i> ${okMsg}
            </div>
          </div>`;
      }
    }

    // 3. วาดตารางรายการพัสดุ
    const cntEl = document.getElementById('sce-item-count');
    if (cntEl) cntEl.textContent = activeItems.length;

    const tbody = document.getElementById('sce-items-tbody');
    if (tbody) {
      let rows = '';
      if (activeItems.length > 0) {
        activeItems.forEach((it, idx) => {
          const lineTotal = (Number(it.qty) || 0) * (Number(it.price) || 0);
          const isAdded = it.status === 'เพิ่มเติม';
          const noteTxt = it.note || (isAdded ? 'เพิ่มรายการตอนส่งบิล' : '');
          rows += `
            <tr style="border-bottom:1px solid #eef2f7; background:${isAdded ? '#fef9e7' : '#fff'};">
              <td style="padding:7px 6px; text-align:center;">${idx + 1}</td>
              <td style="padding:7px 8px; color:#2c3e50; font-weight:${isAdded ? '600' : '400'};">
                ${escSup_(it.name)}
                ${isAdded ? '<span style="background:#f39c12; color:#fff; font-size:0.68rem; padding:1px 6px; border-radius:6px; margin-left:4px;">เพิ่มเติม</span>' : ''}
              </td>
              <td style="padding:7px 6px; text-align:center;">${it.qty} ${escSup_(it.unit)}</td>
              <td style="padding:7px 8px; text-align:right;">${fmtSup2_(it.price)}</td>
              <td style="padding:7px 8px; text-align:right; font-weight:700; color:#c0392b;">${fmtSup2_(lineTotal)}</td>
              <td style="padding:7px 8px; font-size:0.78rem; color:#64748b;">${escSup_(noteTxt || '-')}</td>
              <td style="padding:7px 6px; text-align:center; font-size:0.76rem; color:#6c3483;">${escSup_(it.fundingSource || '-')}</td>
            </tr>`;
        });
      } else {
        rows = `<tr><td colspan="7" style="padding:18px; text-align:center; color:#95a5a6;">ไม่มีข้อมูลรายการพัสดุในแหล่งงบนี้</td></tr>`;
      }

      if (effectiveVat > 0) {
        rows += `
          <tr style="background:#f8fafc; font-weight:600; border-top:1px solid #cbd5e1;">
            <td colspan="4" style="padding:7px 8px; text-align:right;">ภาษีมูลค่าเพิ่ม (VAT)</td>
            <td style="padding:7px 8px; text-align:right; color:#e67e22;">${fmtSup2_(effectiveVat)}</td>
            <td colspan="2"></td>
          </tr>`;
      }

      rows += `
        <tr style="background:#eafaf1; font-weight:700; border-top:2px solid #27ae60;">
          <td colspan="4" style="padding:9px 8px; text-align:right; color:#145a32;">รวมเป็นเงินทั้งสิ้นตามรายการ (${activeItems.length} รายการ)</td>
          <td style="padding:9px 8px; text-align:right; color:#145a32; font-size:0.98rem;">${fmtSup2_(itemsTotal)}</td>
          <td colspan="2" style="padding:9px 8px; font-size:0.78rem; color:#1e8449;">
            ${(selectedGroup === '__ALL__' && billedAmt > 0) ? `ยอดบิลจริงรวม: ${fmtSup2_(billedAmt)} บ.` : ''}
          </td>
        </tr>`;

      tbody.innerHTML = rows;
    }

    // 4. รายการที่ยกเลิก/แจงย่อย (ถ้ามี)
    const inactBox = document.getElementById('sce-inactive-box');
    if (inactBox) {
      if (inactiveItems.length > 0) {
        inactBox.innerHTML = `
          <details style="background:#fff; border:1px dashed #cbd5e1; border-radius:8px; padding:8px 12px; font-size:0.8rem; color:#64748b;">
            <summary style="cursor:pointer; font-weight:600; color:#475569;">
              รายการเดิมที่ยกเลิก / แจงย่อยแล้ว (${inactiveItems.length} รายการ — ไม่รวมยอดใน Excel หลัก)
            </summary>
            <div style="margin-top:6px; line-height:1.5;">
              ${inactiveItems.map((it, i) => `<div>${i + 1}. <span style="text-decoration:line-through;">${escSup_(it.name)} (${it.qty} ${escSup_(it.unit)} × ${fmtSup2_(it.price)})</span> — <b>${escSup_(it.status)}</b></div>`).join('')}
            </div>
          </details>`;
      } else {
        inactBox.innerHTML = '';
      }
    }
  };

  window.copySupplyCleanItemsTsv = function () {
    const st = window._supplyExcelCleanState;
    if (!st || !st.item) return;
    const selectedGroup = document.getElementById('sce-source-filter')?.value || '__ALL__';
    const { activeItems, vatAmount } = parseSupplyItems_(st.item, selectedGroup);
    const effectiveVat = (selectedGroup === '__ALL__') ? (Number(vatAmount) || 0) : 0;

    const lines = ['ลำดับ\tรายการพัสดุ\tจำนวน\tหน่วยนับ\tราคา/หน่วย\tจำนวนเงินรวม\tหมายเหตุ\tแหล่งงบประมาณ'];
    activeItems.forEach((it, idx) => {
      const total = ((Number(it.qty) || 0) * (Number(it.price) || 0)).toFixed(2);
      const note = it.note || (it.status === 'เพิ่มเติม' ? 'เพิ่มรายการตอนส่งบิล' : '');
      lines.push([idx + 1, it.name, it.qty, it.unit, Number(it.price).toFixed(2), total, note, it.fundingSource || '-'].join('\t'));
    });
    if (effectiveVat > 0) {
      lines.push(['', 'ภาษีมูลค่าเพิ่ม (VAT)', '', '', '', effectiveVat.toFixed(2), '', ''].join('\t'));
    }

    const tsv = lines.join('\n');
    const doneToast = () => Swal.fire({
      toast: true, position: 'top-end', icon: 'success',
      title: `คัดลอกตาราง ${activeItems.length} รายการแล้ว (กด Ctrl+V วางใน Excel ได้เลย)`,
      showConfirmButton: false, timer: 2200, customClass: { container: 'kanit-font' }
    });

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(tsv).then(doneToast).catch(() => {
        const ta = document.createElement('textarea');
        ta.value = tsv; document.body.appendChild(ta); ta.select();
        document.execCommand('copy'); document.body.removeChild(ta);
        doneToast();
      });
    } else {
      const ta = document.createElement('textarea');
      ta.value = tsv; document.body.appendChild(ta); ta.select();
      document.execCommand('copy'); document.body.removeChild(ta);
      doneToast();
    }
  };

  // 🌟 ดาวน์โหลดไฟล์ Excel (.xls) แบบสะอาด ไม่มีตาราง B1–B7 ของ e-GP
  window.downloadSupplyCleanExcel = function () {
    const st = window._supplyExcelCleanState;
    if (!st || !st.item) return;
    const item = st.item;

    const selectedGroup = document.getElementById('sce-source-filter')?.value || '__ALL__';
    const { activeItems, inactiveItems, vatAmount } = parseSupplyItems_(item, selectedGroup);
    const effectiveVat = (selectedGroup === '__ALL__') ? (Number(vatAmount) || 0) : 0;

    const dParts = String(item.timestamp || '').split(' ')[0].split('/');
    const ddmmyy = dParts.length === 3 ? `${dParts[0]}${dParts[1]}${dParts[2].substring(2)}` : '000000';
    const safeReqName = String(item.requesterName || '').replace(/[\\/:*?"<>|]/g, '').trim();
    const safeProjName = String(item.projectName || '').replace(/[\\/:*?"<>|]/g, '').trim();
    const srcSuffix = (selectedGroup !== '__ALL__')
      ? '_' + selectedGroup.replace(/[\\/:*?"<>|]/g, '').trim()
      : '';
    const finalFileName = `${ddmmyy}_${safeReqName}_${safeProjName}${srcSuffix}.xls`;

    let sum = 0;
    let bodyRows = '';
    if (activeItems.length > 0) {
      activeItems.forEach((it, idx) => {
        const lineTotal = (Number(it.qty) || 0) * (Number(it.price) || 0);
        sum += lineTotal;
        const qtyWithUnit = `${it.qty} ${it.unit || ''}`.trim();
        const rowClass = (it.status === 'เพิ่มเติม') ? ' class="added-row"' : '';
        const noteTxt = it.note || (it.status === 'เพิ่มเติม' ? 'เพิ่มรายการตอนส่งบิล' : '');
        bodyRows += `
          <tr${rowClass}>
            <td align="center">${idx + 1}</td>
            <td>${escSup_(it.name)}</td>
            <td align="center">${escSup_(qtyWithUnit)}</td>
            <td align="right">${Number(it.price).toFixed(2)}</td>
            <td align="right">${lineTotal.toFixed(2)}</td>
            <td>${escSup_(noteTxt)}</td>
            <td align="center">${escSup_(it.fundingSource || '-')}</td>
          </tr>`;
      });
    } else {
      bodyRows = `<tr><td colspan="7" align="center">ไม่มีข้อมูลรายการสิ่งของ</td></tr>`;
    }

    if (effectiveVat > 0) {
      sum += effectiveVat;
      bodyRows += `
        <tr>
          <td colspan="4" align="right" class="title-row">ภาษีมูลค่าเพิ่ม (VAT)</td>
          <td align="right" class="title-row">${effectiveVat.toFixed(2)}</td>
          <td class="title-row"></td>
          <td class="title-row"></td>
        </tr>`;
    }

    const billedAmt = Number(item.totalBilledAmount) || 0;
    const billedRowHtml = (selectedGroup === '__ALL__' && billedAmt > 0 && Math.abs(billedAmt - sum) > 0.01)
      ? `<tr>
          <td colspan="4" align="right" class="warn-row">ยอดบิลจ่ายจริงรวม (ตามใบเสร็จ)</td>
          <td align="right" class="warn-row">${billedAmt.toFixed(2)}</td>
          <td colspan="2" class="warn-row">ส่วนต่าง ${(billedAmt - sum) > 0 ? '+' : ''}${(billedAmt - sum).toFixed(2)} บาท</td>
        </tr>`
      : '';

    let inactiveHtml = '';
    if (inactiveItems.length > 0) {
      inactiveHtml = `
        <tr><td colspan="7"></td></tr>
        <tr><td colspan="7" class="title-row">รายการเดิมที่ยกเลิก / แจงย่อยแล้ว (อ้างอิง — ไม่นำมารวมยอด)</td></tr>
        ${inactiveItems.map((it, idx) => `
          <tr class="strike-row">
            <td align="center">${idx + 1}</td>
            <td>${escSup_(it.name)}</td>
            <td align="center">${it.qty} ${escSup_(it.unit)}</td>
            <td align="right">${Number(it.price).toFixed(2)}</td>
            <td align="right">${((Number(it.qty) || 0) * (Number(it.price) || 0)).toFixed(2)}</td>
            <td>${escSup_(it.status)}${it.note ? ' (' + escSup_(it.note) + ')' : ''}</td>
            <td align="center">${escSup_(it.fundingSource || '-')}</td>
          </tr>`).join('')}`;
    }

    const tableHtml = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta charset="utf-8">
        <style>
          table { border-collapse: collapse; font-family: 'Sarabun', sans-serif; font-size: 14px; }
          th, td { border: 1px solid #000000; padding: 5px; vertical-align: top; }
          .header-row { background-color: #27ae60; color: #ffffff; font-weight: bold; text-align: center; }
          .title-row { background-color: #f2f2f2; font-weight: bold; }
          .total-row { background-color: #eafaf1; font-weight: bold; }
          .warn-row { background-color: #fff4e5; font-weight: bold; color: #b95800; }
          .strike-row td { color: #7f8c8d; text-decoration: line-through; background-color: #f8f9f9; }
          .added-row { background-color: #fef9e7; }
        </style>
      </head>
      <body>
        <table>
          <tr><td colspan="7" style="font-size: 17px; font-weight: bold; text-align: center;">รายละเอียดรายการจัดซื้อ/จัดจ้างพัสดุ</td></tr>
          <tr><td colspan="2" class="title-row">รหัสคำขอ:</td><td colspan="5">${escSup_(item.reqId)}</td></tr>
          <tr><td colspan="2" class="title-row">ชื่อโครงการ:</td><td colspan="5">${escSup_(item.projectName)} (${escSup_(item.projectId || '-')})</td></tr>
          <tr><td colspan="2" class="title-row">สังกัด/งาน:</td><td colspan="5">${escSup_(item.projectSection || '-')}</td></tr>
          <tr><td colspan="2" class="title-row">ผู้ขอเบิก:</td><td colspan="5">${escSup_(item.requesterName)}</td></tr>
          <tr><td colspan="2" class="title-row">ความประสงค์:</td><td colspan="5">${escSup_(item.actionType || '-')} ${escSup_(item.itemCategory || '-')} เพื่อ ${escSup_(item.objective || '-')}</td></tr>
          <tr><td colspan="2" class="title-row">แหล่งงบประมาณ:</td><td colspan="5">${escSup_(selectedGroup === '__ALL__' ? (item.fundingSource || '-') : selectedGroup)}</td></tr>
          <tr><td colspan="2" class="title-row">คณะกรรมการตรวจรับ:</td><td colspan="5">1. ${escSup_(item.comm1 || '-')} | 2. ${escSup_(item.comm2 || '-')} | 3. ${escSup_(item.comm3 || '-')}</td></tr>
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
          ${bodyRows}
          <tr>
            <td colspan="4" align="right" class="total-row">รวมเป็นเงินทั้งสิ้น</td>
            <td align="right" class="total-row">${sum.toFixed(2)}</td>
            <td colspan="2" class="total-row">${typeof ThaiBahtText === 'function' ? '(' + ThaiBahtText(sum) + ')' : ''}</td>
          </tr>
          ${billedRowHtml}
          ${inactiveHtml}
        </table>
      </body>
      </html>`;

    const blob = new Blob(['\ufeff', tableHtml], { type: 'application/vnd.ms-excel;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = finalFileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // เผื่อมีที่ไหนเรียกชื่อฟังก์ชันเก่า
  window.downloadSupplyExcelWithEgp = window.downloadSupplyCleanExcel;

  // ==========================================================================
  // 3. หน้าต่างแก้ไข/เพิ่มรายการซื้อจริงสำหรับงานพัสดุ (เชื่อม Disbursement_Items ตรง)
  // ==========================================================================
  window._supplyItemsEditorState = null;

  function ensureSupplyItemsEditorModalDom_() {
    let modal = document.getElementById('supplyItemsEditorModal');
    if (modal) return modal;

    modal = document.createElement('div');
    modal.id = 'supplyItemsEditorModal';
    modal.style.cssText = "display:none; position:fixed; inset:0; background:rgba(15,23,42,0.72); z-index:100020; justify-content:center; align-items:center; padding:14px; box-sizing:border-box;";
    modal.innerHTML = `
      <div style="background:#fff; width:100%; max-width:980px; max-height:92vh; border-radius:12px; overflow:hidden; display:flex; flex-direction:column; font-family:'Kanit', sans-serif; box-shadow:0 16px 40px rgba(0,0,0,0.35);">
        <div style="background:linear-gradient(135deg, #5b2c6f, #8e44ad); color:#fff; padding:14px 18px; display:flex; justify-content:space-between; align-items:center; gap:10px;">
          <div>
            <h3 style="margin:0; font-size:1.12rem;"><i class="fas fa-edit"></i> เพิ่ม / ปรับรายการซื้อจริง (บันทึกเข้าชีต Disbursement_Items)</h3>
            <div id="sie-subtitle" style="font-size:0.8rem; opacity:0.9; margin-top:2px;">-</div>
          </div>
          <button type="button" onclick="closeSupplyItemsEditorModal()" style="background:rgba(255,255,255,0.2); color:#fff; border:none; border-radius:8px; width:34px; height:34px; font-size:1.3rem; cursor:pointer;">&times;</button>
        </div>

        <div style="padding:14px 18px; overflow-y:auto; flex:1; background:#f7f9fc;">
          <div id="sie-bill-links" style="margin-bottom:10px;"></div>
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; padding:8px 12px; margin-bottom:10px; background:#eef7f2; border:1px solid #a9dfbf; border-radius:9px;">
            <span style="font-size:0.8rem; color:#1e8449; font-weight:600;">
              <i class="fas fa-file-excel"></i> ปรับรายการจำนวนมากด้วย Excel (มี Dropdown สถานะ / แจงย่อย / หน่วยนับ / บิลที่):
            </span>
            <div style="display:flex; gap:7px; flex-wrap:wrap;">
              <button type="button" id="btn-sie-export-xlsx" onclick="exportSupplyEditorExcel()" style="background:#1e8449; color:#fff; border:none; padding:5px 12px; border-radius:7px; cursor:pointer; font-family:'Kanit'; font-size:0.8rem; font-weight:700;">
                <i class="fas fa-file-download"></i> ส่งออก Excel (.xlsx)
              </button>
              <label for="inp-sie-import-xlsx" style="background:#2980b9; color:#fff; padding:5px 12px; border-radius:7px; cursor:pointer; font-family:'Kanit'; font-size:0.8rem; font-weight:700; display:inline-flex; align-items:center; gap:5px;">
                <i class="fas fa-file-upload"></i> นำเข้า Excel (.xlsx)
                <input type="file" id="inp-sie-import-xlsx" accept=".xlsx,.xls" onchange="importSupplyEditorExcel(event)" style="display:none;">
              </label>
            </div>
          </div>
          <div id="sie-excel-status" style="margin-bottom:8px;"></div>
          <div id="sie-live-bar" style="margin-bottom:12px;"></div>

          <div style="background:#fff; border:1px solid #d5dbdb; border-radius:10px; overflow:hidden; margin-bottom:12px;">
            <div style="background:#f4f6f8; padding:8px 12px; font-weight:700; color:#2c3e50; font-size:0.88rem; border-bottom:1px solid #e2e8f0;">
              1. รายการที่มีอยู่แล้วในฐานข้อมูล (ปรับสถานะ ปกติ / แจงย่อยแล้ว / ยกเลิก หรือแก้จำนวนและราคาได้)
            </div>
            <div style="overflow-x:auto;">
              <table style="width:100%; border-collapse:collapse; font-size:0.83rem; min-width:740px;">
                <thead>
                  <tr style="background:#fafbfc; border-bottom:1px solid #e2e8f0; color:#475569;">
                    <th style="padding:7px 8px; text-align:left; width:34%;">ชื่อรายการ</th>
                    <th style="padding:7px 6px; text-align:center; width:10%;">จำนวน</th>
                    <th style="padding:7px 6px; text-align:center; width:10%;">หน่วย</th>
                    <th style="padding:7px 6px; text-align:right; width:13%;">ราคา/หน่วย</th>
                    <th style="padding:7px 6px; text-align:right; width:13%;">รวม (บาท)</th>
                    <th style="padding:7px 8px; text-align:center; width:20%;">สถานะ / จัดการ</th>
                  </tr>
                </thead>
                <tbody id="sie-existing-tbody"></tbody>
              </table>
            </div>
          </div>

          <div style="background:#fff; border:1.5px solid #d2b4de; border-radius:10px; overflow:hidden;">
            <div style="background:#f5eef8; padding:8px 12px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
              <span style="font-weight:700; color:#4a235a; font-size:0.88rem;">
                <i class="fas fa-plus-circle"></i> 2. รายการทำเพิ่ม / ซื้อเพิ่มใหม่ (จะบันทึกเป็น ItemStatus = "เพิ่มเติม")
              </span>
              <button type="button" onclick="addSupplyEditorNewItemRow()" style="background:#8e44ad; color:#fff; border:none; padding:5px 12px; border-radius:7px; cursor:pointer; font-family:'Kanit'; font-size:0.82rem; font-weight:700;">
                + เพิ่มรายการใหม่
              </button>
            </div>
            <div id="sie-new-rows-wrap" style="padding:10px 12px;"></div>
          </div>
        </div>

        <div style="background:#eef2f7; padding:12px 18px; border-top:1px solid #dce1e7; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
          <button type="button" onclick="closeSupplyItemsEditorModal()" style="background:#95a5a6; color:#fff; border:none; padding:9px 16px; border-radius:8px; cursor:pointer; font-family:'Kanit'; font-weight:600;">ยกเลิก</button>
          <button type="button" id="btn-save-supply-items" onclick="saveSupplyItemsEditorChanges()" style="background:linear-gradient(135deg, #27ae60, #1e8449); color:#fff; border:none; padding:10px 20px; border-radius:8px; cursor:pointer; font-family:'Kanit'; font-weight:700; box-shadow:0 2px 8px rgba(39,174,96,0.3);">
            <i class="fas fa-save"></i> บันทึกลงชีตและอัปเดตตาราง Excel ทันที
          </button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    return modal;
  }

  window.openSupplyItemsEditorModal = function () {
    const st = window._supplyExcelCleanState || window._supplyEgpExcelState;
    if (!st || !st.item) return;
    const item = st.item;

    const modal = ensureSupplyItemsEditorModalDom_();
    let vatAmount = 0;
    const existingRows = [];
    const fallbackSrc = (item.fundingSource && !String(item.fundingSource).includes(','))
      ? String(item.fundingSource).split('=')[0].trim()
      : '';

    (item.items || []).forEach((it, idx) => {
      if (!it || !it.name) return;
      if (it.name === '#SYS_VAT#') { vatAmount += Number(it.price) || 0; return; }
      if (it.name === '#SYS_SHIPPING#') return;
      existingRows.push({
        uid: 'ex_' + idx,
        originalName: String(it.name || '').trim(),
        name: String(it.name || '').trim(),
        qty: Number(it.qty) || 1,
        unit: String(it.unit || 'รายการ').trim(),
        price: Number(it.price) || 0,
        fundingSource: String(it.fundingSource || '').trim() || fallbackSrc,
        status: String(it.status || 'ปกติ').trim() || 'ปกติ',
        note: String(it.note || '').trim(),
        isAdded: String(it.status || '').trim() === 'เพิ่มเติม',
        _delete: false
      });
    });

    window._supplyItemsEditorState = {
      reqId: item.reqId,
      itemRef: item,
      billedAmt: Number(item.totalBilledAmount) || 0,
      vatAmount: vatAmount,
      fallbackSrc: fallbackSrc || (existingRows[0]?.fundingSource || ''),
      existingRows: existingRows,
      newRows: []
    };

    document.getElementById('sie-subtitle').textContent = `${item.reqId} • [${item.projectId}] ${item.projectName} • ผู้เบิก: ${item.requesterName}`;

    const bills = Array.isArray(item.bills) ? item.bills : [];
    const billLinksEl = document.getElementById('sie-bill-links');
    if (billLinksEl) {
      const fileBills = bills.filter(b => b.url && String(b.url).startsWith('http'));
      if (fileBills.length > 0) {
        billLinksEl.innerHTML = `
          <div style="background:#ebf5fb; border:1px solid #aed6f1; border-radius:8px; padding:8px 12px; display:flex; align-items:center; flex-wrap:wrap; gap:8px; font-size:0.82rem; color:#1f618d;">
            <b><i class="fas fa-receipt"></i> เปิดดูรูปบิลประกอบการคีย์รายการ:</b>
            ${fileBills.map((b, i) => {
              const vTag = (b.vatMode === 'exclusive' && Number(b.vatAmount) > 0)
                ? ` • VAT ${fmtSup2_(b.vatAmount)}`
                : (b.vatMode === 'inclusive' ? ' • รวม VAT' : '');
              return `<a href="${escSup_(b.url)}" target="_blank" style="background:#2980b9; color:#fff; padding:4px 10px; border-radius:6px; text-decoration:none; font-weight:600; font-size:0.78rem;"><i class="fas fa-external-link-alt"></i> บิลที่ ${i + 1} (${fmtSup2_(b.amount || b.actualAmount)} บ.${vTag})</a>`;
            }).join('')}
          </div>`;
      } else {
        billLinksEl.innerHTML = '';
      }
    }

    const stBox = document.getElementById('sie-excel-status');
    if (stBox) stBox.innerHTML = '';
    renderSupplyItemsEditorBody_();
    modal.style.display = 'flex';
  };

  window.exportSupplyEditorExcel = async function () {
    const ed = window._supplyItemsEditorState;
    if (!ed || !ed.itemRef) return;
    if (!window.BillItemsExcel) {
      Swal.fire('ไม่พบโมดูล Excel', 'กรุณากด Ctrl+Shift+R เพื่อรีเฟรชหน้าเว็บครับ', 'warning');
      return;
    }
    const btn = document.getElementById('btn-sie-export-xlsx');
    const origHtml = btn ? btn.innerHTML : '';
    if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> กำลังสร้าง...'; }
    try {
      const origOnly = ed.existingRows.filter(r => !r.isAdded);
      const addedAll = [
        ...ed.existingRows.filter(r => r.isAdded && !r._delete),
        ...ed.newRows.filter(r => String(r.name || '').trim() !== '')
      ];
      const res = await window.BillItemsExcel.exportTemplate({
        reqId: ed.reqId,
        projectName: ed.itemRef.projectName || '-',
        totalAmount: Number(ed.itemRef.grandTotal) || 0,
        vatAmount: Number(ed.vatAmount) || 0,
        originalItems: origOnly,
        addedItems: addedAll,
        allowEditOrigNumbers: true
      });
      const stBox = document.getElementById('sie-excel-status');
      if (stBox) {
        stBox.innerHTML = `<div style="padding:7px 11px; border-radius:7px; background:#eafaf1; border:1px solid #82e0aa; color:#1e8449; font-size:0.8rem;">
          <i class="fas fa-check-circle"></i> ดาวน์โหลดไฟล์ <b>${escSup_(res.fileName)}</b> แล้ว — เมื่อกรอกเสร็จกดปุ่ม <b>"นำเข้า Excel (.xlsx)"</b> เพื่ออัปเดตตารางนี้ได้เลยครับ
        </div>`;
      }
    } catch (err) {
      Swal.fire('ผิดพลาด', err.message || 'ส่งออก Excel ไม่สำเร็จ', 'error');
    } finally {
      if (btn) { btn.disabled = false; btn.innerHTML = origHtml; }
    }
  };

  window.importSupplyEditorExcel = async function (event) {
    const ed = window._supplyItemsEditorState;
    const inp = event && event.target;
    const file = inp && inp.files && inp.files[0];
    if (inp) inp.value = '';
    if (!ed || !file) return;
    if (!window.BillItemsExcel) {
      Swal.fire('ไม่พบโมดูล Excel', 'กรุณากด Ctrl+Shift+R เพื่อรีเฟรชหน้าเว็บครับ', 'warning');
      return;
    }
    const stBox = document.getElementById('sie-excel-status');
    try {
      const origOnly = ed.existingRows.filter(r => !r.isAdded);
      const parsed = await window.BillItemsExcel.importFile(file, {
        reqId: ed.reqId,
        originalItems: origOnly,
        defaultAddedNote: 'เพิ่มรายการซื้อจริงโดยงานพัสดุ'
      });

      // 1. อัปเดตรายการเดิม (status, qty, unit, price, note)
      const updMap = {};
      parsed.originalUpdates.forEach(u => { updMap[u.name] = u; });
      ed.existingRows.forEach(r => {
        if (r.isAdded) return;
        const u = updMap[r.originalName];
        if (u) {
          r.status = u.status;
          r.note = u.note;
          if (u.qty !== undefined && u.qty > 0) r.qty = u.qty;
          if (u.unit) r.unit = u.unit;
          if (u.price !== undefined && u.price >= 0) r.price = u.price;
        }
      });

      // 2. ซิงก์รายการเพิ่มเติมที่เคยบันทึกไว้แล้ว + รายการใหม่จากตารางที่ 2
      const existingAddedByName = {};
      ed.existingRows.forEach(r => {
        if (r.isAdded) {
          r._delete = true; // มาร์กลบชั่วคราว ถ้ายังอยู่ใน Excel จะปลดคืนให้
          if (!existingAddedByName[r.originalName]) existingAddedByName[r.originalName] = [];
          existingAddedByName[r.originalName].push(r);
        }
      });

      const freshNewRows = [];
      parsed.addedItems.forEach(ad => {
        const pool = existingAddedByName[ad.name];
        if (pool && pool.length > 0) {
          const matchRow = pool.shift();
          matchRow._delete = false;
          matchRow.name = ad.name;
          matchRow.qty = ad.qty;
          matchRow.unit = ad.unit;
          matchRow.price = ad.price;
          matchRow.note = ad.note;
        } else {
          freshNewRows.push({
            nid: Date.now() + Math.floor(Math.random() * 100000),
            name: ad.name,
            qty: ad.qty,
            unit: ad.unit,
            price: ad.price,
            note: ad.note,
            fundingSource: ed.fallbackSrc
          });
        }
      });
      ed.newRows = freshNewRows;

      renderSupplyItemsEditorBody_();

      const autoFlipNote = parsed.autoFlippedOriginals.length > 0
        ? `<br><span style="color:#7d6608;"><i class="fas fa-magic"></i> ปรับสถานะรายการเดิมที่ถูกแจงย่อยให้อัตโนมัติ: <b>${escSup_(parsed.autoFlippedOriginals.join(', '))}</b></span>`
        : '';
      if (stBox) {
        stBox.innerHTML = `<div style="padding:8px 12px; border-radius:7px; background:#eafaf1; border:1.5px solid #27ae60; color:#145a32; font-size:0.81rem; line-height:1.45;">
          <b><i class="fas fa-check-circle"></i> นำเข้าจาก Excel สำเร็จ!</b> (แจงย่อย ${parsed.summary.splitOrigCount} • ยกเลิก ${parsed.summary.cancelledCount} • รายการเพิ่มเติม ${parsed.summary.addedCount} รายการ) — ตรวจสอบส่วนต่างด้านล่างแล้วกดปุ่มสีเขียว <b>"บันทึกลงชีต"</b> ได้เลยครับ${autoFlipNote}
        </div>`;
      }
    } catch (err) {
      if (stBox) {
        stBox.innerHTML = `<div style="padding:8px 12px; border-radius:7px; background:#fdedec; border:1px solid #f5b7b1; color:#c0392b; font-size:0.81rem; white-space:pre-line;">
          <b><i class="fas fa-exclamation-triangle"></i> นำเข้าไม่สำเร็จ:</b> ${escSup_(err.message)}
        </div>`;
      }
    }
  };

  window.closeSupplyItemsEditorModal = function () {
    const modal = document.getElementById('supplyItemsEditorModal');
    if (modal) modal.style.display = 'none';
  };

  function updateSupplyItemsEditorLiveBar_() {
    const ed = window._supplyItemsEditorState;
    const bar = document.getElementById('sie-live-bar');
    if (!ed || !bar) return;

    const exSum = ed.existingRows.reduce((acc, r) => {
      if (r._delete || r.status === 'ยกเลิก' || r.status === 'แจงย่อยแล้ว') return acc;
      return acc + ((parseFloat(r.qty) || 0) * (parseFloat(r.price) || 0));
    }, 0);
    const newSum = ed.newRows.reduce((acc, r) => acc + ((parseFloat(r.qty) || 0) * (parseFloat(r.price) || 0)), 0);
    const totalItems = Number((exSum + newSum + ed.vatAmount).toFixed(2));
    const diff = Number((ed.billedAmt - totalItems).toFixed(2));
    const isBalanced = ed.billedAmt > 0 && Math.abs(diff) < 0.01;

    bar.innerHTML = `
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(180px, 1fr)); gap:8px;">
        <div style="background:#fff; border:1px solid #d5dbdb; border-left:4px solid #2980b9; border-radius:8px; padding:8px 12px;">
          <div style="font-size:0.74rem; color:#64748b;">ยอดบิลจริงรวม (เป้าหมาย)</div>
          <div style="font-size:1.15rem; font-weight:700; color:#2980b9;">${fmtSup2_(ed.billedAmt)} บ.</div>
        </div>
        <div style="background:#fff; border:1px solid #d5dbdb; border-left:4px solid #8e44ad; border-radius:8px; padding:8px 12px;">
          <div style="font-size:0.74rem; color:#64748b;">ผลรวมรายการในตารางนี้${ed.vatAmount > 0 ? ' (รวม VAT)' : ''}</div>
          <div style="font-size:1.15rem; font-weight:700; color:#6c3483;">${fmtSup2_(totalItems)} บ.</div>
        </div>
        <div style="background:${isBalanced ? '#eafaf1' : '#fff4e5'}; border:1.5px solid ${isBalanced ? '#82e0aa' : '#f5b041'}; border-radius:8px; padding:8px 12px;">
          <div style="font-size:0.74rem; color:#64748b;">ส่วนต่าง (บิลจริง - ตาราง)</div>
          <div style="font-size:1.15rem; font-weight:700; color:${isBalanced ? '#1e8449' : '#c0392b'};">
            ${ed.billedAmt > 0
              ? (isBalanced ? '✓ 0.00 บ. (ตรงพอดี!)' : `${diff > 0 ? '+' : ''}${fmtSup2_(diff)} บ.`)
              : '- (ยังไม่มียอดบิล)'}
          </div>
        </div>
      </div>`;
  }

  function renderSupplyItemsEditorBody_() {
    const ed = window._supplyItemsEditorState;
    if (!ed) return;

    const tbody = document.getElementById('sie-existing-tbody');
    if (tbody) {
      tbody.innerHTML = ed.existingRows.map(r => {
        const isStrike = r._delete || r.status === 'ยกเลิก' || r.status === 'แจงย่อยแล้ว';
        const lineSub = (parseFloat(r.qty) || 0) * (parseFloat(r.price) || 0);
        return `
          <tr style="border-bottom:1px solid #eef2f7; background:${r._delete ? '#fdedec' : (r.isAdded ? '#fef9e7' : (isStrike ? '#f8f9fa' : '#fff'))}; opacity:${isStrike ? '0.68' : '1'};">
            <td style="padding:6px 8px;">
              <input type="text" value="${escSup_(r.name)}" oninput="updateSupplyEdExField_('${r.uid}','name',this.value)" style="width:100%; padding:4px 6px; border:1px solid ${(!r.isAdded && String(r.name || '').trim() !== r.originalName) ? '#8e44ad' : '#cbd5e1'}; border-radius:4px; font-family:'Kanit'; font-size:0.82rem; box-sizing:border-box; ${isStrike ? 'text-decoration:line-through; color:#7f8c8d;' : 'color:#2c3e50; font-weight:500;'}">
              ${r.isAdded ? '<span style="display:inline-block; background:#f39c12; color:#fff; font-size:0.68rem; padding:0 5px; border-radius:4px; margin-top:2px;">เพิ่มเติม</span>' : ''}
              ${(!r.isAdded && String(r.name || '').trim() !== r.originalName) ? `<div style="font-size:0.7rem; color:#6c3483; margin-top:2px;">เดิม: ${escSup_(r.originalName)} <button type="button" onclick="resetSupplyEdExName_('${r.uid}')" style="border:none; background:none; color:#2980b9; cursor:pointer; font-family:'Kanit'; font-size:0.7rem; text-decoration:underline; padding:0 3px;">↺ คืนชื่อเดิม</button></div>` : ''}
            </td>
            <td style="padding:6px 5px; text-align:center;">
              <input type="number" step="any" min="0" value="${r.qty}" oninput="updateSupplyEdExField_('${r.uid}','qty',this.value)" style="width:62px; padding:4px; border:1px solid #cbd5e1; border-radius:4px; text-align:center; font-family:'Kanit'; font-size:0.82rem;">
            </td>
            <td style="padding:6px 5px; text-align:center;">
              <input type="text" value="${escSup_(r.unit)}" oninput="updateSupplyEdExField_('${r.uid}','unit',this.value)" style="width:66px; padding:4px; border:1px solid #cbd5e1; border-radius:4px; text-align:center; font-family:'Kanit'; font-size:0.82rem;">
            </td>
            <td style="padding:6px 5px; text-align:right;">
              <input type="number" step="0.01" min="0" value="${r.price}" oninput="updateSupplyEdExField_('${r.uid}','price',this.value)" style="width:90px; padding:4px; border:1px solid #cbd5e1; border-radius:4px; text-align:right; font-family:'Kanit'; font-size:0.82rem;">
            </td>
            <td id="sie-ex-sub-${r.uid}" style="padding:6px 8px; text-align:right; font-weight:700; color:${isStrike ? '#95a5a6' : '#c0392b'};">
              ${fmtSup2_(lineSub)}
            </td>
            <td style="padding:6px 8px; text-align:center;">
              ${r.isAdded ? `
                <button type="button" onclick="toggleDeleteSupplyEdEx_('${r.uid}')" style="background:${r._delete ? '#eafaf1' : '#fdedec'}; color:${r._delete ? '#1e8449' : '#c0392b'}; border:1px solid ${r._delete ? '#a9dfbf' : '#f5b7b1'}; border-radius:6px; padding:4px 9px; font-family:'Kanit'; font-size:0.76rem; cursor:pointer; font-weight:600;">
                  ${r._delete ? '↺ คืนค่า' : '✕ ลบแถวนี้'}
                </button>
              ` : `
                <select onchange="updateSupplyEdExField_('${r.uid}','status',this.value)" style="padding:4px 6px; border:1px solid #cbd5e1; border-radius:6px; font-family:'Kanit'; font-size:0.78rem; background:#fff;">
                  <option value="ปกติ" ${r.status === 'ปกติ' ? 'selected' : ''}>✓ ปกติ</option>
                  <option value="แจงย่อยแล้ว" ${r.status === 'แจงย่อยแล้ว' ? 'selected' : ''}>↳ แจงย่อยแล้ว</option>
                  <option value="ยกเลิก" ${r.status === 'ยกเลิก' ? 'selected' : ''}>✕ ยกเลิก (ไม่ได้ซื้อ)</option>
                </select>
              `}
            </td>
          </tr>`;
      }).join('') || '<tr><td colspan="6" style="padding:14px; text-align:center; color:#95a5a6;">ไม่มีรายการเดิม</td></tr>';
    }

    const newWrap = document.getElementById('sie-new-rows-wrap');
    if (newWrap) {
      if (ed.newRows.length === 0) {
        newWrap.innerHTML = `<div style="text-align:center; padding:12px; color:#7f8c8d; font-size:0.83rem;">ยังไม่มีรายการทำเพิ่ม — กดปุ่ม <b>"+ เพิ่มรายการใหม่"</b> ด้านขวาบนเพื่อเพิ่มรายการจากใบเสร็จ</div>`;
      } else {
        newWrap.innerHTML = ed.newRows.map(nr => {
          const nSub = (parseFloat(nr.qty) || 0) * (parseFloat(nr.price) || 0);
          return `
            <div style="display:grid; grid-template-columns: 2.3fr 0.65fr 0.75fr 0.95fr 0.85fr auto; gap:6px; align-items:center; padding:6px; margin-bottom:6px; background:#fef9e7; border:1px solid #f7dc6f; border-radius:7px;">
              <input type="text" value="${escSup_(nr.name)}" oninput="updateSupplyEdNewField_(${nr.nid},'name',this.value)" placeholder="ชื่อรายการที่ทำเพิ่ม / ซื้อเพิ่ม *" style="padding:5px 7px; border:1px solid #cbd5e1; border-radius:5px; font-family:'Kanit'; font-size:0.82rem;">
              <input type="number" step="any" min="0" value="${nr.qty}" oninput="updateSupplyEdNewField_(${nr.nid},'qty',this.value)" placeholder="จำนวน" style="padding:5px; border:1px solid #cbd5e1; border-radius:5px; font-family:'Kanit'; font-size:0.82rem; text-align:center;">
              <input type="text" value="${escSup_(nr.unit)}" oninput="updateSupplyEdNewField_(${nr.nid},'unit',this.value)" placeholder="หน่วย" style="padding:5px; border:1px solid #cbd5e1; border-radius:5px; font-family:'Kanit'; font-size:0.82rem;">
              <input type="number" step="0.01" min="0" value="${nr.price}" oninput="updateSupplyEdNewField_(${nr.nid},'price',this.value)" placeholder="ราคา/หน่วย *" style="padding:5px; border:1px solid #cbd5e1; border-radius:5px; font-family:'Kanit'; font-size:0.82rem; text-align:right;">
              <span id="sie-new-sub-${nr.nid}" style="font-size:0.8rem; font-weight:700; color:#c0392b; text-align:right; white-space:nowrap;">${fmtSup2_(nSub)} ฿</span>
              <button type="button" onclick="deleteSupplyEdNewRow_(${nr.nid})" style="background:#fdedec; color:#c0392b; border:1px solid #f5b7b1; border-radius:5px; padding:5px 8px; cursor:pointer; font-size:0.78rem;">✕</button>
            </div>`;
        }).join('');
      }
    }

    updateSupplyItemsEditorLiveBar_();
  }

  window.resetSupplyEdExName_ = function (uid) {
    const ed = window._supplyItemsEditorState;
    if (!ed) return;
    const r = ed.existingRows.find(x => x.uid === uid);
    if (r) { r.name = r.originalName; renderSupplyItemsEditorBody_(); }
  };

  window.updateSupplyEdExField_ = function (uid, field, val) {
    const ed = window._supplyItemsEditorState;
    if (!ed) return;
    const r = ed.existingRows.find(x => x.uid === uid);
    if (!r) return;
    r[field] = val;
    if (field === 'status') {
      renderSupplyItemsEditorBody_();
    } else {
      const subEl = document.getElementById('sie-ex-sub-' + uid);
      if (subEl) subEl.textContent = fmtSup2_((parseFloat(r.qty) || 0) * (parseFloat(r.price) || 0));
      updateSupplyItemsEditorLiveBar_();
    }
  };

  window.toggleDeleteSupplyEdEx_ = function (uid) {
    const ed = window._supplyItemsEditorState;
    if (!ed) return;
    const r = ed.existingRows.find(x => x.uid === uid);
    if (r) { r._delete = !r._delete; renderSupplyItemsEditorBody_(); }
  };

  window.addSupplyEditorNewItemRow = function () {
    const ed = window._supplyItemsEditorState;
    if (!ed) return;
    ed.newRows.push({
      nid: Date.now() + Math.floor(Math.random() * 1000),
      name: '',
      qty: 1,
      unit: 'งาน',
      price: '',
      note: 'เพิ่มรายการซื้อจริงโดยงานพัสดุ',
      fundingSource: ed.fallbackSrc
    });
    renderSupplyItemsEditorBody_();
  };

  window.updateSupplyEdNewField_ = function (nid, field, val) {
    const ed = window._supplyItemsEditorState;
    if (!ed) return;
    const r = ed.newRows.find(x => x.nid === Number(nid));
    if (!r) return;
    r[field] = val;
    if (field === 'qty' || field === 'price') {
      const subEl = document.getElementById('sie-new-sub-' + nid);
      if (subEl) subEl.textContent = fmtSup2_((parseFloat(r.qty) || 0) * (parseFloat(r.price) || 0)) + ' ฿';
    }
    updateSupplyItemsEditorLiveBar_();
  };

  window.deleteSupplyEdNewRow_ = function (nid) {
    const ed = window._supplyItemsEditorState;
    if (!ed) return;
    ed.newRows = ed.newRows.filter(x => x.nid !== Number(nid));
    renderSupplyItemsEditorBody_();
  };

  window.saveSupplyItemsEditorChanges = function () {
    const ed = window._supplyItemsEditorState;
    if (!ed) return;

    for (let i = 0; i < ed.newRows.length; i++) {
      const nr = ed.newRows[i];
      if (!String(nr.name || '').trim()) {
        Swal.fire({ icon: 'warning', title: 'ข้อมูลไม่ครบ', text: `รายการทำเพิ่มแถวที่ ${i + 1}: กรุณากรอกชื่อรายการ (หรือกด ✕ ลบออก)`, customClass: { container: 'kanit-font' } });
        return;
      }
      if (nr.price === '' || isNaN(parseFloat(nr.price)) || parseFloat(nr.price) < 0) {
        Swal.fire({ icon: 'warning', title: 'ราคาไม่ถูกต้อง', text: `รายการ "${nr.name}": กรุณาระบุราคาต่อหน่วยให้ถูกต้อง`, customClass: { container: 'kanit-font' } });
        return;
      }
    }

    for (let i = 0; i < ed.existingRows.length; i++) {
      const er = ed.existingRows[i];
      if (!er._delete && !String(er.name || '').trim()) {
        Swal.fire({ icon: 'warning', title: 'ชื่อรายการว่าง', text: `แถว "${er.originalName}": กรุณาระบุชื่อ/รายละเอียดรายการให้ครบครับ`, customClass: { container: 'kanit-font' } });
        return;
      }
    }

    const modifiedOriginals = ed.existingRows
      .filter(r => !r._delete)
      .map(r => {
        const cleanNewName = String(r.name || '').trim() || r.originalName;
        const isRenamed = cleanNewName !== r.originalName;
        let finalNote = String(r.note || '').trim() || (r.status === 'ยกเลิก' ? 'ไม่ได้จัดซื้อ' : (r.status === 'แจงย่อยแล้ว' ? 'แจงรายละเอียดรายการย่อย' : ''));
        if (!r.isAdded && isRenamed && !finalNote.includes(`เดิม: ${r.originalName}`)) {
          const tag = `ปรับรายละเอียด (เดิม: ${r.originalName})`;
          finalNote = finalNote ? `${tag} • ${finalNote}` : tag;
        }
        return {
          originalName: r.originalName,
          name: r.originalName,
          newName: isRenamed ? cleanNewName : undefined,
          qty: parseFloat(r.qty) || 1,
          unit: String(r.unit || 'รายการ').trim(),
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
      unit: String(nr.unit || 'รายการ').trim(),
      price: parseFloat(nr.price) || 0,
      fundingSource: nr.fundingSource || ed.fallbackSrc,
      note: nr.note || 'เพิ่มรายการซื้อจริงโดยงานพัสดุ'
    }));

    const btn = document.getElementById('btn-save-supply-items');
    if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> กำลังบันทึก...'; }

    google.script.run
      .withSuccessHandler(function (res) {
        if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fas fa-save"></i> บันทึกลงชีตและอัปเดตตาราง Excel ทันที'; }
        if (!res || !res.success) {
          Swal.fire('ผิดพลาด', (res && res.message) || 'บันทึกไม่สำเร็จ', 'error');
          return;
        }
        if (Array.isArray(res.items) && ed.itemRef) {
          ed.itemRef.items = res.items;
        }
        try {
          sessionStorage.removeItem('SOPON_SUPPLY_INBOX_70');
          sessionStorage.removeItem('SOPON_SUPPLY_INBOX_69');
        } catch (e) {}

        closeSupplyItemsEditorModal();
        if (typeof window.refreshSupplyCleanExcelView === 'function') {
          window.refreshSupplyCleanExcelView();
        }
        Swal.fire({
          icon: 'success',
          title: 'อัปเดตรายการเรียบร้อย!',
          text: 'บันทึกลง Disbursement_Items และอัปเดตตาราง Excel เรียบร้อยแล้วครับ',
          timer: 1800,
          showConfirmButton: false,
          customClass: { container: 'kanit-font' }
        });
      })
      .withFailureHandler(function (err) {
        if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fas fa-save"></i> บันทึกลงชีตและอัปเดตตาราง Excel ทันที'; }
        Swal.fire('ผิดพลาด', err.message || 'ไม่สามารถบันทึกได้', 'error');
      })
      .updateDisbursementItemsForClearance(ed.reqId, {
        hasChanges: true,
        modifiedOriginals: modifiedOriginals,
        deletedAddedNames: deletedAddedNames,
        addedItems: addedItems
      });
  };
})();
