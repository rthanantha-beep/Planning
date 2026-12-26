// ==========================================================================
// 📦 Module: js/core.js
// 📝 ระบบแกนกลาง (Core Utilities, Shared Globals, API Bridge, Navigation, App Boot & น้องแผนดี)
// ==========================================================================

  // ==========================================
  // 🌟 ตัวช่วยแจ้งเตือน SweetAlert2 กลางของระบบ (มาตรฐานเดียวกันทุกหน้า)
  // ==========================================
  function showAppSwal(message, iconOverride, titleOverride) {
      const msg = String(message == null ? '' : message);
      let iconType = iconOverride || 'info';
      let titleTxt = titleOverride || 'แจ้งเตือนจากระบบ';

      if (!iconOverride) {
          if (msg.includes('สำเร็จ') || msg.includes('เรียบร้อย')) {
              iconType = 'success';
              titleTxt = titleOverride || 'สำเร็จ!';
          } else if (msg.includes('ผิดพลาด') || msg.includes('ล้มเหลว') || msg.includes('ไม่สำเร็จ') || msg.includes('ไม่สามารถ') || msg.includes('Error')) {
              iconType = 'error';
              titleTxt = titleOverride || 'เกิดข้อผิดพลาด!';
          } else if (msg.includes('กรุณา') || msg.includes('ต้องระบุ') || msg.includes('กรอกข้อมูล') || msg.includes('ไม่พบ')) {
              iconType = 'warning';
              titleTxt = titleOverride || 'แจ้งเตือน';
          }
      } else if (!titleOverride) {
          if (iconType === 'success') titleTxt = 'สำเร็จ!';
          else if (iconType === 'error') titleTxt = 'เกิดข้อผิดพลาด!';
          else if (iconType === 'warning') titleTxt = 'แจ้งเตือน';
      }

      if (typeof Swal !== 'undefined') {
          return Swal.fire({
              title: titleTxt,
              text: msg,
              icon: iconType,
              confirmButtonText: 'ตกลง',
              confirmButtonColor: iconType === 'error' ? '#e74c3c' : (iconType === 'success' ? '#27ae60' : '#3498db'),
              customClass: { container: 'kanit-font' }
          });
      }
      if (typeof window.oldAlert === 'function') window.oldAlert(msg);
  }

  window.oldAlert = window.alert;
  window.alert = function(message) { showAppSwal(message); };

  window.onerror = function(message, source, lineno, colno, error) {
    console.error("🔴 GLOBAL ERROR DETECTED:", { message, source, lineno, colno, error });
    showAppSwal("เกิดข้อผิดพลาดบนหน้าเว็บ!\nข้อความ: " + message + "\nบรรทัดที่: " + lineno, 'error');
    return false;
  };


  // 2. ดักจับ Promise หรือ Async/Await ที่พังแบบเงียบๆ
  window.addEventListener('unhandledrejection', function(event) {
    console.error("🔴 UNHANDLED PROMISE ERROR:", event.reason);
    const reasonText = (event.reason && event.reason.message) ? event.reason.message : event.reason;
    showAppSwal("เกิดข้อผิดพลาด Async: " + reasonText, 'error');
  });

  // ==========================================
  // ตัวแปร Global ของระบบ
  // ==========================================
  let globalConfigData = { departments: [], sections: [] };

  let globalAllProjectsData = []; 

  let globalReconData = [];

  let isReconSortAsc = true;

  let budgetChartInstance = null;

  let globalActiveProjectsForTransfer = [];

  let globalSupplyDocsData = []; // เก็บข้อมูลไว้ปริ้นท์จะได้ไม่ต้องโหลดใหม่


 
  function getDefaultYear() {
    if (window.globalSettings && window.globalSettings.ActiveProjectYear) {
      let y = String(window.globalSettings.ActiveProjectYear).trim();
      return y.length === 4 ? y.substring(2) : y; // แปลง 2569 ให้เป็น 69
    }
    // ถ้าหาการตั้งค่าไม่เจอจริงๆ ค่อยสำรองด้วยปฏิทินปัจจุบัน
    const d = new Date();
    let currentBuddhistYear = d.getFullYear() + 543;
    if (d.getMonth() >= 9) currentBuddhistYear += 1;
    return String(currentBuddhistYear).substring(2);
  }


  function initYearDropdowns() {
    const defaultYearStr = getDefaultYear();
    const baseYearForList = parseInt("25" + defaultYearStr);

    const dropdowns = [
      'dashboard-year-filter', 
      'myprojects-year-filter', 
      'all-year-filter', 
      'budget-admin-year',
      'mydisb-year-filter',
      'amendment-year-filter',
      'alldisb-year-filter',
      'rep-year-filter'
    ];
    
    let optionsHtml = '';
    // สร้างตัวเลือกปี ถอยหลัง 3 ปี เดินหน้า 1 ปี โดยยึดปีจากระบบเป็นหลัก
    for(let y = baseYearForList + 1; y >= baseYearForList - 3; y--) {
      let shortYear = String(y).substring(2);
      optionsHtml += `<option value="${shortYear}">ปีงบประมาณ 25${shortYear}</option>`;
    }
    
    dropdowns.forEach(id => {
      let dd = document.getElementById(id);
      if(dd) { 
        dd.innerHTML = optionsHtml; 
        dd.value = defaultYearStr; // 🌟 บังคับให้เลือกปีที่แอดมินตั้งไว้
      }
    });
  }

// 🌟 ฟังก์ชันแปลงตัวเลขเป็นภาษาไทย (Thai Baht Text)
function ThaiBahtText(amount) {
  if (isNaN(amount) || amount === 0) return "ศูนย์บาทถ้วน";
  const t = ["ศูนย์", "หนึ่ง", "สอง", "สาม", "สี่", "ห้า", "หก", "เจ็ด", "แปด", "เก้า"];
  const u = ["", "สิบ", "ร้อย", "พัน", "หมื่น", "แสน", "ล้าน"];
  let numStr = Number(amount).toFixed(2);
  let baht = numStr.split('.')[0];
  let satang = numStr.split('.')[1];
  
  function convert(str) {
    if (str === "00" || str === "0") return "";
    let res = "";
    for (let i = 0; i < str.length; i++) {
      let digit = parseInt(str.charAt(i));
      let pos = str.length - i - 1;
      if (digit === 0) continue;
      if (digit === 1 && pos === 0 && str.length > 1 && parseInt(str.charAt(i-1)) !== 0) {
        res += "เอ็ด";
      } else if (digit === 2 && pos === 1) {
        res += "ยี่สิบ";
      } else if (digit === 1 && pos === 1) {
        res += "สิบ";
      } else {
        res += t[digit] + u[pos % 6];
      }
      if (pos > 0 && pos % 6 === 0) res += "ล้าน";
    }
    return res;
  }
  
  let result = convert(baht) + "บาท";
  if (satang === "00") result += "ถ้วน";
  else result += convert(satang) + "สตางค์";
  return result;
}


  function loadConfigData() {
    google.script.run.withSuccessHandler(function(data) {
        globalConfigData = data;
        const deptSelect = document.getElementById('departmentSelect');
        if (deptSelect) {
          let html = '<option value="">-- เลือกกลุ่มงาน --</option>';
          data.departments.forEach(d => { html += `<option value="${d.code}">${d.name}</option>`; });
          deptSelect.innerHTML = html;
        }
      }).getDepartmentAndSectionData();
  }


  function updateSectionDropdown() {
    const deptSelect = document.getElementById('departmentSelect');
    const secSelect = document.getElementById('sectionSelect');
    const selectedDept = deptSelect.value;
    if (!selectedDept) { secSelect.innerHTML = '<option value="">-- กรุณาเลือกกลุ่มงานก่อน --</option>'; return; }
    let html = '<option value="">-- เลือกงาน/กลุ่มสาระ --</option>';
    const filteredSections = globalConfigData.sections.filter(s => s.parentCode === selectedDept);
    filteredSections.forEach(s => { html += `<option value="${s.code}">${s.name}</option>`; });
    secSelect.innerHTML = html;
  }



// ==========================================
// 🌟 ฟังก์ชันอัปเดตตัวเลขแจ้งเตือน (Badges)
// ==========================================
function updateNavBadges(force = false) {
  const now = Date.now();
  if (!force && window._lastBadgeFetchTime && (now - window._lastBadgeFetchTime) < 30000) return;
  window._lastBadgeFetchTime = now;

  google.script.run
    .withSuccessHandler(function(counts) {
      const setBadge = (id, count) => {
        const badge = document.getElementById(id);
        if (badge) {
          badge.innerText = count;
          badge.style.display = count > 0 ? 'inline-block' : 'none'; 
        }
      };
      
      setBadge('badge-approve', counts.approve);
      setBadge('badge-disb', counts.disbApprove);
      setBadge('badge-amendment', counts.amendment);
      setBadge('badge-supply', counts.supplyDocs);
      setBadge('badge-owner-disb', counts.ownerApprove); // 🌟 แจ้งเตือนเจ้าของโครงการ
      
      let totalReconInbox = (counts.recon || 0) + (counts.planningExpense || 0);
      setBadge('badge-recon', totalReconInbox);
    })
    .getPendingTaskCounts();
}

// ===============================================
// 🌟 ฟังก์ชันซ่อน/โชว์ หัวข้อหมวดหมู่เมนู (Categories) 
// ===============================================
function updateCategoryVisibility() {
    
    // 💡 เช็คจาก style.display ตรงๆ เลย จะได้ไม่โดนหลอกตอนโหลดหน้าเว็บ
    const hasVisibleMenu = (menuIds) => {
        return menuIds.some(id => {
            const el = document.getElementById(id);
            // ถ้าระบบเจอ element และตัวมันไม่ได้ถูกเซ็ตว่า display: none ถือว่าโชว์อยู่
            return el && el.style.display !== 'none';
        });
    };

    // 1. หมวดอนุมัติ & ติดตาม (id="cat-approval")
    const catApproval = document.getElementById('cat-approval');
    if (catApproval) {
        catApproval.style.display = hasVisibleMenu([
            'menu-approve', 
            'menu-disb-approve', 
            'menu-allprojects', 
            'menu-amendment-docs', 
            'menu-all-disbursements'
        ]) ? 'block' : 'none';
    }

    // 2. หมวดการเงิน & พัสดุ (id="cat-finance")
    const catFinance = document.getElementById('cat-finance');
    if (catFinance) {
        catFinance.style.display = hasVisibleMenu([
            'menu-supply-docs', 
            'menu-reconciliation', 
            'menu-budget-admin'
        ]) ? 'block' : 'none';
    }

    // 3. หมวดแผนงาน & QA (id="cat-strategy")
    const catStrategy = document.getElementById('cat-strategy');
    if (catStrategy) {
        catStrategy.style.display = hasVisibleMenu([
            'menu-strategy', 
            'menu-qa', 
            'menu-planning-docs'
        ]) ? 'block' : 'none';
    }

    // 4. หมวดจัดการระบบ (id="cat-admin")
    const catAdmin = document.getElementById('cat-admin');
    if (catAdmin) {
        catAdmin.style.display = hasVisibleMenu([
            'menu-reports',
            'menu-admin'
        ]) ? 'block' : 'none';
    }
}


// 🌟 สร้าง Observer ดักจับตอนเปิดเมนูกระทบยอด ให้ทำงานอัตโนมัติ

// ==========================================
// 🌟 1. ระบบช่วยดึงข้อมูลอัจฉริยะ (Promisify)
// ==========================================
function fetchAPI(funcName, ...args) {
  return new Promise((resolve, reject) => {
    google.script.run
      .withSuccessHandler(resolve)
      .withFailureHandler(reject)
      [funcName](...args);
  });
}


// 🌟 2. กล่องเก็บข้อมูลล่วงหน้า (Global Cache)
window.AppCache = {
   allProjects: null,
   // ในอนาคตสามารถเพิ่ม myProjects: null ไว้เก็บหน้าอื่นๆ ได้
};



// ==========================================
// 1. ระบบจัดการหน้าต่างและเมนู (Navigation)
// ==========================================
window.isCurrentUserAdmin = function() {
    const r = String(window.userRole || '').toLowerCase();
    return r.includes('admin') || r.includes('แผน');
};

function showPage(pageId) {
    // รองรับลิงก์เดิมของหน้าภาพรวมการเบิกจ่าย -> พาไปแท็บ 2 ในศูนย์รายงาน
    let reportsTargetTab = null;
    if (pageId === 'page-financial-progress') {
        pageId = 'page-reports';
        reportsTargetTab = 'tab-rep-financial';
    }

    // ล็อกสิทธิ์หน้ารายงานให้เข้าได้เฉพาะ Admin / งานแผนงาน เท่านั้น
    if (pageId === 'page-reports' && !window.isCurrentUserAdmin()) {
        showAppSwal('เมนูรายงานและส่งออกข้อมูลสำหรับผู้ดูแลระบบ (Admin/งานแผนงาน) เท่านั้นครับ', 'warning');
        return;
    }

    const pages = document.querySelectorAll('.page-section');
    pages.forEach(page => page.style.display = 'none');

    const targetPage = document.getElementById(pageId);
    if(targetPage) {
        targetPage.style.display = 'block';
    }

    const menuItems = document.querySelectorAll('.menu-item');
    menuItems.forEach(item => item.classList.remove('active'));
    
    const activeMenu = document.querySelector(`.menu-item[onclick*="showPage('${pageId}')"]`);
    if(activeMenu) activeMenu.classList.add('active');

    if (typeof updateNavBadges === 'function') updateNavBadges();
    
    if (pageId === 'page-myprojects') loadMyProjects();
    else if (pageId === 'page-dashboard') loadDashboardData();
        else if (pageId === 'page-profile') loadProfilePage();
    else if (pageId === 'page-admin') { 
        loadSettings(); 
        if (typeof loadMenuPermissionsTable === 'function') loadMenuPermissionsTable(); 
        if (typeof ensureAdminHealthCheckPanel === 'function') ensureAdminHealthCheckPanel();
    }
    else if (pageId === 'page-allprojects') loadAllProjects();
    else if (pageId === 'page-disbursement') loadDisbursementDashboardData(); 
    else if (pageId === 'page-budget-admin') loadBudgetAdminDashboard();
    else if (pageId === 'page-disb-approve') loadDisbApproveInbox(); 
    else if (pageId === 'page-supply-docs') loadSupplyDocsDashboard(); 
    else if (pageId === 'page-reconciliation') loadReconInbox();
    else if (pageId === 'page-reports') { if (typeof initReportsHubPage === 'function') initReportsHubPage(reportsTargetTab); }
    else if (pageId === 'page-amendment-docs') loadAmendmentDocs();
    else if (pageId === 'page-all-disbursements') loadAllDisbursementsAdmin(); 
    else if (pageId === 'page-approve') {
      document.getElementById('section-admin-screening') ? document.getElementById('section-admin-screening').style.display = 'none' : null;
      document.getElementById('section-a1-approval') ? document.getElementById('section-a1-approval').style.display = 'none' : null;
      document.getElementById('section-a2-approval') ? document.getElementById('section-a2-approval').style.display = 'none' : null;
      document.getElementById('section-a3-approval') ? document.getElementById('section-a3-approval').style.display = 'none' : null;
      
      if (window.userRole.includes('admin') || window.userRole.includes('แผน')) {
        const secAdmin = document.getElementById('section-admin-screening');
        if(secAdmin) secAdmin.style.display = 'block';
        loadPendingApprovals();
        if (typeof loadPendingAmendments === 'function') loadPendingAmendments();
      }
      if (window.userRole.includes('approver1') || window.userRole.includes('a1') || window.userRole.includes('approver 1')) {
        const secA1 = document.getElementById('section-a1-approval');
        if(secA1) secA1.style.display = 'block';
        loadA1Approvals();
      }
      if (window.userRole.includes('approver2') || window.userRole.includes('a2') || window.userRole.includes('approver 2')) {
        const secA2 = document.getElementById('section-a2-approval');
        if(secA2) secA2.style.display = 'block';
        loadA2Approvals();
      }
      if (window.userRole.includes('approver3') || window.userRole.includes('a3') || window.userRole.includes('approver 3')) {
        const secA3 = document.getElementById('section-a3-approval');
        if(secA3) secA3.style.display = 'block';
        loadA3Approvals();
        if(typeof loadA3Amendments === 'function') loadA3Amendments();
      }
    }
}


// ==========================================
// 🌟 3. โหลดข้อมูลเริ่มต้นระบบ (อัปเกรดใหม่)
// ==========================================
window.onload = async function() {
  try {
    window.AppCache = window.AppCache || {};
    const setLoaderStep = (title, sub) => {
      const t = document.getElementById('loader-title');
      const s = document.getElementById('loader-sub');
      if (t) t.innerText = title;
      if (s) s.innerText = sub;
      };
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('uid')) {
       localStorage.setItem('nongPhaenDee_lineUid', urlParams.get('uid'));
    }

    let savedAuthKey = urlParams.get('uid')
                    || localStorage.getItem('sopon_session_token')
                    || localStorage.getItem('nongPhaenDee_lineUid')
                    || "";

    // ⚡ ยิงดึงการตั้งค่าและข้อมูลผู้ใช้พร้อมกันในรอบเดียว
    const [settingsRes, userInfo] = await Promise.all([
      fetchAPI('getSystemSettings').catch(e => {
        console.error("❌ โหลดตั้งค่าล้มเหลว (getSystemSettings):", e);
        return null;
      }),
      fetchAPI('getCurrentUserInfo', savedAuthKey).catch(e => {
        console.error("❌ โหลดข้อมูลผู้ใช้ล้มเหลว (getCurrentUserInfo):", e);
        throw new Error("ระบบฐานข้อมูลผู้ใช้มีปัญหา");
      })
    ]);

    if (settingsRes) {
      window.globalSettings = settingsRes;
      console.log("✅ โหลดการตั้งค่าสำเร็จ", window.globalSettings);
    }
    console.log("✅ โหลดข้อมูลผู้ใช้สำเร็จ:", userInfo);

    initYearDropdowns();
    loadConfigData();
    
    if(!userInfo.isValid) {
      if (savedAuthKey.startsWith('sess_')) {
        localStorage.removeItem('sopon_session_token');
        if (typeof showGoogleLoginScreen === 'function') {
          showGoogleLoginScreen();
          return;
        }
      }
      const loader = document.getElementById('loader-overlay');
      if (loader) loader.style.display = 'none';
          
      const unauthBox = document.getElementById('unauthorized-overlay');
      if (unauthBox) unauthBox.style.display = 'flex';
      
      const emailText = document.getElementById('unauthorized-email');
      if (emailText) emailText.innerText = `อีเมลของคุณ: ${userInfo.email}`;
      
      const sidebar = document.querySelector('.sidebar');
      if (sidebar) sidebar.style.display = 'none';
      
      const mainContent = document.querySelector('.main-content');
      if (mainContent) mainContent.style.display = 'none';
      
      return;
    }
    setLoaderStep('กำลังโหลดสิทธิ์การใช้งาน...', 'จัดเตรียมเมนูตามบทบาทของคุณครู');
    document.getElementById('user-fullname-display').innerText = userInfo.fullName;
    window.currentUserFullName = String(userInfo.fullName || '').trim();
    window.userRole = String(userInfo.role).toLowerCase();
    
    // 🌟 1. ดักจับสิทธิ์ทั้งหมดรวมถึง QA
    const isAdmin = window.userRole.includes('admin') || window.userRole.includes('แผน');
    const isA1 = window.userRole.includes('approver1') || window.userRole.includes('a1');
    const isA2 = window.userRole.includes('approver2') || window.userRole.includes('a2');
    const isA3 = window.userRole.includes('approver3') || window.userRole.includes('a3');
    const isSupply = window.userRole.includes('supply') || window.userRole.includes('พัสดุ');
    const isFinance = window.userRole.includes('finance') || window.userRole.includes('การเงิน') || window.userRole.includes('งบประมาณ');
    const isAccount = window.userRole.includes('account') || window.userRole.includes('บัญชี');
    const isQa = window.userRole.includes('qa') || window.userRole.includes('ประกัน') || window.userRole.includes('qa_officer'); // 👈 เพิ่มการดักจับ QA

    // 🌟 2. อัปเดตข้อความแสดงสิทธิ์ด้านบนให้รองรับ QA
    let roleDisplay = window.userRole;
    if(isAdmin) roleDisplay = 'ผู้ดูแลระบบ (Admin/แผนงาน)';
    else if(isA1) roleDisplay = 'หัวหน้างาน/กลุ่มสาระ (A1)';
    else if(isA2) roleDisplay = 'รองผู้อำนวยการ (A2)';
    else if(isA3) roleDisplay = 'ผู้อำนวยการ (A3)';
    else if(isSupply) roleDisplay = 'เจ้าหน้าที่พัสดุ';
    else if(isFinance) roleDisplay = 'เจ้าหน้าที่การเงิน';
    else if(isAccount) roleDisplay = 'เจ้าหน้าที่บัญชี'; 
    else if(isQa) roleDisplay = 'งานประกันคุณภาพ (QA)'; // 👈 แสดงชื่อให้ตรงสิทธิ์
    else roleDisplay = 'ผู้ใช้งานทั่วไป';
    document.getElementById('user-role-display').innerText = "สิทธิ์: " + roleDisplay;

    // 🌟 ตั้งค่าข้อความสถานะหน้าพิจารณาเบิกจ่ายทันที (ไม่ต้องรอ "กำลังตรวจสอบสิทธิ์...")
    const isDisbApprover = isAdmin || isSupply || isFinance || isA2 || isA3;
    const disbRoleEl = document.getElementById('disb-approver-role-display');
    if (disbRoleEl) {
      let quickDisbRole = "ผู้ตรวจสอบ";
      if (isAdmin) quickDisbRole = "หัวหน้างานแผน (ด่าน 1)";
      else if (isSupply) quickDisbRole = "หัวหน้างานพัสดุ (ด่าน 2)";
      else if (isFinance) quickDisbRole = "หัวหน้ากลุ่มบริหารงานงบประมาณ (ด่าน 3)";
      else if (isA2) quickDisbRole = "รองผู้อำนวยการ (ด่าน 4)";
      else if (isA3) quickDisbRole = "ผู้อำนวยการ (ด่าน 5)";
      disbRoleEl.innerText = quickDisbRole;
    }

    // 🌟 โหลดข้อมูลล่วงหน้าทั้งหมดในคำขอเดียว (ตัดปัญหาคิวชนกัน)
    const defaultReconYear = (typeof getDefaultYear === 'function') ? getDefaultYear() : '';
    if ((isAdmin || isFinance || isAccount) && typeof initReconYearDropdown === 'function') {
      initReconYearDropdown();
    }

    const bundle = await fetchAPI('getInitialAppBundle', defaultReconYear);
    const sigBannerEl = document.getElementById('missing-signature-banner');
    if (sigBannerEl) sigBannerEl.style.display = (bundle.hasSignature === false) ? 'flex' : 'none';
    const perms = bundle.perms || {};
    const counts = bundle.counts || {};
    const preloadedSupplyRes = bundle.supplyRes || null;
    const preloadedDisbApproveRes = bundle.disbApproveRes || null;
    const preloadedReconRes = bundle.reconRes || null;
    const preloadedStrategyRes = bundle.strategyRes || null;
    const preloadedStrategyKpiRes = bundle.strategyKpiRes || null;

    window.AppCache = window.AppCache || {};
    window._lastBadgeFetchTime = Date.now();
    window.allStaffNames = Array.isArray(bundle.staffNames) ? bundle.staffNames : [];
    if (typeof window.initCommitteeAutocomplete === 'function') {
      window.initCommitteeAutocomplete();
    }

    if (preloadedSupplyRes) {
       if (Array.isArray(preloadedSupplyRes.actionNeeded)) {
         window._SupplyDocsCache = window._SupplyDocsCache || {};
         const yrKey = defaultReconYear || (document.getElementById('supply-year-filter')?.value) || '70';
         window._SupplyDocsCache[yrKey] = preloadedSupplyRes;
         window.supplyDocsDataCache = preloadedSupplyRes;
         try { sessionStorage.setItem('SOPON_SUPPLY_INBOX_' + yrKey, JSON.stringify(preloadedSupplyRes)); } catch (e) {}
         if (typeof window.applyPreloadedSupplyDocs === 'function') {
           window.applyPreloadedSupplyDocs(preloadedSupplyRes, yrKey);
         }
       } else if (Array.isArray(preloadedSupplyRes.data)) {
         window.AppCache.supplyDocs = preloadedSupplyRes.data;
         if (typeof renderSupplyDocsDashboard === 'function') {
           renderSupplyDocsDashboard(preloadedSupplyRes.data);
         }
       }
    }

    if (preloadedDisbApproveRes) {
       window.AppCache.disbApproveInbox = preloadedDisbApproveRes;
       if (typeof renderDisbApproveInbox === 'function') {
         renderDisbApproveInbox(preloadedDisbApproveRes);
       }
    }

    if (preloadedReconRes) {
       if (Array.isArray(preloadedReconRes.activeProjects)) {
         globalAssignProjects = preloadedReconRes.activeProjects;
       }
       window.AppCache.reconInboxByYear = window.AppCache.reconInboxByYear || {};
       window.AppCache.reconInboxByYear[defaultReconYear] = preloadedReconRes;
       if (typeof renderReconInbox === 'function') {
         renderReconInbox(preloadedReconRes);
       }
    }
    if (preloadedStrategyRes) {
       window.AppCache.strategyStructure = preloadedStrategyRes;
       globalStrategyData = preloadedStrategyRes;
       if (typeof renderSfTable === 'function') renderSfTable(preloadedStrategyRes);
       if (typeof renderMpTable === 'function') renderMpTable(preloadedStrategyRes);
       if (typeof renderMappingTable === 'function') renderMappingTable(preloadedStrategyRes);
       if (typeof renderTreeView === 'function') renderTreeView(preloadedStrategyRes);
    }

    if (preloadedStrategyKpiRes) {
       window.AppCache.strategyKpi = preloadedStrategyKpiRes;
       window._STRAT_KPI_DATA_ = preloadedStrategyKpiRes;
       if (typeof applyStrategicKpiDashboardData_ === 'function') {
         applyStrategicKpiDashboardData_(preloadedStrategyKpiRes);
       }
    }
    if (Array.isArray(bundle.myProjects)) {
       window.AppCache.myProjectsByYear = window.AppCache.myProjectsByYear || {};
       window.AppCache.myProjectsByYear[defaultReconYear] = bundle.myProjects;
    }
    if (Array.isArray(bundle.disbProjects) && Array.isArray(bundle.disbHistory)) {
       window.AppCache.disbProjects = bundle.disbProjects;
       window.AppCache.disbHistory = bundle.disbHistory;
       window.globalDisbursementsData = bundle.disbHistory;
       if (typeof renderDisbursementDashboard === 'function') {
         renderDisbursementDashboard(bundle.disbProjects, bundle.disbHistory);
       }
    }

    // 🌟 3. ผสมสิทธิ์แบบควบตำแหน่ง
    let activeRoles = [];
    let rawRoles = window.userRole.split(',').map(r => r.trim());

    rawRoles.forEach(r => {
        if (r.includes('admin') || r.includes('แผน')) activeRoles.push('admin');
        else if (r.includes('approver1') || r.includes('a1')) activeRoles.push('a1');
        else if (r.includes('approver2') || r.includes('a2')) activeRoles.push('a2');
        else if (r.includes('approver3') || r.includes('a3')) activeRoles.push('a3');
        else if (r.includes('supply') || r.includes('พัสดุ')) activeRoles.push('supply');
        else if (r.includes('finance') || r.includes('การเงิน')) activeRoles.push('finance');
        else if (r.includes('account') || r.includes('บัญชี')) activeRoles.push('account');
        else if (r.includes('qa') || r.includes('ประกัน') || r.includes('qa_officer')) activeRoles.push('qa');
    });
    
    if (activeRoles.length === 0) activeRoles.push('user');
    else activeRoles.push('user');

    // 🌟 4. เพิ่ม menu-planning-docs เข้าไปในระบบตรวจจับด้วย จะได้โดนซ่อนอย่างถูกต้อง
    const menuIds = ['menu-myprojects', 'menu-disbursement', 'menu-allprojects', 'menu-admin', 'menu-budget-admin', 'menu-approve', 'menu-disb-approve', 'menu-supply-docs', 'menu-reconciliation', 'menu-strategy', 'menu-qa', 'menu-planning-docs', 'menu-financial-progress', 'menu-amendment-docs', 'menu-all-disbursements'];
    
    menuIds.forEach(mId => {
       let shouldShow = false;
       activeRoles.forEach(role => { if (perms[role] && perms[role][mId] === true) shouldShow = true; });
       
       if (mId === 'menu-myprojects'|| mId === 'menu-disbursement' || mId === 'menu-amendment-docs') {
           shouldShow = true;
       }
       
       const el = document.getElementById(mId);
       if (el) el.style.display = shouldShow ? 'flex' : 'none';
    });

    // 🌟 5. ฝังระบบซ่อนหัวข้อแบบเป๊ะ 100% ป้องกันการดีเลย์ (ไม่ต้องเรียกฟังก์ชันแยกแล้ว)
    const hasVisibleMenu = (ids) => ids.some(id => document.getElementById(id) && document.getElementById(id).style.display !== 'none');
    
    const catApproval = document.getElementById('cat-approval');
    if (catApproval) catApproval.style.display = hasVisibleMenu(['menu-approve', 'menu-disb-approve', 'menu-allprojects', 'menu-amendment-docs', 'menu-all-disbursements']) ? 'block' : 'none';

    const catFinance = document.getElementById('cat-finance');
    if (catFinance) catFinance.style.display = hasVisibleMenu(['menu-supply-docs', 'menu-reconciliation', 'menu-budget-admin']) ? 'block' : 'none';

    const catStrategy = document.getElementById('cat-strategy');
    if (catStrategy) catStrategy.style.display = hasVisibleMenu(['menu-strategy', 'menu-qa', 'menu-planning-docs']) ? 'block' : 'none';

    // 🌟 ล็อกเมนูรายงานให้แสดงเฉพาะผู้ดูแลระบบ (Admin / งานแผนงาน) เท่านั้น
    const menuReportsEl = document.getElementById('menu-reports');
    if (menuReportsEl) menuReportsEl.style.display = isAdmin ? 'flex' : 'none';

    const catAdmin = document.getElementById('cat-admin');
    if (catAdmin) catAdmin.style.display = hasVisibleMenu(['menu-reports', 'menu-admin']) ? 'block' : 'none';

    // ใส่ตัวเลข Badge แจ้งเตือน
    const setBadge = (id, count) => {
      const badge = document.getElementById(id);
      if (badge) {
        badge.innerText = count;
        badge.style.display = count > 0 ? 'inline-block' : 'none'; 
      }
    };
    setBadge('badge-approve', counts.approve);
    setBadge('badge-disb', counts.disbApprove);
    setBadge('badge-amendment', counts.amendment);
    setBadge('badge-supply', counts.supplyDocs);
    setBadge('badge-owner-disb', counts.ownerApprove);
    setBadge('badge-recon', (counts.recon || 0) + (counts.planningExpense || 0));
    setLoaderStep('กำลังเตรียมข้อมูลแดชบอร์ด...', 'เกือบเสร็จเรียบร้อยแล้วครับ');
    // ด่านที่ 3: ปลดล็อกหน้าจอ
    if (document.getElementById('loader-overlay')) document.getElementById('loader-overlay').style.display = 'none';
    if (typeof loader !== 'undefined' && loader) loader.classList.add('hidden');
    if (typeof showPage === 'function') showPage('page-dashboard');

  } catch (error) {
      console.error("🚨 หน้าจอโหลดล้มเหลวอย่างหนัก:", error);
      Swal.fire({
          icon: 'error',
          title: 'หน้าจอโหลดล้มเหลว',
          text: 'เกิดข้อผิดพลาด: ' + (error?.message || 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณารีเฟรชหน้าเว็บอีกครั้ง'),
          customClass: { container: 'kanit-font' }
      });
  }
};

// ==========================================
    // 🌟 ฟังก์ชันออกจากระบบ (Logout)
    // ==========================================
  function logout() {
  Swal.fire({
    title: 'ออกจากระบบ?',
    text: "คุณต้องการออกจากระบบใช่หรือไม่?",
    icon: 'question',
    showCancelButton: true,
    confirmButtonColor: '#e74c3c',
    cancelButtonColor: '#bdc3c7',
    confirmButtonText: 'ใช่, ออกจากระบบ',
    cancelButtonText: 'ยกเลิก',
    customClass: { container: 'Prompt-font' }
  }).then((result) => {
    if (result.isConfirmed) {
      // 1. ล้าง Token และข้อมูลผู้ใช้ทั้งหมด (เพิ่ม sopon_session_token ตัวสำคัญ)
      localStorage.removeItem('sopon_session_token');
      localStorage.removeItem('appToken');
      localStorage.removeItem('sopon_preferred_email');
      localStorage.removeItem('sopon_mobile_auth');
      localStorage.removeItem('nongPhaenDee_lineUid');
      sessionStorage.clear();

      // 2. ปักธงว่าเพิ่งกดออกจากระบบ (ป้องกัน Google One Tap เด้งล็อกอินซ้ำทันที)
      sessionStorage.setItem('sopon_just_logged_out', '1');

      // 3. ปิดการล็อกอินอัตโนมัติของ Google Sign-In
      if (window.google && window.google.accounts && window.google.accounts.id) {
        google.accounts.id.disableAutoSelect();
        if (typeof google.accounts.id.cancel === 'function') {
          google.accounts.id.cancel();
        }
      }

      // 4. รีโหลดกลับหน้าแรกแบบล้างพารามิเตอร์บน URL และไม่ให้กด Back กลับมาได้
      window.location.replace(window.location.origin + window.location.pathname);
    }
  });
}



// ==========================================
// 🌟 สคริปต์ควบคุมคู่มือการใช้งานแบบ Floating (น้องแผนดี)
// ==========================================
window._floatingHelpTopic = 'home';
window._floatingHelpExpanded = false;

function detectContextHelpTopic_() {
  const isShown = (id) => {
    const el = document.getElementById(id);
    if (!el) return false;
    const disp = el.style.display;
    return disp && disp !== 'none';
  };
  if (isShown('amendmentModal') || isShown('amendReviewModal') || isShown('page-amendment-docs')) {
    return 'amend';
  }
  if (isShown('reportModal')) {
    return 'report';
  }
  if (isShown('page-disbursement') || isShown('page-supply-docs') || isShown('page-reconciliation') || isShown('attachBillModal')) {
    return 'bills';
  }
  return 'home';
}

function styleFloatingHelpTabs_(activeTopic) {
  window._floatingHelpTopic = activeTopic || 'home';
  document.querySelectorAll('#floating-help-tabs .fh-tab-btn').forEach(btn => {
    const isAct = btn.dataset.topic === window._floatingHelpTopic;
    btn.style.background = isAct ? '#8e44ad' : '#ffffff';
    btn.style.color = isAct ? '#ffffff' : '#4a235a';
    btn.style.borderColor = isAct ? '#8e44ad' : '#d2b4de';
  });
  const extLink = document.getElementById('floating-help-ext-link');
  if (extLink) {
    extLink.href = (window._floatingHelpTopic && window._floatingHelpTopic !== 'home')
      ? `help.html?topic=${encodeURIComponent(window._floatingHelpTopic)}`
      : 'help.html';
  }
}

function switchFloatingHelpTopic(topic) {
  const target = topic || 'home';
  styleFloatingHelpTabs_(target);

  const iframe = document.getElementById('floating-help-iframe');
  if (!iframe) return;

  const ver = (typeof APP_VERSION !== 'undefined') ? APP_VERSION : '1';
  const baseUrl = `./help.html?topic=${encodeURIComponent(target)}&embed=1&v=${encodeURIComponent(ver)}`;

  if (!iframe.dataset.loaded) {
    iframe.src = baseUrl;
    iframe.dataset.loaded = '1';
    return;
  }

  try {
    if (iframe.contentWindow && typeof iframe.contentWindow.openView === 'function') {
      iframe.contentWindow.openView(target, false);
      return;
    }
  } catch (e) {}

  iframe.src = baseUrl;
}

function toggleFloatingHelp(forceTopic) {
  const box = document.getElementById('floating-help-box');
  const btn = document.getElementById('floating-help-btn');
  if (!box) return;

  const isOpening = (box.style.display === 'none' || box.style.display === '' || !!forceTopic);
  if (isOpening) {
    box.style.display = 'flex';
    if (btn) btn.style.transform = 'scale(0.92)';

    const iframe = document.getElementById('floating-help-iframe');
    const topicToOpen = forceTopic || (!iframe?.dataset.loaded ? detectContextHelpTopic_() : window._floatingHelpTopic);
    switchFloatingHelpTopic(topicToOpen);
  } else {
    box.style.display = 'none';
    if (btn) btn.style.transform = 'scale(1)';
  }
}

function toggleFloatingHelpExpand() {
  const box = document.getElementById('floating-help-box');
  const expBtn = document.getElementById('floating-help-expand-btn');
  if (!box) return;

  window._floatingHelpExpanded = !window._floatingHelpExpanded;
  if (window._floatingHelpExpanded) {
    box.style.width = '720px';
    box.style.height = '82vh';
    box.style.maxHeight = '86vh';
    box.style.bottom = '20px';
    if (expBtn) expBtn.innerHTML = '<i class="fas fa-compress-alt"></i>';
  } else {
    box.style.width = '430px';
    box.style.height = '580px';
    box.style.maxHeight = '80vh';
    box.style.bottom = '115px';
    if (expBtn) expBtn.innerHTML = '<i class="fas fa-expand-alt"></i>';
  }
}

// รับข้อความซิงก์หัวข้อเมื่อผู้ใช้กดการ์ดสารบัญภายใน iframe คู่มือ
window.addEventListener('message', function(ev) {
  if (ev && ev.data && ev.data.type === 'soponHelpTopicChanged' && ev.data.topic) {
    styleFloatingHelpTabs_(ev.data.topic);
  }
});

// เผื่อโค้ดเดิมยังเรียกชื่อฟังก์ชันเก่า
function togglePhaenDeeChat() {
  toggleFloatingHelp();
}

// ==========================================
// 🩺 แผงตรวจสุขภาพข้อมูลบัญชีและงบประมาณ (ฉีดอัตโนมัติในหน้า จัดการระบบ Admin)
// ==========================================
function openHelpTopicFloating(topic) {
  const t = topic || 'home';
  if (typeof toggleFloatingHelp === 'function' && document.getElementById('floating-help-box')) {
    toggleFloatingHelp(t);
  } else {
    window.open('help.html?topic=' + encodeURIComponent(t), '_blank');
  }
}

function ensureAdminHealthCheckPanel() {
  const pageAdmin = document.getElementById('page-admin');
  if (!pageAdmin || document.getElementById('admin-health-check-card')) return;

  const defYr = (typeof getDefaultYear === 'function') ? getDefaultYear() : '70';
  const baseYr = parseInt('25' + defYr, 10) || 2570;
  let yrOpts = '';
  for (let y = baseYr + 1; y >= baseYr - 2; y--) {
    const sy = String(y).substring(2);
    yrOpts += `<option value="${sy}" ${sy === defYr ? 'selected' : ''}>ปีงบประมาณ 25${sy}</option>`;
  }

  const card = document.createElement('div');
  card.id = 'admin-health-check-card';
  card.style.cssText = "background:#fff; border:1px solid #d5dbdb; border-top:4px solid #16a085; border-radius:10px; padding:18px 20px; margin:0 20px 20px 20px; box-shadow:0 3px 10px rgba(0,0,0,0.05); font-family:'Kanit', sans-serif;";
  card.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
      <div>
        <h3 style="margin:0; color:#0e6251; font-size:1.15rem; display:flex; align-items:center; gap:8px;">
          <i class="fas fa-stethoscope" style="color:#16a085;"></i> ตรวจสุขภาพข้อมูลบัญชีและงบประมาณ (Data Health Check)
        </h3>
        <div style="font-size:0.84rem; color:#566573; margin-top:3px;">
          สแกนหาโครงการที่งบไม่ตรงสัดส่วน, แถว Budget ที่ว่างแหล่งงบ, กองเงินติดลบ, ลายเซ็น/LINE และสถานะเคลียร์บิลในคลิกเดียว
        </div>
      </div>
      <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
        <select id="hc-year-select" style="padding:8px 12px; border:1px solid #a3e4d7; border-radius:8px; font-family:'Kanit'; font-size:0.88rem; color:#0e6251; background:#f4fcfb; font-weight:600;">
          ${yrOpts}
        </select>
        <button type="button" id="btn-run-health-check" onclick="runAdminSystemHealthCheck()" style="background:linear-gradient(135deg, #16a085, #148f77); color:#fff; border:none; padding:9px 16px; border-radius:8px; cursor:pointer; font-family:'Kanit'; font-size:0.9rem; font-weight:600; box-shadow:0 2px 6px rgba(22,160,133,0.25);">
          <i class="fas fa-search-plus"></i> ตรวจสุขภาพข้อมูลตอนนี้
        </button>
      </div>
    </div>
    <div id="admin-health-check-result" style="margin-top:14px;"></div>
  `;

  pageAdmin.insertBefore(card, pageAdmin.firstChild);
}

function escHealthHtml_(str) {
  return String(str === undefined || str === null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function runAdminSystemHealthCheck() {
  const resEl = document.getElementById('admin-health-check-result');
  const btn = document.getElementById('btn-run-health-check');
  const yr = document.getElementById('hc-year-select')?.value || (typeof getDefaultYear === 'function' ? getDefaultYear() : '70');

  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> กำลังสแกนข้อมูลทั้งระบบ...';
  }
  if (resEl) {
    resEl.innerHTML = `<div style="text-align:center; padding:26px; color:#148f77; background:#f4fcfb; border:1px dashed #a3e4d7; border-radius:8px;">
      <i class="fas fa-spinner fa-spin fa-2x"></i>
      <div style="margin-top:8px; font-size:0.9rem;">กำลังตรวจสอบ Projects_${escHealthHtml_(yr)}, Budget_${escHealthHtml_(yr)}, คำขอเบิกจ่าย และรายชื่อผู้ใช้...</div>
    </div>`;
  }

  google.script.run
    .withSuccessHandler(function(data) {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-search-plus"></i> ตรวจสุขภาพข้อมูลตอนนี้';
      }
      if (!resEl || !data) return;

      const fmt = (n) => Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      const crit = Number(data.totalCriticalIssues) || 0;

      let html = `
        <div style="padding:12px 16px; border-radius:8px; margin-bottom:14px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; background:${crit === 0 ? '#eafaf1' : '#fdedec'}; border:1.5px solid ${crit === 0 ? '#82e0aa' : '#f5b7b1'};">
          <div style="font-weight:700; font-size:0.98rem; color:${crit === 0 ? '#1e8449' : '#c0392b'};">
            <i class="fas ${crit === 0 ? 'fa-check-circle' : 'fa-exclamation-triangle'}"></i>
            ${crit === 0
              ? `ยอดเยี่ยม! ข้อมูลบัญชีและงบประมาณปี 25${escHealthHtml_(data.fiscalYear)} สมบูรณ์ ไม่พบจุดผิดปกติ`
              : `พบจุดผิดปกติทางบัญชี/งบประมาณ ${crit} รายการ (ปีงบประมาณ 25${escHealthHtml_(data.fiscalYear)})`}
          </div>
          <span style="font-size:0.78rem; color:#566573;">ตรวจเมื่อ: ${escHealthHtml_(data.checkedAt || '-')}</span>
        </div>

        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(150px, 1fr)); gap:10px; margin-bottom:14px;">
          <div style="background:#f8f9fa; border:1px solid #e5e8e8; border-left:4px solid ${data.budgetMismatches.length ? '#e74c3c' : '#27ae60'}; border-radius:8px; padding:10px 12px;">
            <div style="font-size:0.76rem; color:#566573;">งบโครงการไม่ตรงสัดส่วน</div>
            <div style="font-size:1.35rem; font-weight:700; color:${data.budgetMismatches.length ? '#c0392b' : '#27ae60'};">${data.budgetMismatches.length}</div>
          </div>
          <div style="background:#f8f9fa; border:1px solid #e5e8e8; border-left:4px solid ${data.blankBudgetSources.length ? '#e74c3c' : '#27ae60'}; border-radius:8px; padding:10px 12px;">
            <div style="font-size:0.76rem; color:#566573;">แถว Budget ว่างแหล่งงบ</div>
            <div style="font-size:1.35rem; font-weight:700; color:${data.blankBudgetSources.length ? '#c0392b' : '#27ae60'};">${data.blankBudgetSources.length}</div>
          </div>
          <div style="background:#f8f9fa; border:1px solid #e5e8e8; border-left:4px solid ${data.negativeBalances.length ? '#e74c3c' : '#27ae60'}; border-radius:8px; padding:10px 12px;">
            <div style="font-size:0.76rem; color:#566573;">กองเงินคงเหลือติดลบ</div>
            <div style="font-size:1.35rem; font-weight:700; color:${data.negativeBalances.length ? '#c0392b' : '#27ae60'};">${data.negativeBalances.length}</div>
          </div>
          <div style="background:#f8f9fa; border:1px solid #e5e8e8; border-left:4px solid #e67e22; border-radius:8px; padding:10px 12px;">
            <div style="font-size:0.76rem; color:#566573;">ผง.2 รอกระทบยอด / รอบิล</div>
            <div style="font-size:1.15rem; font-weight:700; color:#d35400;">${data.disbSummary.waitingRecon} / ${data.disbSummary.waitingBill}</div>
          </div>
          <div style="background:#f8f9fa; border:1px solid #e5e8e8; border-left:4px solid #8e44ad; border-radius:8px; padding:10px 12px;">
            <div style="font-size:0.76rem; color:#566573;">ผู้ใช้ขาดลายเซ็น / LINE</div>
            <div style="font-size:1.15rem; font-weight:700; color:#6c3483;">${data.usersMissingSig.length} / ${data.usersMissingLine.length} <span style="font-size:0.74rem; color:#7f8c8d; font-weight:400;">(จาก ${data.totalUsers})</span></div>
          </div>
        </div>
      `;

      // ตาราง 1: โครงการที่ BudgetReceived ไม่ตรง FundingSourceAllocated
      if (data.budgetMismatches.length > 0) {
        html += `
          <div style="margin-bottom:12px; border:1px solid #f5b7b1; border-radius:8px; overflow:hidden;">
            <div style="background:#fdedec; color:#922b21; padding:8px 12px; font-weight:700; font-size:0.88rem;">
              <i class="fas fa-balance-scale"></i> 1. โครงการใน ${escHealthHtml_(data.projSheetName)} ที่ BudgetReceived ไม่ตรงกับผลรวม FundingSourceAllocated
            </div>
            <div style="overflow-x:auto;">
              <table style="width:100%; border-collapse:collapse; font-size:0.82rem;">
                <thead><tr style="background:#fafbfc; border-bottom:1px solid #e5e8e8;">
                  <th style="padding:6px 8px;">แถว</th><th style="padding:6px 8px; text-align:left;">รหัส / โครงการ</th>
                  <th style="padding:6px 8px; text-align:right;">BudgetReceived</th><th style="padding:6px 8px; text-align:right;">ผลรวมสัดส่วน</th>
                  <th style="padding:6px 8px; text-align:left;">FundingSourceAllocated ปัจจุบัน</th>
                </tr></thead>
                <tbody>
                  ${data.budgetMismatches.map(m => `
                    <tr style="border-bottom:1px solid #f2f3f4;">
                      <td style="padding:6px 8px; text-align:center; font-weight:700; color:#c0392b;">${m.row}</td>
                      <td style="padding:6px 8px;"><b>${escHealthHtml_(m.projectId)}</b> ${escHealthHtml_(m.projectName)}</td>
                      <td style="padding:6px 8px; text-align:right; font-weight:700;">${fmt(m.budgetReceived)}</td>
                      <td style="padding:6px 8px; text-align:right; color:#c0392b; font-weight:700;">${fmt(m.allocatedSum)}</td>
                      <td style="padding:6px 8px; color:#566573;">${escHealthHtml_(m.fundingSourceAllocated)}</td>
                    </tr>`).join('')}
                </tbody>
              </table>
            </div>
          </div>`;
      }

      // ตาราง 2: แถวใน Budget_XX ที่ว่าง FundingSource
      if (data.blankBudgetSources.length > 0) {
        html += `
          <div style="margin-bottom:12px; border:1px solid #f5b7b1; border-radius:8px; overflow:hidden;">
            <div style="background:#fdedec; color:#922b21; padding:8px 12px; font-weight:700; font-size:0.88rem;">
              <i class="fas fa-tag"></i> 2. รายการใน ${escHealthHtml_(data.budgetSheetName)} ที่คอลัมน์ FundingSource เป็นค่าว่าง
            </div>
            <div style="overflow-x:auto;">
              <table style="width:100%; border-collapse:collapse; font-size:0.82rem;">
                <thead><tr style="background:#fafbfc; border-bottom:1px solid #e5e8e8;">
                  <th style="padding:6px 8px;">แถว</th><th style="padding:6px 8px; text-align:left;">ProjectID</th>
                  <th style="padding:6px 8px; text-align:left;">ประเภท / รายละเอียด</th><th style="padding:6px 8px; text-align:right;">ยอดเงิน</th>
                </tr></thead>
                <tbody>
                  ${data.blankBudgetSources.map(b => `
                    <tr style="border-bottom:1px solid #f2f3f4;">
                      <td style="padding:6px 8px; text-align:center; font-weight:700; color:#c0392b;">${b.row}</td>
                      <td style="padding:6px 8px; font-weight:600;">${escHealthHtml_(b.projectId)}</td>
                      <td style="padding:6px 8px;"><b>${escHealthHtml_(b.txType)}</b> — ${escHealthHtml_(b.description)}</td>
                      <td style="padding:6px 8px; text-align:right; font-weight:700; color:${b.amount < 0 ? '#c0392b' : '#27ae60'};">${fmt(b.amount)}</td>
                    </tr>`).join('')}
                </tbody>
              </table>
            </div>
          </div>`;
      }

      // ตาราง 3: กองเงินที่คงเหลือสุทธิติดลบ
      if (data.negativeBalances.length > 0) {
        html += `
          <div style="margin-bottom:12px; border:1px solid #f5b7b1; border-radius:8px; overflow:hidden;">
            <div style="background:#fdedec; color:#922b21; padding:8px 12px; font-weight:700; font-size:0.88rem;">
              <i class="fas fa-minus-circle"></i> 3. กองงบประมาณที่ยอดคงเหลือสุทธิติดลบใน ${escHealthHtml_(data.budgetSheetName)}
            </div>
            <div style="overflow-x:auto;">
              <table style="width:100%; border-collapse:collapse; font-size:0.82rem;">
                <thead><tr style="background:#fafbfc; border-bottom:1px solid #e5e8e8;">
                  <th style="padding:6px 8px; text-align:left;">รหัส / โครงการ</th><th style="padding:6px 8px; text-align:left;">แหล่งงบประมาณ</th>
                  <th style="padding:6px 8px; text-align:right;">คงเหลือสุทธิ (บาท)</th>
                </tr></thead>
                <tbody>
                  ${data.negativeBalances.map(n => `
                    <tr style="border-bottom:1px solid #f2f3f4;">
                      <td style="padding:6px 8px;"><b>${escHealthHtml_(n.projectId)}</b> ${escHealthHtml_(n.projectName)}</td>
                      <td style="padding:6px 8px;">${escHealthHtml_(n.fundingSource)}</td>
                      <td style="padding:6px 8px; text-align:right; font-weight:700; color:#c0392b;">${fmt(n.finalBalance)}</td>
                    </tr>`).join('')}
                </tbody>
              </table>
            </div>
          </div>`;
      }

      // ตาราง 4: รายการพัสดุที่ผ่านงานแผนแล้วแต่ไม่มีแหล่งงบ
      if (data.itemsMissingSource.length > 0) {
        html += `
          <div style="margin-bottom:12px; border:1px solid #f8c471; border-radius:8px; overflow:hidden;">
            <div style="background:#fef5e7; color:#9c640c; padding:8px 12px; font-weight:700; font-size:0.88rem;">
              <i class="fas fa-box-open"></i> 4. รายการใน Disbursement_Items ที่ผ่านงานแผนแล้วแต่ยังไม่มี FundingSource (${data.itemsMissingSource.length} รายการ)
            </div>
            <div style="padding:8px 12px; font-size:0.82rem; color:#2c3e50;">
              ${data.itemsMissingSource.map(it => `<div>• แถว ${it.row} [<b>${escHealthHtml_(it.reqId)}</b>] ${escHealthHtml_(it.itemName)} (${fmt(it.amount)} บ.)</div>`).join('')}
            </div>
          </div>`;
      }

      // กล่อง 5: รายชื่อบุคลากรที่ยังขาดลายเซ็น / LINE (กางดูได้)
      if (data.usersMissingSig.length > 0 || data.usersMissingLine.length > 0) {
        html += `
          <details style="background:#fafbfc; border:1px solid #d5dbdb; border-radius:8px; padding:9px 12px; font-size:0.84rem;">
            <summary style="cursor:pointer; font-weight:600; color:#4a235a;">
              <i class="fas fa-users"></i> ดูรายชื่อบุคลากรที่ยังไม่ได้ตั้งค่าลายเซ็น (${data.usersMissingSig.length} คน) หรือยังไม่ผูก LINE (${data.usersMissingLine.length} คน)
            </summary>
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(240px, 1fr)); gap:12px; margin-top:10px;">
              <div style="background:#fff; border:1px solid #e5e8e8; border-radius:6px; padding:10px;">
                <div style="font-weight:700; color:#c0392b; margin-bottom:5px;">ยังไม่มีลายเซ็นดิจิทัล (${data.usersMissingSig.length} คน):</div>
                <div style="font-size:0.8rem; color:#34495e; line-height:1.55;">${data.usersMissingSig.length ? data.usersMissingSig.map(n => `• ${escHealthHtml_(n)}`).join('<br>') : '<span style="color:#27ae60;">ครบทุกคนแล้ว</span>'}</div>
              </div>
              <div style="background:#fff; border:1px solid #e5e8e8; border-radius:6px; padding:10px;">
                <div style="font-weight:700; color:#2980b9; margin-bottom:5px;">ยังไม่ผูก LINE น้องแผนดี (${data.usersMissingLine.length} คน):</div>
                <div style="font-size:0.8rem; color:#34495e; line-height:1.55;">${data.usersMissingLine.length ? data.usersMissingLine.map(n => `• ${escHealthHtml_(n)}`).join('<br>') : '<span style="color:#27ae60;">ครบทุกคนแล้ว</span>'}</div>
              </div>
            </div>
          </details>`;
      }

      resEl.innerHTML = html;
    })
    .withFailureHandler(function(err) {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-search-plus"></i> ตรวจสุขภาพข้อมูลตอนนี้';
      }
      if (resEl) {
        resEl.innerHTML = `<div style="padding:12px; background:#fdedec; color:#c0392b; border-radius:8px; font-size:0.88rem;">เกิดข้อผิดพลาด: ${escHealthHtml_(err.message)}</div>`;
      }
    })
    .runSystemHealthCheck(yr);
}


// ==========================================
// 🌟 ฟังก์ชันแปลงไฟล์หลายไฟล์ให้อยู่ในรูปแบบที่ส่งไป Google Drive ได้
// ==========================================
// 🌟 ตัวช่วยตรวจสอบและแปลงรูป iPhone (HEIC/HEIF) เป็น JPEG อัตโนมัติ (รองรับ MacBook + Chrome/Edge/Firefox)
window.isHeicFile_ = function(file) {
    if (!file) return false;
    const name = String(file.name || '').toLowerCase();
    const type = String(file.type || '').toLowerCase();
    return type.includes('heic') || type.includes('heif') || /\.(heic|heif)$/i.test(name);
};

window.isImageLikeFile_ = function(file) {
    if (!file) return false;
    const type = String(file.type || '').toLowerCase();
    const name = String(file.name || '').toLowerCase();
    return type.startsWith('image/') || /\.(jpe?g|png|gif|webp|bmp|heic|heif)$/i.test(name);
};

window.normalizeUploadFile_ = async function(file) {
    if (!file) return file;
    if (!window.isHeicFile_(file)) return file;

    const jpgName = String(file.name || 'photo.heic').replace(/\.(heic|heif)$/i, '') + '.jpg';

    // 1. แปลงผ่าน heic2any (ทำงานได้ทุกเบราว์เซอร์รวมถึง Chrome/Edge บน MacBook และ Windows)
    if (typeof window.heic2any === 'function') {
        try {
            const converted = await window.heic2any({
                blob: file,
                toType: 'image/jpeg',
                quality: 0.82
            });
            const jpgBlob = Array.isArray(converted) ? converted[0] : converted;
            return new File([jpgBlob], jpgName, { type: 'image/jpeg', lastModified: Date.now() });
        } catch (heicErr) {
            console.warn('heic2any conversion failed, trying native fallback:', heicErr);
        }
    }

    // 2. Fallback: ลองให้เบราว์เซอร์ที่รองรับ HEIC (เช่น Safari บน macOS/iOS) แปลงผ่าน Canvas
    try {
        const dataUrl = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onerror = () => reject(new Error('อ่านไฟล์ไม่สำเร็จ'));
            reader.onload = (e) => {
                const img = new Image();
                img.onerror = () => reject(new Error('เบราว์เซอร์ไม่รองรับการถอดรหัส HEIC'));
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    canvas.width = img.width;
                    canvas.height = img.height;
                    canvas.getContext('2d').drawImage(img, 0, 0);
                    resolve(canvas.toDataURL('image/jpeg', 0.82));
                };
                img.src = e.target.result;
            };
            reader.readAsDataURL(file);
        });
        const res = await fetch(dataUrl);
        const blob = await res.blob();
        return new File([blob], jpgName, { type: 'image/jpeg', lastModified: Date.now() });
    } catch (fallbackErr) {
        throw new Error(`ไม่สามารถแปลงรูป iPhone (${file.name}) ได้อัตโนมัติ กรุณาคลิกขวาที่ไฟล์บน MacBook -> การทำงานด่วน -> แปลงภาพเป็น JPEG แล้วลองแนบใหม่ครับ`);
    }
};

async function getMultipleFilesBase64(files) {
    const fileArr = Array.from(files || []);
    const results = [];
    for (let i = 0; i < fileArr.length; i++) {
        const normalized = await window.normalizeUploadFile_(fileArr[i]);
        const b64Obj = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = e => {
                resolve({
                    name: normalized.name,
                    mimeType: normalized.type || (window.isImageLikeFile_(normalized) ? 'image/jpeg' : 'application/pdf'),
                    base64: e.target.result.split(',')[1]
                });
            };
            reader.onerror = err => reject(err);
            reader.readAsDataURL(normalized);
        });
        results.push(b64Obj);
    }
    return results;
}
