// ==========================================================================
// 📦 Module: js/bill-items-excel.js
// 📝 ระบบ Export / Import ไฟล์ Excel (.xlsx) สำหรับปรับรายการตอนแนบบิล
//    - มี Dropdown (Data Validation) เลือกสถานะรายการเดิม, ประเภทรายการใหม่,
//      อ้างอิงรายการเดิม (กรณีแจงย่อย), หน่วยนับ และ บิลที่ (บิลที่ 1–10)
//    - มีสูตรคำนวณรวมยอดอัตโนมัติ + สรุปยอดแยกตามบิลที่ 1–5
//    - ใช้ร่วมกันได้ทั้งหน้าแนบบิลครู (คอมฯ / มือถือ) และหน้างานพัสดุ
// ==========================================================================

(function () {
  if (window.__BILL_ITEMS_EXCEL_LOADED__) return;
  window.__BILL_ITEMS_EXCEL_LOADED__ = true;

  const EXCELJS_CDN = 'https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js';
  const STATUS_OPTIONS = ['ปกติ', 'แจงย่อยแล้ว', 'ยกเลิก (ไม่ได้ซื้อ)'];
  const NEW_TYPE_OPTIONS = ['ซื้อเพิ่ม / ทำเพิ่ม', 'แจงย่อยจากรายการเดิม'];
  const UNIT_OPTIONS = [
    'ถัง', 'แกลลอน', 'กระป๋อง', 'ถุง', 'กระสอบ', 'เส้น', 'ท่อน', 'แผ่น',
    'บาน', 'ลูก', 'ม้วน', 'กล่อง', 'ลัง', 'แพ็ค', 'ชุด', 'ชิ้น', 'อัน',
    'เครื่อง', 'ตัว', 'ด้าม', 'ขวด', 'หลอด', 'ตลับ', 'ห่อ', 'ซอง', 'เล่ม',
    'ใบ', 'ช่อง', 'ห้อง', 'คน', 'มื้อ', 'ครั้ง', 'งาน', 'รายการ', 'โหล',
    'กิโลกรัม', 'ลิตร', 'เมตร', 'ตารางเมตร', 'คิว'
  ];
  const BILL_NO_OPTIONS = Array.from({ length: 10 }, (_, i) => `บิลที่ ${i + 1}`);
  const NEW_ROWS_MIN = 40;

  let excelJsPromise_ = null;

  function ensureExcelJsLoaded_() {
    if (window.ExcelJS) return Promise.resolve(window.ExcelJS);
    if (excelJsPromise_) return excelJsPromise_;
    excelJsPromise_ = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = EXCELJS_CDN;
      s.onload = () => {
        if (window.ExcelJS) resolve(window.ExcelJS);
        else reject(new Error('โหลดไลบรารี ExcelJS ไม่สำเร็จ'));
      };
      s.onerror = () => reject(new Error('ไม่สามารถเชื่อมต่อ CDN เพื่อโหลด ExcelJS ได้ กรุณาตรวจสอบอินเทอร์เน็ต'));
      document.head.appendChild(s);
    });
    return excelJsPromise_;
  }

  function mapStatusToExcel_(status) {
    const s = String(status || '').trim();
    if (s === 'ยกเลิก' || s.includes('ไม่ได้ซื้อ')) return 'ยกเลิก (ไม่ได้ซื้อ)';
    if (s === 'แจงย่อยแล้ว' || s.includes('แจงย่อย')) return 'แจงย่อยแล้ว';
    return 'ปกติ';
  }

  function mapExcelToStatus_(raw) {
    const s = String(raw || '').trim();
    if (s.includes('ยกเลิก') || s.includes('ไม่ได้ซื้อ')) return 'ยกเลิก';
    if (s.includes('แจงย่อย')) return 'แจงย่อยแล้ว';
    return 'ปกติ';
  }

  function parseBillNoValue_(raw) {
    if (raw === undefined || raw === null) return null;
    const s = String(raw).trim();
    if (!s || s === '-') return null;
    const m = s.match(/(\d+)/);
    if (!m) return null;
    const num = parseInt(m[1], 10);
    return (num >= 1 && num <= 50) ? num : null;
  }

  function formatBillNoLabel_(billNo) {
    const n = parseBillNoValue_(billNo);
    return n ? `บิลที่ ${n}` : '';
  }

  function unwrapExcelCellText_(val) {
    if (val === undefined || val === null) return '';
    if (typeof val === 'string') return val.trim();
    if (typeof val === 'number' || typeof val === 'boolean') return String(val).trim();
    if (val instanceof Date) return val.toISOString();
    if (typeof val === 'object') {
      if (Array.isArray(val.richText)) {
        return val.richText.map(r => r.text || '').join('').trim();
      }
      if (val.result !== undefined && val.result !== null) {
        return unwrapExcelCellText_(val.result);
      }
      if (val.text !== undefined) return String(val.text).trim();
    }
    return String(val).trim();
  }

  function unwrapExcelCellNumber_(val) {
    if (val === undefined || val === null || val === '') return NaN;
    if (typeof val === 'number') return val;
    if (typeof val === 'object' && val.result !== undefined) {
      return unwrapExcelCellNumber_(val.result);
    }
    const txt = unwrapExcelCellText_(val).replace(/,/g, '').replace(/[^\d.\-]/g, '');
    if (txt === '' || txt === '-' || txt === '.') return NaN;
    return parseFloat(txt);
  }

  function parseRefFromNote_(note) {
    const s = String(note || '').trim();
    const m = s.match(/แจงย่อยจาก\s*:\s*([^()]+)/);
    if (!m) return { refName: '', extraNote: s };
    const refName = m[1].trim();
    const rest = s.replace(m[0], '').replace(/^\s*[\(\-\•]+\s*|\s*[\)]+\s*$/g, '').trim();
    return { refName, extraNote: rest };
  }

  function applyThinBorder_(cell, colorHex) {
    const c = colorHex || 'D5DBDB';
    cell.border = {
      top: { style: 'thin', color: { argb: 'FF' + c } },
      left: { style: 'thin', color: { argb: 'FF' + c } },
      bottom: { style: 'thin', color: { argb: 'FF' + c } },
      right: { style: 'thin', color: { argb: 'FF' + c } }
    };
  }

  // ==========================================================================
  // 📤 1. EXPORT: สร้างไฟล์ .xlsx พร้อม Data Validation (Dropdown) + สูตรคำนวณ
  // ==========================================================================
  async function exportBillItemsAdjustExcel(config) {
    const ExcelJS = await ensureExcelJsLoaded_();

    const reqId = String(config?.reqId || '').trim();
    const projectName = String(config?.projectName || '-').trim();
    const totalAmount = Number(config?.totalAmount) || 0;
    const vatAmount = Number(config?.vatAmount) || 0;
    const originalItems = Array.isArray(config?.originalItems) ? config.originalItems : [];
    const addedItems = Array.isArray(config?.addedItems) ? config.addedItems : [];
    const itemBillMap = (config && config.itemBillMap && typeof config.itemBillMap === 'object') ? config.itemBillMap : {};
    const allowEditOrigNumbers = config?.allowEditOrigNumbers !== false;

    const wb = new ExcelJS.Workbook();
    wb.creator = 'ระบบงานแผนงานออนไลน์';
    wb.created = new Date();

    // ------------------------------------------------------------------------
    // ชีตหลัก: ปรับรายการบิล
    // ------------------------------------------------------------------------
    const ws = wb.addWorksheet('ปรับรายการบิล', {
      views: [{ state: 'frozen', ySplit: 7 }]
    });

    // ------------------------------------------------------------------------
    // ชีตซ่อนสำหรับ Dropdown (ชื่อ ASCII ล้วนเพื่อให้สูตรอ้างอิงทำงานทุกโปรแกรม)
    // ------------------------------------------------------------------------
    const lookupWs = wb.addWorksheet('LookupData', { state: 'hidden' });
    lookupWs.getRow(1).values = ['StatusList', 'NewTypeList', 'UnitList', 'BillNoList', 'OrigItemList'];
    STATUS_OPTIONS.forEach((v, i) => { lookupWs.getCell(i + 2, 1).value = v; });
    NEW_TYPE_OPTIONS.forEach((v, i) => { lookupWs.getCell(i + 2, 2).value = v; });
    UNIT_OPTIONS.forEach((v, i) => { lookupWs.getCell(i + 2, 3).value = v; });
    BILL_NO_OPTIONS.forEach((v, i) => { lookupWs.getCell(i + 2, 4).value = v; });

    const origNamesForLookup = originalItems
      .map(it => String(it?.name || '').trim())
      .filter(Boolean);
    if (origNamesForLookup.length > 0) {
      origNamesForLookup.forEach((nm, i) => { lookupWs.getCell(i + 2, 5).value = nm; });
    } else {
      lookupWs.getCell(2, 5).value = '(ไม่มีรายการเดิม)';
    }

    const statusRange = `LookupData!$A$2:$A$${STATUS_OPTIONS.length + 1}`;
    const newTypeRange = `LookupData!$B$2:$B$${NEW_TYPE_OPTIONS.length + 1}`;
    const unitRange = `LookupData!$C$2:$C$${UNIT_OPTIONS.length + 1}`;
    const billNoRange = `LookupData!$D$2:$D$${BILL_NO_OPTIONS.length + 1}`;
    const origLookupEnd = Math.max(2, origNamesForLookup.length + 1);
    const origNameRange = `LookupData!$E$2:$E$${origLookupEnd}`;

    // ตั้งความกว้างคอลัมน์ A–J ให้ทั้งสองตารางตรงแนวเดียวกันเป๊ะ
    ws.columns = [
      { key: 'no', width: 7 },        // A: ลำดับ
      { key: 'name', width: 38 },     // B: ชื่อรายการ
      { key: 'qty', width: 11 },      // C: จำนวน
      { key: 'unit', width: 13 },     // D: หน่วยนับ
      { key: 'price', width: 15 },    // E: ราคา/หน่วย
      { key: 'total', width: 16 },    // F: รวมเงิน
      { key: 'status', width: 23 },   // G: สถานะจริง / ประเภท (Dropdown)
      { key: 'ref', width: 30 },      // H: หมายเหตุ / อ้างอิงรายการเดิม (Dropdown)
      { key: 'billNo', width: 15 },   // I: บิลที่ (Dropdown)
      { key: 'extra', width: 24 }     // J: แหล่งงบ / หมายเหตุเพิ่มเติม
    ];

    const fontBase = (opts) => Object.assign({ name: 'TH Sarabun New', size: 13 }, opts || {});

    // --- Row 1: Title Banner ---
    ws.mergeCells('A1:J1');
    const cTitle = ws.getCell('A1');
    cTitle.value = 'แบบฟอร์มปรับรายการซื้อจริง / แจงย่อย / เพิ่มรายการตอนแนบบิล (นำเข้ากลับสู่ระบบได้ทันที)';
    cTitle.font = fontBase({ size: 16, bold: true, color: { argb: 'FFFFFFFF' } });
    cTitle.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4A235A' } };
    cTitle.alignment = { vertical: 'middle', horizontal: 'center' };
    ws.getRow(1).height = 30;

    // --- Row 2: Metadata (ReqID ใช้ตรวจยืนยันตอน Import) ---
    ws.getCell('A2').value = 'รหัสคำขอ:';
    ws.getCell('A2').font = fontBase({ bold: true, color: { argb: 'FF4A235A' } });
    ws.getCell('A2').alignment = { vertical: 'middle', horizontal: 'right' };

    ws.getCell('B2').value = reqId;
    ws.getCell('B2').font = fontBase({ size: 14, bold: true, color: { argb: 'FFC0392B' } });
    ws.getCell('B2').alignment = { vertical: 'middle', horizontal: 'left' };

    ws.getCell('C2').value = 'โครงการ:';
    ws.getCell('C2').font = fontBase({ bold: true, color: { argb: 'FF2C3E50' } });
    ws.getCell('C2').alignment = { vertical: 'middle', horizontal: 'right' };

    ws.mergeCells('D2:H2');
    ws.getCell('D2').value = projectName;
    ws.getCell('D2').font = fontBase({ bold: true, color: { argb: 'FF1F618D' } });
    ws.getCell('D2').alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };

    ws.getCell('I2').value = 'ยอดขอเบิกเดิม:';
    ws.getCell('I2').font = fontBase({ bold: true, color: { argb: 'FF2C3E50' } });
    ws.getCell('I2').alignment = { vertical: 'middle', horizontal: 'right' };

    ws.getCell('J2').value = totalAmount;
    ws.getCell('J2').numFmt = '#,##0.00';
    ws.getCell('J2').font = fontBase({ size: 14, bold: true, color: { argb: 'FF2C3E50' } });
    ws.getCell('J2').alignment = { vertical: 'middle', horizontal: 'right' };

    for (let c = 1; c <= 10; c++) {
      const cell = ws.getCell(2, c);
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF5EEF8' } };
      applyThinBorder_(cell, 'D2B4DE');
    }
    ws.getRow(2).height = 24;

    // --- Rows 3–4: แถบสรุปยอดคำนวณสด (ใส่สูตรหลังรู้เลขแถวตารางที่ 1 และ 2) ---
    ws.mergeCells('A3:B3'); ws.getCell('A3').value = 'ยอดรายการเดิมที่คงไว้ (ปกติ)';
    ws.mergeCells('C3:D3'); ws.getCell('C3').value = 'ยอดรายการซื้อเพิ่ม / แจงย่อย';
    ws.mergeCells('E3:F3'); ws.getCell('E3').value = 'ภาษีมูลค่าเพิ่ม (VAT)';
    ws.mergeCells('G3:H3'); ws.getCell('G3').value = 'ยอดรวมสุทธิตามตารางนี้ (บาท)';
    ws.mergeCells('I3:J3'); ws.getCell('I3').value = 'ส่วนต่างเทียบยอดขอเดิม (บาท)';

    for (let c = 1; c <= 10; c++) {
      const cell = ws.getCell(3, c);
      cell.font = fontBase({ size: 11, bold: true, color: { argb: 'FF566573' } });
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF4F6F8' } };
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
      applyThinBorder_(cell, 'D5DBDB');
    }
    ws.getRow(3).height = 20;

    ws.mergeCells('A4:B4');
    ws.mergeCells('C4:D4');
    ws.mergeCells('E4:F4');
    ws.mergeCells('G4:H4');
    ws.mergeCells('I4:J4');
    ws.getRow(4).height = 26;

    // --- Row 5: Instruction bar ---
    ws.mergeCells('A5:J5');
    const cGuide = ws.getCell('A5');
    cGuide.value = 'คำแนะนำ: ช่องสีเหลืองแก้ไขได้ • ตารางที่ 1: ถ้าซื้อน้อยกว่าเดิมแก้ "จำนวน/ราคา" ได้เลย (ไม่ต้องยกเลิกพิมพ์ใหม่) หรือเลือกสถานะ ปกติ / แจงย่อยแล้ว / ยกเลิก • ตารางที่ 2: กรอกรายการซื้อเพิ่ม/แจงย่อย';
    cGuide.font = fontBase({ size: 11, italic: true, color: { argb: 'FF1F618D' } });
    cGuide.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEBF5FB' } };
    cGuide.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
    applyThinBorder_(cGuide, 'AED6F1');
    ws.getRow(5).height = 21;

    // --- Row 6: Table 1 Section Banner ---
    ws.mergeCells('A6:J6');
    const cSec1 = ws.getCell('A6');
    cSec1.value = 'ตารางที่ 1: รายการเดิมที่ขออนุมัติไว้ (ห้ามแก้ชื่อ — แก้จำนวน/ราคาซื้อจริงในคอลัมน์ C,E หรือปรับสถานะในคอลัมน์ G และระบุบิลที่ในคอลัมน์ I)';
    cSec1.font = fontBase({ size: 13, bold: true, color: { argb: 'FFFFFFFF' } });
    cSec1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2C3E50' } };
    cSec1.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
    ws.getRow(6).height = 24;

    // --- Row 7: Table 1 Column Headers ---
    const t1Headers = [
      'ลำดับ',
      'ชื่อรายการเดิม (ห้ามแก้)',
      'จำนวนซื้อจริง',
      'หน่วยซื้อจริง',
      'ราคา/หน่วยจริง',
      'รวมเงิน (สูตร)',
      'สถานะจริง * (เลือก)',
      'หมายเหตุ',
      'บิลที่ (ไม่บังคับ)',
      'แหล่งงบประมาณ'
    ];
    const r7 = ws.getRow(7);
    r7.values = t1Headers;
    r7.height = 24;
    for (let c = 1; c <= 10; c++) {
      const cell = r7.getCell(c);
      cell.font = fontBase({ size: 12, bold: true, color: { argb: 'FF1B2631' } });
      const isHighlightCol = (c >= 7 && c <= 9) || (allowEditOrigNumbers && (c === 3 || c === 4 || c === 5));
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: isHighlightCol ? 'FFF9E79F' : 'FFD6EAF8' } };
      cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
      applyThinBorder_(cell, 'AAB7B8');
    }

    // --- Table 1 Rows ---
    const origStartRow = 8;
    const origRowsToWrite = originalItems.length > 0
      ? originalItems
      : [{ name: '(ไม่มีรายการเดิม)', qty: 0, unit: '', price: 0, status: 'ปกติ', note: '', fundingSource: '', _placeholder: true }];

    let curRow = origStartRow;
    origRowsToWrite.forEach((it, idx) => {
      const r = ws.getRow(curRow);
      r.height = 22;
      const qtyNum = Number(it.qty) || 0;
      const priceNum = Number(it.price) || 0;
      const statusExcel = mapStatusToExcel_(it.status);
      const assignedBill = formatBillNoLabel_(it.billNo || itemBillMap[it.name]);

      r.getCell(1).value = it._placeholder ? '' : (idx + 1);
      r.getCell(2).value = String(it.name || '').trim();
      r.getCell(3).value = it._placeholder ? '' : qtyNum;
      r.getCell(4).value = String(it.unit || '').trim();
      r.getCell(5).value = it._placeholder ? '' : priceNum;
      r.getCell(6).value = it._placeholder ? 0 : { formula: `C${curRow}*E${curRow}`, result: qtyNum * priceNum };
      r.getCell(7).value = it._placeholder ? '' : statusExcel;
      r.getCell(8).value = String(it.note || '').trim();
      r.getCell(9).value = assignedBill;
      r.getCell(10).value = String(it.fundingSource || '').trim();

      for (let c = 1; c <= 10; c++) {
        const cell = r.getCell(c);
        cell.font = fontBase({ color: { argb: it._placeholder ? 'FF95A5A6' : 'FF2C3E50' } });
        const isEditable = !it._placeholder && (
          c === 7 || c === 8 || c === 9 || (allowEditOrigNumbers && (c === 3 || c === 4 || c === 5))
        );
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: isEditable ? 'FFFEF9E7' : (idx % 2 === 1 ? 'FFF8F9F9' : 'FFFFFFFF') }
        };
        applyThinBorder_(cell, 'D5DBDB');
      }

      r.getCell(1).alignment = { vertical: 'middle', horizontal: 'center' };
      r.getCell(2).alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
      r.getCell(3).alignment = { vertical: 'middle', horizontal: 'center' };
      r.getCell(4).alignment = { vertical: 'middle', horizontal: 'center' };
      r.getCell(5).alignment = { vertical: 'middle', horizontal: 'right' };
      r.getCell(5).numFmt = '#,##0.00';
      r.getCell(6).alignment = { vertical: 'middle', horizontal: 'right' };
      r.getCell(6).numFmt = '#,##0.00';
      r.getCell(6).font = fontBase({ bold: true, color: { argb: 'FF2C3E50' } });
      r.getCell(7).alignment = { vertical: 'middle', horizontal: 'center' };
      r.getCell(7).font = fontBase({ bold: true, color: { argb: 'FF6C3483' } });
      r.getCell(8).alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
      r.getCell(9).alignment = { vertical: 'middle', horizontal: 'center' };
      r.getCell(10).alignment = { vertical: 'middle', horizontal: 'center' };
      r.getCell(10).font = fontBase({ size: 11, color: { argb: 'FF7F8C8D' } });

      if (!it._placeholder) {
        if (allowEditOrigNumbers) {
          r.getCell(4).dataValidation = {
            type: 'list',
            allowBlank: true,
            formulae: [unitRange],
            showErrorMessage: false
          };
        }
        r.getCell(7).dataValidation = {
          type: 'list',
          allowBlank: false,
          formulae: [statusRange],
          showErrorMessage: true,
          errorStyle: 'stop',
          errorTitle: 'สถานะไม่ถูกต้อง',
          error: 'กรุณาเลือกจากรายการ: ปกติ / แจงย่อยแล้ว / ยกเลิก (ไม่ได้ซื้อ)'
        };
        r.getCell(9).dataValidation = {
          type: 'list',
          allowBlank: true,
          formulae: [billNoRange],
          showErrorMessage: true,
          errorStyle: 'warning',
          errorTitle: 'ระบุบิลที่',
          error: 'แนะนำให้เลือก "บิลที่ 1" - "บิลที่ 10" หรือพิมพ์เลขบิล เช่น 1, 2'
        };
      }
      curRow++;
    });
    const origEndRow = curRow - 1;

    // เว้น 1 แถว
    curRow++;

    // --- Table 2 Section Banner ---
    const sec2BannerRow = curRow;
    ws.mergeCells(`A${sec2BannerRow}:J${sec2BannerRow}`);
    const cSec2 = ws.getCell(`A${sec2BannerRow}`);
    cSec2.value = 'ตารางที่ 2: รายการซื้อเพิ่ม / ทำเพิ่ม / แจงย่อยจากรายการเดิม (กรอกรายการใหม่ในช่องสีเหลือง — แถวว่างระบบจะข้ามให้อัตโนมัติ)';
    cSec2.font = fontBase({ size: 13, bold: true, color: { argb: 'FFFFFFFF' } });
    cSec2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF6C3483' } };
    cSec2.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
    ws.getRow(sec2BannerRow).height = 24;
    curRow++;

    // --- Table 2 Column Headers ---
    const t2Headers = [
      'ลำดับ',
      'ชื่อรายการที่ซื้อ/ทำจริง *',
      'จำนวน *',
      'หน่วยนับ',
      'ราคา/หน่วย *',
      'รวมเงิน (สูตร)',
      'ประเภท * (เลือก)',
      'อ้างอิงรายการเดิม (กรณีแจงย่อย)',
      'บิลที่ (ไม่บังคับ)',
      'หมายเหตุเพิ่มเติม'
    ];
    const rT2Head = ws.getRow(curRow);
    rT2Head.values = t2Headers;
    rT2Head.height = 24;
    for (let c = 1; c <= 10; c++) {
      const cell = rT2Head.getCell(c);
      cell.font = fontBase({ size: 12, bold: true, color: { argb: 'FF4A235A' } });
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: c === 6 ? 'FFE8DAEF' : 'FFF9E79F' } };
      cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
      applyThinBorder_(cell, 'BB8FCE');
    }
    curRow++;

    // --- Table 2 Rows (Pre-fill existing addedItems + blank template rows) ---
    const newStartRow = curRow;
    const totalNewSlots = Math.max(NEW_ROWS_MIN, addedItems.length + 20);
    for (let i = 0; i < totalNewSlots; i++) {
      const ad = addedItems[i] || null;
      const r = ws.getRow(curRow);
      r.height = 22;

      r.getCell(1).value = i + 1;
      if (ad) {
        const parsedRef = parseRefFromNote_(ad.note);
        const qtyN = Number(ad.qty) || 1;
        const priceN = Number(ad.price) || 0;
        const assignedBill = formatBillNoLabel_(ad.billNo || itemBillMap[ad.name]);

        r.getCell(2).value = String(ad.name || '').trim();
        r.getCell(3).value = qtyN;
        r.getCell(4).value = String(ad.unit || 'รายการ').trim();
        r.getCell(5).value = priceN;
        r.getCell(6).value = {
          formula: `IF(AND(B${curRow}<>"",ISNUMBER(C${curRow}),ISNUMBER(E${curRow})),C${curRow}*E${curRow},0)`,
          result: qtyN * priceN
        };
        r.getCell(7).value = parsedRef.refName ? 'แจงย่อยจากรายการเดิม' : 'ซื้อเพิ่ม / ทำเพิ่ม';
        r.getCell(8).value = parsedRef.refName || '';
        r.getCell(9).value = assignedBill;
        r.getCell(10).value = parsedRef.refName ? parsedRef.extraNote : (String(ad.note || '').trim());
      } else {
        r.getCell(2).value = '';
        r.getCell(3).value = '';
        r.getCell(4).value = '';
        r.getCell(5).value = '';
        r.getCell(6).value = {
          formula: `IF(AND(B${curRow}<>"",ISNUMBER(C${curRow}),ISNUMBER(E${curRow})),C${curRow}*E${curRow},0)`,
          result: 0
        };
        r.getCell(7).value = '';
        r.getCell(8).value = '';
        r.getCell(9).value = '';
        r.getCell(10).value = '';
      }

      for (let c = 1; c <= 10; c++) {
        const cell = r.getCell(c);
        cell.font = fontBase({ color: { argb: 'FF2C3E50' } });
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: c === 1 || c === 6 ? 'FFF8F9F9' : 'FFFFFDF4' }
        };
        applyThinBorder_(cell, 'D5DBDB');
      }

      r.getCell(1).alignment = { vertical: 'middle', horizontal: 'center' };
      r.getCell(2).alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
      r.getCell(3).alignment = { vertical: 'middle', horizontal: 'center' };
      r.getCell(4).alignment = { vertical: 'middle', horizontal: 'center' };
      r.getCell(5).alignment = { vertical: 'middle', horizontal: 'right' };
      r.getCell(5).numFmt = '#,##0.00';
      r.getCell(6).alignment = { vertical: 'middle', horizontal: 'right' };
      r.getCell(6).numFmt = '#,##0.00';
      r.getCell(6).font = fontBase({ bold: true, color: { argb: 'FFC0392B' } });
      r.getCell(7).alignment = { vertical: 'middle', horizontal: 'center' };
      r.getCell(8).alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
      r.getCell(9).alignment = { vertical: 'middle', horizontal: 'center' };
      r.getCell(10).alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };

      // Dropdowns
      r.getCell(4).dataValidation = {
        type: 'list',
        allowBlank: true,
        formulae: [unitRange],
        showErrorMessage: false
      };
      r.getCell(7).dataValidation = {
        type: 'list',
        allowBlank: true,
        formulae: [newTypeRange],
        showErrorMessage: true,
        errorStyle: 'warning',
        errorTitle: 'เลือกประเภทรายการ',
        error: 'เลือก "ซื้อเพิ่ม / ทำเพิ่ม" หรือ "แจงย่อยจากรายการเดิม"'
      };
      r.getCell(8).dataValidation = {
        type: 'list',
        allowBlank: true,
        formulae: [origNameRange],
        showErrorMessage: true,
        errorStyle: 'warning',
        errorTitle: 'อ้างอิงรายการเดิม',
        error: 'เลือกชื่อรายการเดิมจากตารางที่ 1 (เฉพาะกรณีแจงย่อย)'
      };
      r.getCell(9).dataValidation = {
        type: 'list',
        allowBlank: true,
        formulae: [billNoRange],
        showErrorMessage: true,
        errorStyle: 'warning',
        errorTitle: 'ระบุบิลที่',
        error: 'แนะนำให้เลือก "บิลที่ 1" - "บิลที่ 10" หรือพิมพ์เลขบิล เช่น 1, 2'
      };

      curRow++;
    }
    const newEndRow = curRow - 1;

    // --- ใส่สูตรสรุปยอดในแถวที่ 4 ---
    const origKeepVal = origRowsToWrite.reduce((acc, it) => {
      if (it._placeholder || mapStatusToExcel_(it.status) !== 'ปกติ') return acc;
      return acc + ((Number(it.qty) || 0) * (Number(it.price) || 0));
    }, 0);
    const addedVal = addedItems.reduce((acc, ad) => acc + ((Number(ad.qty) || 0) * (Number(ad.price) || 0)), 0);
    const grandCalc = origKeepVal + addedVal + vatAmount;

    ws.getCell('A4').value = { formula: `SUMIF(G${origStartRow}:G${origEndRow},"ปกติ",F${origStartRow}:F${origEndRow})`, result: origKeepVal };
    ws.getCell('C4').value = { formula: `SUM(F${newStartRow}:F${newEndRow})`, result: addedVal };
    ws.getCell('E4').value = vatAmount;
    ws.getCell('G4').value = { formula: 'A4+C4+E4', result: grandCalc };
    ws.getCell('I4').value = { formula: 'G4-J2', result: grandCalc - totalAmount };

    const summaryStyleCells = [
      { ref: 'A4', bg: 'FFFFFFFF', color: 'FF2C3E50', bold: true },
      { ref: 'C4', bg: 'FFFEF9E7', color: 'FF8E44AD', bold: true },
      { ref: 'E4', bg: 'FFFFFFFF', color: 'FF566573', bold: false },
      { ref: 'G4', bg: 'FFEAFAF1', color: 'FF1E8449', bold: true },
      { ref: 'I4', bg: 'FFFFF4E5', color: 'FFC0392B', bold: true }
    ];
    summaryStyleCells.forEach(s => {
      const cell = ws.getCell(s.ref);
      cell.numFmt = '#,##0.00';
      cell.font = fontBase({ size: 14, bold: s.bold, color: { argb: s.color } });
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
    });
    for (let c = 1; c <= 10; c++) {
      const bg = (c <= 2) ? 'FFFFFFFF' : (c <= 4 ? 'FFFEF9E7' : (c <= 6 ? 'FFFFFFFF' : (c <= 8 ? 'FFEAFAF1' : 'FFFFF4E5')));
      ws.getCell(4, c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
      applyThinBorder_(ws.getCell(4, c), 'BDC3C7');
    }

    // --- เว้น 1 แถว แล้วเพิ่มตารางสรุปยอดแยกตามบิล (บิลที่ 1–5) เพื่อเช็กยอดตรงใบเสร็จ ---
    curRow++;
    const sumBillBannerRow = curRow;
    ws.mergeCells(`A${sumBillBannerRow}:F${sumBillBannerRow}`);
    const cSbBanner = ws.getCell(`A${sumBillBannerRow}`);
    cSbBanner.value = 'สรุปยอดรวมแยกตามเลขบิล (คำนวณอัตโนมัติเมื่อกรอกคอลัมน์ "บิลที่" ด้านบน)';
    cSbBanner.font = fontBase({ size: 12, bold: true, color: { argb: 'FFFFFFFF' } });
    cSbBanner.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF117864' } };
    cSbBanner.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
    ws.getRow(sumBillBannerRow).height = 22;
    curRow++;

    const sbHead = ws.getRow(curRow);
    sbHead.getCell(1).value = 'ชุด';
    sbHead.getCell(2).value = 'ใบเสร็จ / บิลที่';
    sbHead.getCell(3).value = 'จำนวนรายการ';
    ws.mergeCells(`D${curRow}:E${curRow}`);
    sbHead.getCell(4).value = 'ยอดรวมรายการเดิม (ปกติ)';
    sbHead.getCell(6).value = 'ยอดรวมสุทธิของบิลนี้ (บาท)';
    for (let c = 1; c <= 6; c++) {
      const cell = sbHead.getCell(c);
      cell.font = fontBase({ size: 11, bold: true, color: { argb: 'FF0E6251' } });
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE8F8F5' } };
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
      applyThinBorder_(cell, 'A3E4D7');
    }
    sbHead.height = 20;
    curRow++;

    for (let bNo = 1; bNo <= 5; bNo++) {
      const lbl = `บิลที่ ${bNo}`;
      const r = ws.getRow(curRow);
      r.height = 20;
      r.getCell(1).value = bNo;
      r.getCell(2).value = lbl;
      r.getCell(3).value = {
        formula: `COUNTIFS(G${origStartRow}:G${origEndRow},"ปกติ",I${origStartRow}:I${origEndRow},"${lbl}")+COUNTIFS(G${origStartRow}:G${origEndRow},"ปกติ",I${origStartRow}:I${origEndRow},${bNo})+COUNTIF(I${newStartRow}:I${newEndRow},"${lbl}")+COUNTIF(I${newStartRow}:I${newEndRow},${bNo})`,
        result: 0
      };
      ws.mergeCells(`D${curRow}:E${curRow}`);
      r.getCell(4).value = {
        formula: `SUMIFS(F${origStartRow}:F${origEndRow},G${origStartRow}:G${origEndRow},"ปกติ",I${origStartRow}:I${origEndRow},"${lbl}")+SUMIFS(F${origStartRow}:F${origEndRow},G${origStartRow}:G${origEndRow},"ปกติ",I${origStartRow}:I${origEndRow},${bNo})`,
        result: 0
      };
      r.getCell(6).value = {
        formula: `D${curRow}+SUMIF(I${newStartRow}:I${newEndRow},"${lbl}",F${newStartRow}:F${newEndRow})+SUMIF(I${newStartRow}:I${newEndRow},${bNo},F${newStartRow}:F${newEndRow})`,
        result: 0
      };

      for (let c = 1; c <= 6; c++) {
        const cell = r.getCell(c);
        cell.font = fontBase({ size: 12, bold: c === 6, color: { argb: c === 6 ? 'FF117864' : 'FF2C3E50' } });
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bNo % 2 === 0 ? 'FFF4FCFB' : 'FFFFFFFF' } };
        applyThinBorder_(cell, 'D5DBDB');
      }
      r.getCell(1).alignment = { vertical: 'middle', horizontal: 'center' };
      r.getCell(2).alignment = { vertical: 'middle', horizontal: 'left' };
      r.getCell(3).alignment = { vertical: 'middle', horizontal: 'center' };
      r.getCell(4).alignment = { vertical: 'middle', horizontal: 'right' };
      r.getCell(4).numFmt = '#,##0.00';
      r.getCell(6).alignment = { vertical: 'middle', horizontal: 'right' };
      r.getCell(6).numFmt = '#,##0.00';
      curRow++;
    }

    // ดาวน์โหลดเป็นไฟล์ .xlsx จริง
    const buffer = await wb.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    });
    const safeReq = (reqId || 'REQ').replace(/[\\/:*?"<>|]/g, '');
    const fileName = `ปรับรายการบิล_${safeReq}.xlsx`;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 2500);

    return { success: true, fileName };
  }

  // ==========================================================================
  // 📥 2. IMPORT: อ่านไฟล์ .xlsx กลับเข้าระบบ + ตรวจ ReqID + ซิงก์แจงย่อย + จับคู่บิลที่
  // ==========================================================================
  async function readRowsFromWorkbookFile_(file) {
    const ext = String(file.name || '').toLowerCase();
    const buf = await file.arrayBuffer();

    // รองรับทั้ง .xlsx (ExcelJS) และ .xls เก่า (SheetJS fallback)
    if (ext.endsWith('.xls') && !ext.endsWith('.xlsx') && window.XLSX) {
      const wb = window.XLSX.read(new Uint8Array(buf), { type: 'array' });
      const ws = wb.Sheets['ปรับรายการบิล'] || wb.Sheets[wb.SheetNames[0]];
      const aoa = window.XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
      return aoa.map((row, idx) => ({
        rowNum: idx + 1,
        cells: Array.from({ length: 10 }, (_, c) => row[c] !== undefined ? row[c] : '')
      }));
    }

    const ExcelJS = await ensureExcelJsLoaded_();
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buf);
    const ws = wb.getWorksheet('ปรับรายการบิล') || wb.worksheets[0];
    if (!ws) throw new Error('ไม่พบแผ่นงานในไฟล์ Excel นี้');

    const rows = [];
    for (let rIdx = 1; rIdx <= ws.rowCount; rIdx++) {
      const row = ws.getRow(rIdx);
      const cells = [];
      for (let c = 1; c <= 10; c++) {
        cells.push(row.getCell(c).value);
      }
      rows.push({ rowNum: rIdx, cells });
    }
    return rows;
  }

  async function importBillItemsAdjustExcel(file, options) {
    if (!file) throw new Error('กรุณาเลือกไฟล์ Excel (.xlsx)');

    const expectedReqId = String(options?.reqId || '').trim();
    const originalItems = Array.isArray(options?.originalItems) ? options.originalItems : [];
    const defaultAddedNote = String(options?.defaultAddedNote || 'เพิ่มรายการตอนส่งบิล');

    const rows = await readRowsFromWorkbookFile_(file);
    if (rows.length < 7) {
      throw new Error('โครงสร้างไฟล์ไม่ตรงกับแบบฟอร์มปรับรายการของระบบ กรุณากด "ส่งออก Excel" ใหม่ก่อนครับ');
    }

    // 1. ตรวจสอบ ReqID (แถวที่ 2 คอลัมน์ B หรือค้นหาคำว่า "รหัสคำขอ:")
    let fileReqId = '';
    for (let i = 0; i < Math.min(rows.length, 6); i++) {
      const aTxt = unwrapExcelCellText_(rows[i].cells[0]);
      const bTxt = unwrapExcelCellText_(rows[i].cells[1]);
      if (aTxt.includes('รหัสคำขอ') && bTxt) {
        fileReqId = bTxt;
        break;
      }
    }
    if (expectedReqId && fileReqId && fileReqId.toUpperCase() !== expectedReqId.toUpperCase()) {
      throw new Error(`ไฟล์นี้เป็นของรหัสคำขอ "${fileReqId}" แต่คุณกำลังเปิด "${expectedReqId}" อยู่ — กรุณาเลือกไฟล์ให้ตรงคำขอครับ`);
    }

    // 2. ค้นหาตำแหน่งหัวตารางที่ 1, ตารางที่ 2 และตารางสรุปบิลแบบยืดหยุ่น
    let t1HeaderIdx = -1;
    let t2HeaderIdx = -1;
    let billSummaryIdx = rows.length;

    for (let i = 0; i < rows.length; i++) {
      const colA = unwrapExcelCellText_(rows[i].cells[0]);
      const colB = unwrapExcelCellText_(rows[i].cells[1]);
      if (t1HeaderIdx === -1 && colB.includes('ชื่อรายการเดิม')) {
        t1HeaderIdx = i;
      } else if (t2HeaderIdx === -1 && colB.includes('ชื่อรายการที่ซื้อ/ทำจริง')) {
        t2HeaderIdx = i;
      } else if (t2HeaderIdx !== -1 && (colA.includes('สรุปยอดรวมแยกตามเลขบิล') || colB.includes('ใบเสร็จ / บิลที่'))) {
        billSummaryIdx = i;
        break;
      }
    }

    if (t1HeaderIdx === -1 || t2HeaderIdx === -1) {
      throw new Error('ไม่พบหัวตารางที่ 1 หรือตารางที่ 2 ในไฟล์ Excel — กรุณาใช้ไฟล์ที่ส่งออกจากปุ่ม "ส่งออก Excel" ของระบบครับ');
    }

    // 3. อ่านตารางที่ 1 (รายการเดิม)
    const origNameSet = new Set(originalItems.map(it => String(it?.name || '').trim()).filter(Boolean));
    const originalUpdates = [];
    const origUpdateByName = {};
    const billAssignments = {}; // { [billNo]: [itemName, ...] }
    const itemBillMap = {};     // { [itemName]: billNo }

    const pushBillAssign = (billNo, itemName) => {
      if (!billNo || !itemName) return;
      if (!billAssignments[billNo]) billAssignments[billNo] = [];
      if (!billAssignments[billNo].includes(itemName)) billAssignments[billNo].push(itemName);
      itemBillMap[itemName] = billNo;
    };

    for (let i = t1HeaderIdx + 1; i < t2HeaderIdx; i++) {
      const row = rows[i];
      const colA = unwrapExcelCellText_(row.cells[0]);
      const name = unwrapExcelCellText_(row.cells[1]);
      if (!name || name === '(ไม่มีรายการเดิม)' || colA.startsWith('ตารางที่ 2')) continue;

      const qty = unwrapExcelCellNumber_(row.cells[2]);
      const unit = unwrapExcelCellText_(row.cells[3]);
      const price = unwrapExcelCellNumber_(row.cells[4]);
      const status = mapExcelToStatus_(unwrapExcelCellText_(row.cells[6]));
      let note = unwrapExcelCellText_(row.cells[7]);
      if (!note) {
        if (status === 'ยกเลิก') note = 'ไม่ได้จัดซื้อ';
        else if (status === 'แจงย่อยแล้ว') note = 'แจงรายละเอียดรายการย่อยตอนส่งบิล';
      }
      const billNo = parseBillNoValue_(row.cells[8]);

      const obj = {
        name,
        qty: isNaN(qty) ? undefined : qty,
        unit: unit || undefined,
        price: isNaN(price) ? undefined : price,
        status,
        note,
        billNo
      };
      originalUpdates.push(obj);
      origUpdateByName[name] = obj;

      if (status === 'ปกติ' && billNo) {
        pushBillAssign(billNo, name);
      }
    }

    // 4. อ่านตารางที่ 2 (รายการซื้อเพิ่ม / ทำเพิ่ม / แจงย่อย)
    const addedItems = [];
    const errors = [];
    const referencedOrigNames = new Set();

    for (let i = t2HeaderIdx + 1; i < billSummaryIdx; i++) {
      const row = rows[i];
      const colA = unwrapExcelCellText_(row.cells[0]);
      if (colA.includes('สรุปยอดรวมแยกตามเลขบิล')) break;

      const name = unwrapExcelCellText_(row.cells[1]);
      const qtyRaw = row.cells[2];
      const unit = unwrapExcelCellText_(row.cells[3]) || 'รายการ';
      const priceRaw = row.cells[4];
      const typeTxt = unwrapExcelCellText_(row.cells[6]);
      const refOrig = unwrapExcelCellText_(row.cells[7]);
      const billNo = parseBillNoValue_(row.cells[8]);
      const extraNote = unwrapExcelCellText_(row.cells[9]);

      // ข้ามแถวว่างสนิท
      const hasAnyInput = name !== '' || unwrapExcelCellText_(priceRaw) !== '' || refOrig !== '';
      if (!hasAnyInput) continue;

      if (!name) {
        errors.push(`แถวที่ ${row.rowNum}: กรอกราคาหรืออ้างอิงไว้แต่ยังไม่ได้กรอก "ชื่อรายการที่ซื้อ/ทำจริง"`);
        continue;
      }

      const qty = unwrapExcelCellNumber_(qtyRaw);
      const price = unwrapExcelCellNumber_(priceRaw);

      if (isNaN(qty) || qty <= 0) {
        errors.push(`แถวที่ ${row.rowNum} ("${name}"): กรุณาระบุ "จำนวน" เป็นตัวเลขมากกว่า 0`);
        continue;
      }
      if (isNaN(price) || price < 0) {
        errors.push(`แถวที่ ${row.rowNum} ("${name}"): กรุณาระบุ "ราคา/หน่วย" เป็นตัวเลข`);
        continue;
      }

      const isSplit = typeTxt.includes('แจงย่อย') || (refOrig !== '' && refOrig !== '(ไม่มีรายการเดิม)');
      let finalNote = defaultAddedNote;
      if (isSplit && refOrig && refOrig !== '(ไม่มีรายการเดิม)') {
        finalNote = extraNote ? `แจงย่อยจาก: ${refOrig} (${extraNote})` : `แจงย่อยจาก: ${refOrig}`;
        referencedOrigNames.add(refOrig);
      } else if (extraNote) {
        finalNote = extraNote;
      }

      addedItems.push({
        name,
        qty,
        unit,
        price,
        note: finalNote,
        refOriginal: isSplit ? refOrig : '',
        type: isSplit ? 'split' : 'extra',
        billNo
      });

      if (billNo) {
        pushBillAssign(billNo, name);
      }
    }

    if (errors.length > 0) {
      throw new Error('พบข้อมูลไม่สมบูรณ์ในไฟล์ Excel:\n• ' + errors.slice(0, 5).join('\n• ') + (errors.length > 5 ? `\n...และอีก ${errors.length - 5} แถว` : ''));
    }

    // 5. ซิงก์สถานะรายการเดิมอัตโนมัติ: ถ้ารายการเดิมถูกอ้างอิงแจงย่อยในตารางที่ 2 แต่ยังค้างเป็น "ปกติ" ให้ปรับเป็น "แจงย่อยแล้ว"
    const autoFlippedOriginals = [];
    referencedOrigNames.forEach(refNm => {
      if (!origNameSet.has(refNm)) return;
      const upd = origUpdateByName[refNm];
      if (upd && upd.status === 'ปกติ') {
        upd.status = 'แจงย่อยแล้ว';
        upd.note = upd.note || 'แจงรายละเอียดรายการย่อยตอนส่งบิล';
        autoFlippedOriginals.push(refNm);
        // ถอดออกจากการผูกบิลเพราะถูกแจงย่อยแล้ว
        if (itemBillMap[refNm]) {
          const bNo = itemBillMap[refNm];
          delete itemBillMap[refNm];
          if (billAssignments[bNo]) {
            billAssignments[bNo] = billAssignments[bNo].filter(x => x !== refNm);
            if (billAssignments[bNo].length === 0) delete billAssignments[bNo];
          }
        }
      }
    });

    const origByName = {};
    originalItems.forEach(it => {
      const k = String(it?.name || '').trim();
      if (k) origByName[k] = it;
    });
    let adjustedQtyPriceCount = 0;
    originalUpdates.forEach(u => {
      const orig = origByName[u.name];
      if (!orig || u.status !== 'ปกติ') return;
      const baseQty = Number(orig.origQty !== undefined ? orig.origQty : orig.qty) || 0;
      const baseUnit = String(orig.origUnit !== undefined ? orig.origUnit : (orig.unit || '')).trim();
      const basePrice = Number(orig.origPrice !== undefined ? orig.origPrice : orig.price) || 0;
      const newQty = (u.qty !== undefined && u.qty > 0) ? u.qty : baseQty;
      const newUnit = String(u.unit !== undefined ? u.unit : baseUnit).trim();
      const newPrice = (u.price !== undefined && u.price >= 0) ? u.price : basePrice;
      if (Math.abs(newQty - baseQty) > 0.0001 || Math.abs(newPrice - basePrice) > 0.005 || newUnit !== baseUnit) {
        adjustedQtyPriceCount++;
        u.qtyPriceChanged = true;
        if (!u.note || !u.note.includes('เดิม')) {
          const origInfo = `ปรับซื้อจริง (เดิม ${baseQty} ${baseUnit} × ${basePrice.toLocaleString('th-TH')} บ.)`;
          u.note = u.note ? `${origInfo} • ${u.note}` : origInfo;
        }
      }
    });

    const cancelledCount = originalUpdates.filter(u => u.status === 'ยกเลิก').length;
    const splitOrigCount = originalUpdates.filter(u => u.status === 'แจงย่อยแล้ว').length;
    const billGroupCount = Object.keys(billAssignments).length;

    return {
      success: true,
      fileReqId,
      originalUpdates,
      addedItems,
      billAssignments,
      itemBillMap,
      autoFlippedOriginals,
      summary: {
        cancelledCount,
        splitOrigCount,
        adjustedQtyPriceCount,
        addedCount: addedItems.length,
        billGroupCount
      }
    };
  }

  // Expose globally
  window.BillItemsExcel = {
    exportTemplate: exportBillItemsAdjustExcel,
    importFile: importBillItemsAdjustExcel,
    formatBillNoLabel: formatBillNoLabel_
  };
})();
