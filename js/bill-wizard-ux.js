// ==========================================================================
// 📦 Module: js/bill-wizard-ux.js
// ✨ ระบบแนบบิล & แก้ไขบิลโฉมใหม่ (3 ขั้นตอนยึดใบเสร็จจริงเป็นหลัก — Receipt-First UX)
//    1. แนบหลักฐาน & กรอกยอดสุทธิท้ายบิล (แยกบิลร้านค้า vs งานจ้างไม่มีบิลชัดเจน)
//    2. จับคู่รายการ + สวิตช์ VAT แยกรายบิล + Smart VAT 7% Detector + แก้จำนวน/ราคาตรงบรรทัด + Excel
//    3. สรุปก่อนส่ง + ถามจัดการรายการที่เหลือครั้งเดียว (ไม่ได้ซื้อ vs รอบิลเพิ่ม)
//    - รองรับทั้งคอมพิวเตอร์ (Modal) และมือถือ/iPad (เต็มจอ) จากโค้ดชุดเดียวกัน
// ==========================================================================

(function () {
  if (window.__BILL_WIZARD_UX_V3_LOADED__) return;
  window.__BILL_WIZARD_UX_V3_LOADED__ = true;

  // --------------------------------------------------------------------------
  // CSS สำหรับหน้าต่างแนบบิล 3 ขั้นตอน (Responsive: Modal บนคอมฯ / เต็มจอบนมือถือ)
  // --------------------------------------------------------------------------
  function injectStyles_() {
    if (document.getElementById('bill-ux3-styles')) return;
    const style = document.createElement('style');
    style.id = 'bill-ux3-styles';
    style.textContent = `
      .swal2-container {
        z-index: 100200 !important;
      }
      .bux-overlay {
        display: none;
        position: fixed;
        inset: 0;
        z-index: 95000;
        background: rgba(15, 23, 42, 0.7);
        justify-content: center;
        align-items: center;
        padding: 16px;
        box-sizing: border-box;
        font-family: 'Kanit', sans-serif;
      }
      .bux-shell {
        background: #f4f6f9;
        width: 100%;
        max-width: 860px;
        max-height: 93vh;
        border-radius: 16px;
        overflow: hidden;
        display: flex;
        flex-direction: column;
        box-shadow: 0 20px 50px rgba(0, 0, 0, 0.35);
      }
      @media (max-width: 719px) {
        .bux-overlay { padding: 0; }
        .bux-shell {
          max-width: 100%;
          height: 100%;
          max-height: 100vh;
          border-radius: 0;
        }
      }
      .bux-header {
        background: linear-gradient(135deg, #5b2c6f, #8e44ad);
        color: #fff;
        padding: 13px 16px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        flex-shrink: 0;
      }
      .bux-stepper {
        background: #fff;
        padding: 10px 14px;
        border-bottom: 1px solid #e2e8f0;
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 8px;
        flex-shrink: 0;
      }
      .bux-step-btn {
        border: 1.5px solid #e2e8f0;
        background: #f8fafc;
        color: #64748b;
        border-radius: 10px;
        padding: 7px 6px;
        font-family: 'Kanit', sans-serif;
        font-size: 0.82rem;
        font-weight: 500;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        transition: 0.15s;
      }
      .bux-step-btn .bux-step-num {
        width: 21px;
        height: 21px;
        border-radius: 50%;
        background: #cbd5e1;
        color: #fff;
        font-size: 0.74rem;
        font-weight: 700;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .bux-step-btn.active {
        background: #f5eef8;
        border-color: #8e44ad;
        color: #5b2c6f;
        font-weight: 700;
      }
      .bux-step-btn.active .bux-step-num {
        background: #8e44ad;
      }
      .bux-step-btn.done {
        background: #eafaf1;
        border-color: #82e0aa;
        color: #1e8449;
      }
      .bux-step-btn.done .bux-step-num {
        background: #27ae60;
      }
      .bux-body {
        flex: 1;
        overflow-y: auto;
        padding: 14px 16px 20px 16px;
        -webkit-overflow-scrolling: touch;
      }
      .bux-footer {
        background: #fff;
        border-top: 1px solid #e2e8f0;
        padding: 11px 16px calc(11px + env(safe-area-inset-bottom)) 16px;
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
        flex-shrink: 0;
        box-shadow: 0 -3px 12px rgba(0,0,0,0.05);
      }
      .bux-card {
        background: #fff;
        border: 1px solid #dce1e7;
        border-radius: 13px;
        padding: 14px;
        margin-bottom: 12px;
        box-shadow: 0 2px 6px rgba(15, 23, 42, 0.04);
      }
      .bux-input {
        width: 100%;
        min-height: 42px;
        padding: 8px 11px;
        border: 1.5px solid #cbd5e1;
        border-radius: 9px;
        font-family: 'Kanit', sans-serif;
        font-size: 15px;
        color: #1e293b;
        background: #fff;
        box-sizing: border-box;
        outline: none;
      }
      .bux-input:focus {
        border-color: #8e44ad;
        box-shadow: 0 0 0 3px rgba(142, 68, 173, 0.13);
      }
      .bux-btn {
        min-height: 44px;
        padding: 8px 16px;
        border: none;
        border-radius: 10px;
        font-family: 'Kanit', sans-serif;
        font-size: 0.92rem;
        font-weight: 700;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 7px;
        transition: 0.15s;
      }
      .bux-btn:disabled {
        opacity: 0.55;
        cursor: not-allowed;
      }
      .bux-vat-pill {
        flex: 1;
        min-width: 170px;
        padding: 8px 10px;
        border-radius: 9px;
        border: 1.5px solid #cbd5e1;
        background: #fff;
        color: #475569;
        font-family: 'Kanit', sans-serif;
        font-size: 0.82rem;
        font-weight: 500;
        cursor: pointer;
        display: flex;
        align-items: center;
        gap: 7px;
        text-align: left;
      }
      .bux-vat-pill.active-inc {
        border-color: #27ae60;
        background: #eafaf1;
        color: #145a32;
        font-weight: 700;
      }
      .bux-vat-pill.active-exc {
        border-color: #2980b9;
        background: #ebf5fb;
        color: #1b4f72;
        font-weight: 700;
      }
      .bux-item-row {
        border: 1.5px solid #e2e8f0;
        border-radius: 10px;
        padding: 9px 11px;
        margin-bottom: 7px;
        background: #fff;
        transition: 0.12s;
      }
      .bux-item-row.checked {
        border-color: #8e44ad;
        background: #fbf8fd;
      }
      .bux-item-row.locked {
        border-color: #e2e8f0;
        background: #f1f5f9;
        opacity: 0.68;
      }
      .bux-mini-inp {
        padding: 5px 7px;
        border: 1.5px solid #d4ac0d;
        border-radius: 7px;
        font-family: 'Kanit', sans-serif;
        font-size: 0.88rem;
        font-weight: 700;
        background: #fff;
        color: #1e293b;
        box-sizing: border-box;
        outline: none;
      }
      .bux-mini-inp:focus {
        border-color: #8e44ad;
      }
    `;
    document.head.appendChild(style);
  }

  // --------------------------------------------------------------------------
  // Helpers (Formatting, Escape, HEIC Conversion, Compression, GAS Promise)
  // --------------------------------------------------------------------------
  function esc_(s) {
    return String(s === undefined || s === null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function fmt_(n) {
    const num = Number(n) || 0;
    return (Math.abs(num % 1) < 0.005)
      ? num.toLocaleString('th-TH', { maximumFractionDigits: 0 })
      : num.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function fmt2_(n) {
    return (Number(n) || 0).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function itemTotal_(it) {
    return Number(((parseFloat(it && it.qty) || 0) * (parseFloat(it && it.price) || 0)).toFixed(2));
  }

  const COMMON_UNITS_ = [
    'ถัง', 'แกลลอน', 'กระป๋อง', 'ถุง', 'กระสอบ', 'เส้น', 'ท่อน', 'แผ่น', 'บาน', 'ลูก',
    'ม้วน', 'กล่อง', 'ลัง', 'แพ็ค', 'ชุด', 'ชิ้น', 'อัน', 'เครื่อง', 'ตัว', 'ด้าม',
    'ขวด', 'หลอด', 'ตลับ', 'ห่อ', 'ซอง', 'เล่ม', 'ใบ', 'โหล',
    'กิโลกรัม', 'ลิตร', 'เมตร', 'ตารางเมตร', 'คิว', 'งาน', 'รายการ', 'คน', 'มื้อ', 'ครั้ง'
  ];

  function isOrigNameChanged_(it) {
    if (!it || !it.isOriginal) return false;
    const orig = String(it.origName !== undefined ? it.origName : (it.name || '')).trim();
    const cur = String(it.name || '').trim();
    return cur !== orig;
  }

  function isOrigQpChanged_(it) {
    if (!it || !it.isOriginal) return false;
    const qDiff = Math.abs((parseFloat(it.qty) || 0) - (Number(it.origQty) || 0));
    const pDiff = Math.abs((parseFloat(it.price) || 0) - (Number(it.origPrice) || 0));
    const uDiff = String(it.unit || '').trim() !== String(it.origUnit !== undefined ? it.origUnit : (it.unit || '')).trim();
    return qDiff > 0.0001 || pDiff > 0.005 || uDiff || isOrigNameChanged_(it);
  }

  function isHeic_(file) {
    if (!file) return false;
    const n = String(file.name || '').toLowerCase();
    const t = String(file.type || '').toLowerCase();
    return t.includes('heic') || t.includes('heif') || /\.(heic|heif)$/i.test(n);
  }

  function isImage_(file) {
    if (!file) return false;
    const n = String(file.name || '').toLowerCase();
    const t = String(file.type || '').toLowerCase();
    return t.startsWith('image/') || /\.(jpe?g|png|gif|webp|bmp|heic|heif)$/i.test(n);
  }

  async function normalizeFile_(file) {
    if (!file) return file;
    if (!isHeic_(file)) return file;
    if (typeof window.normalizeUploadFile_ === 'function') {
      return await window.normalizeUploadFile_(file);
    }
    const jpgName = String(file.name || 'photo.heic').replace(/\.(heic|heif)$/i, '') + '.jpg';
    if (typeof window.heic2any === 'function') {
      try {
        const conv = await window.heic2any({ blob: file, toType: 'image/jpeg', quality: 0.82 });
        const blob = Array.isArray(conv) ? conv[0] : conv;
        return new File([blob], jpgName, { type: 'image/jpeg', lastModified: Date.now() });
      } catch (e) { console.warn('heic2any fallback:', e); }
    }
    throw new Error(`ไม่สามารถแปลงรูป iPhone (${file.name}) ได้อัตโนมัติ กรุณาแปลงเป็น JPG ก่อนแนบครับ`);
  }

  async function compressToBase64_(rawFile) {
    const file = await normalizeFile_(rawFile);
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('อ่านไฟล์ไม่สำเร็จ: ' + file.name));
      reader.onload = (e) => {
        if (!isImage_(file)) {
          resolve({
            base64: e.target.result.split(',')[1],
            mimeType: file.type || 'application/pdf',
            name: file.name
          });
          return;
        }
        const img = new Image();
        img.onerror = () => reject(new Error('แปลงรูปไม่สำเร็จ: ' + file.name));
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
  }

  function callGas_(fnName, ...args) {
    return new Promise((resolve, reject) => {
      google.script.run
        .withSuccessHandler(res => (res && res.success) ? resolve(res) : reject(new Error((res && res.message) || 'บันทึกไม่สำเร็จ')))
        .withFailureHandler(err => reject(err))
        [fnName](...args);
    });
  }

  function refreshParentDashboard_() {
    if (typeof loadDisbursementDashboardData === 'function') loadDisbursementDashboardData();
    else if (typeof loadMobileDashboard === 'function') loadMobileDashboard();
    else location.reload();
  }

  function openHelpForBills_() {
    if (typeof openHelpTopicFloating === 'function') openHelpTopicFloating('bills');
    else if (typeof openMobileBillHelp === 'function') openMobileBillHelp('bills');
    else window.open('./help.html?topic=bills', '_blank');
  }

  function previewBillMedia_(bill) {
    if (!bill) return;
    if (bill.previewUrl) {
      Swal.fire({
        imageUrl: bill.previewUrl,
        imageAlt: (bill.file && bill.file.name) || 'รูปบิล',
        title: (bill.file && bill.file.name) || 'ตรวจสอบรูปบิล',
        width: 680,
        confirmButtonText: 'ปิด',
        confirmButtonColor: '#8e44ad',
        customClass: { container: 'kanit-font' }
      });
    } else if (bill.file) {
      const u = URL.createObjectURL(bill.file);
      window.open(u, '_blank');
    }
  }

  // --------------------------------------------------------------------------
  // 🧠 Core Calculation & Smart VAT 7% Detector
  // --------------------------------------------------------------------------
  function normItemText_(s) {
    return String(s === undefined || s === null ? '' : s).replace(/\s+/g, ' ').trim();
  }

  function escapeRegex_(s) {
    return String(s || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function matchItemNameInBillText_(itemName, matchedItemsRaw) {
    const target = normItemText_(itemName);
    const raw = normItemText_(matchedItemsRaw);
    if (!target || !raw || raw === '-' || raw === 'ไม่ได้ระบุ') return false;

    const parts = raw.split(',').map(p => p.trim()).filter(Boolean);
    if (parts.includes(target)) return true;

    // รองรับชื่อรายการที่มีเครื่องหมายจุลภาค (,) อยู่ในชื่อสินค้าเอง
    if (target.includes(',')) {
      const re = new RegExp('(?:^|,\\s*)' + escapeRegex_(target) + '(?:\\s*,|$)');
      if (re.test(raw)) return true;
    }
    return false;
  }

  function buildPreviouslyBilledMap_(items, existingBills) {
    const prevMap = {};
    (existingBills || []).forEach((b, idx) => {
      const matchedRaw = b && b.matchedItems;
      if (!matchedRaw) return;
      const url = String(b.url || '').trim();
      const info = {
        billIndex: idx + 1,
        billId: String(b.billId || '').trim(),
        actualAmount: Number(b.actualAmount) || 0,
        url: url,
        isNoBill: !url || url === 'NO_BILL' || !url.startsWith('http')
      };
      (items || []).forEach(it => {
        if (!it || prevMap[it.uid]) return;
        if (matchItemNameInBillText_(it.name, matchedRaw)) {
          prevMap[it.uid] = info;
        }
      });
    });
    return prevMap;
  }

  function getActiveItems_(st) {
    return (st.items || []).filter(it => it.status !== 'ยกเลิก' && it.status !== 'แจงย่อยแล้ว');
  }

  function getUnbilledActiveItems_(st) {
    const prevMap = (st && st.previouslyBilledMap) || {};
    return getActiveItems_(st).filter(it => !prevMap[it.uid]);
  }

  function loadExistingBillsForWizard_(st) {
    return new Promise((resolve) => {
      if (!st || !st.reqId || typeof google === 'undefined' || !google.script || !google.script.run) {
        if (st) st.existingBillsLoaded = true;
        resolve([]);
        return;
      }
      google.script.run
        .withSuccessHandler(bills => {
          const list = Array.isArray(bills) ? bills : [];
          if (wzState_ === st) {
            st.existingBills = list;
            st.previouslyBilledMap = buildPreviouslyBilledMap_(st.items, list);
            st.existingBillsLoaded = true;
            // อัปเดตแถบแจ้งเตือนบิลเดิมในหน้า 1 แบบไม่รบกวนช่องที่กำลังพิมพ์
            if (st.step === 1) {
              const banner = document.getElementById('bux-s1-prev-banner');
              if (banner) banner.innerHTML = buildStep1PrevBillsBannerHtml_(st);
            }
          }
          resolve(list);
        })
        .withFailureHandler(err => {
          console.warn('loadExistingBillsForWizard_ warning:', err);
          if (wzState_ === st) {
            st.existingBillsLoaded = true;
            st.existingBillsLoadFailed = true;
            if (st.step === 1) {
              const banner = document.getElementById('bux-s1-prev-banner');
              if (banner) banner.innerHTML = '';
            }
          }
          resolve([]);
        })
        .getDisbursementBillsByReqId(st.reqId);
    });
  }

  function buildStep1PrevBillsBannerHtml_(st) {
    if (!st) return '';
    if (!st.existingBillsLoaded) {
      return `<div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:9px; padding:7px 11px; margin-bottom:10px; font-size:0.78rem; color:#64748b;">
        <i class="fas fa-spinner fa-spin"></i> กำลังตรวจสอบบิลที่เคยแนบไว้ก่อนหน้า...
      </div>`;
    }
    const prevBills = st.existingBills || [];
    if (prevBills.length === 0) return '';
    const prevSum = prevBills.reduce((acc, b) => acc + (Number(b.actualAmount) || 0), 0);
    const prevItemCount = Object.keys(st.previouslyBilledMap || {}).length;
    const remainItems = getUnbilledActiveItems_(st);
    const remainSum = remainItems.reduce((acc, it) => acc + itemTotal_(it), 0);

    const remainDetailHtml = remainItems.length > 0
      ? `<details style="margin-top:7px; background:#fffaf2; border:1px solid #fad7a1; border-radius:8px; padding:6px 10px;">
           <summary style="cursor:pointer; font-size:0.8rem; font-weight:700; color:#b95800; list-style:none; display:flex; justify-content:space-between; align-items:center; gap:6px;">
             <span><i class="fas fa-hourglass-half"></i> รายการที่ยังไม่ได้จับคู่บิล (${remainItems.length} รายการ • รวม ${fmt2_(remainSum)} บ.)</span>
             <span style="font-size:0.74rem; text-decoration:underline;">แตะดูรายชื่อ</span>
           </summary>
           <div style="margin-top:6px; padding-top:6px; border-top:1px dashed #fad7a1; max-height:135px; overflow-y:auto; display:flex; flex-direction:column; gap:3px; font-size:0.78rem; color:#334155;">
             ${remainItems.map((it, i) => `<div>${i + 1}. <b>${esc_(it.name)}</b> <span style="color:#64748b;">(${it.qty} ${esc_(it.unit)} = ${fmt_(itemTotal_(it))} บ.)</span></div>`).join('')}
           </div>
         </details>`
      : `<div style="margin-top:6px; font-size:0.78rem; color:#117864; font-weight:600;"><i class="fas fa-check-double"></i> จับคู่รายการเดิมครบทั้งหมดแล้ว</div>`;

    return `<div style="background:#e8f8f5; border:1.5px solid #76d7c4; border-radius:10px; padding:9px 12px; margin-bottom:10px; font-size:0.82rem; color:#0e6251;">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
        <span><i class="fas fa-check-circle" style="color:#148f77;"></i> <b>เคยแนบบิลไว้แล้ว ${prevBills.length} ชุด</b> (รวม <b>${fmt2_(prevSum)} บ.</b> • จับคู่แล้ว <b>${prevItemCount}</b> รายการ)</span>
        <span style="background:#fff; border:1px solid #a3e4d7; border-radius:8px; padding:2px 9px; font-weight:700; color:${remainItems.length > 0 ? '#b95800' : '#117864'};">ยังไม่จับคู่ ${remainItems.length} รายการ</span>
      </div>
      ${remainDetailHtml}
    </div>`;
  }

  function computeBillStats_(st, bill) {
    const itemByUid = {};
    (st.items || []).forEach(it => { itemByUid[it.uid] = it; });

    let itemsSum = 0;
    let selectedCount = 0;
    const selectedItems = [];

    bill.selectedUids.forEach(uid => {
      const it = itemByUid[uid];
      if (it && it.status !== 'ยกเลิก' && it.status !== 'แจงย่อยแล้ว') {
        selectedCount++;
        selectedItems.push(it);
        itemsSum += itemTotal_(it);
      }
    });
    itemsSum = Number(itemsSum.toFixed(2));

    const billAmt = parseFloat(bill.amount);
    const hasBillAmt = !isNaN(billAmt) && billAmt > 0;
    const vatAmt = bill.vatMode === 'exclusive' ? Math.max(0, Number(parseFloat(bill.vatAmount) || 0)) : 0;
    const expectedTotal = Number((itemsSum + vatAmt).toFixed(2));
    const diff = hasBillAmt ? Number((billAmt - expectedTotal).toFixed(2)) : 0;

    // 🔎 Smart VAT 7% Detector: เมื่อบิลยังไม่ได้ตั้งแยก VAT แต่ยอดบิลสูงกว่าผลรวมสินค้า ~7% พอดี
    let smartVatSuggestion = null;
    if (hasBillAmt && bill.vatMode !== 'exclusive' && itemsSum > 0 && diff > 0) {
      const expected7 = itemsSum * 1.07;
      const tol = Math.max(2.0, itemsSum * 0.005); // ยอมรับเศษสตางค์ ±2 บ. หรือ 0.5%
      if (Math.abs(billAmt - expected7) <= tol) {
        smartVatSuggestion = Number((billAmt - itemsSum).toFixed(2));
      }
    }

    return {
      selectedCount,
      selectedItems,
      itemsSum,
      vatAmt: Number(vatAmt.toFixed(2)),
      expectedTotal,
      billAmt: hasBillAmt ? billAmt : 0,
      hasBillAmt,
      diff,
      smartVatSuggestion
    };
  }

  // ==========================================================================
  // 🚀 1. 3-STEP RECEIPT-FIRST BILL WIZARD (แทนที่ window.openBillPopup)
  // ==========================================================================
  let wzState_ = null;

  function ensureWizardDom_() {
    injectStyles_();
    let el = document.getElementById('billUx3Modal');
    if (el) return el;

    el = document.createElement('div');
    el.id = 'billUx3Modal';
    el.className = 'bux-overlay';
    el.innerHTML = `
      <div class="bux-shell">
        <div class="bux-header">
          <div style="min-width:0; flex:1;">
            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
              <span style="font-size:1.06rem; font-weight:700;"><i class="fas fa-receipt"></i> แนบบิลเบิกจ่าย</span>
              <span id="bux-reqid" style="background:#fff3cd; color:#c0392b; border:1px solid #f39c12; border-radius:6px; padding:1px 8px; font-size:0.8rem; font-weight:700;">REQ-</span>
            </div>
            <div id="bux-projname" style="font-size:0.78rem; opacity:0.9; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-top:2px;">-</div>
          </div>
          <div style="display:flex; gap:6px; flex-shrink:0;">
            <button type="button" id="bux-help-btn" title="คู่มือการแนบบิล" style="background:rgba(255,255,255,0.2); color:#fff; border:1px solid rgba(255,255,255,0.35); border-radius:8px; padding:6px 10px; font-family:'Kanit'; font-size:0.78rem; font-weight:600; cursor:pointer;">
              <i class="fas fa-question-circle"></i> คู่มือ
            </button>
            <button type="button" id="bux-close-btn" title="ปิด" style="background:rgba(255,255,255,0.2); color:#fff; border:none; border-radius:8px; width:34px; height:34px; font-size:1.25rem; cursor:pointer;">&times;</button>
          </div>
        </div>

        <div class="bux-stepper">
          <button type="button" class="bux-step-btn" data-step="1" id="bux-tab-1">
            <span class="bux-step-num">1</span><span>แนบบิล &amp; ยอด</span>
          </button>
          <button type="button" class="bux-step-btn" data-step="2" id="bux-tab-2">
            <span class="bux-step-num">2</span><span>จับคู่ &amp; VAT</span>
          </button>
          <button type="button" class="bux-step-btn" data-step="3" id="bux-tab-3">
            <span class="bux-step-num">3</span><span>สรุป &amp; ส่ง</span>
          </button>
        </div>

        <div id="bux-body" class="bux-body"></div>
        <div id="bux-footer" class="bux-footer"></div>
      </div>
    `;
    if (!document.getElementById('bux-unit-list')) {
      const dl = document.createElement('datalist');
      dl.id = 'bux-unit-list';
      dl.innerHTML = COMMON_UNITS_.map(u => `<option value="${esc_(u)}"></option>`).join('');
      document.body.appendChild(dl);
    }
    document.body.appendChild(el);

    document.getElementById('bux-help-btn').addEventListener('click', openHelpForBills_);
    document.getElementById('bux-close-btn').addEventListener('click', () => closeWizard_(false));
    el.querySelectorAll('.bux-step-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const target = Number(btn.dataset.step);
        if (!wzState_ || wzState_.isSubmitting || target === wzState_.step) return;
        if (target > wzState_.step) {
          if (wzState_.step === 1 && !validateStep1_()) return;
          if (target === 3 && !validateStep2_()) return;
        }
        goToStep_(target);
      });
    });

    return el;
  }

  function closeWizard_(skipConfirm) {
    const modal = document.getElementById('billUx3Modal');
    if (!modal) return;
    if (!skipConfirm && wzState_ && wzState_.isSubmitting) return;
    const hasData = wzState_ && (wzState_.bills.length > 0 || wzState_.items.some(it => !it.isOriginal || isOrigQpChanged_(it)));
    const doClose = () => {
      modal.style.display = 'none';
      wzState_ = null;
    };
    if (skipConfirm || !hasData) { doClose(); return; }
    Swal.fire({
      icon: 'question',
      title: 'ปิดหน้าต่างแนบบิล?',
      text: 'ข้อมูลที่กรอกไว้ยังไม่ได้บันทึก ต้องการออกหรือไม่?',
      showCancelButton: true,
      confirmButtonText: 'ออกเลย',
      cancelButtonText: 'ทำต่อ',
      confirmButtonColor: '#e74c3c',
      cancelButtonColor: '#8e44ad',
      customClass: { container: 'kanit-font' }
    }).then(r => { if (r.isConfirmed) doClose(); });
  }

  function openBillWizardUx3(reqId, projectName, totalAmount, itemsJsonStr) {
    let parsedItems = [];
    try {
      parsedItems = Array.isArray(itemsJsonStr)
        ? itemsJsonStr
        : JSON.parse(decodeURIComponent(itemsJsonStr || '[]'));
    } catch (e) { parsedItems = []; }

    const vatObj = parsedItems.find(it => it && it.name === '#SYS_VAT#');
    const reqVatAmount = vatObj ? (Number(vatObj.price) || 0) : 0;

    let itemSeq = 0;
    const items = parsedItems
      .filter(it => it && it.name && it.name !== '#SYS_VAT#' && it.name !== '#SYS_SHIPPING#')
      .map(it => {
        itemSeq++;
        const cleanNm = String(it.name || '').trim();
        return {
          uid: 'it_' + itemSeq,
          name: cleanNm,
          origName: cleanNm,
          isEditingName: false,
          qty: Number(it.qty) || 1,
          origQty: Number(it.qty) || 1,
          unit: String(it.unit || 'รายการ').trim(),
          origUnit: String(it.unit || 'รายการ').trim(),
          price: Number(it.price) || 0,
          origPrice: Number(it.price) || 0,
          status: String(it.status || 'ปกติ').trim() || 'ปกติ',
          note: String(it.note || '').trim(),
          isOriginal: String(it.status || '').trim() !== 'เพิ่มเติม',
          isNewThisSession: false,
          splitFrom: ''
        };
      });

    wzState_ = {
      reqId: String(reqId || '').trim(),
      projectName: String(projectName || '-').trim(),
      totalAmount: Number(totalAmount) || 0,
      reqVatAmount: reqVatAmount,
      step: 1,
      itemSeq: itemSeq,
      billSeq: 0,
      items: items,
      bills: [],
      existingBills: [],
      existingBillsLoaded: false,
      existingBillsLoadFailed: false,
      existingBillsPromise: null,
      previouslyBilledMap: {},
      autoPreselectedOnce: false,
      excelExpanded: items.length > 8,
      excelBannerHtml: '',
      unmatchedListExpanded: true,
      prevBilledListExpanded: false,
      unmatchedAction: '' // '' (ยังไม่เลือก) | 'keep' | 'cancel'
    };

    wzState_.existingBillsPromise = loadExistingBillsForWizard_(wzState_);

    const modal = ensureWizardDom_();
    document.getElementById('bux-reqid').textContent = wzState_.reqId;
    document.getElementById('bux-projname').textContent = wzState_.projectName;
    modal.style.display = 'flex';
    goToStep_(1);
  }

  function updateStepperUI_() {
    if (!wzState_) return;
    [1, 2, 3].forEach(n => {
      const btn = document.getElementById('bux-tab-' + n);
      if (!btn) return;
      btn.classList.remove('active', 'done');
      if (n === wzState_.step) btn.classList.add('active');
      else if (n < wzState_.step) btn.classList.add('done');
    });
  }

  async function goToStep_(stepNum) {
    if (!wzState_) return;
    const st = wzState_;

    // รอโหลดบิลเดิมที่เคยแนบไว้ให้เสร็จก่อนเข้าหน้า 2 หรือ 3 เพื่อให้ล็อกรายการที่แนบไปแล้วได้แม่นยำ 100%
    if (stepNum >= 2 && !st.existingBillsLoaded && st.existingBillsPromise) {
      const body = document.getElementById('bux-body');
      if (body) {
        body.innerHTML = `<div class="bux-card" style="text-align:center; padding:36px 16px; color:#64748b;">
          <i class="fas fa-spinner fa-spin" style="font-size:1.8rem; color:#8e44ad; margin-bottom:10px;"></i>
          <div style="font-weight:700; color:#334155;">กำลังตรวจสอบบิลที่เคยแนบไว้ก่อนหน้า...</div>
        </div>`;
      }
      await st.existingBillsPromise;
      if (wzState_ !== st) return;
    }

    st.step = stepNum;

    // ✨ Auto-convenience: แนบแค่ 1 บิล -> ติ๊กเฉพาะรายการที่ "ยังไม่เคยแนบบิล" ให้อัตโนมัติ
    if (stepNum === 2 && !st.autoPreselectedOnce && st.bills.length === 1) {
      const b0 = st.bills[0];
      const unbilledItems = getUnbilledActiveItems_(st);
      if (b0.selectedUids.size === 0 && unbilledItems.length > 0) {
        unbilledItems.forEach(it => b0.selectedUids.add(it.uid));
        const itemsSum = unbilledItems.reduce((acc, it) => acc + itemTotal_(it), 0);
        const bAmt = parseFloat(b0.amount) || 0;
        // ถ้าเดิมคำขอมี VAT และยอดบิลเท่ากับ ค่าสินค้า + VAT เดิม -> เปิดแยก VAT ให้อัตโนมัติเลย
        if (st.reqVatAmount > 0 && bAmt > 0 && Math.abs(bAmt - (itemsSum + st.reqVatAmount)) <= 2) {
          b0.vatMode = 'exclusive';
          b0.vatAmount = String(Number((bAmt - itemsSum).toFixed(2)));
        }
        st.autoPreselectedOnce = true;
      }
    }

    updateStepperUI_();
    if (stepNum === 1) renderStep1_();
    else if (stepNum === 2) renderStep2_();
    else renderStep3_();

    const body = document.getElementById('bux-body');
    if (body) body.scrollTop = 0;
  }

  // --------------------------------------------------------------------------
  // STEP 1: แนบหลักฐาน & กรอกยอดสุทธิท้ายบิล
  // --------------------------------------------------------------------------
  function renderStep1_() {
    const st = wzState_;
    const body = document.getElementById('bux-body');
    const footer = document.getElementById('bux-footer');

    const billSum = st.bills.reduce((acc, b) => acc + (parseFloat(b.amount) || 0), 0);

    const cardsHtml = st.bills.length === 0
      ? `<div class="bux-card" style="text-align:center; padding:28px 16px; border:1.5px dashed #cbd5e1; color:#64748b;">
           <i class="fas fa-receipt" style="font-size:2.2rem; color:#cbd5e1; margin-bottom:8px;"></i>
           <div style="font-size:0.95rem; font-weight:700; color:#475569;">ยังไม่ได้เพิ่มบิลหรือใบเสร็จ</div>
           <div style="font-size:0.82rem; margin-top:4px;">เลือกปุ่มสีฟ้าด้านบนเพื่อแนบรูปบิล (เลือกหลายใบพร้อมกันได้) หรือปุ่มสีเขียวสำหรับงานจ้างไม่มีบิล</div>
         </div>`
      : st.bills.map((b, idx) => {
          const no = idx + 1;
          if (b.isNoBill) {
            const isExact = b.matchChoice !== 'changed';
            return `
              <div class="bux-card" style="border:2px solid #76d7c4; background:#f4fcfb;">
                <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:10px;">
                  <div style="display:flex; align-items:center; gap:9px;">
                    <span style="width:40px; height:40px; border-radius:10px; background:#148f77; color:#fff; display:inline-flex; align-items:center; justify-content:center; font-size:1.1rem; flex-shrink:0;"><i class="fas fa-file-signature"></i></span>
                    <div>
                      <div style="font-weight:700; color:#0e6251; font-size:0.95rem;">ชุดที่ ${no}: งานจ้างไม่มีบิลร้านค้า</div>
                      <div style="font-size:0.75rem; color:#117864;">ไม่ต้องแนบไฟล์ • พัสดุจะออกใบสำคัญรับเงินให้</div>
                    </div>
                  </div>
                  <button type="button" class="bux-s1-del" data-bid="${b.id}" style="background:#fdedec; color:#c0392b; border:1px solid #f5b7b1; border-radius:8px; padding:5px 10px; font-family:'Kanit'; font-size:0.78rem; font-weight:600; cursor:pointer;"><i class="fas fa-trash-alt"></i> ลบ</button>
                </div>

                <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:10px;">
                  <label style="flex:1; min-width:190px; display:flex; align-items:center; gap:7px; padding:8px 10px; border-radius:9px; cursor:pointer; border:1.5px solid ${isExact ? '#27ae60' : '#cbd5e1'}; background:${isExact ? '#eafaf1' : '#fff'}; font-size:0.84rem; font-weight:${isExact ? '700' : '500'}; color:#1e8449;">
                    <input type="radio" class="bux-s1-nb-choice" name="bux_nb_${b.id}" data-bid="${b.id}" value="exact" ${isExact ? 'checked' : ''} style="accent-color:#27ae60;">
                    ตรงตามยอดที่ขอไว้ (${fmt2_(st.totalAmount)} บ.)
                  </label>
                  <label style="flex:1; min-width:190px; display:flex; align-items:center; gap:7px; padding:8px 10px; border-radius:9px; cursor:pointer; border:1.5px solid ${!isExact ? '#e67e22' : '#cbd5e1'}; background:${!isExact ? '#fef5e7' : '#fff'}; font-size:0.84rem; font-weight:${!isExact ? '700' : '500'}; color:#b95800;">
                    <input type="radio" class="bux-s1-nb-choice" name="bux_nb_${b.id}" data-bid="${b.id}" value="changed" ${!isExact ? 'checked' : ''} style="accent-color:#e67e22;">
                    ระบุยอดจ่ายจริงเอง
                  </label>
                </div>

                <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(210px, 1fr)); gap:10px;">
                  <div>
                    <label style="display:block; font-size:0.8rem; font-weight:700; color:#0e6251; margin-bottom:4px;">ยอดจ่ายจริง (บาท) <span style="color:#e74c3c;">*</span></label>
                    <input type="number" inputmode="decimal" step="0.01" min="0" class="bux-input bux-s1-amt" data-bid="${b.id}" value="${esc_(b.amount)}" ${isExact ? 'readonly' : ''} placeholder="0.00" style="font-weight:700; color:${isExact ? '#1e8449' : '#c0392b'}; background:${isExact ? '#eafaf1' : '#fff'};">
                  </div>
                  <div>
                    <label style="display:block; font-size:0.8rem; font-weight:700; color:#0e6251; margin-bottom:4px;">ชื่อผู้รับจ้าง / ช่าง / หมายเหตุ (ถ้ามี)</label>
                    <input type="text" class="bux-input bux-s1-note" data-bid="${b.id}" value="${esc_(b.contractorNote || '')}" placeholder="เช่น ช่างสมชาย ซ่อมแอร์...">
                  </div>
                </div>
              </div>`;
          }

          const thumb = b.previewUrl
            ? `<img src="${b.previewUrl}" class="bux-s1-preview" data-bid="${b.id}" title="คลิกดูรูปใหญ่" style="width:62px; height:62px; object-fit:cover; border-radius:10px; border:1.5px solid #cbd5e1; cursor:pointer; flex-shrink:0;">`
            : `<div class="bux-s1-preview" data-bid="${b.id}" style="width:62px; height:62px; border-radius:10px; background:#fdedec; color:#e74c3c; border:1.5px solid #fadbd8; display:flex; align-items:center; justify-content:center; font-size:1.6rem; cursor:pointer; flex-shrink:0;"><i class="fas fa-file-pdf"></i></div>`;

          return `
            <div class="bux-card">
              <div style="display:flex; gap:12px; align-items:flex-start;">
                ${thumb}
                <div style="flex:1; min-width:0;">
                  <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:4px;">
                    <span style="font-weight:700; color:#6c3483; font-size:0.96rem;">🧾 บิลใบที่ ${no}</span>
                    <button type="button" class="bux-s1-del" data-bid="${b.id}" style="background:#fdedec; color:#c0392b; border:1px solid #f5b7b1; border-radius:8px; padding:4px 10px; font-family:'Kanit'; font-size:0.78rem; font-weight:600; cursor:pointer;"><i class="fas fa-trash-alt"></i> ลบ</button>
                  </div>
                  <div style="font-size:0.76rem; color:#64748b; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-bottom:8px;">${esc_(b.file ? b.file.name : '')}</div>
                  <label style="display:block; font-size:0.82rem; font-weight:700; color:#2c3e50; margin-bottom:4px;">
                    ยอดสุทธิท้ายบิลที่จ่ายเงินจริง (บาท) <span style="color:#e74c3c;">*</span>
                  </label>
                  <input type="number" inputmode="decimal" step="0.01" min="0" class="bux-input bux-s1-amt" data-bid="${b.id}" value="${esc_(b.amount)}" placeholder="กรอกตัวเลขล่างสุดของใบเสร็จ เช่น 1,070.00" style="font-weight:700; font-size:1.05rem; color:#c0392b;">
                  <div style="font-size:0.74rem; color:#64748b; margin-top:4px;">
                    <i class="fas fa-lightbulb" style="color:#f39c12;"></i> ไม่ต้องหัก VAT เองครับ — ใส่ยอดสุทธิล่างสุดตามใบเสร็จได้เลย เดี๋ยวขั้นถัดไประบบช่วยแยก VAT ให้
                  </div>
                </div>
              </div>
            </div>`;
        }).join('');

    body.innerHTML = `
      <div style="background:#f5eef8; border-left:4px solid #8e44ad; border-radius:10px; padding:10px 13px; margin-bottom:10px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; font-size:0.84rem; color:#4a235a;">
        <span><b>ขั้นตอนที่ 1:</b> แนบรูปใบเสร็จและพิมพ์ <b>ยอดสุทธิที่จ่ายจริงท้ายบิล</b> (มีกี่ใบแนบให้ครบได้เลย)</span>
        <span style="background:#fff; border:1px solid #d2b4de; border-radius:8px; padding:3px 10px; font-weight:700; color:#6c3483;">ขอเบิกไว้: ${fmt2_(st.totalAmount)} บ.</span>
      </div>
      <div id="bux-s1-prev-banner">${buildStep1PrevBillsBannerHtml_(st)}</div>

      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:10px; margin-bottom:12px;">
        <label for="bux-file-input" style="display:flex; flex-direction:column; align-items:center; justify-content:center; gap:5px; padding:16px 12px; border:2px dashed #2980b9; border-radius:12px; background:#ebf5fb; color:#1f618d; font-weight:700; cursor:pointer; text-align:center; font-size:0.92rem;">
          <span style="font-size:1.35rem;"><i class="fas fa-camera"></i> <i class="fas fa-cloud-upload-alt"></i></span>
          <span>ถ่ายรูป / เลือกไฟล์บิล (JPG, iPhone HEIC, PDF)</span>
          <span style="font-size:0.75rem; font-weight:400; color:#2471a3;">เลือกพร้อมกันหลายใบเสร็จได้</span>
          <input type="file" id="bux-file-input" accept="image/*,.heic,.heif,.pdf" multiple style="display:none;">
        </label>
        <button type="button" id="bux-add-nobill" style="display:flex; flex-direction:column; align-items:center; justify-content:center; gap:5px; padding:16px 12px; border:2px dashed #148f77; border-radius:12px; background:#e8f8f5; color:#0e6251; font-family:'Kanit'; font-weight:700; cursor:pointer; text-align:center; font-size:0.92rem;">
          <span style="font-size:1.35rem;"><i class="fas fa-file-signature"></i></span>
          <span>งานจ้างไม่มีบิลร้านค้า</span>
          <span style="font-size:0.75rem; font-weight:400; color:#117864;">จ้างซ่อม / จ้างเหมาบุคคล (ไม่ต้องแนบไฟล์)</span>
        </button>
      </div>

      <div id="bux-heic-msg" style="display:none; background:#ebf5fb; border:1px solid #85c1e9; border-radius:9px; padding:8px 12px; margin-bottom:10px; font-size:0.84rem; color:#1b4f72; font-weight:600; text-align:center;">
        <i class="fas fa-spinner fa-spin"></i> กำลังแปลงรูปจาก iPhone (HEIC) เป็น JPG...
      </div>

      ${cardsHtml}

      ${st.bills.length > 0 ? `
        <div style="background:#eafaf1; border:1px solid #a9dfbf; border-radius:10px; padding:9px 14px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; font-size:0.86rem;">
          <span>แนบแล้ว: <b>${st.bills.length}</b> ชุด</span>
          <span>รวมยอดจ่ายจริง: <b id="bux-s1-sum" style="color:${billSum > st.totalAmount ? '#c0392b' : '#1e8449'}; font-size:1.02rem;">${fmt2_(billSum)} บ.</b></span>
        </div>
      ` : ''}
    `;

    footer.innerHTML = `
      <button type="button" id="bux-s1-cancel" class="bux-btn" style="background:#eef2f7; color:#475569;">ยกเลิก</button>
      <button type="button" id="bux-s1-next" class="bux-btn" style="background:linear-gradient(135deg, #8e44ad, #6c3483); color:#fff; flex:1; max-width:340px;">
        ถัดไป: จับคู่รายการ &amp; VAT <i class="fas fa-arrow-right"></i>
      </button>
    `;

    // Bind events Step 1
    document.getElementById('bux-s1-cancel').addEventListener('click', () => closeWizard_(false));
    document.getElementById('bux-s1-next').addEventListener('click', () => {
      if (validateStep1_()) goToStep_(2);
    });

    document.getElementById('bux-add-nobill').addEventListener('click', () => {
      st.billSeq++;
      st.bills.push({
        id: st.billSeq,
        isNoBill: true,
        file: null,
        previewUrl: '',
        matchChoice: 'exact',
        amount: st.totalAmount > 0 ? String(st.totalAmount) : '',
        contractorNote: '',
        vatMode: 'inclusive',
        vatAmount: '',
        selectedUids: new Set(),
        priceIncreaseConfirmed: false,
        priceIncreaseReason: ''
      });
      renderStep1_();
    });

    const fInp = document.getElementById('bux-file-input');
    fInp.addEventListener('change', async (e) => {
      const files = Array.from(e.target.files || []);
      fInp.value = '';
      if (!files.length) return;
      const heicEl = document.getElementById('bux-heic-msg');
      if (files.some(isHeic_) && heicEl) heicEl.style.display = 'block';
      for (const f of files) {
        try {
          const norm = await normalizeFile_(f);
          st.billSeq++;
          st.bills.push({
            id: st.billSeq,
            isNoBill: false,
            file: norm,
            previewUrl: isImage_(norm) ? URL.createObjectURL(norm) : '',
            amount: '',
            vatMode: 'inclusive',
            vatAmount: '',
            selectedUids: new Set(),
            priceIncreaseConfirmed: false,
            priceIncreaseReason: ''
          });
        } catch (err) {
          Swal.fire({ icon: 'error', title: 'อ่านไฟล์ไม่สำเร็จ', text: err.message, customClass: { container: 'kanit-font' } });
        }
      }
      if (heicEl) heicEl.style.display = 'none';
      renderStep1_();
    });

    body.querySelectorAll('.bux-s1-del').forEach(btn => {
      btn.addEventListener('click', () => {
        st.bills = st.bills.filter(b => b.id !== Number(btn.dataset.bid));
        renderStep1_();
      });
    });

    body.querySelectorAll('.bux-s1-preview').forEach(el => {
      el.addEventListener('click', () => {
        const b = st.bills.find(x => x.id === Number(el.dataset.bid));
        previewBillMedia_(b);
      });
    });

    body.querySelectorAll('.bux-s1-nb-choice').forEach(rad => {
      rad.addEventListener('change', () => {
        const b = st.bills.find(x => x.id === Number(rad.dataset.bid));
        if (!b) return;
        b.matchChoice = rad.value;
        if (rad.value === 'exact') b.amount = st.totalAmount > 0 ? String(st.totalAmount) : '';
        renderStep1_();
      });
    });

    body.querySelectorAll('.bux-s1-amt').forEach(inp => {
      inp.addEventListener('input', () => {
        const b = st.bills.find(x => x.id === Number(inp.dataset.bid));
        if (!b) return;
        b.amount = inp.value;
        const sumEl = document.getElementById('bux-s1-sum');
        if (sumEl) {
          const sum = st.bills.reduce((acc, x) => acc + (parseFloat(x.amount) || 0), 0);
          sumEl.textContent = fmt2_(sum) + ' บ.';
          sumEl.style.color = sum > st.totalAmount ? '#c0392b' : '#1e8449';
        }
      });
    });

    body.querySelectorAll('.bux-s1-note').forEach(inp => {
      inp.addEventListener('input', () => {
        const b = st.bills.find(x => x.id === Number(inp.dataset.bid));
        if (b) b.contractorNote = inp.value;
      });
    });
  }

  function validateStep1_() {
    const st = wzState_;
    if (!st || st.bills.length === 0) {
      Swal.fire({ icon: 'warning', title: 'ยังไม่มีบิล', text: 'กรุณาแนบรูปบิล หรือกดเพิ่ม "งานจ้างไม่มีบิลร้านค้า" อย่างน้อย 1 ชุดครับ', customClass: { container: 'kanit-font' } });
      return false;
    }
    for (let i = 0; i < st.bills.length; i++) {
      const b = st.bills[i];
      const amt = parseFloat(b.amount);
      if (isNaN(amt) || amt <= 0) {
        const lbl = b.isNoBill ? `ชุดที่ ${i + 1} (ไม่มีบิล)` : `บิลใบที่ ${i + 1}`;
        Swal.fire({ icon: 'warning', title: 'กรอกยอดเงินไม่ครบ', text: `${lbl}: กรุณาระบุ "ยอดสุทธิท้ายบิลที่จ่ายเงินจริง" ให้มากกว่า 0 บาทครับ`, customClass: { container: 'kanit-font' } });
        return false;
      }
    }
    return true;
  }

  // --------------------------------------------------------------------------
  // STEP 2: จับคู่รายการ & จัดการ VAT รายบิล (Unified, Clutter-Free!)
  // --------------------------------------------------------------------------
  function buildBillBalanceFooterHtml_(st, bill) {
    const cs = computeBillStats_(st, bill);
    if (cs.selectedCount === 0) {
      return `<div style="margin-top:10px; padding:9px 11px; border-radius:9px; background:#f8fafc; border:1px dashed #cbd5e1; font-size:0.8rem; color:#64748b;">
        <i class="fas fa-hand-pointer"></i> แตะติ๊กเลือกรายการที่อยู่ในบิลนี้ หรือกด <b>"+ เพิ่มรายการซื้อเพิ่ม"</b> ด้านบน
      </div>`;
    }

    const breakdownTxt = bill.vatMode === 'exclusive'
      ? `ค่าสินค้า <b>${fmt2_(cs.itemsSum)}</b> + VAT <b>${fmt2_(cs.vatAmt)}</b> = <b>${fmt2_(cs.expectedTotal)} บ.</b>`
      : `รวมรายการที่เลือก (${cs.selectedCount} รายการ): <b>${fmt2_(cs.itemsSum)} บ.</b>`;

    // กรณี 1: ยอดตรงพอดี
    if (Math.abs(cs.diff) < 0.01) {
      return `<div style="margin-top:10px; padding:9px 12px; border-radius:9px; background:#eafaf1; border:1.5px solid #82e0aa; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; font-size:0.82rem; color:#145a32;">
        <span>${breakdownTxt}</span>
        <span style="background:#27ae60; color:#fff; padding:2px 9px; border-radius:10px; font-weight:700; font-size:0.78rem;"><i class="fas fa-check-circle"></i> ตรงกับยอดบิลพอดี!</span>
      </div>`;
    }

    // กรณี 2: ประหยัดลง (ยอดบิลต่ำกว่าผลรวมรายการ)
    if (cs.diff < 0) {
      return `<div style="margin-top:10px; padding:9px 12px; border-radius:9px; background:#eafaf1; border:1.5px solid #a9dfbf; font-size:0.82rem; color:#145a32;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
          <span>${breakdownTxt}</span>
          <span style="background:#16a085; color:#fff; padding:2px 9px; border-radius:10px; font-weight:700; font-size:0.78rem;">↓ ประหยัดลง ${fmt2_(Math.abs(cs.diff))} บ.</span>
        </div>
        <div style="font-size:0.74rem; color:#117864; margin-top:4px;">
          <i class="fas fa-info-circle"></i> ถ้าซื้อจำนวนน้อยลงหรือราคาต่อชิ้นถูกลง สามารถแก้เลขจำนวน/ราคาด้านบนให้ตรงบิลได้เลย (หรือกดส่งแบบนี้ก็ได้ครับ)
        </div>
      </div>`;
    }

    // กรณี 3: 🧠 Smart VAT 7% Detector! (ยอดบิลสูงกว่าค่าสินค้า ~7% พอดี)
    if (cs.smartVatSuggestion !== null) {
      return `<div style="margin-top:10px; padding:11px 12px; border-radius:10px; background:#ebf5fb; border:2px solid #5dade2; font-size:0.83rem; color:#1b4f72;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
          <div style="flex:1; min-width:200px; line-height:1.45;">
            <b><i class="fas fa-magic" style="color:#2980b9;"></i> บิลนี้แยก VAT 7% ท้ายบิลใช่ไหมครับ?</b><br>
            ยอดบิล (${fmt2_(cs.billAmt)} บ.) สูงกว่าค่าสินค้า (${fmt2_(cs.itemsSum)} บ.) อยู่ <b>+${fmt2_(cs.smartVatSuggestion)} บ.</b> (ตรงกับ VAT 7% พอดี!)
          </div>
          <button type="button" class="bux-apply-smart-vat" data-bid="${bill.id}" data-vat="${cs.smartVatSuggestion}"
            style="background:#2980b9; color:#fff; border:none; border-radius:9px; padding:8px 13px; font-family:'Kanit'; font-size:0.82rem; font-weight:700; cursor:pointer; white-space:nowrap; box-shadow:0 2px 6px rgba(41,128,185,0.28);">
            ✓ ใช่ ใส่ VAT ${fmt2_(cs.smartVatSuggestion)} บ. ให้เลย
          </button>
        </div>
      </div>`;
    }

    // กรณี 4: ยอดบิลสูงกว่าผลรวมรายการ (ไม่ใช่ 7% VAT)
    if (cs.diff > 1) {
      const checked = bill.priceIncreaseConfirmed ? 'checked' : '';
      return `<div style="margin-top:10px; padding:10px 12px; border-radius:10px; background:#fff8eb; border:1.5px solid #f39c12; font-size:0.82rem; color:#7e5109;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:6px;">
          <span>${breakdownTxt}</span>
          <span style="background:#e67e22; color:#fff; padding:2px 9px; border-radius:10px; font-weight:700; font-size:0.78rem;">⚠ สูงกว่า +${fmt2_(cs.diff)} บ.</span>
        </div>
        <div style="font-weight:700; color:#c0392b; margin-bottom:7px; font-size:0.8rem;">
          โปรดเลือกสาเหตุที่ยอดบิลสูงกว่ารายการ (เพื่อให้งานพัสดุดึงรายการลง Excel ได้ครบ):
        </div>
        <div style="display:flex; flex-wrap:wrap; gap:8px; align-items:center;">
          <button type="button" class="bux-add-extra-item" data-bid="${bill.id}" style="background:#8e44ad; color:#fff; border:none; border-radius:8px; padding:6px 12px; font-family:'Kanit'; font-size:0.8rem; font-weight:700; cursor:pointer;">
            <i class="fas fa-plus-circle"></i> มีรายการซื้อเพิ่มในบิลนี้
          </button>
          <label style="display:inline-flex; align-items:center; gap:6px; background:#fff; border:1px solid #f5cba7; border-radius:8px; padding:6px 10px; cursor:pointer; font-weight:600; font-size:0.8rem;">
            <input type="checkbox" class="bux-chk-price-up" data-bid="${bill.id}" ${checked} style="width:16px; height:16px; accent-color:#e67e22;">
            รายการเดิมทั้งหมด แต่ราคาสินค้า/ค่าแรงปรับขึ้น
          </label>
        </div>
        ${bill.priceIncreaseConfirmed ? `
          <input type="text" class="bux-input bux-inp-price-reason" data-bid="${bill.id}" value="${esc_(bill.priceIncreaseReason || '')}"
            placeholder="ระบุเหตุผลสั้น ๆ เช่น ราคาหน้าร้านปรับขึ้น (ไม่บังคับ)" style="margin-top:7px; min-height:38px; font-size:0.84rem; border-color:#f5b041;">
        ` : ''}
      </div>`;
    }

    // ส่วนต่างเล็กน้อย <= 1 บาท (เศษปัดทศนิยม)
    return `<div style="margin-top:10px; padding:9px 12px; border-radius:9px; background:#eafaf1; border:1px solid #82e0aa; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; font-size:0.82rem; color:#145a32;">
      <span>${breakdownTxt}</span>
      <span style="background:#27ae60; color:#fff; padding:2px 9px; border-radius:10px; font-weight:700; font-size:0.78rem;">✓ ใกล้เคียงยอดบิล (+${fmt2_(cs.diff)} บ.)</span>
    </div>`;
  }

  function renderStep2_() {
    const st = wzState_;
    const body = document.getElementById('bux-body');
    const footer = document.getElementById('bux-footer');

    const prevMap = st.previouslyBilledMap || {};
    const allActiveItems = getActiveItems_(st);
    const activeItems = allActiveItems.filter(it => !prevMap[it.uid]);
    const prevBilledItems = allActiveItems.filter(it => !!prevMap[it.uid]);
    const splitOrCancelledItems = st.items.filter(it => it.status === 'ยกเลิก' || it.status === 'แจงย่อยแล้ว');

    // แผนที่เจ้าของรายการในรอบนี้ (1 รายการผูกได้ 1 บิลตามหลักการพัสดุ)
    const ownerMap = {};
    st.bills.forEach((b, idx) => {
      b.selectedUids.forEach(uid => {
        if (prevMap[uid]) { b.selectedUids.delete(uid); return; }
        if (!ownerMap[uid]) ownerMap[uid] = idx + 1;
      });
    });

    const totalBillsAmt = st.bills.reduce((acc, b) => acc + (parseFloat(b.amount) || 0), 0);
    const totalMatchedWithVat = st.bills.reduce((acc, b) => acc + computeBillStats_(st, b).expectedTotal, 0);

    // แถบ Excel แบบกะทัดรัด (กางอัตโนมัติเฉพาะงานที่มีรายการเยอะ > 8 รายการ)
    const excelBarHtml = `
      <div style="background:#eef7f2; border:1px solid #a9dfbf; border-radius:10px; padding:8px 12px; margin-bottom:12px;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
          <button type="button" id="bux-toggle-excel" style="background:none; border:none; color:#1e8449; font-family:'Kanit'; font-size:0.82rem; font-weight:700; cursor:pointer; padding:0; display:inline-flex; align-items:center; gap:6px;">
            <i class="fas fa-file-excel"></i> รายการเยอะ? ใช้ไฟล์ Excel (.xlsx) กรอกแล้วนำเข้ากลับได้
            <i class="fas fa-chevron-${st.excelExpanded ? 'up' : 'down'}" style="font-size:0.74rem;"></i>
          </button>
          ${st.excelExpanded ? `
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              <button type="button" id="bux-exp-xlsx" style="background:#1e8449; color:#fff; border:none; border-radius:7px; padding:5px 11px; font-family:'Kanit'; font-size:0.78rem; font-weight:700; cursor:pointer;">
                <i class="fas fa-file-download"></i> ส่งออก Excel (.xlsx)
              </button>
              <label for="bux-imp-xlsx" style="background:#2980b9; color:#fff; border-radius:7px; padding:5px 11px; font-family:'Kanit'; font-size:0.78rem; font-weight:700; cursor:pointer; display:inline-flex; align-items:center; gap:4px;">
                <i class="fas fa-file-upload"></i> นำเข้า Excel (.xlsx)
                <input type="file" id="bux-imp-xlsx" accept=".xlsx,.xls" style="display:none;">
              </label>
            </div>
          ` : ''}
        </div>
        ${st.excelBannerHtml ? `<div style="margin-top:6px;">${st.excelBannerHtml}</div>` : ''}
      </div>`;

    const billCardsHtml = st.bills.map((bill, bIdx) => {
      const billNo = bIdx + 1;
      const isExc = bill.vatMode === 'exclusive';
      const availUids = activeItems.filter(it => !ownerMap[it.uid] || ownerMap[it.uid] === billNo).map(it => it.uid);
      const allAvailChecked = availUids.length > 0 && availUids.every(u => bill.selectedUids.has(u));

      const itemsListHtml = activeItems.map(it => {
        const checked = bill.selectedUids.has(it.uid);
        const ownerNo = ownerMap[it.uid];
        const locked = !!ownerNo && ownerNo !== billNo;
        const lineSub = itemTotal_(it);
        const isAdj = isOrigQpChanged_(it);

        if (locked) {
          return `
            <div class="bux-item-row locked" style="display:flex; justify-content:space-between; align-items:center; gap:8px; font-size:0.83rem; color:#64748b;">
              <span>🔒 ${esc_(it.name)} <span style="font-size:0.75rem;">(${it.qty} ${esc_(it.unit)} = ${fmt_(lineSub)} บ.)</span></span>
              <span style="background:#e2e8f0; color:#475569; padding:2px 8px; border-radius:10px; font-size:0.72rem; font-weight:700; white-space:nowrap;">อยู่ในบิลใบที่ ${ownerNo}</span>
            </div>`;
        }

        // รายการที่เพิ่มใหม่/แจงย่อย (แก้ชื่อ+จำนวน+หน่วย+ราคาได้ตรงนี้เลย)
        if (!it.isOriginal) {
          return `
            <div class="bux-item-row ${checked ? 'checked' : ''}" style="background:${checked ? '#fffdf2' : '#fff'}; border-color:${checked ? '#f39c12' : '#e2e8f0'};">
              <div style="display:flex; align-items:center; gap:8px; margin-bottom:${checked ? '8px' : '0'};">
                <input type="checkbox" class="bux-item-chk" data-bid="${bill.id}" data-uid="${it.uid}" ${checked ? 'checked' : ''} style="width:19px; height:19px; accent-color:#8e44ad; cursor:pointer; flex-shrink:0;">
                <span style="background:#fef5e7; color:#b95800; border:1px solid #f5cba7; font-size:0.7rem; font-weight:700; padding:1px 6px; border-radius:6px; flex-shrink:0;">${it.splitFrom ? 'แจงย่อย' : 'ซื้อเพิ่ม'}</span>
                <input type="text" class="bux-mini-inp bux-it-name" data-bid="${bill.id}" data-uid="${it.uid}" value="${esc_(it.name)}" placeholder="พิมพ์ชื่อรายการที่ซื้อจริง *" style="flex:1; min-width:140px; border-color:#cbd5e1; font-weight:600;">
                <button type="button" class="bux-del-added-it" data-uid="${it.uid}" title="ลบรายการนี้" style="background:#fdedec; color:#c0392b; border:1px solid #f5b7b1; border-radius:7px; padding:4px 8px; cursor:pointer; font-size:0.76rem; flex-shrink:0;">✕</button>
              </div>
              ${checked ? `
                <div style="padding-left:27px; display:flex; align-items:center; flex-wrap:wrap; gap:6px; font-size:0.8rem; color:#475569;">
                  <span>จำนวน</span>
                  <input type="number" inputmode="decimal" step="any" min="0" class="bux-mini-inp bux-it-qty" data-bid="${bill.id}" data-uid="${it.uid}" value="${esc_(it.qty)}" style="width:66px; text-align:center;">
                  <input type="text" list="bux-unit-list" class="bux-mini-inp bux-it-unit" data-bid="${bill.id}" data-uid="${it.uid}" value="${esc_(it.unit)}" placeholder="หน่วย" style="width:84px; text-align:center; border-color:#cbd5e1; font-weight:600;">
                  <span>× ราคา</span>
                  <input type="number" inputmode="decimal" step="0.01" min="0" class="bux-mini-inp bux-it-price" data-bid="${bill.id}" data-uid="${it.uid}" value="${esc_(it.price)}" placeholder="0.00" style="width:94px; text-align:right;">
                  <span>บ. = <b id="bux-it-sub-${bill.id}-${it.uid}" style="color:#c0392b;">${fmt2_(lineSub)} บ.</b></span>
                </div>
                ${it.splitFrom ? `<div style="padding-left:27px; margin-top:4px; font-size:0.72rem; color:#9a7d0a;">แจงย่อยจาก: ${esc_(it.splitFrom)}</div>` : ''}
              ` : ''}
            </div>`;
        }

        // รายการเดิมจาก ผง.2: ติ๊กปุ๊บกางช่องแก้จำนวน/หน่วย/ราคา และมีปุ่มแก้รายละเอียดชื่อสินค้าได้ทันที!
        const isNameAdj = isOrigNameChanged_(it);
        const showNameInput = checked && (it.isEditingName || isNameAdj);
        const qpOnlyChanged = Math.abs((parseFloat(it.qty) || 0) - (Number(it.origQty) || 0)) > 0.0001 ||
          Math.abs((parseFloat(it.price) || 0) - (Number(it.origPrice) || 0)) > 0.005 ||
          String(it.unit || '').trim() !== String(it.origUnit || '').trim();
        return `
          <div class="bux-item-row ${checked ? 'checked' : ''}">
            <label style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px; cursor:pointer;">
              <span style="display:flex; align-items:flex-start; gap:8px; flex:1; min-width:0;">
                <input type="checkbox" class="bux-item-chk" data-bid="${bill.id}" data-uid="${it.uid}" ${checked ? 'checked' : ''} style="width:19px; height:19px; margin-top:2px; accent-color:#8e44ad; cursor:pointer; flex-shrink:0;">
                <span style="font-size:0.88rem; color:#1e293b; font-weight:${checked ? '700' : '500'}; line-height:1.35;">
                  <span id="bux-it-title-${bill.id}-${it.uid}">${esc_(it.name)}</span>
                  ${!checked ? `<span style="font-size:0.78rem; color:#64748b; font-weight:400;"> (${it.qty} ${esc_(it.unit)} × ${fmt_(it.price)} = ${fmt_(lineSub)} บ.)</span>` : ''}
                  ${isNameAdj ? `<span style="background:#f5eef8; color:#6c3483; border:1px solid #d2b4de; font-size:0.7rem; font-weight:700; padding:0 6px; border-radius:6px; margin-left:4px;">✏️ แก้รายละเอียด (เดิม: ${esc_(it.origName)})</span>` : ''}
                  ${qpOnlyChanged ? `<span style="background:#fef5e7; color:#b95800; border:1px solid #f5cba7; font-size:0.7rem; font-weight:700; padding:0 6px; border-radius:6px; margin-left:4px;">ปรับจากเดิม ${it.origQty} ${esc_(it.origUnit)} × ${fmt_(it.origPrice)}</span>` : ''}
                </span>
              </span>
              <span id="bux-it-badge-${bill.id}-${it.uid}" style="font-size:0.84rem; font-weight:700; color:${checked ? '#6c3483' : '#64748b'}; white-space:nowrap;">${fmt_(lineSub)} บ.</span>
            </label>
            ${checked ? `
              <div style="margin-top:8px; padding:7px 9px; margin-left:26px; background:#fff; border:1px solid #e8daef; border-radius:8px; display:flex; flex-direction:column; gap:7px; font-size:0.8rem; color:#475569;">
                ${showNameInput ? `
                  <div style="display:flex; flex-direction:column; gap:3px;">
                    <div style="display:flex; align-items:center; gap:6px;">
                      <span style="font-size:0.76rem; font-weight:700; color:#6c3483; white-space:nowrap;"><i class="fas fa-pen"></i> รายละเอียดซื้อจริง:</span>
                      <input type="text" class="bux-mini-inp bux-orig-name-inp" data-bid="${bill.id}" data-uid="${it.uid}" value="${esc_(it.name)}" placeholder="แก้ไขรายละเอียด เช่น ขนาดป้ายไวนิล / รุ่น / สี *" style="flex:1; min-width:160px; border-color:#8e44ad; font-weight:600;">
                    </div>
                    <div style="font-size:0.72rem; color:#64748b; padding-left:2px;">เดิมจาก ผง.2: ${esc_(it.origName)} <span style="color:#8e44ad;">(ระบบจะเก็บชื่อเดิมไว้ในหมายเหตุอัตโนมัติเพื่อตรวจสอบ)</span></div>
                  </div>
                ` : ''}
                <div style="display:flex; align-items:center; flex-wrap:wrap; gap:6px;">
                  <span>ซื้อจริง:</span>
                  <input type="number" inputmode="decimal" step="any" min="0" class="bux-mini-inp bux-it-qty" data-bid="${bill.id}" data-uid="${it.uid}" value="${esc_(it.qty)}" style="width:66px; text-align:center;">
                  <input type="text" list="bux-unit-list" class="bux-mini-inp bux-it-unit" data-bid="${bill.id}" data-uid="${it.uid}" value="${esc_(it.unit)}" placeholder="หน่วย" title="เปลี่ยนหน่วยนับได้ เช่น ถัง / แกลลอน / กระป๋อง" style="width:84px; text-align:center; border-color:#d4ac0d; font-weight:600;">
                  <span>×</span>
                  <input type="number" inputmode="decimal" step="0.01" min="0" class="bux-mini-inp bux-it-price" data-bid="${bill.id}" data-uid="${it.uid}" value="${esc_(it.price)}" style="width:94px; text-align:right;">
                  <span>บ. = <b id="bux-it-sub-${bill.id}-${it.uid}" style="color:#c0392b;">${fmt2_(lineSub)} บ.</b></span>
                  <div style="margin-left:auto; display:flex; gap:5px; flex-wrap:wrap;">
                    <button type="button" class="bux-toggle-edit-name" data-bid="${bill.id}" data-uid="${it.uid}" title="ปรับแก้รายละเอียดชื่อรายการ เช่น ขนาดป้ายไวนิล โดยไม่ต้องยกเลิกพิมพ์ใหม่" style="background:${showNameInput ? '#8e44ad' : '#f5eef8'}; color:${showNameInput ? '#fff' : '#6c3483'}; border:1px solid #d2b4de; border-radius:6px; padding:3px 8px; font-family:'Kanit'; font-size:0.73rem; font-weight:600; cursor:pointer;">✏️ แก้รายละเอียด</button>
                    ${isAdj ? `<button type="button" class="bux-reset-qp" data-uid="${it.uid}" style="background:#f8fafc; color:#475569; border:1px solid #cbd5e1; border-radius:6px; padding:3px 8px; font-family:'Kanit'; font-size:0.73rem; cursor:pointer;">↺ คืนค่าเดิม</button>` : ''}
                    <button type="button" class="bux-split-item" data-bid="${bill.id}" data-uid="${it.uid}" title="แยกรายการเหมาออกเป็นรายการย่อยตามใบเสร็จ" style="background:#ebf5fb; color:#1f618d; border:1px solid #aed6f1; border-radius:6px; padding:3px 8px; font-family:'Kanit'; font-size:0.73rem; font-weight:600; cursor:pointer;">↳ แจงย่อย</button>
                  </div>
                </div>
              </div>
            ` : ''}
          </div>`;
      }).join('');

      const thumbBtn = bill.isNoBill
        ? `<span style="background:#e8f8f5; color:#0e6251; border:1px solid #a3e4d7; padding:3px 9px; border-radius:7px; font-size:0.76rem; font-weight:700;"><i class="fas fa-file-signature"></i> ไม่มีบิลร้านค้า</span>`
        : `<button type="button" class="bux-s2-preview" data-bid="${bill.id}" style="background:#ebf5fb; color:#1f618d; border:1px solid #aed6f1; padding:3px 9px; border-radius:7px; font-family:'Kanit'; font-size:0.76rem; font-weight:700; cursor:pointer;"><i class="fas fa-eye"></i> ดูรูปบิล</button>`;

      return `
        <div class="bux-card" style="border-top:4px solid ${bill.isNoBill ? '#148f77' : '#8e44ad'};">
          <!-- Header ของการ์ดบิล -->
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; padding-bottom:10px; border-bottom:1px solid #eef2f7; margin-bottom:10px;">
            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
              <span style="font-size:0.98rem; font-weight:700; color:${bill.isNoBill ? '#0e6251' : '#5b2c6f'};">
                ${bill.isNoBill ? `📄 ชุดที่ ${billNo}: งานจ้างไม่มีบิล` : `🧾 บิลใบที่ ${billNo}`}
              </span>
              ${thumbBtn}
            </div>
            <div style="display:flex; align-items:center; gap:6px;">
              <span style="font-size:0.78rem; color:#64748b; font-weight:600;">ยอดสุทธิท้ายบิล:</span>
              <input type="number" inputmode="decimal" step="0.01" min="0" class="bux-mini-inp bux-s2-amt" data-bid="${bill.id}" value="${esc_(bill.amount)}"
                style="width:118px; text-align:right; border-color:#c0392b; color:#c0392b; font-size:0.96rem;">
              <span style="font-size:0.82rem; font-weight:700; color:#475569;">฿</span>
            </div>
          </div>

          <!-- สวิตช์ VAT รายบิล -->
          <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:9px 11px; margin-bottom:11px;">
            <div style="font-size:0.78rem; font-weight:700; color:#334155; margin-bottom:6px;">
              <i class="fas fa-percent" style="color:#2980b9;"></i> รูปแบบ VAT ของใบเสร็จใบนี้:
            </div>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <button type="button" class="bux-vat-pill bux-vat-toggle ${!isExc ? 'active-inc' : ''}" data-bid="${bill.id}" data-mode="inclusive">
                <span>${!isExc ? '●' : '○'}</span>
                <span>ไม่มี VAT / ราคารวม VAT ในสินค้าแล้ว</span>
              </button>
              <button type="button" class="bux-vat-pill bux-vat-toggle ${isExc ? 'active-exc' : ''}" data-bid="${bill.id}" data-mode="exclusive">
                <span>${isExc ? '●' : '○'}</span>
                <span>แยก VAT 7% ท้ายบิล (เช่น ไทวัสดุ/โฮมโปร)</span>
              </button>
            </div>
            ${isExc ? `
              <div style="margin-top:8px; padding-top:8px; border-top:1px dashed #cbd5e1; display:flex; align-items:center; flex-wrap:wrap; gap:8px; font-size:0.82rem; color:#1b4f72;">
                <span style="font-weight:700;">ยอด VAT ท้ายบิลใบนี้:</span>
                <input type="number" inputmode="decimal" step="0.01" min="0" class="bux-mini-inp bux-s2-vat" data-bid="${bill.id}" value="${esc_(bill.vatAmount)}" placeholder="0.00"
                  style="width:110px; text-align:right; border-color:#2980b9; color:#1b4f72;">
                <span>บาท</span>
                <button type="button" class="bux-calc-vat7" data-bid="${bill.id}" style="background:#2980b9; color:#fff; border:none; border-radius:7px; padding:5px 10px; font-family:'Kanit'; font-size:0.76rem; font-weight:700; cursor:pointer;">
                  <i class="fas fa-calculator"></i> คำนวณ 7% อัตโนมัติ
                </button>
              </div>
            ` : ''}
          </div>

          <!-- หัวข้อเลือกรายการ -->
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:7px;">
            <span style="font-size:0.82rem; font-weight:700; color:#334155;">
              ติ๊กรายการที่อยู่ในบิลใบนี้ <span style="font-weight:400; color:#64748b;">(แก้จำนวน/หน่วย/ราคาซื้อจริงในแถวได้เลย)</span>
            </span>
            ${availUids.length > 0 ? `
              <button type="button" class="bux-toggle-all" data-bid="${bill.id}" style="background:${allAvailChecked ? '#2980b9' : '#fff'}; color:${allAvailChecked ? '#fff' : '#2980b9'}; border:1.5px solid #2980b9; border-radius:16px; padding:3px 11px; font-family:'Kanit'; font-size:0.76rem; font-weight:700; cursor:pointer;">
                ${allAvailChecked ? '✓ เลือกทั้งหมดแล้ว' : '+ เลือกที่เหลือทั้งหมด'}
              </button>
            ` : ''}
          </div>

          ${itemsListHtml || `<div style="padding:10px; text-align:center; font-size:0.82rem; color:#117864; background:#f4fcfb; border:1px dashed #76d7c4; border-radius:8px;">${prevBilledItems.length > 0 ? '✓ รายการเดิมทั้งหมดมีบิลแนบไว้แล้วก่อนหน้านี้ — หากซื้อเพิ่มกดปุ่มด้านล่างได้เลยครับ' : 'ไม่มีรายการเดิม — กดปุ่ม "+ เพิ่มรายการซื้อเพิ่ม" ด้านล่าง'}</div>`}

          <button type="button" class="bux-add-extra-item" data-bid="${bill.id}" style="width:100%; margin-top:4px; padding:8px; background:#fef9e7; color:#9a7d0a; border:1.5px dashed #f1c40f; border-radius:9px; font-family:'Kanit'; font-size:0.84rem; font-weight:700; cursor:pointer;">
            <i class="fas fa-plus-circle"></i> เพิ่มรายการซื้อเพิ่ม / ทำเพิ่มในบิลใบนี้
          </button>

          <!-- แถบเทียบยอด + Smart VAT 7% + Over-Budget Guard -->
          <div id="bux-bill-bal-${bill.id}">${buildBillBalanceFooterHtml_(st, bill)}</div>
        </div>`;
    }).join('');

    const restoreSectionHtml = splitOrCancelledItems.length > 0
      ? `<div style="background:#f8fafc; border:1px dashed #cbd5e1; border-radius:10px; padding:9px 12px; margin-top:4px; font-size:0.8rem; color:#64748b;">
           <div style="font-weight:700; margin-bottom:5px;">รายการที่ถูกแจงย่อย/ยกเลิกแล้ว (${splitOrCancelledItems.length} รายการ):</div>
           ${splitOrCancelledItems.map(it => `
             <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:3px 0; border-bottom:1px solid #eef2f7;">
               <span style="text-decoration:line-through;">${esc_(it.name)} (${it.status})</span>
               <button type="button" class="bux-restore-orig" data-uid="${it.uid}" style="background:#eafaf1; color:#1e8449; border:1px solid #a9dfbf; border-radius:6px; padding:2px 8px; font-family:'Kanit'; font-size:0.74rem; font-weight:600; cursor:pointer;">↺ คืนค่า</button>
             </div>
           `).join('')}
         </div>`
      : '';

    const unmatchedNowItems = activeItems.filter(it => !ownerMap[it.uid]);
    const unmatchedNowSum = unmatchedNowItems.reduce((acc, it) => acc + itemTotal_(it), 0);
    const unmatchedNowBoxHtml = unmatchedNowItems.length > 0
      ? `<details id="bux-s2-unmatched-details" ${st.unmatchedListExpanded ? 'open' : ''} style="background:#fffaf2; border:1.5px solid #f5b041; border-radius:10px; padding:9px 12px; margin-bottom:12px;">
           <summary style="cursor:pointer; font-size:0.83rem; font-weight:700; color:#b95800; list-style:none; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
             <span><i class="fas fa-exclamation-triangle" style="color:#e67e22;"></i> รายการที่ยังไม่ได้จับคู่บิล (${unmatchedNowItems.length} รายการ • รวม ${fmt2_(unmatchedNowSum)} บ.)</span>
             <span style="font-size:0.74rem; font-weight:600; color:#b95800; text-decoration:underline;">แตะพับ/กางรายชื่อ</span>
           </summary>
           <div style="margin-top:8px; padding-top:8px; border-top:1px dashed #fad7a1; max-height:148px; overflow-y:auto; display:flex; flex-direction:column; gap:4px;">
             ${unmatchedNowItems.map((it, idx) => `
               <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; background:#fff; border:1px solid #fdebd0; border-radius:7px; padding:5px 9px; font-size:0.79rem; color:#2c3e50;">
                 <span>${idx + 1}. <b>${esc_(it.name || '(ยังไม่ระบุชื่อ)')}</b> <span style="color:#64748b;">(${it.qty} ${esc_(it.unit)} = ${fmt_(itemTotal_(it))} บ.)</span></span>
                 <span style="background:#fef5e7; color:#b95800; border:1px solid #f5cba7; padding:1px 7px; border-radius:9px; font-size:0.7rem; font-weight:700; white-space:nowrap;">ยังไม่จับคู่</span>
               </div>
             `).join('')}
           </div>
         </details>`
      : (allActiveItems.length > 0
          ? `<div style="background:#eafaf1; border:1.5px solid #82e0aa; border-radius:10px; padding:8px 12px; margin-bottom:12px; font-size:0.82rem; font-weight:700; color:#145a32; display:flex; align-items:center; gap:7px;">
               <i class="fas fa-check-double" style="color:#27ae60;"></i> จับคู่รายการสินค้าครบทั้งหมดแล้ว (${allActiveItems.length} รายการ) ไม่มีรายการค้าง
             </div>`
          : '');

    body.innerHTML = `
      <div style="background:#fff; border:1px solid #dce1e7; border-radius:10px; padding:9px 13px; margin-bottom:10px; display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px; font-size:0.84rem;">
        <span>บิลทั้งหมด: <b>${st.bills.length}</b> ชุด</span>
        <span>ยอดบิลจริงรวม: <b id="bux-s2-billsum" style="color:#c0392b;">${fmt2_(totalBillsAmt)}</b> บ.</span>
        <span>จับคู่รายการ+VAT แล้ว: <b id="bux-s2-matchsum" style="color:#1e8449;">${fmt2_(totalMatchedWithVat)}</b> บ.</span>
        <span>ยังไม่จับคู่: <b style="color:${unmatchedNowItems.length > 0 ? '#d35400' : '#1e8449'};">${unmatchedNowItems.length}</b> รายการ</span>
      </div>
      ${excelBarHtml}
      ${unmatchedNowBoxHtml}
      ${prevBilledItems.length > 0 ? `
        <details id="bux-s2-prev-details" ${st.prevBilledListExpanded ? 'open' : ''} style="background:#e8f8f5; border:1.5px solid #76d7c4; border-radius:10px; padding:9px 12px; margin-bottom:12px;">
          <summary style="cursor:pointer; font-size:0.83rem; font-weight:700; color:#0e6251; list-style:none; display:flex; justify-content:space-between; align-items:center; gap:8px;">
            <span><i class="fas fa-check-circle" style="color:#148f77;"></i> รายการที่แนบบิลไปแล้วก่อนหน้านี้ (${prevBilledItems.length} รายการ) — ซ่อนจากรายการให้เลือกเพื่อกันซ้ำ</span>
            <span style="font-size:0.75rem; font-weight:600; color:#117864; text-decoration:underline;">แตะดูรายชื่อ</span>
          </summary>
          <div style="margin-top:8px; padding-top:8px; border-top:1px dashed #a3e4d7; max-height:160px; overflow-y:auto; display:flex; flex-direction:column; gap:5px;">
            ${prevBilledItems.map((it, idx) => {
              const info = prevMap[it.uid];
              const linkHtml = (!info.isNoBill && info.url)
                ? `<a href="${esc_(info.url)}" target="_blank" style="color:#1f618d; text-decoration:none; font-weight:700; margin-left:4px;"><i class="fas fa-external-link-alt"></i> ดูบิลเดิม #${info.billIndex}</a>`
                : `<span style="color:#117864; font-weight:600; margin-left:4px;">(ชุดเดิม #${info.billIndex})</span>`;
              return `<div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; background:#fff; border:1px solid #d1f2eb; border-radius:8px; padding:6px 10px; font-size:0.8rem; color:#2c3e50;">
                <span>${idx + 1}. <b>${esc_(it.name)}</b> <span style="color:#64748b;">(${it.qty} ${esc_(it.unit)} = ${fmt_(itemTotal_(it))} บ.)</span></span>
                <span style="background:#d1f2eb; color:#0e6251; padding:2px 8px; border-radius:10px; font-size:0.72rem; font-weight:700; white-space:nowrap;">✓ แนบบิลแล้ว${linkHtml}</span>
              </div>`;
            }).join('')}
          </div>
        </details>
      ` : ''}
      ${billCardsHtml}
      ${restoreSectionHtml}
    `;

    footer.innerHTML = `
      <button type="button" id="bux-s2-back" class="bux-btn" style="background:#eef2f7; color:#475569;">
        <i class="fas fa-arrow-left"></i> กลับไปแก้รูปบิล
      </button>
      <button type="button" id="bux-s2-next" class="bux-btn" style="background:linear-gradient(135deg, #8e44ad, #6c3483); color:#fff; flex:1; max-width:320px;">
        ถัดไป: สรุปก่อนส่ง <i class="fas fa-arrow-right"></i>
      </button>
    `;

    // Bind Step 2 events
    const unmDet = document.getElementById('bux-s2-unmatched-details');
    if (unmDet) unmDet.addEventListener('toggle', () => { st.unmatchedListExpanded = unmDet.open; });
    const prevDet = document.getElementById('bux-s2-prev-details');
    if (prevDet) prevDet.addEventListener('toggle', () => { st.prevBilledListExpanded = prevDet.open; });

    document.getElementById('bux-s2-back').addEventListener('click', () => goToStep_(1));
    document.getElementById('bux-s2-next').addEventListener('click', () => {
      if (validateStep2_()) goToStep_(3);
    });

    const refreshLiveTotals = (bill) => {
      const balEl = document.getElementById('bux-bill-bal-' + bill.id);
      if (balEl) {
        balEl.innerHTML = buildBillBalanceFooterHtml_(st, bill);
        bindBalanceBoxEvents_(balEl);
      }
      const bSumEl = document.getElementById('bux-s2-billsum');
      const mSumEl = document.getElementById('bux-s2-matchsum');
      if (bSumEl) bSumEl.textContent = fmt2_(st.bills.reduce((a, b) => a + (parseFloat(b.amount) || 0), 0));
      if (mSumEl) mSumEl.textContent = fmt2_(st.bills.reduce((a, b) => a + computeBillStats_(st, b).expectedTotal, 0));
    };

    const bindBalanceBoxEvents_ = (scope) => {
      scope.querySelectorAll('.bux-apply-smart-vat').forEach(btn => {
        btn.addEventListener('click', () => {
          const b = st.bills.find(x => x.id === Number(btn.dataset.bid));
          if (!b) return;
          b.vatMode = 'exclusive';
          b.vatAmount = btn.dataset.vat;
          renderStep2_();
        });
      });
      scope.querySelectorAll('.bux-add-extra-item').forEach(btn => {
        btn.addEventListener('click', () => addExtraItemToBill_(Number(btn.dataset.bid)));
      });
      scope.querySelectorAll('.bux-chk-price-up').forEach(chk => {
        chk.addEventListener('change', () => {
          const b = st.bills.find(x => x.id === Number(chk.dataset.bid));
          if (!b) return;
          b.priceIncreaseConfirmed = chk.checked;
          refreshLiveTotals(b);
        });
      });
      scope.querySelectorAll('.bux-inp-price-reason').forEach(inp => {
        inp.addEventListener('input', () => {
          const b = st.bills.find(x => x.id === Number(inp.dataset.bid));
          if (b) b.priceIncreaseReason = inp.value;
        });
      });
    };

    bindBalanceBoxEvents_(body);

    const addExtraItemToBill_ = (bid) => {
      const b = st.bills.find(x => x.id === bid);
      if (!b) return;
      st.itemSeq++;
      const uid = 'add_' + st.itemSeq;
      st.items.push({
        uid,
        name: '',
        qty: 1,
        origQty: 1,
        unit: 'รายการ',
        price: '',
        origPrice: 0,
        status: 'เพิ่มเติม',
        note: 'เพิ่มรายการตอนส่งบิล',
        isOriginal: false,
        isNewThisSession: true,
        splitFrom: ''
      });
      b.selectedUids.add(uid);
      renderStep2_();
      const focusInp = body.querySelector(`.bux-it-name[data-uid="${uid}"]`);
      if (focusInp) focusInp.focus();
    };

    // Excel toggle / export / import
    document.getElementById('bux-toggle-excel').addEventListener('click', () => {
      st.excelExpanded = !st.excelExpanded;
      renderStep2_();
    });
    const expBtn = document.getElementById('bux-exp-xlsx');
    if (expBtn) {
      expBtn.addEventListener('click', async () => {
        if (!window.BillItemsExcel) {
          Swal.fire('ไม่พบโมดูล Excel', 'กรุณากด Ctrl+Shift+R เพื่อรีเฟรชหน้าเว็บครับ', 'warning');
          return;
        }
        const origTxt = expBtn.innerHTML;
        expBtn.disabled = true; expBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> กำลังสร้าง...';
        try {
          const itemBillMap = {};
          st.bills.forEach((b, idx) => {
            b.selectedUids.forEach(uid => {
              const it = st.items.find(x => x.uid === uid);
              if (it && it.name) itemBillMap[it.name] = idx + 1;
            });
          });
          const res = await window.BillItemsExcel.exportTemplate({
            reqId: st.reqId,
            projectName: st.projectName,
            totalAmount: st.totalAmount,
            vatAmount: st.reqVatAmount,
            originalItems: st.items.filter(it => it.isOriginal),
            addedItems: st.items.filter(it => !it.isOriginal),
            itemBillMap,
            allowEditOrigNumbers: true
          });
          st.excelBannerHtml = `<div style="padding:6px 9px; border-radius:6px; background:#fff; border:1px solid #82e0aa; color:#1e8449; font-size:0.78rem;"><i class="fas fa-check-circle"></i> ดาวน์โหลด <b>${esc_(res.fileName)}</b> แล้ว — กรอกเสร็จกดปุ่มสีฟ้า <b>"นำเข้า Excel (.xlsx)"</b> ได้เลยครับ</div>`;
          renderStep2_();
        } catch (err) {
          Swal.fire('ส่งออกไม่สำเร็จ', err.message, 'error');
        } finally {
          expBtn.disabled = false; expBtn.innerHTML = origTxt;
        }
      });
    }
    const impInp = document.getElementById('bux-imp-xlsx');
    if (impInp) {
      impInp.addEventListener('change', async (e) => {
        const f = e.target.files && e.target.files[0];
        impInp.value = '';
        if (!f || !window.BillItemsExcel) return;
        try {
          const origOnly = st.items.filter(it => it.isOriginal);
          const parsed = await window.BillItemsExcel.importFile(f, {
            reqId: st.reqId,
            originalItems: origOnly,
            defaultAddedNote: 'เพิ่มรายการตอนส่งบิล'
          });
          const updMap = {};
          parsed.originalUpdates.forEach(u => { updMap[u.name] = u; });
          origOnly.forEach(it => {
            const u = updMap[it.name];
            if (u) {
              it.status = u.status;
              it.note = u.note;
              if (u.qty !== undefined && u.qty > 0) it.qty = u.qty;
              if (u.unit) it.unit = u.unit;
              if (u.price !== undefined && u.price >= 0) it.price = u.price;
              if (it.status === 'ยกเลิก' || it.status === 'แจงย่อยแล้ว') {
                st.bills.forEach(b => b.selectedUids.delete(it.uid));
              }
            }
          });
          // แทนที่รายการซื้อเพิ่มด้วยชุดจาก Excel
          const keptOrigs = st.items.filter(it => it.isOriginal);
          const newAdded = parsed.addedItems.map(ad => {
            st.itemSeq++;
            return {
              uid: 'add_' + st.itemSeq,
              name: ad.name,
              qty: ad.qty,
              unit: ad.unit,
              price: ad.price,
              origQty: ad.qty,
              origPrice: ad.price,
              status: 'เพิ่มเติม',
              note: ad.note,
              isOriginal: false,
              isNewThisSession: true,
              splitFrom: ad.refOriginal || ''
            };
          });
          st.items = [...keptOrigs, ...newAdded];

          // จับคู่เข้าบิลที่ 1, 2, 3 อัตโนมัติถ้ากรอกคอลัมน์ "บิลที่" ใน Excel
          const assignKeys = Object.keys(parsed.billAssignments || {});
          if (assignKeys.length > 0) {
            const nameToUid = {};
            getUnbilledActiveItems_(st).forEach(it => { nameToUid[it.name] = it.uid; });
            st.bills.forEach((b, idx) => {
              const targetNames = parsed.billAssignments[idx + 1];
              if (Array.isArray(targetNames) && targetNames.length > 0) {
                b.selectedUids.clear();
                targetNames.forEach(nm => { if (nameToUid[nm]) b.selectedUids.add(nameToUid[nm]); });
              }
            });
          }
          st.autoPreselectedOnce = true;
          st.excelBannerHtml = `<div style="padding:7px 10px; border-radius:7px; background:#eafaf1; border:1.5px solid #27ae60; color:#145a32; font-size:0.78rem;"><b><i class="fas fa-check-circle"></i> นำเข้า Excel สำเร็จ!</b> ปรับจำนวน/ราคา ${parsed.summary.adjustedQtyPriceCount || 0} • แจงย่อย ${parsed.summary.splitOrigCount} • ยกเลิก ${parsed.summary.cancelledCount} • รายการใหม่ ${parsed.summary.addedCount}</div>`;
          renderStep2_();
        } catch (err) {
          st.excelBannerHtml = `<div style="padding:7px 10px; border-radius:7px; background:#fdedec; border:1px solid #f5b7b1; color:#c0392b; font-size:0.78rem; white-space:pre-line;"><b>นำเข้าไม่สำเร็จ:</b> ${esc_(err.message)}</div>`;
          renderStep2_();
        }
      });
    }

    // Preview receipt image
    body.querySelectorAll('.bux-s2-preview').forEach(btn => {
      btn.addEventListener('click', () => {
        const b = st.bills.find(x => x.id === Number(btn.dataset.bid));
        previewBillMedia_(b);
      });
    });

    // Edit bill amount inline
    body.querySelectorAll('.bux-s2-amt').forEach(inp => {
      inp.addEventListener('input', () => {
        const b = st.bills.find(x => x.id === Number(inp.dataset.bid));
        if (!b) return;
        b.amount = inp.value;
        refreshLiveTotals(b);
      });
    });

    // VAT Mode toggle per bill
    body.querySelectorAll('.bux-vat-toggle').forEach(btn => {
      btn.addEventListener('click', () => {
        const b = st.bills.find(x => x.id === Number(btn.dataset.bid));
        if (!b) return;
        b.vatMode = btn.dataset.mode;
        if (b.vatMode === 'exclusive') {
          const curVat = parseFloat(b.vatAmount);
          if (isNaN(curVat) || curVat <= 0) {
            const cs = computeBillStats_(st, b);
            if (cs.itemsSum > 0) {
              const est7 = Number((cs.itemsSum * 0.07).toFixed(2));
              const diffFromBill = cs.hasBillAmt && cs.billAmt > cs.itemsSum ? Number((cs.billAmt - cs.itemsSum).toFixed(2)) : 0;
              b.vatAmount = (diffFromBill > 0 && Math.abs(diffFromBill - est7) <= Math.max(2, est7 * 0.1))
                ? String(diffFromBill)
                : String(est7);
            } else if (cs.hasBillAmt) {
              b.vatAmount = String(Number((cs.billAmt - (cs.billAmt / 1.07)).toFixed(2)));
            }
          }
        }
        renderStep2_();
      });
    });

    // VAT amount input & auto-calc 7% button
    body.querySelectorAll('.bux-s2-vat').forEach(inp => {
      inp.addEventListener('input', () => {
        const b = st.bills.find(x => x.id === Number(inp.dataset.bid));
        if (!b) return;
        b.vatAmount = inp.value;
        refreshLiveTotals(b);
      });
    });
    body.querySelectorAll('.bux-calc-vat7').forEach(btn => {
      btn.addEventListener('click', () => {
        const b = st.bills.find(x => x.id === Number(btn.dataset.bid));
        if (!b) return;
        const cs = computeBillStats_(st, b);
        if (cs.itemsSum > 0) {
          b.vatAmount = String(Number((cs.itemsSum * 0.07).toFixed(2)));
        } else if (cs.hasBillAmt) {
          b.vatAmount = String(Number((cs.billAmt - (cs.billAmt / 1.07)).toFixed(2)));
        }
        renderStep2_();
      });
    });

    // Toggle all remaining items
    body.querySelectorAll('.bux-toggle-all').forEach(btn => {
      btn.addEventListener('click', () => {
        const bIdx = st.bills.findIndex(x => x.id === Number(btn.dataset.bid));
        if (bIdx === -1) return;
        const b = st.bills[bIdx];
        const bNo = bIdx + 1;
        const avail = activeItems.filter(it => !ownerMap[it.uid] || ownerMap[it.uid] === bNo);
        const allSel = avail.length > 0 && avail.every(it => b.selectedUids.has(it.uid));
        if (allSel) b.selectedUids.clear();
        else avail.forEach(it => b.selectedUids.add(it.uid));
        renderStep2_();
      });
    });

    // Individual item checkbox
    body.querySelectorAll('.bux-item-chk').forEach(chk => {
      chk.addEventListener('change', () => {
        const b = st.bills.find(x => x.id === Number(chk.dataset.bid));
        if (!b) return;
        if (chk.checked) b.selectedUids.add(chk.dataset.uid);
        else b.selectedUids.delete(chk.dataset.uid);
        renderStep2_();
      });
    });

    // Inline item edits (name, qty, unit, price)
    const bindItemEdit = (sel, field, isNum) => {
      body.querySelectorAll(sel).forEach(inp => {
        inp.addEventListener('input', () => {
          const it = st.items.find(x => x.uid === inp.dataset.uid);
          const b = st.bills.find(x => x.id === Number(inp.dataset.bid));
          if (!it) return;
          it[field] = isNum ? (inp.value === '' ? '' : parseFloat(inp.value)) : inp.value;
          if (isNum && b) {
            const sub = itemTotal_(it);
            const subEl = document.getElementById(`bux-it-sub-${b.id}-${it.uid}`);
            if (subEl) subEl.textContent = fmt2_(sub) + ' บ.';
            const bdgEl = document.getElementById(`bux-it-badge-${b.id}-${it.uid}`);
            if (bdgEl) bdgEl.textContent = fmt_(sub) + ' บ.';
            refreshLiveTotals(b);
          }
        });
      });
    };
    bindItemEdit('.bux-it-name', 'name', false);
    bindItemEdit('.bux-it-unit', 'unit', false);
    body.querySelectorAll('.bux-it-unit').forEach(inp => {
      inp.addEventListener('change', () => {
        const it = st.items.find(x => x.uid === inp.dataset.uid);
        if (it && it.isOriginal) {
          it.unit = String(inp.value || '').trim() || it.origUnit || 'รายการ';
          renderStep2_();
        }
      });
    });
    bindItemEdit('.bux-it-qty', 'qty', true);
    bindItemEdit('.bux-it-price', 'price', true);

    // Toggle inline name/detail edit for original items (e.g., vinyl size)
    body.querySelectorAll('.bux-toggle-edit-name').forEach(btn => {
      btn.addEventListener('click', () => {
        const it = st.items.find(x => x.uid === btn.dataset.uid);
        if (!it) return;
        it.isEditingName = !it.isEditingName;
        renderStep2_();
        if (it.isEditingName) {
          const nmInp = body.querySelector(`.bux-orig-name-inp[data-bid="${btn.dataset.bid}"][data-uid="${it.uid}"]`);
          if (nmInp) { nmInp.focus(); nmInp.setSelectionRange(nmInp.value.length, nmInp.value.length); }
        }
      });
    });
    body.querySelectorAll('.bux-orig-name-inp').forEach(inp => {
      inp.addEventListener('input', () => {
        const it = st.items.find(x => x.uid === inp.dataset.uid);
        if (!it) return;
        it.name = inp.value;
        const titleEl = document.getElementById(`bux-it-title-${inp.dataset.bid}-${it.uid}`);
        if (titleEl) titleEl.textContent = inp.value || '(ยังไม่ระบุรายละเอียด)';
      });
      inp.addEventListener('change', () => {
        const it = st.items.find(x => x.uid === inp.dataset.uid);
        if (!it) return;
        it.name = String(inp.value || '').trim() || it.origName;
        renderStep2_();
      });
    });

    // Reset original name/qty/unit/price
    body.querySelectorAll('.bux-reset-qp').forEach(btn => {
      btn.addEventListener('click', () => {
        const it = st.items.find(x => x.uid === btn.dataset.uid);
        if (!it) return;
        it.name = it.origName || it.name;
        it.isEditingName = false;
        it.qty = it.origQty;
        it.unit = it.origUnit || it.unit;
        it.price = it.origPrice;
        if (String(it.note || '').startsWith('ปรับซื้อจริง') || String(it.note || '').startsWith('ปรับรายละเอียด')) it.note = '';
        renderStep2_();
      });
    });

    // Split original item into sub-item right inside this bill
    body.querySelectorAll('.bux-split-item').forEach(btn => {
      btn.addEventListener('click', () => {
        const it = st.items.find(x => x.uid === btn.dataset.uid);
        const b = st.bills.find(x => x.id === Number(btn.dataset.bid));
        if (!it || !b) return;
        it.status = 'แจงย่อยแล้ว';
        it.note = 'แจงรายละเอียดรายการย่อยตอนส่งบิล';
        st.bills.forEach(x => x.selectedUids.delete(it.uid));

        st.itemSeq++;
        const subUid = 'add_' + st.itemSeq;
        st.items.push({
          uid: subUid,
          name: '',
          qty: 1,
          origQty: 1,
          unit: it.unit || 'ชิ้น',
          price: '',
          origPrice: 0,
          status: 'เพิ่มเติม',
          note: `แจงย่อยจาก: ${it.name}`,
          isOriginal: false,
          isNewThisSession: true,
          splitFrom: it.name
        });
        b.selectedUids.add(subUid);
        renderStep2_();
        const focusInp = body.querySelector(`.bux-it-name[data-uid="${subUid}"]`);
        if (focusInp) focusInp.focus();
      });
    });

    // Delete added/split item
    body.querySelectorAll('.bux-del-added-it').forEach(btn => {
      btn.addEventListener('click', () => {
        const uid = btn.dataset.uid;
        st.bills.forEach(b => b.selectedUids.delete(uid));
        st.items = st.items.filter(x => x.uid !== uid);
        renderStep2_();
      });
    });

    // Restore split/cancelled original item
    body.querySelectorAll('.bux-restore-orig').forEach(btn => {
      btn.addEventListener('click', () => {
        const it = st.items.find(x => x.uid === btn.dataset.uid);
        if (!it) return;
        it.status = 'ปกติ';
        it.qty = it.origQty;
        it.unit = it.origUnit || it.unit;
        it.price = it.origPrice;
        it.note = '';
        renderStep2_();
      });
    });
  }

  function validateStep2_() {
    const st = wzState_;
    if (!st) return false;

    for (let i = 0; i < st.items.length; i++) {
      const it = st.items[i];
      if (it.isOriginal && it.status === 'ปกติ' && !String(it.name || '').trim()) {
        Swal.fire({ icon: 'warning', title: 'รายละเอียดรายการว่าง', text: `รายการเดิม "${it.origName}": กรุณาระบุรายละเอียดรายการ (หรือกด ↺ คืนค่าเดิม) ครับ`, customClass: { container: 'kanit-font' } });
        return false;
      }
      if (!it.isOriginal) {
        if (!String(it.name || '').trim()) {
          Swal.fire({ icon: 'warning', title: 'ชื่อรายการไม่ครบ', text: 'กรุณากรอกชื่อรายการที่ซื้อเพิ่ม/แจงย่อย (หรือกด ✕ ลบแถวว่างออกครับ)', customClass: { container: 'kanit-font' } });
          return false;
        }
        const p = parseFloat(it.price);
        if (it.price === '' || isNaN(p) || p < 0) {
          Swal.fire({ icon: 'warning', title: 'ราคาไม่ครบ', text: `รายการ "${it.name}": กรุณาระบุราคาต่อหน่วยครับ`, customClass: { container: 'kanit-font' } });
          return false;
        }
      }
    }

    const activeCount = getUnbilledActiveItems_(st).length;
    for (let i = 0; i < st.bills.length; i++) {
      const b = st.bills[i];
      const lbl = b.isNoBill ? `ชุดที่ ${i + 1} (ไม่มีบิล)` : `บิลใบที่ ${i + 1}`;
      const cs = computeBillStats_(st, b);
      if (!cs.hasBillAmt) {
        Swal.fire({ icon: 'warning', title: 'ยอดเงินไม่ครบ', text: `${lbl}: กรุณาระบุยอดสุทธิท้ายบิลครับ`, customClass: { container: 'kanit-font' } });
        return false;
      }
      if (activeCount > 0 && cs.selectedCount === 0) {
        Swal.fire({ icon: 'warning', title: 'ยังไม่จับคู่รายการ', text: `${lbl}: กรุณาติ๊กเลือกรายการที่อยู่ในบิลนี้อย่างน้อย 1 รายการครับ`, customClass: { container: 'kanit-font' } });
        return false;
      }
      if (b.vatMode === 'exclusive' && (b.vatAmount === '' || isNaN(parseFloat(b.vatAmount)) || parseFloat(b.vatAmount) < 0)) {
        Swal.fire({ icon: 'warning', title: 'กรอกยอด VAT ไม่ครบ', text: `${lbl}: เลือกแยก VAT 7% ท้ายบิลไว้ กรุณาระบุยอด VAT (หรือกดปุ่มคำนวณ 7%) ครับ`, customClass: { container: 'kanit-font' } });
        return false;
      }
      if (cs.diff > 1 && !b.priceIncreaseConfirmed) {
        const msg = cs.smartVatSuggestion !== null
          ? `${lbl}: ยอดบิลสูงกว่าค่าสินค้า +${fmt2_(cs.diff)} บ. (ใกล้เคียง VAT 7%) — กดปุ่มสีฟ้า "ใช่ ใส่ VAT ให้เลย" หรือเลือกแยก VAT ท้ายบิลก่อนครับ`
          : `${lbl}: ยอดบิลสูงกว่าผลรวมรายการ +${fmt2_(cs.diff)} บ. — กรุณากดเพิ่มรายการที่ซื้อเพิ่ม หรือติ๊กยืนยันว่าเป็นรายการเดิมที่ราคาปรับขึ้นครับ`;
        Swal.fire({ icon: 'warning', title: 'ยอดบิลสูงกว่ารายการที่เลือก', text: msg, customClass: { container: 'kanit-font' } });
        return false;
      }
    }
    return true;
  }

  // --------------------------------------------------------------------------
  // STEP 3: สรุปก่อนส่ง & ถามจัดการรายการที่ไม่ได้ผูกกับบิลใดเลยครั้งเดียว
  // --------------------------------------------------------------------------
  function getUnmatchedOriginals_(st) {
    const allSelectedUids = new Set();
    st.bills.forEach(b => b.selectedUids.forEach(u => allSelectedUids.add(u)));
    const prevMap = (st && st.previouslyBilledMap) || {};
    return st.items.filter(it =>
      it.isOriginal &&
      it.status === 'ปกติ' &&
      !allSelectedUids.has(it.uid) &&
      !prevMap[it.uid]
    );
  }

  function renderStep3_() {
    const st = wzState_;
    const body = document.getElementById('bux-body');
    const footer = document.getElementById('bux-footer');

    const prevBills = st.existingBills || [];
    const prevActualTotal = Number(prevBills.reduce((acc, b) => acc + (Number(b.actualAmount) || 0), 0).toFixed(2));
    const prevBilledCount = Object.keys(st.previouslyBilledMap || {}).length;
    const totalActual = Number(st.bills.reduce((acc, b) => acc + (parseFloat(b.amount) || 0), 0).toFixed(2));
    const combinedActual = Number((prevActualTotal + totalActual).toFixed(2));
    const totalVat = st.bills.reduce((acc, b) => acc + computeBillStats_(st, b).vatAmt, 0);
    const totalGoods = st.bills.reduce((acc, b) => acc + computeBillStats_(st, b).itemsSum, 0);
    const diffReq = Number((combinedActual - st.totalAmount).toFixed(2));
    const unmatchedOrigs = getUnmatchedOriginals_(st);

    const billsSummaryHtml = st.bills.map((b, idx) => {
      const cs = computeBillStats_(st, b);
      const vatBadge = b.vatMode === 'exclusive'
        ? `<span style="background:#ebf5fb; color:#1f618d; border:1px solid #aed6f1; padding:2px 8px; border-radius:10px; font-size:0.74rem; font-weight:700;">แยก VAT ท้ายบิล ${fmt2_(cs.vatAmt)} บ.</span>`
        : `<span style="background:#eafaf1; color:#1e8449; border:1px solid #a9dfbf; padding:2px 8px; border-radius:10px; font-size:0.74rem; font-weight:600;">ไม่มี VAT / รวมในสินค้าแล้ว</span>`;
      const itemNames = cs.selectedItems.map(it => `${esc_(it.name)} <span style="color:#64748b;">(${it.qty} ${esc_(it.unit)} = ${fmt_(itemTotal_(it))} บ.)</span>`);
      return `
        <div style="border:1px solid #e2e8f0; border-radius:10px; padding:10px 12px; margin-bottom:8px; background:#fff;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:6px;">
            <div style="display:flex; align-items:center; gap:7px; flex-wrap:wrap;">
              <b style="color:${b.isNoBill ? '#0e6251' : '#5b2c6f'};">${b.isNoBill ? `📄 ชุดที่ ${idx + 1} (งานจ้างไม่มีบิล)` : `🧾 บิลใบที่ ${idx + 1}`}</b>
              ${vatBadge}
            </div>
            <b style="color:#c0392b; font-size:1.02rem;">${fmt2_(cs.billAmt)} บ.</b>
          </div>
          <div style="font-size:0.8rem; color:#334155; line-height:1.5; padding-left:8px; border-left:2px solid #e2e8f0;">
            ${itemNames.length > 0 ? itemNames.map(x => `<div>• ${x}</div>`).join('') : '<div style="color:#94a3b8;">- ไม่ได้ระบุรายการ -</div>'}
          </div>
        </div>`;
    }).join('');

    const hasPickedUnmatched = st.unmatchedAction === 'keep' || st.unmatchedAction === 'cancel';
    const unmatchedBoxHtml = unmatchedOrigs.length > 0
      ? `<div id="bux-unmatched-box" class="bux-card" style="border:2px solid ${hasPickedUnmatched ? '#82e0aa' : '#e67e22'}; background:${hasPickedUnmatched ? '#f8fdf9' : '#fffaf2'}; transition:box-shadow 0.2s;">
           <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:6px;">
             <div style="font-weight:700; color:${hasPickedUnmatched ? '#1e8449' : '#b95800'}; font-size:0.94rem;">
               <i class="fas fa-exclamation-circle"></i> พบ ${unmatchedOrigs.length} รายการเดิมที่ไม่ได้อยู่ในบิลใดเลย — ต้องการจัดการอย่างไรครับ?
             </div>
             ${!hasPickedUnmatched
               ? `<span style="background:#e74c3c; color:#fff; font-size:0.72rem; font-weight:700; padding:2px 8px; border-radius:10px;">* กรุณาเลือก 1 ข้อก่อนส่ง</span>`
               : `<span style="background:#27ae60; color:#fff; font-size:0.72rem; font-weight:700; padding:2px 8px; border-radius:10px;">✓ เลือกแล้ว</span>`}
           </div>
           <div style="background:#fff; border:1px solid #fad7a1; border-radius:8px; padding:8px 10px; margin-bottom:10px; font-size:0.82rem; color:#475569;">
             ${unmatchedOrigs.map((it, i) => `<div>${i + 1}. ${esc_(it.name)} (${it.qty} ${esc_(it.unit)} = ${fmt_(itemTotal_(it))} บ.)</div>`).join('')}
           </div>
           <div style="display:flex; flex-direction:column; gap:8px;">
             <label style="display:flex; align-items:flex-start; gap:8px; padding:9px 11px; border-radius:9px; cursor:pointer; border:1.5px solid ${st.unmatchedAction === 'keep' ? '#2980b9' : '#cbd5e1'}; background:${st.unmatchedAction === 'keep' ? '#ebf5fb' : '#fff'}; font-size:0.84rem;">
               <input type="radio" name="bux_unmatched" class="bux-unmatched-rad" value="keep" ${st.unmatchedAction === 'keep' ? 'checked' : ''} style="margin-top:3px; accent-color:#2980b9;">
               <span><b>รอแนบบิลเพิ่มเติมภายหลัง</b><br><span style="font-size:0.76rem; color:#64748b;">คงสถานะ "ปกติ" ไว้ เพื่อกลับมาแนบบิลใบถัดไปในภายหลัง</span></span>
             </label>
             <label style="display:flex; align-items:flex-start; gap:8px; padding:9px 11px; border-radius:9px; cursor:pointer; border:1.5px solid ${st.unmatchedAction === 'cancel' ? '#e67e22' : '#cbd5e1'}; background:${st.unmatchedAction === 'cancel' ? '#fef5e7' : '#fff'}; font-size:0.84rem;">
               <input type="radio" name="bux_unmatched" class="bux-unmatched-rad" value="cancel" ${st.unmatchedAction === 'cancel' ? 'checked' : ''} style="margin-top:3px; accent-color:#e67e22;">
               <span><b>ไม่ได้จัดซื้อรายการเหล่านี้แล้ว</b><br><span style="font-size:0.76rem; color:#64748b;">ระบบจะมาร์กเป็น "ยกเลิก (ไม่ได้ซื้อ)" และไม่นำไปรวมยอดใน Excel งานพัสดุ</span></span>
             </label>
           </div>
         </div>`
      : '';

    body.innerHTML = `
      <div class="bux-card" style="background:linear-gradient(135deg, #f8f4fb, #eef7f2); border:1.5px solid #d2b4de;">
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(140px, 1fr)); gap:10px; text-align:center;">
          <div style="background:#fff; border-radius:10px; padding:10px; border:1px solid #e2e8f0;">
            <div style="font-size:0.74rem; color:#64748b;">ยอดขออนุมัติเดิม</div>
            <div style="font-size:1.12rem; font-weight:700; color:#334155;">${fmt2_(st.totalAmount)} บ.</div>
          </div>
          ${prevBills.length > 0 ? `
            <div style="background:#fff; border-radius:10px; padding:10px; border:1px solid #a3e4d7;">
              <div style="font-size:0.74rem; color:#117864;">บิลเดิมที่ส่งไว้แล้ว (${prevBills.length} ชุด)</div>
              <div style="font-size:1.12rem; font-weight:700; color:#0e6251;">${fmt2_(prevActualTotal)} บ.</div>
              <div style="font-size:0.7rem; color:#148f77;">จับคู่แล้ว ${prevBilledCount} รายการ</div>
            </div>
          ` : ''}
          <div style="background:#fff; border-radius:10px; padding:10px; border:1px solid #e2e8f0;">
            <div style="font-size:0.74rem; color:#64748b;">${prevBills.length > 0 ? `แนบเพิ่มครั้งนี้ (${st.bills.length} ชุด)` : `ยอดจ่ายจริงรวม (${st.bills.length} ชุด)`}</div>
            <div style="font-size:1.18rem; font-weight:700; color:${diffReq > 0 ? '#c0392b' : '#1e8449'};">${fmt2_(totalActual)} บ.</div>
            <div style="font-size:0.7rem; color:#64748b;">สินค้า ${fmt2_(totalGoods)}${totalVat > 0 ? ` + VAT ${fmt2_(totalVat)}` : ''}</div>
          </div>
          <div style="background:#fff; border-radius:10px; padding:10px; border:1px solid #e2e8f0;">
            <div style="font-size:0.74rem; color:#64748b;">${prevBills.length > 0 ? `รวมทั้งหมด (${fmt2_(combinedActual)} บ.)` : 'เทียบยอดขอเดิม'}</div>
            <div style="font-size:1.06rem; font-weight:700; color:${diffReq > 0 ? '#e67e22' : '#16a085'};">
              ${Math.abs(diffReq) < 0.01 ? '✓ ตรงยอดพอดี' : (diffReq < 0 ? `ประหยัด ${fmt2_(Math.abs(diffReq))} บ.` : `สูงกว่า +${fmt2_(diffReq)} บ.`)}
            </div>
          </div>
        </div>
        ${diffReq > 0 ? `<div style="margin-top:8px; font-size:0.78rem; color:#b95800; text-align:center;"><i class="fas fa-info-circle"></i> ยอดจ่ายจริงรวมสูงกว่าที่ขอไว้ — บันทึกส่งได้ปกติ งานบัญชีจะหักส่วนต่างจากงบโครงการตอนกระทบยอดครับ</div>` : ''}
        ${prevBills.length > 0 && unmatchedOrigs.length === 0 ? `<div style="margin-top:8px; font-size:0.8rem; color:#0e6251; background:#d1f2eb; border-radius:8px; padding:6px 10px; text-align:center; font-weight:600;"><i class="fas fa-check-double"></i> รายการเดิมทั้งหมดมีบิลแนบครบถ้วนแล้ว (รวมบิลเดิมที่ส่งไว้ก่อนหน้า)</div>` : ''}
      </div>

      ${unmatchedBoxHtml}

      <div style="font-size:0.86rem; font-weight:700; color:#334155; margin-bottom:7px;">
        <i class="fas fa-list-check" style="color:#8e44ad;"></i> รายละเอียดบิลที่จะส่งเข้าระบบ (${st.bills.length} ชุด):
      </div>
      ${billsSummaryHtml}
    `;

    footer.innerHTML = `
      <button type="button" id="bux-s3-back" class="bux-btn" style="background:#eef2f7; color:#475569;">
        <i class="fas fa-arrow-left"></i> กลับไปแก้ไข
      </button>
      <button type="button" id="bux-s3-submit" class="bux-btn" style="background:linear-gradient(135deg, #27ae60, #1e8449); color:#fff; flex:1; max-width:340px; box-shadow:0 3px 10px rgba(39,174,96,0.32);">
        <i class="fas fa-check-circle"></i> ยืนยันและส่งข้อมูลทั้งหมด
      </button>
    `;

    document.getElementById('bux-s3-back').addEventListener('click', () => goToStep_(2));
    document.getElementById('bux-s3-submit').addEventListener('click', submitWizardUx3_);
    body.querySelectorAll('.bux-unmatched-rad').forEach(rad => {
      rad.addEventListener('change', () => {
        st.unmatchedAction = rad.value;
        renderStep3_();
      });
    });
  }

  function setWizardSubmittingUI_(isBusy) {
    const submitBtn = document.getElementById('bux-s3-submit');
    const backBtn = document.getElementById('bux-s3-back');
    const closeBtn = document.getElementById('bux-close-btn');
    const modal = document.getElementById('billUx3Modal');
    if (submitBtn) {
      submitBtn.disabled = !!isBusy;
      submitBtn.innerHTML = isBusy
        ? '<i class="fas fa-spinner fa-spin"></i> กำลังบันทึกและส่งข้อมูล...'
        : '<i class="fas fa-check-circle"></i> ยืนยันและส่งข้อมูลทั้งหมด';
    }
    if (backBtn) backBtn.disabled = !!isBusy;
    if (closeBtn) closeBtn.disabled = !!isBusy;
    if (modal) {
      modal.querySelectorAll('.bux-step-btn').forEach(b => { b.disabled = !!isBusy; });
    }
  }

  async function confirmUnmatchedActionSwal_(unmatchedOrigs) {
    return new Promise((resolve) => {
      let picked = '';
      const listHtml = unmatchedOrigs
        .map((it, i) => `<div style="padding:2px 0;">${i + 1}. <b>${esc_(it.name)}</b> <span style="color:#64748b;">(${it.qty} ${esc_(it.unit)} = ${fmt_(itemTotal_(it))} บ.)</span></div>`)
        .join('');

      Swal.fire({
        icon: 'warning',
        title: `พบ ${unmatchedOrigs.length} รายการเดิมที่ยังไม่ถูกผูกบิล`,
        width: 520,
        showConfirmButton: false,
        showCancelButton: false,
        showCloseButton: true,
        allowOutsideClick: false,
        customClass: { container: 'kanit-font' },
        html: `
          <div style="text-align:left; font-size:0.85rem; color:#334155; line-height:1.45;">
            <div style="margin-bottom:8px;">คุณยังไม่ได้เลือกว่าจะจัดการกับรายการเดิมที่เหลือเหล่านี้อย่างไรครับ:</div>
            <div style="background:#fffaf2; border:1px solid #fad7a1; border-radius:9px; padding:8px 11px; margin-bottom:13px; max-height:150px; overflow-y:auto; font-size:0.82rem;">
              ${listHtml}
            </div>
            <div style="display:flex; flex-direction:column; gap:9px;">
              <button type="button" id="bux-sw-keep" style="width:100%; text-align:left; padding:11px 13px; border-radius:10px; border:1.5px solid #2980b9; background:#ebf5fb; color:#1b4f72; font-family:'Kanit'; cursor:pointer;">
                <div style="font-weight:700; font-size:0.92rem;"><i class="fas fa-clock"></i> รอแนบบิลเพิ่มเติมภายหลัง</div>
                <div style="font-size:0.76rem; color:#2471a3; margin-top:2px;">คงสถานะ "ปกติ" ไว้ เพื่อกลับมาแนบบิลใบถัดไปในภายหลัง</div>
              </button>
              <button type="button" id="bux-sw-cancel" style="width:100%; text-align:left; padding:11px 13px; border-radius:10px; border:1.5px solid #e67e22; background:#fef5e7; color:#9c4a00; font-family:'Kanit'; cursor:pointer;">
                <div style="font-weight:700; font-size:0.92rem;"><i class="fas fa-ban"></i> ไม่ได้จัดซื้อรายการเหล่านี้แล้ว</div>
                <div style="font-size:0.76rem; color:#b95800; margin-top:2px;">มาร์กเป็น "ยกเลิก (ไม่ได้ซื้อ)" และไม่นำไปรวมยอดใน Excel งานพัสดุ</div>
              </button>
              <button type="button" id="bux-sw-back" style="width:100%; padding:9px 12px; border-radius:9px; border:1px solid #cbd5e1; background:#f8fafc; color:#475569; font-family:'Kanit'; font-size:0.86rem; font-weight:600; cursor:pointer;">
                <i class="fas fa-arrow-left"></i> กลับไปตรวจสอบก่อน
              </button>
            </div>
          </div>
        `,
        didOpen: () => {
          document.getElementById('bux-sw-keep').addEventListener('click', () => { picked = 'keep'; Swal.close(); });
          document.getElementById('bux-sw-cancel').addEventListener('click', () => { picked = 'cancel'; Swal.close(); });
          document.getElementById('bux-sw-back').addEventListener('click', () => { picked = ''; Swal.close(); });
        },
        willClose: () => {
          resolve(picked);
        }
      });
    });
  }

  async function submitWizardUx3_() {
    const st = wzState_;
    if (!st || st.isSubmitting) return;
    st.isSubmitting = true;
    setWizardSubmittingUI_(true);

    if (!st.existingBillsLoaded && st.existingBillsPromise) {
      await st.existingBillsPromise;
    }
    const unmatchedOrigs = getUnmatchedOriginals_(st);
    if (unmatchedOrigs.length > 0 && st.unmatchedAction !== 'keep' && st.unmatchedAction !== 'cancel') {
      const pickedAction = await confirmUnmatchedActionSwal_(unmatchedOrigs);
      if (pickedAction !== 'keep' && pickedAction !== 'cancel') {
        st.isSubmitting = false;
        setWizardSubmittingUI_(false);
        const box = document.getElementById('bux-unmatched-box');
        if (box) {
          box.scrollIntoView({ behavior: 'smooth', block: 'center' });
          box.style.boxShadow = '0 0 0 4px rgba(231, 76, 60, 0.32)';
          setTimeout(() => { if (box) box.style.boxShadow = ''; }, 1800);
        }
        return;
      }
      st.unmatchedAction = pickedAction;
      const rad = document.querySelector(`.bux-unmatched-rad[value="${pickedAction}"]`);
      if (rad) rad.checked = true;
    }

    const autoCancelUids = new Set(st.unmatchedAction === 'cancel' ? unmatchedOrigs.map(x => x.uid) : []);

    Swal.fire({
      title: 'กำลังบันทึกข้อมูล...',
      text: 'กำลังเตรียมรูปบิลและรายการพัสดุ...',
      allowOutsideClick: false,
      allowEscapeKey: false,
      didOpen: () => Swal.showLoading(),
      customClass: { container: 'kanit-font' }
    });

    try {
      // 1. เตรียม itemUpdates (รายการเดิมที่แก้รายละเอียด/จำนวน/หน่วย/ราคา/ยกเลิก/แจงย่อย + รายการซื้อเพิ่ม)
      const modifiedOriginals = st.items
        .filter(it => it.isOriginal)
        .map(it => {
          const isAutoCancel = autoCancelUids.has(it.uid);
          const finalStatus = isAutoCancel ? 'ยกเลิก' : it.status;
          const cleanName = String(it.name || '').trim() || it.origName;
          const nameChanged = !isAutoCancel && finalStatus === 'ปกติ' && cleanName !== it.origName;
          const qpOnlyChanged = !isAutoCancel && finalStatus === 'ปกติ' && (
            Math.abs((parseFloat(it.qty) || 0) - (Number(it.origQty) || 0)) > 0.0001 ||
            Math.abs((parseFloat(it.price) || 0) - (Number(it.origPrice) || 0)) > 0.005 ||
            String(it.unit || '').trim() !== String(it.origUnit || '').trim()
          );
          let finalNote = isAutoCancel ? 'ไม่ได้จัดซื้อ' : String(it.note || '').trim();
          const cleanUnit = String(it.unit || '').trim() || it.origUnit || 'รายการ';
          const autoTags = [];
          if (nameChanged && !finalNote.includes(`เดิม: ${it.origName}`)) {
            autoTags.push(`ปรับรายละเอียด (เดิม: ${it.origName})`);
          }
          if (qpOnlyChanged && !finalNote.includes('ปรับซื้อจริง')) {
            autoTags.push(`ปรับซื้อจริง (เดิม ${it.origQty} ${it.origUnit || cleanUnit} × ${fmt_(it.origPrice)} บ.)`);
          }
          if (autoTags.length > 0) {
            const tagStr = autoTags.join(' • ');
            finalNote = finalNote ? `${tagStr} • ${finalNote}` : tagStr;
          }
          return {
            originalName: it.origName,
            name: it.origName,
            newName: nameChanged ? cleanName : undefined,
            qty: Number(it.qty) || 1,
            unit: cleanUnit,
            price: Number(it.price) || 0,
            status: finalStatus,
            note: finalNote
          };
        });

      const prevMapForSubmit = st.previouslyBilledMap || {};
      const addedItems = st.items
        .filter(it => !it.isOriginal && !prevMapForSubmit[it.uid] && String(it.name || '').trim() !== '')
        .map(it => ({
          name: String(it.name).trim(),
          qty: Number(it.qty) || 1,
          unit: String(it.unit || 'รายการ').trim() || 'รายการ',
          price: Number(it.price) || 0,
          note: String(it.note || 'เพิ่มรายการตอนส่งบิล').trim()
        }));

      const hasItemChanges = autoCancelUids.size > 0 ||
        st.items.some(it => it.isOriginal && (it.status === 'ยกเลิก' || it.status === 'แจงย่อยแล้ว' || isOrigQpChanged_(it))) ||
        addedItems.length > 0;

      // 2. เตรียมข้อมูลบิลทุกใบพร้อม vatMode & vatAmount
      const preparedBills = await Promise.all(st.bills.map(async (b) => {
        const cs = computeBillStats_(st, b);
        const parts = cs.selectedItems.map(it => String(it.name).trim()).filter(Boolean);

        if (b.vatMode === 'exclusive' && cs.vatAmt > 0) {
          parts.push(`[แยก VAT ท้ายบิล ${fmt2_(cs.vatAmt)} บ.]`);
        }
        if (b.priceIncreaseConfirmed) {
          const rClean = String(b.priceIncreaseReason || '').replace(/,/g, ' ').trim();
          parts.push(rClean ? `[ยืนยันราคาปรับขึ้น: ${rClean}]` : '[ยืนยันรายการเดิมทั้งหมด-ราคาปรับขึ้น]');
        }

        if (b.isNoBill) {
          const expAmt = cs.expectedTotal > 0 ? cs.expectedTotal : st.totalAmount;
          const diff = Number((cs.billAmt - expAmt).toFixed(2));
          let matchText = 'ตรงตามยอดขอจัดจ้าง';
          if (b.matchChoice === 'changed' || Math.abs(diff) >= 0.01) {
            matchText = `ไม่ตรงยอดขอ (${diff > 0 ? '+' : '-'}${fmt2_(Math.abs(diff))} บ.)`;
          }
          const cNote = String(b.contractorNote || '').replace(/,/g, ' ').trim();
          parts.push(cNote ? `[งานจ้างไม่มีบิล: ${matchText} • ${cNote}]` : `[งานจ้างไม่มีบิล: ${matchText}]`);
          return {
            noBill: true,
            file: null,
            actualAmount: cs.billAmt,
            vatMode: b.vatMode || 'inclusive',
            vatAmount: cs.vatAmt,
            matchedItems: parts.join(', ') || 'งานจ้างไม่มีบิล'
          };
        }

        const fileObj = await compressToBase64_(b.file);
        return {
          noBill: false,
          file: fileObj,
          actualAmount: cs.billAmt,
          vatMode: b.vatMode || 'inclusive',
          vatAmount: cs.vatAmt,
          matchedItems: parts.join(', ') || 'ไม่ได้ระบุ'
        };
      }));

      if (hasItemChanges) {
        const txtEl = Swal.getHtmlContainer();
        if (txtEl) txtEl.textContent = 'กำลังอัปเดตรายการพัสดุที่ปรับปรุง...';
        await callGas_('updateDisbursementItemsForClearance', st.reqId, {
          hasChanges: true,
          modifiedOriginals,
          addedItems
        });
      }

      for (let i = 0; i < preparedBills.length; i++) {
        const txtEl = Swal.getHtmlContainer();
        if (txtEl) txtEl.textContent = preparedBills[i].noBill
          ? `กำลังบันทึกผลดำเนินการชุดที่ ${i + 1} จาก ${preparedBills.length}...`
          : `กำลังส่งบิลใบที่ ${i + 1} จาก ${preparedBills.length} ใบ...`;
        await callGas_('saveDisbursementBills', st.reqId, [preparedBills[i]]);
      }

      const doneReqId = st.reqId;
      const hasAnyFileBill = preparedBills.some(b => !b.noBill);
      st.isSubmitting = false;
      setWizardSubmittingUI_(false);
      closeWizard_(true);

      if (hasAnyFileBill) {
        Swal.fire({
          icon: 'success',
          title: 'บันทึกบิลเรียบร้อยแล้ว!',
          html: `
            <div style="margin:10px 0; padding:14px; background:#fff3cd; border:2px dashed #e67e22; border-radius:12px;">
              <div style="font-size:0.88rem; color:#7f6000; margin-bottom:5px;">📌 กรุณาเขียนรหัสนี้ด้วยดินสอลงมุมขวาบนของบิลตัวจริง</div>
              <div style="font-size:1.85rem; font-weight:bold; color:#c0392b; letter-spacing:2px; margin:4px 0;">${esc_(doneReqId)}</div>
              <div style="font-size:0.84rem; color:#566573;">ก่อนนำส่งงานพัสดุครับ</div>
            </div>
          `,
          confirmButtonText: 'รับทราบ',
          confirmButtonColor: '#27ae60',
          customClass: { container: 'kanit-font' }
        }).then(refreshParentDashboard_);
      } else {
        Swal.fire({
          icon: 'success',
          title: 'บันทึกผลดำเนินการเรียบร้อย!',
          html: `
            <div style="margin:10px 0; padding:14px; background:#e8f8f5; border:2px solid #76d7c4; border-radius:12px; color:#0e6251; font-size:0.9rem; line-height:1.5;">
              <div style="font-weight:bold; font-size:1.02rem; margin-bottom:4px;">📄 รหัสคำขอ: ${esc_(doneReqId)} (งานจ้างไม่มีบิลร้านค้า)</div>
              ระบบส่งเรื่องให้งานพัสดุจัดทำใบสำคัญรับเงินและส่งบัญชีกระทบยอดเรียบร้อยแล้วครับ
            </div>
          `,
          confirmButtonText: 'รับทราบ',
          confirmButtonColor: '#148f77',
          customClass: { container: 'kanit-font' }
        }).then(refreshParentDashboard_);
      }
    } catch (err) {
      if (wzState_) wzState_.isSubmitting = false;
      setWizardSubmittingUI_(false);
      Swal.fire({ icon: 'error', title: 'บันทึกไม่สำเร็จ', text: err.message || 'กรุณาลองใหม่อีกครั้ง', customClass: { container: 'kanit-font' } });
    }
  }

  // ==========================================================================
  // ✏️ 2. ENHANCED EDIT BILLS MODAL (รองรับแก้ VatMode + VatAmount + Smart VAT 7%)
  // ==========================================================================
  let editState_ = null;

  function ensureEditModalDom_() {
    injectStyles_();
    let el = document.getElementById('billUx3EditModal');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'billUx3EditModal';
    el.className = 'bux-overlay';
    el.innerHTML = `
      <div class="bux-shell" style="max-width:740px;">
        <div class="bux-header" style="background:linear-gradient(135deg, #4a235a, #7d3c98);">
          <div style="min-width:0; flex:1;">
            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
              <span style="font-size:1.04rem; font-weight:700;"><i class="fas fa-edit"></i> แก้ไขบิลที่แนบไว้</span>
              <span id="bux-ed-reqid" style="background:#fff3cd; color:#c0392b; border-radius:6px; padding:1px 8px; font-size:0.8rem; font-weight:700;">REQ-</span>
            </div>
            <div id="bux-ed-proj" style="font-size:0.78rem; opacity:0.9; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-top:2px;">-</div>
          </div>
          <button type="button" id="bux-ed-close" style="background:rgba(255,255,255,0.2); color:#fff; border:none; border-radius:8px; width:34px; height:34px; font-size:1.25rem; cursor:pointer;">&times;</button>
        </div>
        <div id="bux-ed-body" class="bux-body"></div>
        <div class="bux-footer">
          <button type="button" id="bux-ed-cancel" class="bux-btn" style="background:#eef2f7; color:#475569;">ยกเลิก</button>
          <button type="button" id="bux-ed-save" class="bux-btn" style="background:linear-gradient(135deg, #8e44ad, #6c3483); color:#fff; flex:1; max-width:300px;"><i class="fas fa-save"></i> บันทึกการแก้ไขบิล</button>
        </div>
      </div>`;
    document.body.appendChild(el);
    const closeFn = () => { if (editState_ && editState_.isSaving) return; el.style.display = 'none'; editState_ = null; };
    document.getElementById('bux-ed-close').addEventListener('click', closeFn);
    document.getElementById('bux-ed-cancel').addEventListener('click', closeFn);
    document.getElementById('bux-ed-save').addEventListener('click', saveEditedBillsUx3_);
    return el;
  }

  function openEditBillsUx3(reqId, projectName, itemsJsonStr) {
    let parsedItems = [];
    try {
      parsedItems = Array.isArray(itemsJsonStr)
        ? itemsJsonStr
        : JSON.parse(decodeURIComponent(itemsJsonStr || '[]'));
    } catch (e) { parsedItems = []; }

    const realItems = parsedItems.filter(it =>
      it && it.name && it.name !== '#SYS_VAT#' && it.name !== '#SYS_SHIPPING#' &&
      it.status !== 'ยกเลิก' && it.status !== 'แจงย่อยแล้ว'
    );

    Swal.fire({ title: 'กำลังโหลดรายการบิล...', allowOutsideClick: false, didOpen: () => Swal.showLoading(), customClass: { container: 'kanit-font' } });

    google.script.run
      .withSuccessHandler(bills => {
        Swal.close();
        if (!bills || bills.length === 0) {
          Swal.fire('ไม่พบบิล', 'ยังไม่มีบิลสำหรับคำขอนี้ครับ', 'info');
          return;
        }
        editState_ = {
          reqId,
          projectName,
          realItems,
          unmatchedListExpanded: true,
          bills: bills.map(b => {
            const rawStr = String(b.matchedItems || '').trim();
            const selectedNames = new Set();
            let remainingStr = normItemText_(rawStr);
            realItems.forEach(it => {
              if (matchItemNameInBillText_(it.name, rawStr)) {
                selectedNames.add(it.name);
                const reStrip = new RegExp('(?:^|,\\s*)' + escapeRegex_(normItemText_(it.name)) + '(?=\\s*,|$)');
                remainingStr = remainingStr.replace(reStrip, '').replace(/^,\s*|,\s*$/g, '').trim();
              }
            });
            const extraNotes = remainingStr
              .split(',')
              .map(s => s.trim())
              .filter(p => p && p !== '-' && p !== 'ไม่ได้ระบุ' && !p.startsWith('[แยก VAT ท้ายบิล'));
            const vMode = String(b.vatMode || '').toLowerCase() === 'exclusive' ? 'exclusive' : 'inclusive';
            return {
              billId: b.billId,
              url: b.url,
              actualAmount: Number(b.actualAmount) || 0,
              vatMode: vMode,
              vatAmount: vMode === 'exclusive' ? String(Number(b.vatAmount) || 0) : '',
              selectedNames,
              extraText: extraNotes.join(', '),
              rawMatched: String(b.matchedItems || ''),
              _delete: false
            };
          })
        };

        const modal = ensureEditModalDom_();
        document.getElementById('bux-ed-reqid').textContent = reqId;
        document.getElementById('bux-ed-proj').textContent = projectName || '-';
        renderEditBillsBody_();
        modal.style.display = 'flex';
      })
      .withFailureHandler(err => Swal.fire('ผิดพลาด', err.message, 'error'))
      .getDisbursementBillsByReqId(reqId);
  }

  function renderEditBillsBody_() {
    const st = editState_;
    if (!st) return;
    const body = document.getElementById('bux-ed-body');
    const itemTotalMap = {};
    st.realItems.forEach(it => { itemTotalMap[it.name] = itemTotal_(it); });

    const ownerMap = {};
    st.bills.forEach((b, idx) => {
      if (b._delete) return;
      b.selectedNames.forEach(nm => { if (!ownerMap[nm]) ownerMap[nm] = idx + 1; });
    });

    const unmatchedEditItems = st.realItems.filter(it => !ownerMap[it.name]);
    const unmatchedEditSum = unmatchedEditItems.reduce((acc, it) => acc + itemTotal_(it), 0);
    const editUnmatchedBoxHtml = st.realItems.length === 0 ? '' : (
      unmatchedEditItems.length > 0
        ? `<details id="bux-ed-unmatched-details" ${st.unmatchedListExpanded ? 'open' : ''} style="background:#fffaf2; border:1.5px solid #f5b041; border-radius:10px; padding:9px 12px; margin-bottom:12px;">
             <summary style="cursor:pointer; font-size:0.83rem; font-weight:700; color:#b95800; list-style:none; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
               <span><i class="fas fa-exclamation-triangle" style="color:#e67e22;"></i> รายการที่ยังไม่ได้จับคู่กับบิลใดเลย (${unmatchedEditItems.length} รายการ • รวม ${fmt2_(unmatchedEditSum)} บ.)</span>
               <span style="font-size:0.74rem; font-weight:600; color:#b95800; text-decoration:underline;">แตะพับ/กางรายชื่อ</span>
             </summary>
             <div style="margin-top:8px; padding-top:8px; border-top:1px dashed #fad7a1; max-height:148px; overflow-y:auto; display:flex; flex-direction:column; gap:4px;">
               ${unmatchedEditItems.map((it, i) => `
                 <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; background:#fff; border:1px solid #fdebd0; border-radius:7px; padding:5px 9px; font-size:0.79rem; color:#2c3e50;">
                   <span>${i + 1}. <b>${esc_(it.name)}</b> <span style="color:#64748b;">(${it.qty} ${esc_(it.unit)} = ${fmt_(itemTotal_(it))} บ.)</span></span>
                   <span style="background:#fef5e7; color:#b95800; border:1px solid #f5cba7; padding:1px 7px; border-radius:9px; font-size:0.7rem; font-weight:700; white-space:nowrap;">ยังไม่จับคู่</span>
                 </div>
               `).join('')}
             </div>
           </details>`
        : `<div style="background:#eafaf1; border:1.5px solid #82e0aa; border-radius:10px; padding:8px 12px; margin-bottom:12px; font-size:0.82rem; font-weight:700; color:#145a32; display:flex; align-items:center; gap:7px;">
             <i class="fas fa-check-double" style="color:#27ae60;"></i> จับคู่รายการสินค้าครบทั้งหมดแล้ว (${st.realItems.length} รายการ) ไม่มีรายการค้าง
           </div>`
    );

    body.innerHTML = editUnmatchedBoxHtml + st.bills.map((b, idx) => {
      const no = idx + 1;
      const isNoBill = !b.url || b.url === 'NO_BILL' || !String(b.url).startsWith('http');
      const isExc = b.vatMode === 'exclusive';
      let itemsSum = 0;
      b.selectedNames.forEach(nm => { itemsSum += (itemTotalMap[nm] || 0); });
      itemsSum = Number(itemsSum.toFixed(2));
      const vatNum = isExc ? Math.max(0, Number(parseFloat(b.vatAmount) || 0)) : 0;
      const billAmt = Number(parseFloat(b.actualAmount) || 0);
      const diff = Number((billAmt - (itemsSum + vatNum)).toFixed(2));
      const smartVat = (!isExc && itemsSum > 0 && diff > 0 && Math.abs(billAmt - itemsSum * 1.07) <= Math.max(2, itemsSum * 0.005))
        ? Number((billAmt - itemsSum).toFixed(2))
        : null;

      const topBadge = isNoBill
        ? `<span style="background:#e8f8f5; color:#0e6251; border:1px solid #a3e4d7; padding:5px 10px; border-radius:8px; font-size:0.82rem; font-weight:700;"><i class="fas fa-file-signature"></i> งานจ้างไม่มีบิล (ชุดที่ ${no})</span>`
        : `<a href="${esc_(b.url)}" target="_blank" style="background:#2980b9; color:#fff; padding:5px 11px; border-radius:8px; text-decoration:none; font-size:0.82rem; font-weight:700;"><i class="fas fa-file-invoice"></i> ดูรูปบิลใบที่ ${no}</a>`;

      const chipsHtml = st.realItems.length > 0
        ? `<div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:6px;">
            ${st.realItems.map(it => {
              const act = b.selectedNames.has(it.name);
              const ownerNo = ownerMap[it.name];
              const locked = !b._delete && !!ownerNo && ownerNo !== no;
              if (locked) {
                return `<span style="padding:4px 10px; border-radius:16px; font-size:0.78rem; background:#eef1f4; color:#94a3b8; border:1px solid #dce1e7;">🔒 ${esc_(it.name)} (ชุดที่ ${ownerNo})</span>`;
              }
              return `<button type="button" class="bux-ed-chip" data-idx="${idx}" data-nm="${esc_(it.name)}"
                style="padding:5px 11px; border-radius:16px; font-family:'Kanit'; font-size:0.8rem; cursor:pointer; border:1.5px solid ${act ? '#8e44ad' : '#cbd5e1'}; background:${act ? '#8e44ad' : '#fff'}; color:${act ? '#fff' : '#2c3e50'};">
                ${act ? '✓ ' : ''}${esc_(it.name)} (${fmt_(itemTotal_(it))} บ.)
              </button>`;
            }).join('')}
          </div>`
        : `<input type="text" class="bux-input bux-ed-raw" data-idx="${idx}" value="${esc_(b.rawMatched)}" style="margin-top:6px;">`;

      return `
        <div class="bux-card" style="opacity:${b._delete ? '0.6' : '1'}; background:${b._delete ? '#fdf2f2' : '#fff'}; border-color:${b._delete ? '#f5b7b1' : '#dce1e7'};">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
            ${topBadge}
            <button type="button" class="bux-ed-del" data-idx="${idx}" style="background:${b._delete ? '#eafaf1' : '#fdedec'}; color:${b._delete ? '#1e8449' : '#c0392b'}; border:1px solid ${b._delete ? '#a9dfbf' : '#f5b7b1'}; border-radius:8px; padding:5px 11px; font-family:'Kanit'; font-size:0.8rem; font-weight:700; cursor:pointer;">
              ${b._delete ? '↺ ยกเลิกการลบ' : '✕ ลบบิลนี้'}
            </button>
          </div>
          <div style="${b._delete ? 'pointer-events:none; filter:grayscale(0.5);' : ''}">
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(190px, 1fr)); gap:10px; margin-bottom:10px;">
              <div>
                <label style="display:block; font-size:0.8rem; font-weight:700; color:#334155; margin-bottom:4px;">ยอดสุทธิท้ายบิล (บาท)</label>
                <input type="number" inputmode="decimal" step="0.01" class="bux-input bux-ed-amt" data-idx="${idx}" value="${esc_(b.actualAmount)}" style="font-weight:700; color:#c0392b;">
              </div>
              <div>
                <label style="display:block; font-size:0.8rem; font-weight:700; color:#334155; margin-bottom:4px;">รูปแบบ VAT ของบิลนี้</label>
                <div style="display:flex; gap:6px;">
                  <button type="button" class="bux-vat-pill bux-ed-vat-mode ${!isExc ? 'active-inc' : ''}" data-idx="${idx}" data-mode="inclusive" style="min-width:0; padding:7px 8px; font-size:0.78rem;">รวม/ไม่มี VAT</button>
                  <button type="button" class="bux-vat-pill bux-ed-vat-mode ${isExc ? 'active-exc' : ''}" data-idx="${idx}" data-mode="exclusive" style="min-width:0; padding:7px 8px; font-size:0.78rem;">แยก VAT ท้ายบิล</button>
                </div>
              </div>
            </div>
            ${isExc ? `
              <div style="display:flex; align-items:center; gap:8px; margin-bottom:10px; background:#ebf5fb; border:1px solid #aed6f1; border-radius:8px; padding:7px 10px; font-size:0.82rem; color:#1b4f72;">
                <b>ยอด VAT ท้ายบิล:</b>
                <input type="number" inputmode="decimal" step="0.01" min="0" class="bux-mini-inp bux-ed-vat-amt" data-idx="${idx}" value="${esc_(b.vatAmount)}" style="width:105px; text-align:right; border-color:#2980b9;">
                <span>บาท</span>
              </div>
            ` : ''}
            ${smartVat !== null ? `
              <div style="margin-bottom:10px; padding:8px 10px; border-radius:8px; background:#ebf5fb; border:1.5px solid #5dade2; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; font-size:0.8rem; color:#1b4f72;">
                <span>💡 ยอดบิลสูงกว่าค่าสินค้าประมาณ 7% (+${fmt2_(smartVat)} บ.)</span>
                <button type="button" class="bux-ed-smart-vat" data-idx="${idx}" data-vat="${smartVat}" style="background:#2980b9; color:#fff; border:none; border-radius:7px; padding:4px 10px; font-family:'Kanit'; font-size:0.76rem; font-weight:700; cursor:pointer;">ใส่ VAT ${fmt2_(smartVat)} บ.</button>
              </div>
            ` : ''}
            <div style="font-size:0.8rem; font-weight:700; color:#334155;">รายการสินค้าที่อยู่ในชุดนี้ (รวม ${fmt2_(itemsSum + vatNum)} บ.):</div>
            ${chipsHtml}
            ${st.realItems.length > 0 ? `
              <div style="margin-top:8px;">
                <label style="display:block; font-size:0.76rem; color:#6c3483; font-weight:600; margin-bottom:3px;">หมายเหตุ / รายการเพิ่มเติม (ถ้ามี):</label>
                <input type="text" class="bux-input bux-ed-extra" data-idx="${idx}" value="${esc_(b.extraText)}" placeholder="คั่นด้วย , หากมีหลายรายการ" style="min-height:38px; font-size:0.84rem;">
              </div>
            ` : ''}
          </div>
        </div>`;
    }).join('');

    const edUnmDet = document.getElementById('bux-ed-unmatched-details');
    if (edUnmDet) edUnmDet.addEventListener('toggle', () => { st.unmatchedListExpanded = edUnmDet.open; });

    body.querySelectorAll('.bux-ed-del').forEach(btn => {
      btn.addEventListener('click', () => {
        const b = st.bills[Number(btn.dataset.idx)];
        if (b) { b._delete = !b._delete; renderEditBillsBody_(); }
      });
    });
    body.querySelectorAll('.bux-ed-amt').forEach(inp => {
      inp.addEventListener('input', () => {
        const b = st.bills[Number(inp.dataset.idx)];
        if (b) b.actualAmount = inp.value;
      });
    });
    body.querySelectorAll('.bux-ed-vat-mode').forEach(btn => {
      btn.addEventListener('click', () => {
        const b = st.bills[Number(btn.dataset.idx)];
        if (!b) return;
        b.vatMode = btn.dataset.mode;
        if (b.vatMode === 'exclusive' && (!b.vatAmount || Number(b.vatAmount) <= 0)) {
          let sum = 0;
          b.selectedNames.forEach(nm => { sum += (itemTotalMap[nm] || 0); });
          if (sum > 0) b.vatAmount = String(Number((sum * 0.07).toFixed(2)));
        }
        renderEditBillsBody_();
      });
    });
    body.querySelectorAll('.bux-ed-vat-amt').forEach(inp => {
      inp.addEventListener('input', () => {
        const b = st.bills[Number(inp.dataset.idx)];
        if (b) b.vatAmount = inp.value;
      });
    });
    body.querySelectorAll('.bux-ed-smart-vat').forEach(btn => {
      btn.addEventListener('click', () => {
        const b = st.bills[Number(btn.dataset.idx)];
        if (!b) return;
        b.vatMode = 'exclusive';
        b.vatAmount = btn.dataset.vat;
        renderEditBillsBody_();
      });
    });
    body.querySelectorAll('.bux-ed-chip').forEach(btn => {
      btn.addEventListener('click', () => {
        const b = st.bills[Number(btn.dataset.idx)];
        if (!b || b._delete) return;
        const nm = btn.dataset.nm;
        if (b.selectedNames.has(nm)) b.selectedNames.delete(nm);
        else b.selectedNames.add(nm);
        renderEditBillsBody_();
      });
    });
    body.querySelectorAll('.bux-ed-extra').forEach(inp => {
      inp.addEventListener('input', () => {
        const b = st.bills[Number(inp.dataset.idx)];
        if (b) b.extraText = inp.value;
      });
    });
    body.querySelectorAll('.bux-ed-raw').forEach(inp => {
      inp.addEventListener('input', () => {
        const b = st.bills[Number(inp.dataset.idx)];
        if (b) b.rawMatched = inp.value;
      });
    });
  }

  function setEditSavingUI_(isBusy) {
    const saveBtn = document.getElementById('bux-ed-save');
    const cancelBtn = document.getElementById('bux-ed-cancel');
    const closeBtn = document.getElementById('bux-ed-close');
    if (saveBtn) {
      saveBtn.disabled = !!isBusy;
      saveBtn.innerHTML = isBusy
        ? '<i class="fas fa-spinner fa-spin"></i> กำลังบันทึกการแก้ไข...'
        : '<i class="fas fa-save"></i> บันทึกการแก้ไขบิล';
    }
    if (cancelBtn) cancelBtn.disabled = !!isBusy;
    if (closeBtn) closeBtn.disabled = !!isBusy;
  }

  function saveEditedBillsUx3_() {
    const st = editState_;
    if (!st || st.isSaving) return;

    const updates = [];
    for (let i = 0; i < st.bills.length; i++) {
      const b = st.bills[i];
      const vAmt = b.vatMode === 'exclusive' ? Math.max(0, Number(parseFloat(b.vatAmount) || 0)) : 0;
      let matched = '';
      if (st.realItems.length > 0) {
        const parts = Array.from(b.selectedNames);
        if (b.vatMode === 'exclusive' && vAmt > 0) parts.push(`[แยก VAT ท้ายบิล ${fmt2_(vAmt)} บ.]`);
        const extras = String(b.extraText || '').split(',').map(s => s.trim()).filter(Boolean);
        matched = [...parts, ...extras].join(', ');
        if (!b._delete && !matched) {
          Swal.fire({ icon: 'warning', title: 'ข้อมูลไม่ครบ', text: `ชุดที่ ${i + 1}: กรุณาเลือกรายการสินค้าอย่างน้อย 1 รายการครับ`, customClass: { container: 'kanit-font' } });
          return;
        }
      } else {
        matched = String(b.rawMatched || '').trim() || '-';
      }
      updates.push({
        billId: b.billId,
        actualAmount: Number(b.actualAmount) || 0,
        vatMode: b.vatMode,
        vatAmount: Number(vAmt.toFixed(2)),
        matchedItems: matched || '-',
        _delete: !!b._delete
      });
    }

    st.isSaving = true;
    setEditSavingUI_(true);
    Swal.fire({ title: 'กำลังบันทึกการแก้ไข...', allowOutsideClick: false, allowEscapeKey: false, didOpen: () => Swal.showLoading(), customClass: { container: 'kanit-font' } });
    google.script.run
      .withSuccessHandler(res => {
        setEditSavingUI_(false);
        const modal = document.getElementById('billUx3EditModal');
        if (modal) modal.style.display = 'none';
        editState_ = null;
        Swal.fire({ icon: 'success', title: 'สำเร็จ', text: res.message, customClass: { container: 'kanit-font' } }).then(refreshParentDashboard_);
      })
      .withFailureHandler(err => {
        if (editState_) editState_.isSaving = false;
        setEditSavingUI_(false);
        Swal.fire('ผิดพลาด', err.message, 'error');
      })
      .updateDisbursementBills(st.reqId, updates);
  }

  // Expose globally — replaces both Desktop & Mobile openBillPopup & openEditBillsPopup cleanly!
  window.openBillPopup = openBillWizardUx3;
  window.openEditBillsPopup = openEditBillsUx3;
  window.BillWizardUx3 = { open: openBillWizardUx3, openEdit: openEditBillsUx3 };
})();
