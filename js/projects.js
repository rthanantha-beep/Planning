// ==========================================================================
// 📦 Module: js/projects.js
// 📝 ระบบโครงการ (โครงการของฉัน, โครงการทั้งหมด, พิจารณา ผง.1, Bulk Import/Export, รายงานผล & รายงาน 6 เดือน)
// ==========================================================================


  // ==========================================
  // 3. ระบบสร้างโครงการและการตั้งค่า Admin
  // ==========================================
  function openCreateModal() { document.getElementById('createProjectModal').style.display = 'flex'; }

  function closeCreateModal() { document.getElementById('createProjectModal').style.display = 'none'; document.getElementById('createProjectForm').reset(); }

  
  function submitNewProject(event) {
    event.preventDefault();
    const form = document.getElementById('createProjectForm');
    const btnSubmit = document.getElementById('btn-submit-project');
    btnSubmit.disabled = true; btnSubmit.innerHTML = '<i class="fas fa-spinner fa-spin"></i> กำลังสร้าง...';

    const formData = { 
      projectName: form.projectName.value, 
      departmentCode: form.departmentCode.value, 
      sectionCode: form.sectionCode.value,
      isCentral: form.isCentral ? form.isCentral.checked : false
    };

    google.script.run
      .withSuccessHandler(function(res) {
        closeCreateModal(); 
        loadMyProjects();
        btnSubmit.disabled = false; btnSubmit.innerHTML = '<i class="fas fa-save"></i> <span>สร้างโครงการ</span>';
        

        Swal.fire({
          title: 'สร้างโครงการสำเร็จ!',
          html: `
            <div style="font-size: 1.05rem; color: #2c3e50; margin-bottom: 15px;">${res.message}</div>
            <a href="${res.docUrl}" target="_blank" style="background: #27ae60; color: white; padding: 12px 20px; border-radius: 8px; text-decoration: none; display: inline-block; font-weight: bold; box-shadow: 0 4px 6px rgba(0,0,0,0.1); transition: 0.3s; width: 80%;">
              <i class="fas fa-file-word"></i> เปิดเอกสาร (ผง.1) เพื่อแก้ไขทันที
            </a>
          `,
          icon: 'success',
          showConfirmButton: true,
          confirmButtonText: 'ปิดหน้าต่าง',
          confirmButtonColor: '#bdc3c7',
          customClass: { container: 'kanit-font' }
        });

      })
      .withFailureHandler(function(err) {
        showAppSwal("ผิดพลาด: " + err.message);
        btnSubmit.disabled = false; btnSubmit.innerHTML = '<i class="fas fa-save"></i> <span>สร้างโครงการ</span>';
      })
      .createProjectV2(formData);
  }


// ==========================================
// 4. ระบบจัดการโครงการ (โครงการของฉัน) - ตารางแบบ 2 ชั้น (พร้อมป้ายกำกับสถานะ)
// ==========================================
function loadMyProjects() {
    let container = document.getElementById('my-projects-container');
    if (!container) {
        const tbody = document.getElementById('my-projects-tbody');
        if (tbody) {
            const table = tbody.closest('table');
            const newDiv = document.createElement('div');
            newDiv.id = 'my-projects-container';
            table.parentNode.insertBefore(newDiv, table);
            table.remove();
            container = newDiv;
        } else {
            return;
        }
    }

    const selectElem = document.getElementById('myprojects-year-filter');
    const selectedYear = selectElem ? selectElem.value : "";
    
    const renderMyProjectsTable = function(projects) {
        if(projects.length === 0) {
          container.innerHTML = `<div style="text-align: center; padding: 30px; background: #fff; border-radius: 8px; color:#e74c3c; box-shadow: 0 1px 3px rgba(0,0,0,0.1); border: 1px dashed #e74c3c;">ไม่พบโครงการของคุณในปีงบประมาณนี้</div>`;
          return;
        }
        
        let html = `
        <div style="background: white; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.08); overflow-x: auto;">
          <table style="width: 100%; border-collapse: collapse; font-family: 'Kanit', sans-serif;">
            <thead>
              <tr style="background: #2c3e50; color: white;">
                <th style="padding: 15px; text-align: left; width: 50%;">ชื่อโครงการ</th>
                <th style="padding: 15px; text-align: right; width: 20%;">งบที่ได้รับ (บาท)</th>
                <th style="padding: 15px; text-align: right; width: 30%;">แหล่งงบประมาณ</th>
              </tr>
            </thead>
            <tbody>
        `;

        projects.forEach(p => {
          let isApproved = p.status.includes('อนุมัติ') && !p.status.includes('รอ') && !p.status.includes('ไม่') && !p.status.includes('ยกเลิก') && !p.status.includes('แก้ไข') && !p.status.includes('ส่งกลับ'); 
          let finalExecStatus = String(p.execStatus || "").trim();
          let finalReportStatus = String(p.reportStatus || "").trim();

          if (!isApproved) {
              finalExecStatus = "-";
          } else {
              if (finalExecStatus === "" || finalExecStatus === "-") {
                  finalExecStatus = p.hasDisbursement ? "กำลังดำเนินการ" : "รอดำเนินการ"; 
              }
          }

          if (!isApproved) {
              finalReportStatus = "-";
          } else {
              if (finalReportStatus === "" || finalReportStatus === "-") finalReportStatus = "ยังไม่รายงาน"; 
          }

          // 🌟 ป้ายสถานะ (ตัดคำว่าสถานะออก + นำกรอบครอบออกให้ดูคลีนขึ้น)
          let statusColor = '#e9ecef'; let textColor = '#333';
          if(p.status === 'แบบร่าง') { statusColor = '#95a5a6'; textColor = '#fff'; }
          else if(p.status.includes('อนุมัติ') && !p.status.includes('รอ') && !p.status.includes('ไม่') && !p.status.includes('แก้ไข') && !p.status.includes('ส่งกลับ')) { statusColor = '#27ae60'; textColor = '#fff'; } 
          else if(p.status.includes('รอ')) { statusColor = '#3498db'; textColor = '#fff'; }
          else if(p.status.includes('แก้ไข') || p.status.includes('ส่งกลับ')) { statusColor = '#f39c12'; textColor = '#fff'; }
          else if(p.status.includes('ไม่อนุมัติ') || p.status.includes('ยกเลิก')) { statusColor = '#e74c3c'; textColor = '#fff'; }
          let projBadge = `<div style="display:inline-flex; align-items:center; gap:5px;"><span style="font-size:0.75rem; color:#95a5a6; font-weight:bold;">ผง.1:</span> <span style="background: ${statusColor}; color: ${textColor}; padding: 2px 8px; border-radius: 4px; font-size: 0.75rem; font-weight:bold;">${p.status}</span></div>`;

          let execColor = '#95a5a6'; let execText = '#fff'; 
          if(finalExecStatus.includes('รอดำเนินการ')) { execColor = '#3498db'; execText = '#fff'; }
          else if(finalExecStatus.includes('กำลังดำเนินการ')) { execColor = '#9b59b6'; execText = '#fff'; }
          else if(finalExecStatus.includes('เสร็จสิ้น')) { execColor = '#2ecc71'; execText = '#fff'; }
          else if(finalExecStatus.includes('ไม่ได้') || finalExecStatus.includes('ยกเลิก')) { execColor = '#e74c3c'; execText = '#fff'; }
          let execBadge = (finalExecStatus !== '-') ? `<div style="display:inline-flex; align-items:center; gap:5px;"><span style="font-size:0.75rem; color:#95a5a6; font-weight:bold;">ดำเนินงาน:</span> <span style="background: ${execColor}; color: ${execText}; padding: 2px 8px; border-radius: 4px; font-size: 0.75rem; font-weight:bold;">${finalExecStatus}</span></div>` : ``;

          let repColor = '#95a5a6'; let repText = '#fff'; 
          if(finalReportStatus.includes('แบบร่าง')) { repColor = '#f1c40f'; repText = '#fff'; }
          else if(finalReportStatus.includes('อนุมัติ') || finalReportStatus.includes('สมบูรณ์') || finalReportStatus.includes('ผ่าน')) { repColor = '#27ae60'; repText = '#fff'; }
          else if(finalReportStatus.includes('รอ')) { repColor = '#f39c12'; repText = '#fff'; }
          else if(finalReportStatus.includes('แก้ไข') || finalReportStatus.includes('ส่งกลับ')) { repColor = '#e74c3c'; repText = '#fff'; }
          let repBadge = (finalReportStatus !== '-') ? `<div style="display:inline-flex; align-items:center; gap:5px;"><span style="font-size:0.75rem; color:#95a5a6; font-weight:bold;">รายงาน:</span> <span style="background: ${repColor}; color: ${repText}; padding: 2px 8px; border-radius: 4px; font-size: 0.75rem; font-weight:bold;"><i class="fas fa-file-signature"></i> ${finalReportStatus}</span></div>` : ``;

          // 🌟 ลิงก์เอกสาร (คลีนขึ้น)
          let docLinks = '';
          const docStyle = "padding: 2px 8px; border-radius: 4px; font-size: 0.8rem; text-decoration: none; font-weight: 500; display: inline-flex; align-items: center; gap: 4px; border: 1px solid #d9e2ec; transition: 0.2s;";
          if (p.projectPdfUrl && p.projectPdfUrl !== '-') docLinks += `<a href="${p.projectPdfUrl}" target="_blank" style="${docStyle} background: #fff; color: #e74c3c;"><i class="fas fa-file-pdf"></i> โครงการ</a>`;
          else if (p.url && p.url !== '-') docLinks += `<a href="${p.url}" target="_blank" style="${docStyle} background: #fff; color: #2980b9;"><i class="fas fa-file-word"></i> โครงการ</a>`;
          
          if (p.reportPdfUrl && p.reportPdfUrl !== '-') docLinks += `<a href="${p.reportPdfUrl}" target="_blank" style="${docStyle} background: #fff; color: #d35400;"><i class="fas fa-file-pdf"></i> รายงาน</a>`;
          else if (p.reportUrl && p.reportUrl !== '-') docLinks += `<a href="${p.reportUrl}" target="_blank" style="${docStyle} background: #fff; color: #f39c12;"><i class="fas fa-file-word"></i> รายงาน</a>`;
          if(docLinks === '') docLinks = '<span style="color:#bdc3c7; font-size: 0.8rem;">-</span>';

          // 🌟 แหล่งงบประมาณ (ข้อความสีเขียว / ไม่ใช้งบเป็นสีเทา)
          let sourceDisplay = '';
          if (p.budgetSource && p.budgetSource !== '-') {
             let sources = p.budgetSource.split(',');
             sourceDisplay = sources.map(s => `<span style="color:#27ae60; font-weight:500; font-size:0.95rem;">${s.trim()}</span>`).join('<span style="color:#bdc3c7;">, </span>');
          } else {
             sourceDisplay = '<span style="color:#bdc3c7; font-size:0.9rem;">ไม่ใช้งบประมาณ</span>';
          }

          // 🌟 ปุ่ม Action (แบ่งปุ่มหลัก Solid / ปุ่มรอง Outline)
          let safeProjectName = encodeURIComponent(String(p.name || "")).replace(/'/g, "%27");
          let safeId = encodeURIComponent(String(p.id || "")).replace(/'/g, "%27");
          let safeEncodedComment = encodeURIComponent(String(p.comment || "")).replace(/'/g, "%27");
          
          // สไตล์สำหรับปุ่มทึบ (Primary) และปุ่มโปร่ง (Secondary)
          let btnSolidStyle = "padding: 6px 14px; border-radius: 4px; font-size: 0.85rem; border: none; cursor: pointer; font-family: 'Kanit'; font-weight: 500; display: inline-flex; align-items: center; gap: 6px; box-shadow: 0 1px 2px rgba(0,0,0,0.1);";
          let btnOutlineStyle = "padding: 5px 13px; border-radius: 4px; font-size: 0.85rem; background: transparent; cursor: pointer; font-family: 'Kanit'; font-weight: 500; display: inline-flex; align-items: center; gap: 6px;";

          let commentBtn = p.comment ? `<button onclick="showProjectComment('${safeId}', '${safeEncodedComment}')" title="ประวัติการพิจารณา" style="${btnOutlineStyle} border: 1px solid #f39c12; color: #f39c12;" onmouseover="this.style.background='#f39c1215'" onmouseout="this.style.background='transparent'"><i class="fas fa-history"></i> ประวัติ</button>` : '';
          let submitBtn = '', deleteBtn = '', amendBtn = '', reportBtn = '';

          if (p.status === 'แบบร่าง' || p.status.includes('แก้ไข') || p.status.includes('ส่งกลับ')) {
             submitBtn = `<button onclick="submitForScreening('${p.id}', '${safeProjectName}')" style="${btnSolidStyle} background: #3498db; color: white;"><i class="fas fa-paper-plane"></i> ขออนุมัติ</button>`;
          }
          if (p.status === 'แบบร่าง' || p.status.includes('ไม่อนุมัติ') || p.status.includes('ยกเลิก')) {
             deleteBtn = `<button onclick="deleteProject('${p.id}', '${safeProjectName}')" style="${btnOutlineStyle} border: 1px solid #e74c3c; color: #e74c3c;" onmouseover="this.style.background='#e74c3c15'" onmouseout="this.style.background='transparent'"><i class="fas fa-trash-alt"></i> ลบ</button>`;
          }

          if(isApproved) {
             let safeReqPayload = encodeURIComponent(String(p.reqPayload || "")).replace(/'/g, "%27");
             let isReturned = p.reqStatus && p.reqStatus.includes('ส่งกลับแก้ไข');
             let btnColor = isReturned ? '#e74c3c' : '#8e44ad';
             let btnText = isReturned ? '<i class="fas fa-exclamation-circle"></i> แก้ไขคำร้อง' : '<i class="fas fa-exchange-alt"></i> เปลี่ยนแปลงรายละเอียดโครงการ';
             // ปุ่มรอง (ผง.3)
             amendBtn = `<button onclick="openAmendmentModal('${p.id}', '${safeProjectName}', '${p.url}', '${safeReqPayload}')" style="${btnOutlineStyle} border: 1px solid ${btnColor}; color: ${btnColor};" onmouseover="this.style.background='${btnColor}15'" onmouseout="this.style.background='transparent'">${btnText}</button>`;
             
             // ปุ่มหลัก (รายงาน) — แยกตามสถานะจริงของรายงานผล
             const isRepApproved = finalReportStatus.includes('รายงานสมบูรณ์') || finalReportStatus.includes('อนุมัติรายงาน');
             const isRepReturned = finalReportStatus.includes('ส่งกลับ') || finalReportStatus.includes('แก้ไข');
             const isRepPending = !isRepApproved && !isRepReturned && finalReportStatus.includes('รอ');
             const isRepDraft = finalReportStatus.includes('แบบร่าง');

             if (isRepApproved) {
                 const finalRepLink = (p.reportPdfUrl && p.reportPdfUrl !== '-') ? p.reportPdfUrl : ((p.reportUrl && p.reportUrl !== '-') ? p.reportUrl : '');
                 reportBtn = finalRepLink
                   ? `<a href="${finalRepLink}" target="_blank" style="${btnSolidStyle} background: #27ae60; color: white; text-decoration: none;"><i class="fas fa-check-circle"></i> รายงานสมบูรณ์</a>`
                   : `<button disabled style="${btnSolidStyle} background: #27ae60; color: white; cursor: default;"><i class="fas fa-check-circle"></i> รายงานสมบูรณ์</button>`;
             } else if (isRepPending) {
                 reportBtn = `<button disabled title="${finalReportStatus}" style="${btnSolidStyle} background: #f39c12; color: white; opacity: 0.9; cursor: not-allowed;"><i class="fas fa-hourglass-half"></i> ${finalReportStatus}</button>`;
             } else if (p.hasPendingRecon) {
                 reportBtn = `<button disabled title="ต้องเคลียร์บิลเบิกจ่ายก่อน" style="${btnSolidStyle} background: #bdc3c7; color: white; cursor: not-allowed;"><i class="fas fa-lock"></i> รอกระทบยอด</button>`;
             } else if (isRepReturned) {
                 reportBtn = `<button onclick="openReportModal('${p.id}', '${safeProjectName}', '${p.url}')" style="${btnSolidStyle} background: #e74c3c; color: white;"><i class="fas fa-exclamation-triangle"></i> แก้ไขรายงาน</button>`;
             } else if (isRepDraft) {
                 reportBtn = `<button onclick="openReportModal('${p.id}', '${safeProjectName}', '${p.url}')" style="${btnSolidStyle} background: #f39c12; color: white;"><i class="fas fa-edit"></i> แก้ไข / ส่งรายงาน</button>`;
             } else {
                 reportBtn = `<button onclick="openReportModal('${p.id}', '${safeProjectName}', '${p.url}')" style="${btnSolidStyle} background: #2980b9; color: white;"><i class="fas fa-file-signature"></i> สร้างรายงาน</button>`;
             }
          }

          let budgetDisplay = (p.budget && !isNaN(p.budget) && Number(p.budget) > 0) ? Number(p.budget).toLocaleString() : '<span style="color:#bdc3c7;">-</span>';

          // 🌟 ชั้น 1: สีขาวล้วน (ลบชื่อเจ้าของออก เหลือแค่ ID สีเทาจาง)
          // 🌟 ชั้น 2: พื้นหลังสีเทาอ่อน แยกกลุ่มสายตาชัดเจน
          html += `
            <tr style="border-top: 1px solid #d9e2ec; background: #fff;">
                <td style="padding: 16px 15px 12px 15px;">
                    <div style="font-weight: bold; color: #2c3e50; font-size: 1.05rem; line-height: 1.3;">${p.name}</div>
                    <div style="color: #95a5a6; font-size: 0.85rem; margin-top: 6px;">[${p.id}]</div>
                </td>
                <td style="padding: 16px 15px 12px 15px; text-align: right; font-weight: bold; color: #27ae60; font-size: 1.15rem;">
                    ${budgetDisplay}
                </td>
                <td style="padding: 16px 15px 12px 15px; text-align: right;">
                    ${sourceDisplay}
                </td>
            </tr>
            <tr style="background: #f8f9fa;">
                <td colspan="3" style="padding: 10px 15px 15px 15px; border-top: 1px dashed #ecf0f1;">
                    <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 15px;">
                        
                        <!-- ฝั่งซ้าย: สถานะและเอกสาร -->
                        <div style="display: flex; gap: 12px; flex-wrap: wrap; align-items: center;">
                            ${projBadge} ${execBadge} ${repBadge}
                            <div style="width: 1px; height: 18px; background: #d9e2ec; display: block; margin: 0 4px;"></div>
                            <div style="display: flex; gap: 6px; align-items: center;">
                                <span style="font-size: 0.75rem; color: #95a5a6; font-weight: bold; margin-right: 2px;">เอกสาร:</span>
                                ${docLinks}
                            </div>
                        </div>

                        <!-- ฝั่งขวา: กลุ่มปุ่ม -->
                        <div style="display: flex; gap: 8px; flex-wrap: wrap; align-items: center;">
                            ${submitBtn} ${commentBtn} ${amendBtn} ${reportBtn} ${deleteBtn}
                        </div>
                    </div>
                </td>
            </tr>
          `;
        });

        html += `</tbody></table></div>`;
        container.innerHTML = html;
      };

    // 🌟 ถ้ามีแคชของปีนี้อยู่แล้ว ให้แสดงตารางทันทีไม่ต้องรอหมุน
    const cachedList = window.AppCache && window.AppCache.myProjectsByYear && window.AppCache.myProjectsByYear[selectedYear];
    if (Array.isArray(cachedList)) {
      renderMyProjectsTable(cachedList);
    } else {
      container.innerHTML = '<div style="text-align: center; padding: 50px;"><i class="fas fa-spinner fa-spin fa-3x" style="color:#2980b9;"></i><br><span style="margin-top:15px; display:block; color:#7f8c8d; font-family:\'Kanit\';">กำลังโหลดข้อมูลโครงการ...</span></div>';
    }

    // อัปเดตข้อมูลล่าสุดเบื้องหลังเสมอ
    google.script.run
      .withSuccessHandler(function(projects) {
        window.AppCache = window.AppCache || {};
        window.AppCache.myProjectsByYear = window.AppCache.myProjectsByYear || {};
        window.AppCache.myProjectsByYear[selectedYear] = projects;
        renderMyProjectsTable(projects);
      })
      .withFailureHandler(function(error) {
        if (!Array.isArray(cachedList)) {
          container.innerHTML = `<div style="text-align: center; color: red; padding: 30px; background: #fff; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">โหลดข้อมูลล้มเหลว: ${error.message}</div>`;
        }
      })
      .getMyProjectsData(selectedYear);
}


// ==========================================
// 🔍 [LOGGER] โหลดข้อมูลฐานข้อมูลโครงการทั้งหมด
// ==========================================
var currentLoadedYear = null; 

window.globalAllProjectsData = window.globalAllProjectsData || []; 


function applyAllProjectsFilters() {
  
  const selectElem = document.getElementById('all-year-filter');
  let selectedYear = selectElem ? selectElem.value : "";
  if (!selectedYear) selectedYear = typeof getDefaultYear === 'function' ? getDefaultYear() : "";
  

  if (currentLoadedYear !== selectedYear) {
      loadAllProjects(selectedYear);
  } else {
      renderAllProjects();
  }
}


function loadAllProjects(forceYear) {
  
  const tbody = document.getElementById('all-projects-tbody');
  if(!tbody) {
      console.error("❌ [LOGGER ERROR] ไม่พบตาราง id='all-projects-tbody' ในหน้า HTML! (หน้าเว็บอาจจะยังไม่ถูกโหลด)");
      return;
  }

  let selectedYear = forceYear;
  if (!selectedYear) {
           const selectElem = document.getElementById('all-year-filter');
           selectedYear = selectElem ? selectElem.value : "";
           if (!selectedYear) {
               selectedYear = typeof getDefaultYear === 'function' ? getDefaultYear() : ""; // 🌟 ตัด "all" ออก
           }
        }

  tbody.innerHTML = '<tr><td colspan="11" style="text-align: center; padding: 40px;"><i class="fas fa-spinner fa-spin fa-2x" style="color:#3498db;"></i><br>กำลังโหลดฐานข้อมูลโครงการ...</td></tr>';
  
  google.script.run
    .withSuccessHandler(function(projects) { 
        
        window.globalAllProjectsData = projects || [];
        currentLoadedYear = selectedYear; 
        
        const selectElem = document.getElementById('all-year-filter');
        if (selectElem && selectElem.value !== selectedYear) {
            selectElem.value = selectedYear;
        }

        renderAllProjects();
    })
    .withFailureHandler(function(error) { 
        console.error("❌ [LOGGER ERROR] Server ปฏิเสธการส่งข้อมูล:", error.message);
        tbody.innerHTML = `<tr><td colspan="11" style="text-align: center; color: red; padding: 20px;">โหลดข้อมูลล้มเหลว: ${error.message}</td></tr>`; 
    })
    .getAllProjectsData(selectedYear); 
}


// ==========================================
// 🌟 วาดตารางโครงการทั้งหมด 
// ==========================================
var currentFilteredProjects = []; // ใช้ var ป้องกัน Error ตัวแปรซ้ำ


function renderAllProjects() {
  const tbody = document.getElementById('all-projects-tbody');
  if(!tbody) return;

  if (!window.globalAllProjectsData || !Array.isArray(window.globalAllProjectsData)) {
      window.globalAllProjectsData = [];
  }

  const searchTerm = document.getElementById('all-search') ? document.getElementById('all-search').value.toLowerCase() : "";
  const statusFilter = document.getElementById('all-status-filter') ? document.getElementById('all-status-filter').value : "all";
  const execFilter = document.getElementById('all-exec-filter') ? document.getElementById('all-exec-filter').value : "all";
  const reportFilter = document.getElementById('all-report-filter') ? document.getElementById('all-report-filter').value : "all";

  let html = '';
  let countTotal = 0, countApproved = 0, countExecDone = 0, countReportDone = 0;
  currentFilteredProjects = [];

  window.globalAllProjectsData.forEach(p => {
    let matchSearch = true, matchStatus = true, matchExec = true, matchReport = true;

    let isApproved = p.status.startsWith('อนุมัติ'); 
    let finalExecStatus = String(p.execStatus || "").trim();
    let finalReportStatus = String(p.reportStatus || "").trim();

    if (finalExecStatus === "" || finalExecStatus === "-") {
        if (!isApproved) finalExecStatus = "รออนุมัติหลักการ";
        else finalExecStatus = p.hasDisbursement ? "กำลังดำเนินการ" : "รอดำเนินการ"; 
    }

    if (!isApproved) finalReportStatus = "-";
    else if (finalReportStatus === "" || finalReportStatus === "-") finalReportStatus = "ยังไม่รายงาน";

    // กรองคำค้นหา
    if (searchTerm) {
      matchSearch = p.id.toLowerCase().includes(searchTerm) || 
                    p.name.toLowerCase().includes(searchTerm) || 
                    p.owner.toLowerCase().includes(searchTerm);
    }

    // กรองสถานะ ผง.1
    if (statusFilter !== 'all') {
      if (statusFilter === 'อนุมัติ' && !p.status.includes('อนุมัติ')) matchStatus = false;
      else if (statusFilter === 'รอ' && !p.status.includes('รอ')) matchStatus = false;
      else if (statusFilter === 'แก้ไข' && !(p.status.includes('ร่าง') || p.status.includes('แก้ไข') || p.status.includes('ส่งกลับ'))) matchStatus = false;
      else if (statusFilter === 'ไม่อนุมัติ' && !(p.status.includes('ยกเลิก') || p.status.includes('ไม่อนุมัติ'))) matchStatus = false;
    }

    // กรองสถานะดำเนินการ
    if (execFilter !== 'all') {
      if (execFilter === 'รออนุมัติหลักการ' && finalExecStatus !== 'รออนุมัติหลักการ') matchExec = false; 
      else if (execFilter === 'รอดำเนินการ' && finalExecStatus !== 'รอดำเนินการ') matchExec = false;
      else if (execFilter === 'กำลังดำเนินการ' && !finalExecStatus.includes('กำลังดำเนินการ')) matchExec = false;
      else if (execFilter === 'เสร็จสิ้น' && !finalExecStatus.includes('เสร็จสิ้น')) matchExec = false;
    }

    // กรองสถานะรายงาน (รองรับสถานะครบทั้ง 3 ด่าน + อนุมัติรายงานสมบูรณ์)
    const isAllRepDone = finalReportStatus.includes('รายงานสมบูรณ์') || finalReportStatus.includes('อนุมัติรายงาน');
    const isAllRepReturned = finalReportStatus.includes('แก้ไข') || finalReportStatus.includes('ส่งกลับ');
    const isAllRepPending = !isAllRepDone && !isAllRepReturned && finalReportStatus.includes('รอ');

    if (reportFilter !== 'all') {
      if (reportFilter === 'ยังไม่รายงาน' && finalReportStatus !== 'ยังไม่รายงาน') matchReport = false;
      else if (reportFilter === 'แบบร่าง' && !finalReportStatus.includes('แบบร่าง')) matchReport = false;
      else if (reportFilter === 'รอตรวจ' && !isAllRepPending) matchReport = false;
      else if (reportFilter === 'แก้ไข' && !isAllRepReturned) matchReport = false;
      else if (reportFilter === 'ผ่าน' && !isAllRepDone) matchReport = false;
    }

    if (matchSearch && matchStatus && matchExec && matchReport) {
      let displayProject = { ...p, execStatus: finalExecStatus, reportStatus: finalReportStatus };
      currentFilteredProjects.push(displayProject);

      countTotal++;
      if (p.status.includes('อนุมัติ') && !p.status.includes('ไม่อนุมัติ')) countApproved++;
      if (finalExecStatus.includes('เสร็จสิ้น')) countExecDone++;
      if (isAllRepDone) countReportDone++;

      let statusColor = '#95a5a6';
      if (p.status.includes('รอ')) statusColor = '#f39c12';
      else if (p.status.includes('อนุมัติ')) statusColor = '#27ae60';
      else if (p.status.includes('ส่งกลับแก้ไข') || p.status.includes('ไม่อนุมัติ') || p.status.includes('ยกเลิก')) statusColor = '#e74c3c';

      let execColor = '#95a5a6'; 
      if (finalExecStatus.includes('รอดำเนินการ')) execColor = '#3498db'; 
      else if (finalExecStatus.includes('กำลังดำเนินการ')) execColor = '#9b59b6'; 
      else if (finalExecStatus.includes('เสร็จสิ้น')) execColor = '#2ecc71'; 
      else if (finalExecStatus.includes('ยกเลิก') || finalExecStatus.includes('ไม่ได้')) execColor = '#e74c3c'; 

      let reportColor = '#95a5a6';
      if (finalReportStatus.includes('แบบร่าง')) reportColor = '#f1c40f';
      else if (isAllRepDone) reportColor = '#27ae60';
      else if (isAllRepReturned) reportColor = '#e74c3c';
      else if (isAllRepPending) reportColor = '#f39c12'; 

      let fileBtn = '-';
      let userRoleStr = (typeof window.userRole === 'string') ? window.userRole.toLowerCase() : "";
      const isAdminRole = userRoleStr.includes('admin') || userRoleStr.includes('แผน');

      if (isAdminRole) {
         let docLink = p.url ? `<a href="${p.url}" target="_blank" style="color:#2980b9; margin-right:6px;" title="เปิดเอกสารต้นฉบับ (Docs)"><i class="fas fa-file-word"></i></a>` : '';
         let pdfLink = (p.projectPdfUrl && p.projectPdfUrl !== '-') ? `<a href="${p.projectPdfUrl}" target="_blank" style="color:#e74c3c; margin-right:6px;" title="เปิดฉบับสมบูรณ์ (PDF)"><i class="fas fa-file-pdf"></i></a>` : '';
         let regenBtn = (p.status.includes('อนุมัติ') && p.url) ? `<button onclick="adminRebuildPDF('${p.id}')" style="background:none; border:none; color:#f39c12; cursor:pointer;" title="สร้าง PDF ใหม่"><i class="fas fa-sync-alt"></i></button>` : '';
         fileBtn = `<div style="display:flex; justify-content:center; align-items:center; font-size:1.1rem;">${docLink}${pdfLink}${regenBtn}</div>`;
      } else {
         if (p.projectPdfUrl && p.projectPdfUrl !== '-') {
             fileBtn = `<a href="${p.projectPdfUrl}" target="_blank" style="color: #e74c3c; font-size: 1.1rem;" title="เอกสารฉบับสมบูรณ์ (แก้ไขไม่ได้)"><i class="fas fa-file-pdf"></i></a>`;
         } else {
             fileBtn = p.url ? `<a href="${p.url}" target="_blank" style="color: #bdc3c7; font-size: 1.1rem;" title="เปิดเอกสารแบบร่าง"><i class="fas fa-file-alt"></i></a>` : '-';
         }
      }

      let repLink = p.reportPdf ? p.reportPdf : p.reportUrl;
      let reportBtn = repLink ? `<a href="${repLink}" target="_blank" style="color: #e67e22; text-decoration: none; font-size: 1.1rem;" title="เปิดไฟล์รายงานผล"><i class="fas fa-file-pdf"></i></a>` : `<span style="color:#bdc3c7;"><i class="fas fa-minus"></i></span>`;

      let sourceHtml = '', budgetHtml = '', spentHtml = '', remainHtml = '';

      if (p.budget === 0 && p.spent === 0) {
        sourceHtml = `<span style="background:#95a5a6; color:white; padding:4px 8px; border-radius:12px; font-size:0.75rem;">ไม่ใช้งบประมาณ</span>`;
        budgetHtml = `<span style="color:#bdc3c7;">-</span>`;
        spentHtml = `<span style="color:#bdc3c7;">-</span>`;
        remainHtml = `<span style="color:#bdc3c7;">-</span>`;
      } 
      else if (p.fundingDetails && p.fundingDetails.length > 1) {
        p.fundingDetails.forEach((f, idx) => {
          let border = idx < p.fundingDetails.length - 1 ? 'border-bottom: 1px dashed #ccc;' : '';
          let sName = f.source && f.source !== "-" ? f.source : "ไม่ระบุ";
          
          sourceHtml += `<div style="padding:6px 0; ${border}"><span style="background:#8e44ad; color:white; padding:2px 6px; border-radius:4px; font-size:0.75rem;">${sName}</span></div>`;
          budgetHtml += `<div style="padding:6px 0; ${border}">${f.budget.toLocaleString()}</div>`;
          spentHtml += `<div style="padding:6px 0; ${border}">${f.spent.toLocaleString()}</div>`;
          remainHtml += `<div style="padding:6px 0; ${border} color:${f.remaining < 0 ? '#e74c3c' : '#27ae60'};">${f.remaining.toLocaleString()}</div>`;
        });
        
        sourceHtml += `<div style="padding:6px 0; border-top: 2px solid #bdc3c7; font-weight:bold; color:#2c3e50;">รวมสุทธิ</div>`;
        budgetHtml += `<div style="padding:6px 0; border-top: 2px solid #bdc3c7; font-weight:bold; color:#2c3e50;">${p.budget.toLocaleString()}</div>`;
        spentHtml += `<div style="padding:6px 0; border-top: 2px solid #bdc3c7; font-weight:bold; color:#e74c3c;">${p.spent.toLocaleString()}</div>`;
        remainHtml += `<div style="padding:6px 0; border-top: 2px solid #bdc3c7; font-weight:bold; color:${p.remaining < 0 ? '#e74c3c' : '#27ae60'};">${p.remaining.toLocaleString()}</div>`;
      
      } else {
        let singleSource = p.fundingDetails && p.fundingDetails.length === 1 ? p.fundingDetails[0].source : "ไม่ระบุ";
        if (singleSource === "-" || singleSource === "" || singleSource === "ไม่ระบุแหล่งงบ") singleSource = "ไม่ระบุ";
        
        sourceHtml = `<span style="background:#8e44ad; color:white; padding:4px 8px; border-radius:12px; font-size:0.75rem;">${singleSource}</span>`;
        budgetHtml = p.budget.toLocaleString();
        spentHtml = p.spent.toLocaleString();
        remainHtml = p.remaining.toLocaleString();
      }

      html += `
        <tr style="border-bottom: 1px solid #ecf0f1; vertical-align: top;">
          <td style="padding: 15px;">
            <div style="font-weight:bold; color:#2c3e50; font-size:1rem;">${p.id}</div>
            <div style="color:#34495e; font-size:0.85rem; margin-top:3px;">${p.name}</div>
          </td>
          <td style="padding: 15px;">${sourceHtml}</td>
          <td style="padding: 15px; color:#555;">${p.owner}</td>
          <td style="padding: 15px; text-align:right; color:#2c3e50; font-weight:bold;">${budgetHtml}</td>
          <td style="padding: 15px; text-align:right; color:#e74c3c; font-weight:bold;">${spentHtml}</td>
          <td style="padding: 15px; text-align:right; font-weight:bold;">${remainHtml}</td>
          <td style="padding: 15px; text-align:center;"><span style="background:${statusColor}; color:white; padding:4px 10px; border-radius:12px; font-size:0.75rem; white-space: nowrap;">${p.status}</span></td>
          <td style="padding: 15px; text-align:center;"><span style="background:${execColor}; color:white; padding:4px 10px; border-radius:12px; font-size:0.75rem; white-space: nowrap;">${finalExecStatus}</span></td>
          <td style="padding: 15px; text-align:center;"><span style="background:${reportColor}; color:white; padding:4px 10px; border-radius:12px; font-size:0.75rem; white-space: nowrap;">${finalReportStatus}</span></td>
          <td style="padding: 15px; text-align:center;">${fileBtn}</td>
          <td style="padding: 15px; text-align:center;">${reportBtn}</td>
        </tr>
      `;
    }
  });

  if (countTotal === 0) {
    html = `<tr><td colspan="11" style="text-align:center; padding:30px; color:#e74c3c;">ไม่พบข้อมูลโครงการที่ตรงกับเงื่อนไขการค้นหา</td></tr>`;
  }

  tbody.innerHTML = html;

  if (document.getElementById('all-dash-total')) document.getElementById('all-dash-total').innerText = countTotal.toLocaleString();
  if (document.getElementById('all-dash-approved')) document.getElementById('all-dash-approved').innerText = countApproved.toLocaleString();
  if (document.getElementById('all-dash-exec-done')) document.getElementById('all-dash-exec-done').innerText = countExecDone.toLocaleString();
  if (document.getElementById('all-dash-report-done')) document.getElementById('all-dash-report-done').innerText = countReportDone.toLocaleString();
}

// ==========================================
// 🌟 ฟังก์ชัน Export รายงาน (อัปเกรด: 2 แท็บ + แผนการใช้จ่าย)
// ==========================================
function exportAllProjectsExcel() {
    if (!currentFilteredProjects || currentFilteredProjects.length === 0) {
        Swal.fire('ไม่มีข้อมูล', 'ไม่มีข้อมูลที่จะส่งออกครับ', 'warning'); 
        return;
    }

    Swal.fire({
        title: 'กำลังสร้างไฟล์ Excel...',
        text: 'รอสักครู่ ระบบกำลังจัดเตรียมรายงาน 2 แท็บ...',
        allowOutsideClick: false,
        didOpen: () => Swal.showLoading(),
        customClass: { container: 'kanit-font' }
    });

    const ensureXLSXStyleLoaded = (callback) => {
        if (window.isXlsxStyleLoaded === true) {
            callback();
        } else {
            const script = document.createElement('script');
            script.src = "https://cdn.jsdelivr.net/npm/xlsx-js-style@1.2.0/dist/xlsx.bundle.js";
            script.onload = () => { window.isXlsxStyleLoaded = true; callback(); };
            script.onerror = () => { Swal.fire('ผิดพลาด', 'ไม่สามารถโหลดระบบสร้าง Excel ได้', 'error'); };
            document.head.appendChild(script);
        }
    };

    ensureXLSXStyleLoaded(() => {
      try {
        const wb = XLSX.utils.book_new();
        const fontName = "TH Sarabun New";
        const borderThin = { top: { style: "thin", color: { rgb: "000000" } }, bottom: { style: "thin", color: { rgb: "000000" } }, left: { style: "thin", color: { rgb: "000000" } }, right: { style: "thin", color: { rgb: "000000" } } };

        // ===============================================
        // 🌟 แท็บ 1: รายงานสรุปโครงการระดับแผนงาน (บทสรุปผู้บริหาร) 🌟
        // ===============================================
        const sTitle = { font: { name: fontName, sz: 18, bold: true }, alignment: { horizontal: "center", vertical: "center" } };
        const sDate = { font: { name: fontName, sz: 14 }, alignment: { horizontal: "left", vertical: "center" } };
        const sHead1 = { font: { name: fontName, sz: 14, bold: true, color: { rgb: "FFFFFF" } }, fill: { fgColor: { rgb: "2C3E50" } }, alignment: { horizontal: "center", vertical: "center", wrapText: true }, border: borderThin };
        const sHead2 = { font: { name: fontName, sz: 14, bold: true, color: { rgb: "FFFFFF" } }, fill: { fgColor: { rgb: "27AE60" } }, alignment: { horizontal: "center", vertical: "center", wrapText: true }, border: borderThin };
        const sLeft = { font: { name: fontName, sz: 14 }, alignment: { horizontal: "left", vertical: "top", wrapText: true }, border: borderThin };
        const sCenter = { font: { name: fontName, sz: 14 }, alignment: { horizontal: "center", vertical: "top", wrapText: true }, border: borderThin };
        const sMoney = { font: { name: fontName, sz: 14 }, alignment: { horizontal: "right", vertical: "top" }, numFmt: "#,##0.00", border: borderThin };
        const sProb = { font: { name: fontName, sz: 14, color: { rgb: "C0392B" } }, alignment: { horizontal: "left", vertical: "top", wrapText: true }, border: borderThin };
        const sSugg = { font: { name: fontName, sz: 14, color: { rgb: "2980B9" } }, alignment: { horizontal: "left", vertical: "top", wrapText: true }, border: borderThin };

        let rows1 = [];
        rows1.push([{ v: "รายงานสรุปโครงการ และผลการดำเนินงานระดับแผนงาน", s: sTitle }, ...Array(16).fill("")]);
        rows1.push([{ v: `ข้อมูล ณ วันที่: ${new Date().toLocaleDateString('th-TH')}`, s: sDate }, ...Array(16).fill("")]);
        rows1.push(Array(17).fill(""));

        let headers1 = ["ยุทธศาสตร์/แผนงาน (SF)", "โครงการหลัก (MP)", "รหัสกิจกรรม", "ชื่อโครงการ/กิจกรรม", "ผู้รับผิดชอบ", "แหล่งงบประมาณ", "งบตั้งต้น (บาท)", "เบิกจ่ายจริง (บาท)", "คงเหลือ (บาท)", "สถานะอนุมัติโครงการ", "สถานะการทำงาน", "สถานะการรายงาน", "ผลเชิงปริมาณ", "ผลเชิงคุณภาพ", "สรุปผลสัมฤทธิ์", "ปัญหาและอุปสรรค", "ข้อเสนอแนะ"];
        rows1.push(headers1.map((h, i) => ({ v: h, s: i >= 12 ? sHead2 : sHead1 })));

        let merges1 = [ { s: { r: 0, c: 0 }, e: { r: 0, c: 16 } }, { s: { r: 1, c: 0 }, e: { r: 1, c: 16 } } ];

        currentFilteredProjects.forEach(p => {
            let sfDisplay = (p.sfId && p.sfId !== "ไม่ได้ระบุ SF" && p.sfId !== "-") ? `[${p.sfId}] ${p.sfName}` : (p.sfId || "-");
            let mpDisplay = (p.mpId && p.mpId !== "ไม่ได้ระบุ MP" && p.mpId !== "-") ? `[${p.mpId}] ${p.mpName}` : (p.mpId || "-");

            rows1.push([
                {v: sfDisplay, s: sLeft}, {v: mpDisplay, s: sLeft}, {v: p.id, s: sCenter}, {v: p.name, s: sLeft},
                {v: p.owner, s: sLeft}, {v: p.source, s: sLeft}, {v: p.budget, t: 'n', s: sMoney},
                {v: p.spent, t: 'n', s: sMoney}, {v: p.remaining, t: 'n', s: sMoney}, {v: p.status, s: sCenter},
                {v: p.execStatus === '-' ? 'ยังไม่ระบุ' : p.execStatus, s: sCenter},
                {v: p.reportStatus === '-' ? 'ยังไม่รายงาน' : p.reportStatus, s: sCenter},
                {v: p.quan || "-", s: sLeft}, {v: p.qual || "-", s: sLeft}, {v: p.summ || "-", s: sLeft},
                {v: p.prob || "-", s: sProb}, {v: p.sugg || "-", s: sSugg}
            ]);
        });

        const ws1 = XLSX.utils.aoa_to_sheet(rows1);
        ws1['!merges'] = merges1;
        ws1['!cols'] = [{ wch: 25 }, { wch: 25 }, { wch: 12 }, { wch: 35 }, { wch: 18 }, { wch: 18 }, { wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 18 }, { wch: 15 }, { wch: 15 }, { wch: 25 }, { wch: 25 }, { wch: 30 }, { wch: 25 }, { wch: 25 }];
        XLSX.utils.book_append_sheet(wb, ws1, "บทสรุปผู้บริหาร");

        // ========================================================
        // 🌟 แท็บ 2: แผนการใช้จ่ายงบประมาณ (Cash Flow) 🌟
        // ========================================================
        const sCFHead = { font: { name: fontName, sz: 14, bold: true, color: { rgb: "FFFFFF" } }, fill: { fgColor: { rgb: "9B59B6" } }, alignment: { horizontal: "center", vertical: "center", wrapText: true }, border: borderThin };
        const sCFFooter = { font: { name: fontName, sz: 14, bold: true }, fill: { fgColor: { rgb: "E8DAEF" } }, alignment: { horizontal: "center", vertical: "center" }, border: borderThin };
        const sCFFooterMoney = { font: { name: fontName, sz: 14, bold: true }, fill: { fgColor: { rgb: "E8DAEF" } }, alignment: { horizontal: "right", vertical: "center" }, numFmt: "#,##0", border: borderThin };
        
        let pyStr = window.currentLoadedYear || new Date().getFullYear().toString().substring(2);
        let py = parseInt(pyStr, 10);
        let prevY = py - 1;
        
        let r4 = []; let m4 = [];
        r4.push([{ v: `แผนการใช้จ่ายงบประมาณ (เฉพาะโครงการพัฒนาคุณภาพการศึกษา) - ปีงบประมาณ 25${py}`, s: sTitle }, "", "", "", "", "", ""]);
        m4.push({ s: { r: 0, c: 0 }, e: { r: 0, c: 6 } }); r4.push([]);
        
        r4.push([
            { v: "ที่", s: sCFHead }, { v: "แหล่งงบประมาณ", s: sCFHead }, { v: "งบประมาณ\nที่ได้รับจัดสรร", s: sCFHead }, 
            { v: "แผนการใช้จ่ายงบประมาณ", s: sCFHead }, "", "", ""
        ]);
        m4.push({ s: { r: 2, c: 0 }, e: { r: 3, c: 0 } });
        m4.push({ s: { r: 2, c: 1 }, e: { r: 3, c: 1 } });
        m4.push({ s: { r: 2, c: 2 }, e: { r: 3, c: 2 } });
        m4.push({ s: { r: 2, c: 3 }, e: { r: 2, c: 6 } });
        
        r4.push([
            "", "", "", 
            { v: `ไตรมาส 1\n(ต.ค.-ธ.ค.${prevY})`, s: sCFHead }, { v: `ไตรมาส 2\n(ม.ค.-มี.ค.${py})`, s: sCFHead },
            { v: `ไตรมาส 3\n(เม.ย.-มิ.ย.${py})`, s: sCFHead }, { v: `ไตรมาส 4\n(ก.ค.-ก.ย.${py})`, s: sCFHead }
        ]);

        const fundsList = [
            { name: "อุดหนุนรายหัว", total: 0, q1: 0, q2: 0, q3: 0, q4: 0, kws: ["รายหัว"] },
            { name: "กิจกรรมพัฒนาผู้เรียน", total: 0, q1: 0, q2: 0, q3: 0, q4: 0, kws: ["พัฒนาผู้เรียน", "กิจกรรม"] },
            { name: "รายได้สถานศึกษา", total: 0, q1: 0, q2: 0, q3: 0, q4: 0, kws: ["รายได้"] },
            { name: `รายได้สถานศึกษา (ผ้าป่า 69)`, total: 0, q1: 0, q2: 0, q3: 0, q4: 0, kws: ["ผ้าป่า"] },
            { name: "ลูกเสือ", total: 0, q1: 0, q2: 0, q3: 0, q4: 0, kws: ["ลูกเสือ"] }
        ];

        currentFilteredProjects.forEach(p => {
            // 🌟 กรองเฉพาะโครงการพัฒนาคุณภาพ (K=1)
            let isK1 = p.projectType ? (!p.projectType.includes("บริหาร") && !p.projectType.includes("ประจำ") && !p.projectType.includes("ทั่วไป") && !p.projectType.includes("2")) : true;
            if (!isK1 || !p.status.includes("อนุมัติ") || p.status.includes("ไม่อนุมัติ")) return; 

            let qRaw = String(p.quarter || "1");
            let isAllYear = (qRaw.includes("5") || qRaw.includes("ตลอด") || qRaw.includes("ทั้งปี"));
            let qNum = parseInt(qRaw) || 1;
            
            if (p.fundingDetails && p.fundingDetails.length > 0) {
                p.fundingDetails.forEach(f => {
                    let sName = String(f.source || "").trim();
                    let amt = Number(f.budget) || 0;
                    if (amt <= 0) return;

                    let matchedFund = fundsList.find(fd => fd.kws.some(kw => sName.includes(kw)));
                    if (!matchedFund) matchedFund = fundsList[2]; // เข้ากองรายได้ถ้าหาไม่เจอ

                    matchedFund.total += amt;
                    if (isAllYear) {
                        let split = amt / 4;
                        matchedFund.q1 += split; matchedFund.q2 += split; matchedFund.q3 += split; matchedFund.q4 += split;
                    } else {
                        if(qNum===1) matchedFund.q1+=amt; else if(qNum===2) matchedFund.q2+=amt; else if(qNum===3) matchedFund.q3+=amt; else matchedFund.q4+=amt;
                    }
                });
            }
        });

        fundsList.forEach((f, idx) => {
            r4.push([
                { v: idx + 1, t: 'n', s: sCenter }, { v: f.name, s: sLeft }, { v: f.total, t: 'n', s: { ...sMoney, numFmt: "#,##0" } },
                { v: f.q1, t: 'n', s: { ...sMoney, numFmt: "#,##0" } }, { v: f.q2, t: 'n', s: { ...sMoney, numFmt: "#,##0" } },
                { v: f.q3, t: 'n', s: { ...sMoney, numFmt: "#,##0" } }, { v: f.q4, t: 'n', s: { ...sMoney, numFmt: "#,##0" } }
            ]);
        });

        let sumTotal = fundsList.reduce((acc, f) => acc + f.total, 0);
        let sumQ1 = fundsList.reduce((acc, f) => acc + f.q1, 0);
        let sumQ2 = fundsList.reduce((acc, f) => acc + f.q2, 0);
        let sumQ3 = fundsList.reduce((acc, f) => acc + f.q3, 0);
        let sumQ4 = fundsList.reduce((acc, f) => acc + f.q4, 0);

        r4.push([
            { v: "รวม", s: sCFFooter }, "", { v: sumTotal, t: 'n', s: sCFFooterMoney },
            { v: sumQ1, t: 'n', s: sCFFooterMoney }, { v: sumQ2, t: 'n', s: sCFFooterMoney },
            { v: sumQ3, t: 'n', s: sCFFooterMoney }, { v: sumQ4, t: 'n', s: sCFFooterMoney }
        ]);
        m4.push({ s: { r: r4.length - 1, c: 0 }, e: { r: r4.length - 1, c: 1 } });

        r4.push([
            { v: "ร้อยละ", s: sCFFooter }, "", { v: 100, t: 'n', s: sCFFooter },
            { v: sumTotal>0 ? Math.round((sumQ1/sumTotal)*100) : 0, t: 'n', s: sCFFooter },
            { v: sumTotal>0 ? Math.round((sumQ2/sumTotal)*100) : 0, t: 'n', s: sCFFooter },
            { v: sumTotal>0 ? Math.round((sumQ3/sumTotal)*100) : 0, t: 'n', s: sCFFooter },
            { v: sumTotal>0 ? Math.round((sumQ4/sumTotal)*100) : 0, t: 'n', s: sCFFooter }
        ]);
        m4.push({ s: { r: r4.length - 1, c: 0 }, e: { r: r4.length - 1, c: 1 } });

        const ws4 = XLSX.utils.aoa_to_sheet(r4);
        ws4['!merges'] = m4; 
        ws4['!cols'] = [{ wch: 6 }, { wch: 25 }, { wch: 18 }, { wch: 18 }, { wch: 18 }, { wch: 18 }, { wch: 18 }];
        XLSX.utils.book_append_sheet(wb, ws4, "แผนการใช้จ่ายงบประมาณ");

        // 🌟 ดาวน์โหลดไฟล์ Excel ออกมา! 🌟
        XLSX.writeFile(wb, `รายงานบทสรุปผู้บริหาร_ปี25${py}_${new Date().getTime()}.xlsx`);
        Swal.close();

      } catch (err) {
        Swal.fire('เกิดข้อผิดพลาด', err.message, 'error');
      }
    });
}


  function submitForScreening(projectId, encodedProjectName) {
    // 🌟 ถอดรหัสชื่อโครงการ (ถ้าไม่ได้ส่งมา ให้แสดงรหัสโครงการแทนเพื่อกันพัง)
    let projectName = projectId;
    if (encodedProjectName) {
        projectName = decodeURIComponent(encodedProjectName);
    }

    // 🌟 เปลี่ยนจาก confirm() เดิม มาใช้ SweetAlert2
    Swal.fire({
      title: 'ยืนยันการส่งขออนุมัติ?',
      text: `คุณต้องการส่งโครงการ "${projectName}" เพื่อขออนุมัติหลักการ ใช่หรือไม่?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#3498db',
      cancelButtonColor: '#bdc3c7',
      confirmButtonText: 'ใช่, ส่งขออนุมัติเลย!',
      cancelButtonText: 'ยกเลิก',
      customClass: {
          container: 'kanit-font'
      }
    }).then((result) => {
      // 🌟 ถ้ากด "ใช่" (isConfirmed) ค่อยให้ระบบทำงาน
      if (result.isConfirmed) {
        const loader = document.createElement('div');
        loader.id = 'send-loader';
        loader.style = 'position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(255,255,255,0.8); z-index:100000; display:flex; flex-direction:column; justify-content:center; align-items:center;';
        loader.innerHTML = '<i class="fas fa-spinner fa-spin fa-3x" style="color:#3498db; margin-bottom:15px;"></i><h3 style="font-family:\'Kanit\'; color:#333;">กำลังส่งโครงการ...</h3>';
        document.body.appendChild(loader);

        google.script.run
          .withSuccessHandler(function(response) {
            document.body.removeChild(loader); 
            showAppSwal("สำเร็จ! " + response.message);
            loadMyProjects(); 
            if(typeof loadDashboardStats === 'function') loadDashboardStats();
          })
          .withFailureHandler(function(error) { 
            document.body.removeChild(loader); 
            showAppSwal("เกิดข้อผิดพลาด: " + error.message); 
          })
          .sendProjectForScreening(projectId);
      }
    });
  }


  // ==========================================
  // 5. ระบบพิจารณาโครงการ (Admin, A1, A2, A3)
  // ==========================================
  function loadPendingApprovals() {
    const tbody = document.getElementById('approve-projects-tbody');
    if(!tbody) return;
    tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; padding: 30px;"><i class="fas fa-spinner fa-spin fa-2x" style="color:#9b59b6;"></i></td></tr>';
    google.script.run
      .withSuccessHandler(function(projects) {
        if(projects.length === 0) { tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color:#666;">ไม่มีโครงการรออนุมัติหลักการ</td></tr>`; return; }
        let html = '';
        projects.forEach(p => {
          let btnDoc = p.url ? `<a href="${p.url}" target="_blank" style="background: #f4f6f8; color: #2980b9; padding: 6px 12px; border-radius: 20px; text-decoration: none; font-size: 0.85rem; display: inline-block; white-space: nowrap; border: 1px solid #d9e2ec; transition: 0.2s;"><i class="fas fa-external-link-alt"></i> เปิดดู</a>` : '-';
          let budgetDisplay = p.budget ? Number(p.budget).toLocaleString() + ' บาท' : '<span style="color:#95a5a6; font-size:0.85em;">รอแอดมินจัดสรร</span>';
          let sourceDisplay = p.source ? `<br><small style="color:#666;">(${p.source})</small>` : '';

          let encodedHistory = encodeURIComponent(p.history);
          let historyBtn = p.history ? `<button onclick="showProjectComment('${p.id}', '${encodedHistory}')" style="background: #f39c12; color: white; border: none; padding: 4px 8px; border-radius: 4px; cursor: pointer; font-size: 0.8rem; margin-right: 5px;" title="ดูประวัติการแก้ไข"><i class="fas fa-history"></i></button>` : '';

          let actionBtn = '';
          let badgePrefix = '';
          
          if (p.type === 'report') {
             // 🌟 ถ้าเป็นรายงาน (Report)
             badgePrefix = `<span style="background:#e67e22; color:white; padding:3px 8px; border-radius:12px; font-size:0.75rem; margin-right:5px;"><i class="fas fa-file-signature"></i> รายงาน</span>`;
             
             // 🎯 ผูกปุ่มเข้ากับฟังก์ชันเปิด Modal ตรวจรายงานผล (ที่เราเพิ่งสร้าง)
             actionBtn = `<div style="display: flex; gap: 5px; justify-content: center;">
                            ${historyBtn}
                            <button onclick="openReportReviewModal('${p.id}', '${encodeURIComponent(String(p.url || ''))}')" style="background: #e67e22; color: white; border: none; padding: 4px 8px; border-radius: 4px; cursor: pointer;"><i class="fas fa-search"></i> ตรวจรายงาน</button>
                           </div>`;
          } else {
             // 🌟 ถ้าเป็นโครงการ (Project)
             actionBtn = `<div style="display: flex; gap: 5px; justify-content: center;">
                            ${historyBtn}
                            <button onclick="openScreeningModal('${p.id}')" style="background: #9b59b6; color: white; border: none; padding: 4px 8px; border-radius: 4px; cursor: pointer;"><i class="fas fa-edit"></i> บันทึกผล</button>
                           </div>`;
          }

          html += `<tr style="border-bottom: 1px solid #eee;">
                    <td style="padding: 12px; font-weight: 500; color: #9b59b6;">${p.id}</td>
                    <td style="padding: 12px;">${badgePrefix}${p.name}</td>
                    <td style="padding: 12px;">${p.owner}</td>
                    <td style="padding: 12px;">${budgetDisplay} ${sourceDisplay}</td>
                    <td style="padding: 12px; text-align: center;">${btnDoc}</td>
                    <td style="padding: 12px; text-align: center;">${actionBtn}</td>
                  </tr>`;
        });
        tbody.innerHTML = html;
      })
      .withFailureHandler(function(err) { tbody.innerHTML = `<tr><td colspan="6" style="color: red;">${err.message}</td></tr>`; })
      .getPendingScreeningProjects();
  }

// ==========================================
// 🌟 ดิกชันนารีรหัสแหล่งเงิน 1-5 (ปรับแก้ชื่อเต็มตรงนี้ได้ตลอดเวลา)
// ==========================================
const FUNDING_CODE_MAP = {
  "1": "รายหัว",
  "2": "พัฒนาผู้เรียน",
  "3": "รายได้",
  "4": "รายได้ (ผ้าป่า69ฯ)",
  "5": "ลูกเสือ"
};


// ฟังก์ชันแปลรหัส 1-5 เป็นชื่อแหล่งเงินเต็ม (รองรับทั้งกองเดียวและหลายกอง เช่น 1=5000, 2=3000)
function parseFundingSourceCode(rawInput) {
  if (!rawInput) return "";
  let str = String(rawInput).trim();

  // กรณีที่ 1: พิมพ์แค่ตัวเลขเดี่ยวๆ เช่น "1" หรือ "4"
  if (FUNDING_CODE_MAP[str]) {
    return FUNDING_CODE_MAP[str];
  }

  // กรณีที่ 2: พิมพ์หลายกองแบบมีจำนวนเงิน เช่น "1=5000, 2=3000" หรือ "5=10000+2=5000"
  if (str.includes('=')) {
    let parts = str.split(/[,+]/);
    let translated = parts.map(p => {
      let sp = p.split('=');
      if (sp.length === 2) {
        let codeOrName = sp[0].trim();
        let amt = sp[1].replace(/,/g, '').trim();
        let fullName = FUNDING_CODE_MAP[codeOrName] || codeOrName;
        return `${fullName}=${amt}`;
      }
      return p.trim();
    });
    return translated.join(', ');
  }

  // กรณีที่ 3: พิมพ์รหัสหลายตัวแต่ไม่ได้ระบุแยกยอดเงิน เช่น "1, 2"
  if (/^[1-5](\s*[,+]\s*[1-5])+$/.test(str)) {
    return str.split(/[,+]/).map(c => FUNDING_CODE_MAP[c.trim()] || c.trim()).join(', ');
  }

  // ถ้าพิมพ์เป็นชื่อเต็มมาอยู่แล้ว ก็ส่งค่าเดิมกลับไป
  return str;
}




// ==========================================
// 🌟 ฟังก์ชันสร้างไฟล์ Excel ตารางตัดงบ + ชีต Livestream Dashboard คำนวณสด
// ==========================================
function exportScreeningData() {
    Swal.fire({
        title: 'กำลังดึงข้อมูลโครงการ...',
        allowOutsideClick: false,
        didOpen: () => Swal.showLoading(),
        customClass: { container: 'kanit-font' }
    });

    const ensureXLSXStyleLoaded = (callback) => {
        if (window.isXlsxStyleLoaded === true) {
            callback();
        } else {
            const script = document.createElement('script');
            script.src = "https://cdn.jsdelivr.net/npm/xlsx-js-style@1.2.0/dist/xlsx.bundle.js";
            script.onload = () => { window.isXlsxStyleLoaded = true; callback(); };
            document.head.appendChild(script);
        }
    };

    const activeYear = typeof getDefaultYear === 'function' ? getDefaultYear() : "70";

    google.script.run
      .withSuccessHandler(function(data) {
          Swal.close();
          if(!data || data.length === 0) {
              Swal.fire('ไม่มีข้อมูล', 'ไม่มีโครงการที่รออนุมัติหลักการครับ', 'info'); return;
          }

          // 🌟 1. ดึงความจำเดิมจากเบราว์เซอร์ (ถ้าเคยเซฟไว้) แยกตามปีงบประมาณ
          let savedCampIds = [];
          try {
              savedCampIds = JSON.parse(localStorage.getItem(`campProjects_${activeYear}`) || "[]");
          } catch(e) {}

          // สร้าง Checklist โครงการทั้งหมดให้แอดมินเลือก
          let checkboxHtml = '<div style="text-align:left; max-height:250px; overflow-y:auto; background:#f4f6f8; padding:10px; border-radius:6px; border:1px solid #bdc3c7;">';
          data.forEach(p => {
             // 🌟 2. เช็คว่ารหัสนี้เคยถูกเซฟไว้หรือไม่ ถ้าใช่ให้ใส่คำว่า 'checked' รอไว้เลย
             let isChecked = savedCampIds.includes(p.id) ? "checked" : "";
             
             checkboxHtml += `<label style="display:block; margin-bottom:8px; cursor:pointer; font-size:0.95rem;">
                                <input type="checkbox" class="swal-camp-cb" value="${p.id}" ${isChecked} style="transform: scale(1.2); margin-right:8px; cursor:pointer;"> 
                                <span style="color:#8e44ad; font-weight:bold;">[${p.id}]</span> ${p.name}
                              </label>`;
          });
          checkboxHtml += '</div>';

          // Pop-up ถามว่าโครงการไหนเป็นค่าย/วิชาการ
          Swal.fire({
              title: 'ระบุโครงการค่าย / งานวิชาการ',
              html: '<div style="font-size:0.95rem; color:#d35400; margin-bottom:10px;">โปรดติ๊กเลือกโครงการที่เป็นค่ายหรือวิชาการ (ใช้เงินกิจกรรมพัฒนาผู้เรียน)<br>ระบบจะแยกโครงการเหล่านี้ไปไว้ในแท็บใหม่ให้โดยอัตโนมัติ<br><span style="color:#27ae60; font-weight:bold; font-size:0.85rem;"><i class="fas fa-save"></i> ระบบจะจดจำการเลือกของคุณไว้สำหรับการ Export ครั้งถัดไป</span></div>' + checkboxHtml,
              showCancelButton: true,
              confirmButtonText: 'ดำเนินการสร้าง Excel',
              cancelButtonText: 'ยกเลิก',
              confirmButtonColor: '#27ae60',
              customClass: { container: 'kanit-font' },
              preConfirm: () => {
                  return Array.from(document.querySelectorAll('.swal-camp-cb:checked')).map(cb => cb.value);
              }
          }).then(result => {
              if (result.isConfirmed) {
                  let campIds = result.value || [];
                  
                  // 🌟 3. บันทึกการเลือกล่าสุดลงในความจำเบราว์เซอร์
                  localStorage.setItem(`campProjects_${activeYear}`, JSON.stringify(campIds));

                  // แปะป้ายบอกว่าโครงการไหนเป็นค่าย
                  data.forEach(p => { p.isCamp = campIds.includes(p.id); });

                  Swal.fire({
                      title: 'กำลังสร้างไฟล์ Excel...',
                      text: 'ระบบกำลังดึงข้อมูลเงินงบกลางและจัดเรียงแท็บ...',
                      allowOutsideClick: false,
                      didOpen: () => Swal.showLoading(),
                      customClass: { container: 'kanit-font' }
                  });

                  google.script.run
                    .withSuccessHandler(function(centralRes) {
                        ensureXLSXStyleLoaded(() => {
                            Swal.close();
                            buildAndDownloadScreeningWorkbook(data, centralRes, activeYear);
                        });
                    })
                    .withFailureHandler(function() {
                        ensureXLSXStyleLoaded(() => {
                            Swal.close();
                            buildAndDownloadScreeningWorkbook(data, { summary: [] }, activeYear);
                        });
                    })
                    .getCentralBudgetDashboard(activeYear);
              }
          });
      })
      .withFailureHandler(function(err) {
          Swal.close();
          Swal.fire("เกิดข้อผิดพลาด", err.message, "error");
      })
      .extractDataForBudgetScreening();
}


function buildAndDownloadScreeningWorkbook(data, centralRes, activeYear) {
    data.sort((a, b) => String(a.id || "").localeCompare(String(b.id || ""), undefined, { numeric: true }));

    let secMap = {};
    if (typeof globalConfigData !== 'undefined' && globalConfigData) {
        (globalConfigData.sections || []).forEach(s => {
            let pCode = String(s.parentCode).padStart(2, '0');
            let sCode = String(s.code).padStart(2, '0');
            secMap[`${pCode}-${sCode}`] = s.name;
        });
    }

    let urlMap = {}; let typeMap = {};
    if (typeof globalAllProjectsData !== 'undefined' && Array.isArray(globalAllProjectsData)) {
        globalAllProjectsData.forEach(p => {
            if (p.id && p.url) urlMap[p.id] = p.url;
            if (p.id && p.type) typeMap[p.id] = p.type;
        });
    }

    const fundList = [
        { code: "1", name: "รายหัว", col: "N", initBudget: 0 },
        { code: "2", name: "พัฒนาผู้เรียน", col: "O", initBudget: 0 },
        { code: "3", name: "รายได้", col: "P", initBudget: 0 },
        { code: "4", name: "รายได้ (ผ้าป่า69ฯ)", col: "Q", initBudget: 0 },
        { code: "5", name: "ลูกเสือ", col: "R", initBudget: 0 }
    ];
    if (centralRes && Array.isArray(centralRes.summary)) {
        centralRes.summary.forEach(s => {
            let srcName = String(s.source || "").trim();
            fundList.forEach(f => {
                if (srcName === f.name || (f.code === "1" && srcName.includes("รายหัว")) || (f.code === "2" && srcName.includes("พัฒนาผู้เรียน")) || (f.code === "4" && srcName.includes("ผ้าป่า")) || (f.code === "5" && srcName.includes("ลูกเสือ")) || (f.code === "3" && srcName === "เงินรายได้สถานศึกษา")) {
                    f.initBudget = Number(s.total) || 0;
                }
            });
        });
    }

    let docRefNum = 1;
    let attachmentsData = [];
    let normalProjects = [];
    let campProjects = [];

    data.forEach(p => {
        let parts = String(p.id || "").split('-');
        p._deptCode = parts.length >= 2 ? parts[1].padStart(2, '0') : "อื่นๆ";
        p._secCode = parts.length >= 3 ? parts[2].padStart(2, '0') : "00";
        
        let totalItemsCharLength = 0;
        if (p.items && p.items.length > 0) {
            p.items.forEach(it => { totalItemsCharLength += String(it.name || "").length; });
        }

        if (p.items && (p.items.length > 10 || totalItemsCharLength > 200)) {
            p._hasAttachment = true;
            p._docRefNum = docRefNum;
            attachmentsData.push({ docNum: docRefNum, project: p });
            docRefNum++;
        } else {
            p._hasAttachment = false;
        }

        if (p.isCamp) campProjects.push(p);
        else normalProjects.push(p);
    });

    const wb = XLSX.utils.book_new();

    const fontName = "TH Sarabun New";
    const borderThin = { top: { style: "thin", color: { rgb: "BDC3C7" } }, bottom: { style: "thin", color: { rgb: "BDC3C7" } }, left: { style: "thin", color: { rgb: "BDC3C7" } }, right: { style: "thin", color: { rgb: "BDC3C7" } } };
    const borderThick = { top: { style: "medium", color: { rgb: "2C3E50" } }, bottom: { style: "medium", color: { rgb: "2C3E50" } }, left: { style: "thin", color: { rgb: "BDC3C7" } }, right: { style: "thin", color: { rgb: "BDC3C7" } } };
    
    const styleTitle = { font: { name: fontName, sz: 16, bold: true, color: { rgb: "2C3E50" } }, alignment: { vertical: "center" } };
    const styleHeaderRead = { font: { name: fontName, sz: 13, bold: true, color: { rgb: "FFFFFF" } }, fill: { fgColor: { rgb: "34495E" } }, alignment: { horizontal: "center", vertical: "center", wrapText: true }, border: borderThin };
    const styleHeaderInput = { font: { name: fontName, sz: 13, bold: true, color: { rgb: "FFFFFF" } }, fill: { fgColor: { rgb: "27AE60" } }, alignment: { horizontal: "center", vertical: "center", wrapText: true }, border: borderThin };
    const styleHeaderAuto = { font: { name: fontName, sz: 12, bold: true, color: { rgb: "FFFFFF" } }, fill: { fgColor: { rgb: "7F8C8D" } }, alignment: { horizontal: "center", vertical: "center", wrapText: true }, border: borderThin };
    const styleSecBanner = { font: { name: fontName, sz: 14, bold: true, color: { rgb: "1F618D" } }, fill: { fgColor: { rgb: "D4E6F1" } }, alignment: { vertical: "center" }, border: borderThin };
    const styleSecCampBanner = { font: { name: fontName, sz: 14, bold: true, color: { rgb: "8E44AD" } }, fill: { fgColor: { rgb: "F5EEF8" } }, alignment: { vertical: "center" }, border: borderThin };
    const styleCellText = { font: { name: fontName, sz: 12 }, alignment: { vertical: "top", horizontal: "left", wrapText: true }, border: borderThin };
    const styleCellCenter = { font: { name: fontName, sz: 12, bold: true }, alignment: { horizontal: "center", vertical: "top", wrapText: true }, border: borderThin };
    const styleCellMoney = { font: { name: fontName, sz: 12, bold: true, color: { rgb: "D35400" } }, alignment: { horizontal: "right", vertical: "top" }, numFmt: "#,##0.00", border: borderThin };
    const styleInputMoney = { font: { name: fontName, sz: 13, bold: true, color: { rgb: "1E8449" } }, fill: { fgColor: { rgb: "EAFAF1" } }, alignment: { horizontal: "right", vertical: "top" }, numFmt: "#,##0.00", border: borderThin };
    const styleInputCenter = { font: { name: fontName, sz: 13, bold: true, color: { rgb: "2C3E50" } }, fill: { fgColor: { rgb: "FEF9E7" } }, alignment: { horizontal: "center", vertical: "top", wrapText: true }, border: borderThin };
    const styleInputType = { font: { name: fontName, sz: 13, bold: true, color: { rgb: "8E44AD" } }, fill: { fgColor: { rgb: "F5EEF8" } }, alignment: { horizontal: "center", vertical: "top", wrapText: true }, border: borderThin };
    const styleInputNote = { font: { name: fontName, sz: 12, color: { rgb: "C0392B" } }, fill: { fgColor: { rgb: "FDEDEC" } }, alignment: { vertical: "top", wrapText: true }, border: borderThin };
    const styleAutoSplitMoney = { font: { name: fontName, sz: 11, color: { rgb: "555555" } }, fill: { fgColor: { rgb: "F8F9F9" } }, alignment: { horizontal: "right", vertical: "top" }, numFmt: "#,##0.00;\"-\";\"-\"", border: borderThin };
    const styleFooterTotal = { font: { name: fontName, sz: 14, bold: true, color: { rgb: "FFFFFF" } }, fill: { fgColor: { rgb: "2C3E50" } }, alignment: { horizontal: "right", vertical: "center" }, numFmt: "#,##0.00", border: borderThin };

    const countWrappedLines = (text, colCharLimit) => {
        if (!text) return 1;
        let lines = String(text).split(/\r?\n/);
        let totalLines = 0;
        lines.forEach(line => { totalLines += (Math.ceil(line.length / colCharLimit) || 1); });
        return totalLines;
    };

    const makeFundSplitFormula = (rowNum, codeNum) => {
        return `IF(TRIM(K${rowNum})="${codeNum}", IF(J${rowNum}="",0,J${rowNum}), IF(ISNUMBER(SEARCH("${codeNum}=", K${rowNum})), VALUE(TRIM(LEFT(SUBSTITUTE(MID(K${rowNum}&",", SEARCH("${codeNum}=", K${rowNum})+2, 20), ",", REPT(" ", 20)), 20))), 0))`;
    };

    const buildStyledSheet = (sheetTitle, projectsList, isCampSheet) => {
        let rows = []; let merges = []; let rowHeights = [];
        
        rows.push([{ v: sheetTitle, s: styleTitle }, ...new Array(20).fill("")]);
        merges.push({ s: { r: 0, c: 0 }, e: { r: 0, c: 20 } });
        rowHeights.push({ hpt: 28 });

        rows.push([{ v: "ข้อมูลจำแนกตามรหัสโครงการและหน่วยงาน", s: styleCellText }, ...new Array(20).fill("")]);
        merges.push({ s: { r: 1, c: 0 }, e: { r: 1, c: 20 } });
        rowHeights.push({ hpt: 20 });

        const baseHeaders = [
            "ลำดับ", "รหัสโครงการ", "ชื่อโครงการ", "ผู้รับผิดชอบ", "ยอดขออนุมัติ (บาท)",
            "วัตถุประสงค์", "เป้าหมาย (ปริมาณ)", "เป้าหมาย (คุณภาพ)", "รายละเอียดการใช้งบ",
            "อนุมัติงบ (บาท)", "รหัสแหล่งเงิน (1-5)", "ประเภทงบ\n(1=พัฒนา, 2=ประจำ)", "ข้อเสนอแนะแอดมิน (กรอกเมื่อตีกลับ)",
            "แยกงบอัตโนมัติ:\n1.รายหัว", "แยกงบอัตโนมัติ:\n2.พัฒนาผู้เรียน", "แยกงบอัตโนมัติ:\n3.รายได้",
            "แยกงบอัตโนมัติ:\n4.ผ้าป่า", "แยกงบอัตโนมัติ:\n5.ลูกเสือ", "รหัสกลุ่มงาน\n(ห้ามลบ)", "สถานะจัดสรร\n(Auto)", "ไตรมาส\n(Auto)" // 🌟 เพิ่มคอลัมน์ U
        ];
        
        let headerRow = baseHeaders.map((h, idx) => {
            if (idx >= 13) return { v: h, s: styleHeaderAuto };
            if (idx >= 9) return { v: h, s: styleHeaderInput };
            return { v: h, s: styleHeaderRead };
        });

        rows.push(headerRow);
        rowHeights.push({ hpt: 36 });

        let currentSec = null;
        let dataRowIndices = [];
        let bannerStyle = isCampSheet ? styleSecCampBanner : styleSecBanner;
        let runningNumber = 1;

        if (projectsList.length === 0) {
            let excelRowNum = rows.length + 1;
            rows.push([
                { v: "", s: styleCellCenter }, { v: "-", s: styleCellCenter }, { v: "ไม่มีโครงการในหมวดหมู่นี้", s: styleCellText }, 
                { v: "", s: styleCellText }, { v: 0, t: 'n', s: styleCellMoney }, { v: "", s: styleCellText }, 
                { v: "", s: styleCellText }, { v: "", s: styleCellText }, { v: "", s: styleCellText }, 
                { v: "", s: styleInputMoney }, { v: "", t: 's', s: styleInputCenter }, { v: "", t: 's', s: styleInputType }, { v: "", t: 's', s: styleInputNote },
                { f: makeFundSplitFormula(excelRowNum, "1"), t: 'n', s: styleAutoSplitMoney }, { f: makeFundSplitFormula(excelRowNum, "2"), t: 'n', s: styleAutoSplitMoney }, 
                { f: makeFundSplitFormula(excelRowNum, "3"), t: 'n', s: styleAutoSplitMoney }, { f: makeFundSplitFormula(excelRowNum, "4"), t: 'n', s: styleAutoSplitMoney }, 
                { f: makeFundSplitFormula(excelRowNum, "5"), t: 'n', s: styleAutoSplitMoney }, { v: "", t: 's', s: styleCellCenter }, { v: "รอจัดสรร", t: 's', s: styleCellCenter }, { v: "1", t: 's', s: styleCellCenter }
            ]);
            rowHeights.push({ hpt: 30 });
            dataRowIndices.push(excelRowNum);
        } else {
            projectsList.forEach(p => {
                if (p._secCode !== currentSec) {
                    currentSec = p._secCode;
                    let secName = secMap[`${p._deptCode}-${currentSec}`] || `งาน/กลุ่มสาระฯ รหัส ${p._deptCode}-${currentSec}`;
                    let bannerRowIdx = rows.length;
                    let bannerArr = [];
                    for (let c = 0; c <= 20; c++) bannerArr.push({ v: c === 0 ? `📌 [รหัสงาน ${p._deptCode}-${currentSec}] ${secName}` : "", s: bannerStyle });
                    rows.push(bannerArr);
                    merges.push({ s: { r: bannerRowIdx, c: 0 }, e: { r: bannerRowIdx, c: 20 } });
                    rowHeights.push({ hpt: 26 });
                }

                let reqAmt = Number(String(p.requestedBudget || "0").replace(/,/g, '')) || 0;
                
                let itemsStr = "";
                if (p._hasAttachment) {
                    itemsStr = `📌 ดูรายการเบิกจ่ายที่เอกสารประกอบรายการที่ ${p._docRefNum}`;
                } else {
                    itemsStr = (p.items || []).map(it => {
                        let cleanAmt = Number(String(it.amount).replace(/[^\d.]/g, '')) || 0;
                        return `• ${it.name} (${cleanAmt.toLocaleString()} บ.)`;
                    }).join('\r\n') || "-";
                }

                let objStr = String(p.objective || "-").replace(/\n/g, '\r\n');
                let quanStr = String(p.quanGoal || "-").replace(/\n/g, '\r\n');
                let qualStr = String(p.qualGoal || "-").replace(/\n/g, '\r\n');

                let docUrl = p.docUrl || urlMap[p.id] || "";
                let nameCell = { v: p.name || "-", s: styleCellText };
                if (docUrl && docUrl.startsWith("http")) {
                    nameCell.l = { Target: docUrl, Tooltip: "เปิดไฟล์โครงการ" };
                    nameCell.s = { font: { name: fontName, sz: 12, bold: true, color: { rgb: "2980B9" }, underline: true }, alignment: { vertical: "top", horizontal: "left", wrapText: true }, border: borderThin };
                }

                let savedType = String(p.projectType || typeMap[p.id] || "");
                let defaultTypeCode = (savedType.includes("บริหาร") || savedType.includes("ประจำ") || savedType.includes("ทั่วไป")) ? "2" : "1";
                if (isCampSheet) defaultTypeCode = "1";

                // 🌟 ประมวลผลเลขไตรมาส (เปลี่ยนข้อความให้เป็นเลข 1, 2, 3, 4, 5)
                let rawQ = String(p.quarter || "1");
                let qNum = "1";
                if (rawQ.includes("5") || rawQ.includes("ตลอด") || rawQ.includes("ทั้งปี")) qNum = "5";
                else if (rawQ.includes("4")) qNum = "4";
                else if (rawQ.includes("3")) qNum = "3";
                else if (rawQ.includes("2")) qNum = "2";

                let excelRowNum = rows.length + 1;
                dataRowIndices.push(excelRowNum);

                let rowCells = [
                    { v: runningNumber++, t: 'n', s: styleCellCenter }, 
                    { v: p.id, s: styleCellCenter }, 
                    nameCell, 
                    { v: p.owner || "-", s: styleCellText }, 
                    { v: reqAmt, t: 'n', s: styleCellMoney }, 
                    { v: objStr, s: styleCellText }, 
                    { v: quanStr, s: styleCellText }, 
                    { v: qualStr, s: styleCellText }, 
                    { v: itemsStr, s: styleCellText }, 
                    { v: "", s: styleInputMoney }, 
                    { v: isCampSheet ? "2" : "", t: 's', s: styleInputCenter }, 
                    { v: defaultTypeCode, t: 's', s: styleInputType }, 
                    { v: "", t: 's', s: styleInputNote },
                    { f: makeFundSplitFormula(excelRowNum, "1"), t: 'n', s: styleAutoSplitMoney }, 
                    { f: makeFundSplitFormula(excelRowNum, "2"), t: 'n', s: styleAutoSplitMoney }, 
                    { f: makeFundSplitFormula(excelRowNum, "3"), t: 'n', s: styleAutoSplitMoney }, 
                    { f: makeFundSplitFormula(excelRowNum, "4"), t: 'n', s: styleAutoSplitMoney }, 
                    { f: makeFundSplitFormula(excelRowNum, "5"), t: 'n', s: styleAutoSplitMoney }, 
                    { v: p._deptCode, t: 's', s: styleCellCenter }, 
                    { f: `IF(OR(TRIM(K${excelRowNum})<>"", TRIM(M${excelRowNum})<>""), "จัดสรรแล้ว", "รอจัดสรร")`, t: 's', s: styleCellCenter },
                    { v: qNum, t: 's', s: styleCellCenter } // 🌟 ใส่ไตรมาส (คอลัมน์ U)
                ];

                rows.push(rowCells);

                let maxLines = Math.max(countWrappedLines(p.name, 28), countWrappedLines(objStr, 35), countWrappedLines(quanStr, 30), countWrappedLines(qualStr, 30), countWrappedLines(itemsStr, 35));
                rowHeights.push({ hpt: Math.min(280, Math.max(32, maxLines * 18 + 10)) });
            });
        }

        let firstR = dataRowIndices[0]; let lastR = dataRowIndices[dataRowIndices.length - 1];
        let sumRowIdx = rows.length + 1;
        let sumRow = [
            { v: `รวม (${projectsList.length} โครงการ)`, s: styleFooterTotal }, { v: "", s: styleFooterTotal }, { v: "", s: styleFooterTotal }, { v: "", s: styleFooterTotal },
            { f: `SUM(E${firstR}:E${lastR})`, t: 'n', s: styleFooterTotal }, { v: "", s: styleFooterTotal }, { v: "", s: styleFooterTotal }, { v: "", s: styleFooterTotal }, { v: "ยอดอนุมัติรวม 👉", s: styleFooterTotal },
            { f: `SUM(J${firstR}:J${lastR})`, t: 'n', s: styleFooterTotal }, { v: "", s: styleFooterTotal }, { v: "", s: styleFooterTotal }, { v: "", s: styleFooterTotal },
            { f: `SUM(N${firstR}:N${lastR})`, t: 'n', s: styleFooterTotal }, { f: `SUM(O${firstR}:O${lastR})`, t: 'n', s: styleFooterTotal }, { f: `SUM(P${firstR}:P${lastR})`, t: 'n', s: styleFooterTotal }, { f: `SUM(Q${firstR}:Q${lastR})`, t: 'n', s: styleFooterTotal }, { f: `SUM(R${firstR}:R${lastR})`, t: 'n', s: styleFooterTotal }, { v: "", s: styleFooterTotal }, { v: "", s: styleFooterTotal }, { v: "", s: styleFooterTotal }
        ];
        
        rows.push(sumRow);
        merges.push({ s: { r: sumRowIdx - 1, c: 0 }, e: { r: sumRowIdx - 1, c: 3 } });
        rowHeights.push({ hpt: 28 });

        const ws = XLSX.utils.aoa_to_sheet(rows);
        ws['!merges'] = merges; ws['!rows'] = rowHeights;
        ws['!cols'] = [
            { wch: 6 }, { wch: 14 }, { wch: 32 }, { wch: 20 }, { wch: 15 }, { wch: 42 }, { wch: 35 }, { wch: 35 }, { wch: 42 }, { wch: 16 }, { wch: 18 }, { wch: 16 }, { wch: 28 },
            { wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 10 }, { wch: 14 }, { wch: 10 }
        ];
        ws['!views'] = [{ state: 'frozen', xSplit: 3, ySplit: 3 }];
        
        ws['!pageSetup'] = { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0, footer: '&Cหน้า &P จาก &N' };
        ws['!margins'] = { left: 0.25, right: 0.25, top: 0.5, bottom: 0.5, header: 0.3, footer: 0.3 };
        
        return ws;
    };

    const buildInstructionSheet = () => {
        let rows = [];
        const sTitle = { font: { name: fontName, sz: 20, bold: true, color: { rgb: "2C3E50" } }, alignment: { vertical: "center" } };
        const sHead = { font: { name: fontName, sz: 16, bold: true, color: { rgb: "FFFFFF" } }, fill: { fgColor: { rgb: "34495E" } }, alignment: { vertical: "center" } };
        const sText = { font: { name: fontName, sz: 14 }, alignment: { vertical: "top" } };
        const sHighlight = { font: { name: fontName, sz: 14, bold: true, color: { rgb: "D35400" } }, alignment: { vertical: "top" } };

        rows.push([{ v: "📘 คู่มือการใช้งานระบบพิจารณาและจัดสรรงบประมาณ (ผง.1)", s: sTitle }, "", ""]);
        rows.push([]);
        rows.push([{ v: "การกรอกรหัสแหล่งเงิน (คอลัมน์ K)", s: sHead }, "", ""]);
        rows.push([{ v: "ให้พิมพ์ตัวเลขรหัสแหล่งเงิน หากมีหลายกองให้ใส่เครื่องหมาย = ตามด้วยยอดเงิน แล้วคั่นด้วยลูกน้ำ (,)", s: sText }, "", ""]);
        rows.push([{ v: "1 = รายหัว", s: sHighlight }, { v: "ตัวอย่างแหล่งเดียว:", s: sText }, { v: "พิมพ์ 1 (ระบบจะดึงยอดเงินทั้งหมดไปกองรายหัว)", s: sText }]);
        rows.push([{ v: "2 = พัฒนาผู้เรียน", s: sHighlight }, { v: "ตัวอย่างหลายแหล่ง:", s: sText }, { v: "พิมพ์ 1=5000, 2=3000 (แยกกอง 5,000 บ. และ 3,000 บ.)", s: sText }]);
        rows.push([{ v: "3 = รายได้สถานศึกษา", s: sHighlight }, "", ""]);
        rows.push([{ v: "4 = ผ้าป่า", s: sHighlight }, "", ""]);
        rows.push([{ v: "5 = ลูกเสือ", s: sHighlight }, "", ""]);
        rows.push([]);
        rows.push([{ v: "การกรอกรหัสประเภทงบ (คอลัมน์ L)", s: sHead }, "", ""]);
        rows.push([{ v: "1 = โครงการพัฒนาคุณภาพการศึกษา (เช่น ค่าย, กิจกรรมนักเรียน)", s: sHighlight }, "", ""]);
        rows.push([{ v: "2 = งบบริหารจัดการ / รายจ่ายประจำ (เช่น ซ่อมแซม, จัดซื้อวัสดุสำนักงาน)", s: sHighlight }, "", ""]);
        rows.push([]);
        rows.push([{ v: "การนำข้อมูลกลับเข้าสู่ระบบ (Import)", s: sHead }, "", ""]);
        rows.push([{ v: "1. จัดสรรงบประมาณในไฟล์ Excel นี้ให้เรียบร้อย", s: sText }, "", ""]);
        rows.push([{ v: "2. ไฮไลต์คลุมข้อมูลตั้งแต่ คอลัมน์ A (ลำดับ) จนถึง คอลัมน์ M (ข้อเสนอแนะแอดมิน) *เฉพาะส่วนที่เป็นข้อมูล ไม่เอาหัวตาราง", s: sText }, "", ""]);
        rows.push([{ v: "3. กด Copy (Ctrl+C) แล้วนำไปวางในหน้าต่าง นำเข้า (Bulk Import) บนระบบแผนงานเว็บ", s: sText }, "", ""]);
        
        const wsInst = XLSX.utils.aoa_to_sheet(rows);
        wsInst['!cols'] = [{ wch: 35 }, { wch: 20 }, { wch: 60 }];
        return wsInst;
    };

    const wsInst = buildInstructionSheet();
    XLSX.utils.book_append_sheet(wb, wsInst, "คู่มือการใช้งาน");

    const wsAll = buildStyledSheet(`ตารางพิจารณาอนุมัติหลักการ (ผง.1) - โครงการทั่วไป`, normalProjects, false);
    XLSX.utils.book_append_sheet(wb, wsAll, "ตารางตัดงบ_ทั่วไป");

    const wsCamp = buildStyledSheet(`ตารางพิจารณาอนุมัติหลักการ (ผง.1) - โครงการค่ายและงานวิชาการ`, campProjects, true);
    XLSX.utils.book_append_sheet(wb, wsCamp, "ค่ายและวิชาการ");

    if (attachmentsData.length > 0) {
        let attRows = []; let attMerges = [];
        const sHead = { font: { name: fontName, sz: 14, bold: true, color: { rgb: "FFFFFF" } }, fill: { fgColor: { rgb: "34495E" } }, alignment: { horizontal: "center", vertical: "center" }, border: borderThin };
        const sItem = { font: { name: fontName, sz: 12 }, border: borderThin };
        const sItemNum = { font: { name: fontName, sz: 12 }, alignment: { horizontal: "center" }, border: borderThin };

        attachmentsData.forEach(att => {
            let startRow = attRows.length;
            attRows.push([{ v: `เอกสารประกอบรายการที่ ${att.docNum}`, s: { font: { name: fontName, sz: 18, bold: true } } }, "", ""]);
            attMerges.push({ s: { r: startRow, c: 0 }, e: { r: startRow, c: 2 } });
            
            attRows.push([{ v: `อ้างอิงรหัส: [${att.project.id}] ${att.project.name}`, s: { font: { name: fontName, sz: 14, bold: true, color: { rgb: "2980B9" } } } }, "", ""]);
            attMerges.push({ s: { r: startRow+1, c: 0 }, e: { r: startRow+1, c: 2 } });
            
            attRows.push([{ v: "ลำดับ", s: sHead }, { v: "รายการ", s: sHead }, { v: "จำนวนเงิน (บาท)", s: sHead }]);
            
            if (att.project.items && att.project.items.length > 0) {
                att.project.items.forEach((it, idx) => {
                    let cleanAmount = Number(String(it.amount).replace(/[^\d.]/g, '')) || 0;
                    attRows.push([
                        { v: idx + 1, t: 'n', s: sItemNum }, { v: it.name, s: sItem },
                        { v: cleanAmount, t: 'n', s: { ...sItem, alignment: { horizontal: "right" }, numFmt: "#,##0.00" } }
                    ]);
                });
            }
            attRows.push(["", "", ""]); 
        });

        const wsAtt = XLSX.utils.aoa_to_sheet(attRows);
        wsAtt['!merges'] = attMerges; wsAtt['!cols'] = [{ wch: 8 }, { wch: 60 }, { wch: 20 }];
        wsAtt['!pageSetup'] = { paperSize: 9, orientation: 'portrait', footer: '&Cหน้า &P จาก &N' };
        XLSX.utils.book_append_sheet(wb, wsAtt, "เอกสารประกอบรายการ");
    }

    const buildLivestreamDashboardSheet = () => {
        const sBanner = { font: { name: fontName, sz: 18, bold: true, color: { rgb: "FFFFFF" } }, fill: { fgColor: { rgb: "1A252F" } }, alignment: { horizontal: "center", vertical: "center" } };
        const sSubBanner = { font: { name: fontName, sz: 14, bold: true, color: { rgb: "F39C12" } }, fill: { fgColor: { rgb: "2C3E50" } }, alignment: { horizontal: "center", vertical: "center" } };
        const sSectionTitle = { font: { name: fontName, sz: 15, bold: true, color: { rgb: "1F618D" } }, alignment: { horizontal: "left", vertical: "center" } };
        const sThProgress = { font: { name: fontName, sz: 13.5, bold: true, color: { rgb: "FFFFFF" } }, fill: { fgColor: { rgb: "D35400" } }, alignment: { horizontal: "center", vertical: "center", wrapText: true }, border: borderThin };
        const sTh = { font: { name: fontName, sz: 13.5, bold: true, color: { rgb: "FFFFFF" } }, fill: { fgColor: { rgb: "2980B9" } }, alignment: { horizontal: "center", vertical: "center", wrapText: true }, border: borderThin };
        const sThDeptDev = { font: { name: fontName, sz: 13, bold: true, color: { rgb: "FFFFFF" } }, fill: { fgColor: { rgb: "27AE60" } }, alignment: { horizontal: "center", vertical: "center", wrapText: true }, border: borderThin };
        const sThDeptRoutine = { font: { name: fontName, sz: 13, bold: true, color: { rgb: "FFFFFF" } }, fill: { fgColor: { rgb: "7F8C8D" } }, alignment: { horizontal: "center", vertical: "center", wrapText: true }, border: borderThin };
        const sTdCenter = { font: { name: fontName, sz: 14, bold: true, color: { rgb: "2C3E50" } }, alignment: { horizontal: "center", vertical: "center" }, border: borderThin };
        const sTdName = { font: { name: fontName, sz: 14, bold: true, color: { rgb: "2C3E50" } }, alignment: { horizontal: "left", vertical: "center" }, border: borderThin };
        const sTdInitBudget = { font: { name: fontName, sz: 15, bold: true, color: { rgb: "1F618D" } }, fill: { fgColor: { rgb: "FEF9E7" } }, alignment: { horizontal: "right", vertical: "center" }, numFmt: "#,##0.00", border: borderThin };
        const sTdUsed = { font: { name: fontName, sz: 15, bold: true, color: { rgb: "D35400" } }, alignment: { horizontal: "right", vertical: "center" }, numFmt: "#,##0.00", border: borderThin };
        const sTdRemain = { font: { name: fontName, sz: 16, bold: true, color: { rgb: "1E8449" } }, fill: { fgColor: { rgb: "EAFAF1" } }, alignment: { horizontal: "right", vertical: "center" }, numFmt: "#,##0.00;[Red]-#,##0.00;\"0.00\"", border: borderThin };
        const sTdHighlightWait = { font: { name: fontName, sz: 16, bold: true, color: { rgb: "C0392B" } }, fill: { fgColor: { rgb: "FDEDEC" } }, alignment: { horizontal: "right", vertical: "center" }, numFmt: "#,##0.00", border: borderThick };
        const sTdHighlightWaitCount = { font: { name: fontName, sz: 16, bold: true, color: { rgb: "C0392B" } }, fill: { fgColor: { rgb: "FDEDEC" } }, alignment: { horizontal: "center", vertical: "center" }, numFmt: "#,##0", border: borderThick };
        const sTdPct = { font: { name: fontName, sz: 14, bold: true, color: { rgb: "2C3E50" } }, alignment: { horizontal: "right", vertical: "center" }, numFmt: "0.00%", border: borderThin };
        const sTdMoneyNormal = { font: { name: fontName, sz: 13.5, color: { rgb: "2C3E50" } }, alignment: { horizontal: "right", vertical: "center" }, numFmt: "#,##0.00", border: borderThin };
        const sTotalRow = { font: { name: fontName, sz: 15, bold: true, color: { rgb: "2C3E50" } }, fill: { fgColor: { rgb: "D5F5E3" } }, alignment: { horizontal: "right", vertical: "center" }, numFmt: "#,##0.00;[Red]-#,##0.00;\"0.00\"", border: borderThick };
        const sTotalPct = { font: { name: fontName, sz: 15, bold: true, color: { rgb: "2C3E50" } }, fill: { fgColor: { rgb: "D5F5E3" } }, alignment: { horizontal: "right", vertical: "center" }, numFmt: "0.00%", border: borderThick };

        let dRows = []; let dMerges = []; let dHeights = [];

        dRows.push([{ v: `📺 กระดานรายงานผลการจัดสรรงบประมาณสด (Livestream Dashboard) ปีงบประมาณ 25${activeYear}`, s: sBanner }, "", "", "", "", "", "", "", "", "", ""]);
        dMerges.push({ s: { r: 0, c: 0 }, e: { r: 0, c: 10 } }); dHeights.push({ hpt: 38 });
        dRows.push([{ v: "⚡ แยกคำนวณสัดส่วน % ระหว่าง 'งบพัฒนาคุณภาพ (รหัส K=1)' และ 'งบบริหารจัดการ/รายจ่ายประจำ (รหัส K=2)' อัตโนมัติ", s: sSubBanner }, "", "", "", "", "", "", "", "", "", ""]);
        dMerges.push({ s: { r: 1, c: 0 }, e: { r: 1, c: 10 } }); dHeights.push({ hpt: 26 });
        dRows.push([]); dHeights.push({ hpt: 10 });

        dRows.push([{ v: "1. ติดตามความคืบหน้าการพิจารณาโครงการ (ตัดยอดเสนอขอเต็มจำนวนทันทีที่โครงการได้รับการจัดสรร)", s: sSectionTitle }, "", "", "", "", "", "", "", "", "", ""]);
        dMerges.push({ s: { r: 3, c: 0 }, e: { r: 3, c: 10 } }); dHeights.push({ hpt: 28 });

        dRows.push([
            { v: "สถานะการพิจารณาจัดสรร", s: sThProgress }, { v: "", s: sThProgress }, { v: "จำนวนโครงการ\n(โครงการ)", s: sThProgress },
            { v: "สัดส่วนโครงการ\n(%)", s: sThProgress }, { v: "ยอดเงินตามที่เสนอขอ\n(บาท)", s: sThProgress }, { v: "อนุมัติจัดสรรจริง\n(บาท)", s: sThProgress },
            { v: "ยอดที่ตัดลด/ทอนได้สะสม\n(เอาไปช่วยส่วนอื่นได้)", s: sThProgress }, { v: "การวิเคราะห์สถานะงบประมาณสด", s: sThProgress }, { v: "", s: sThProgress }, "", ""
        ]);
        dMerges.push({ s: { r: 4, c: 0 }, e: { r: 4, c: 1 } }); dMerges.push({ s: { r: 4, c: 7 }, e: { r: 4, c: 8 } }); dHeights.push({ hpt: 36 });

        const buildFormula = (col) => `SUM('ตารางตัดงบ_ทั่วไป'!${col}4:${col}500) + IFERROR(SUM('ค่ายและวิชาการ'!${col}4:${col}500), 0)`;
        const countFormula = (col, criteria) => `COUNTIF('ตารางตัดงบ_ทั่วไป'!${col}4:${col}500, "${criteria}") + IFERROR(COUNTIF('ค่ายและวิชาการ'!${col}4:${col}500, "${criteria}"), 0)`;
        const sumifFormula = (criteriaCol, criteria, sumCol) => `SUMIF('ตารางตัดงบ_ทั่วไป'!${criteriaCol}4:${criteriaCol}500, "${criteria}", 'ตารางตัดงบ_ทั่วไป'!${sumCol}4:${sumCol}500) + IFERROR(SUMIF('ค่ายและวิชาการ'!${criteriaCol}4:${criteriaCol}500, "${criteria}", 'ค่ายและวิชาการ'!${sumCol}4:${sumCol}500), 0)`;

        dRows.push([
            { v: "📋 โครงการที่เสนอขออนุมัติทั้งหมด (ตั้งต้น)", s: sTdName }, { v: "", s: sTdName },
            { f: `C7+C8`, t: 'n', s: sTdCenter }, { v: 1, t: 'n', s: sTdPct },
            { f: buildFormula('E'), t: 'n', s: sTdMoneyNormal }, { v: "-", s: sTdCenter }, { v: "-", s: sTdCenter },
            { v: "วงเงินคำขอตั้งต้นรวมทุกโครงการ", s: sTdCenter }, { v: "", s: sTdCenter }, "", ""
        ]);
        dMerges.push({ s: { r: 5, c: 0 }, e: { r: 5, c: 1 } }); dMerges.push({ s: { r: 5, c: 7 }, e: { r: 5, c: 8 } }); dHeights.push({ hpt: 28 });

        dRows.push([
            { v: "✅ พิจารณาจัดสรรเสร็จแล้ว (ระบุแหล่งเงินแล้ว)", s: sTdName }, { v: "", s: sTdName },
            { f: countFormula('T', 'จัดสรรแล้ว'), t: 'n', s: { ...sTdCenter, color: { rgb: "1E8449" } } },
            { f: `IF(C6>0, C7/C6, 0)`, t: 'n', s: sTdPct },
            { f: sumifFormula('T', 'จัดสรรแล้ว', 'E'), t: 'n', s: sTdMoneyNormal },
            { f: sumifFormula('T', 'จัดสรรแล้ว', 'J'), t: 'n', s: sTdUsed },
            { f: `E7-F7`, t: 'n', s: sTdRemain },
            { v: "ตัดยอดเสนอขอ (ช่อง E) ออกเต็มจำนวนแล้ว", s: { ...sTdCenter, font: { name: fontName, sz: 12.5, color: { rgb: "1E8449" } } } }, { v: "", s: sTdCenter }, "", ""
        ]);
        dMerges.push({ s: { r: 6, c: 0 }, e: { r: 6, c: 1 } }); dMerges.push({ s: { r: 6, c: 7 }, e: { r: 6, c: 8 } }); dHeights.push({ hpt: 30 });

        dRows.push([
            { v: "⏳ คงเหลือที่ยังไม่ได้จัดสรร (รอพิจารณา)", s: { ...sTdName, fill: { fgColor: { rgb: "FDEDEC" } }, font: { name: fontName, sz: 15, bold: true, color: { rgb: "C0392B" } }, border: borderThick } }, { v: "", s: { ...sTdName, fill: { fgColor: { rgb: "FDEDEC" } }, border: borderThick } },
            { f: countFormula('T', 'รอจัดสรร'), t: 'n', s: sTdHighlightWaitCount },
            { f: `IF(C6>0, C8/C6, 0)`, t: 'n', s: { ...sTdPct, fill: { fgColor: { rgb: "FDEDEC" } }, border: borderThick } },
            { f: sumifFormula('T', 'รอจัดสรร', 'E'), t: 'n', s: sTdHighlightWait },
            { v: "รอเคาะยอด", s: { ...sTdCenter, fill: { fgColor: { rgb: "FDEDEC" } }, border: borderThick } },
            { f: `F17-E8`, t: 'n', s: sTdRemain },
            { f: `IF(C8=0, "🎉 จัดสรรครบทุกโครงการแล้ว!", IF(F17>=E8, "✅ งบคงเหลือพอจ่ายที่เหลือได้เต็ม 100%", "⚠️ งบเหลือไม่พอคำขอที่เหลือ (ต้องตัดลดตามช่อง G)"))`, t: 's', s: { ...sTdCenter, fill: { fgColor: { rgb: "FEF9E7" } }, border: borderThick } }, { v: "", s: { ...sTdCenter, fill: { fgColor: { rgb: "FEF9E7" } }, border: borderThick } }, "", ""
        ]);
        dMerges.push({ s: { r: 7, c: 0 }, e: { r: 7, c: 1 } }); dMerges.push({ s: { r: 7, c: 7 }, e: { r: 7, c: 8 } }); dHeights.push({ hpt: 34 });

        dRows.push([]); dHeights.push({ hpt: 12 });

        dRows.push([{ v: "2. สรุปวงเงินงบประมาณทั้งหมด ยอดจัดสรร (แยกงบพัฒนา / งบบริหารจัดการ) และยอดคงเหลือสุทธิ (5 แหล่งงบประมาณ)", s: sSectionTitle }, "", "", "", "", "", "", "", "", "", ""]);
        dMerges.push({ s: { r: 9, c: 0 }, e: { r: 9, c: 10 } }); dHeights.push({ hpt: 28 });

        dRows.push([
            { v: "รหัส", s: sTh }, { v: "ประเภทแหล่งงบประมาณ", s: sTh }, { v: "งบประมาณตั้งต้นที่มีทั้งหมด\n(พิมพ์แก้ช่องสีเหลืองได้)", s: sTh },
            { v: "จัดสรร: งบพัฒนาคุณภาพ\n(รหัส K=1)", s: sTh }, { v: "จัดสรร: งบบริหาร/ประจำ\n(รหัส K=2)", s: sTh },
            { v: "คงเหลือสุทธิ (บาท)\n(หากติดลบจะแสดงสีแดง)", s: sTh }, { v: "ร้อยละที่ใช้ไปรวม (%)", s: sTh }, { v: "สถานะงบประมาณ", s: sTh }, "", "", ""
        ]);
        dHeights.push({ hpt: 36 });

        const buildSplitFormula = (col, kType) => `SUMIFS('ตารางตัดงบ_ทั่วไป'!${col}4:${col}500, 'ตารางตัดงบ_ทั่วไป'!L4:L500, "${kType}") + IFERROR(SUMIFS('ค่ายและวิชาการ'!${col}4:${col}500, 'ค่ายและวิชาการ'!L4:L500, "${kType}"), 0)`;

        fundList.forEach((f, idx) => {
            let rNum = 12 + idx;
            dRows.push([
                { v: `รหัส ${f.code}`, s: sTdCenter }, { v: f.name, s: sTdName }, { v: f.initBudget, t: 'n', s: sTdInitBudget },
                { f: buildSplitFormula(f.col, "1"), t: 'n', s: sTdMoneyNormal },
                { f: buildSplitFormula(f.col, "2"), t: 'n', s: sTdMoneyNormal },
                { f: `C${rNum}-(D${rNum}+E${rNum})`, t: 'n', s: sTdRemain },
                { f: `IF(C${rNum}>0, (D${rNum}+E${rNum})/C${rNum}, 0)`, t: 'n', s: sTdPct },
                { f: `IF(F${rNum}<0, "❌ งบติดลบ! (เกินวงเงิน)", IF((D${rNum}+E${rNum})=0, "⚪ ยังไม่จัดสรร", "✅ งบเพียงพอ"))`, t: 's', s: sTdCenter }, "", "", ""
            ]);
            dHeights.push({ hpt: 30 });
        });

        dRows.push([
            { v: "รวมงบประมาณทั้ง 5 แหล่งเงิน", s: { ...sTotalRow, alignment: { horizontal: "center", vertical: "center" } } }, { v: "", s: sTotalRow },
            { f: `SUM(C12:C16)`, t: 'n', s: sTotalRow }, { f: `SUM(D12:D16)`, t: 'n', s: sTotalRow }, { f: `SUM(E12:E16)`, t: 'n', s: sTotalRow },
            { f: `SUM(F12:F16)`, t: 'n', s: sTotalRow }, { f: `IF(C17>0, (D17+E17)/C17, 0)`, t: 'n', s: sTotalPct },
            { f: `IF(F17<0, "❌ ภาพรวมเกินวงเงิน!", "✅ ภาพรวมสมดุล")`, t: 's', s: { ...sTotalRow, alignment: { horizontal: "center", vertical: "center" } } }, "", "", ""
        ]);
        dMerges.push({ s: { r: 16, c: 0 }, e: { r: 16, c: 1 } }); dHeights.push({ hpt: 32 });
        dRows.push([]); dHeights.push({ hpt: 12 });

        const deptsList = [{ code: "01", name: "1. กลุ่มบริหารวิชาการ" }, { code: "02", name: "2. กลุ่มบริหารงบประมาณ" }, { code: "03", name: "3. กลุ่มบริหารงานบุคคล" }, { code: "04", name: "4. กลุ่มบริหารทั่วไป" }];

        const countDeptFormula = (deptCode, typeCode) => `COUNTIFS('ตารางตัดงบ_ทั่วไป'!S4:S500, "${deptCode}", 'ตารางตัดงบ_ทั่วไป'!L4:L500, "${typeCode}") + IFERROR(COUNTIFS('ค่ายและวิชาการ'!S4:S500, "${deptCode}", 'ค่ายและวิชาการ'!L4:L500, "${typeCode}"), 0)`;
        const sumDeptFundFormula = (fundCol, deptCode, typeCode) => `SUMIFS('ตารางตัดงบ_ทั่วไป'!${fundCol}4:${fundCol}500, 'ตารางตัดงบ_ทั่วไป'!S4:S500, "${deptCode}", 'ตารางตัดงบ_ทั่วไป'!L4:L500, "${typeCode}") + IFERROR(SUMIFS('ค่ายและวิชาการ'!${fundCol}4:${fundCol}500, 'ค่ายและวิชาการ'!S4:S500, "${deptCode}", 'ค่ายและวิชาการ'!L4:L500, "${typeCode}"), 0)`;
        const countDeptWaitFormula = (deptCode, typeCode) => `COUNTIFS('ตารางตัดงบ_ทั่วไป'!S4:S500, "${deptCode}", 'ตารางตัดงบ_ทั่วไป'!L4:L500, "${typeCode}", 'ตารางตัดงบ_ทั่วไป'!T4:T500, "รอจัดสรร") + IFERROR(COUNTIFS('ค่ายและวิชาการ'!S4:S500, "${deptCode}", 'ค่ายและวิชาการ'!L4:L500, "${typeCode}", 'ค่ายและวิชาการ'!T4:T500, "รอจัดสรร"), 0)`;
        const sumDeptWaitFormula = (deptCode, typeCode) => `SUMIFS('ตารางตัดงบ_ทั่วไป'!E4:E500, 'ตารางตัดงบ_ทั่วไป'!S4:S500, "${deptCode}", 'ตารางตัดงบ_ทั่วไป'!L4:L500, "${typeCode}", 'ตารางตัดงบ_ทั่วไป'!T4:T500, "รอจัดสรร") + IFERROR(SUMIFS('ค่ายและวิชาการ'!E4:E500, 'ค่ายและวิชาการ'!S4:S500, "${deptCode}", 'ค่ายและวิชาการ'!L4:L500, "${typeCode}", 'ค่ายและวิชาการ'!T4:T500, "รอจัดสรร"), 0)`;

        const appendDeptBreakdownTable = (sectionTitleText, typeCodeStr, headerStyle) => {
            dRows.push([{ v: sectionTitleText, s: sSectionTitle }, "", "", "", "", "", "", "", "", "", ""]);
            dMerges.push({ s: { r: dRows.length - 1, c: 0 }, e: { r: dRows.length - 1, c: 10 } }); dHeights.push({ hpt: 28 });

            dRows.push([
                { v: "กลุ่มบริหารงาน", s: headerStyle }, { v: "จำนวน\nโครงการ", s: headerStyle }, { v: "1. รายหัว\n(บาท)", s: headerStyle }, { v: "2. พัฒนาผู้เรียน\n(บาท)", s: headerStyle },
                { v: "3. รายได้\n(บาท)", s: headerStyle }, { v: "4. ผ้าป่า\n(บาท)", s: headerStyle }, { v: "5. ลูกเสือ\n(บาท)", s: headerStyle }, { v: "รวมงบที่ได้รับ\nจัดสรร (บาท)", s: headerStyle },
                { v: "คิดเป็นร้อยละ (%)\n(เฉพาะหมวดนี้)", s: headerStyle }, { v: "⏳ เหลือรอจัดสรร\n(โครงการ)", s: sThProgress }, { v: "⏳ ยอดขอที่เหลือ\nรอจัดสรร (บาท)", s: sThProgress }
            ]);
            dHeights.push({ hpt: 36 });

            let firstDataR = dRows.length + 1; let lastDataR = firstDataR + 3; let sumR = lastDataR + 1;

            deptsList.forEach((d, idx) => {
                let rNum = firstDataR + idx;
                dRows.push([
                    { v: d.name, s: sTdName },
                    { f: countDeptFormula(d.code, typeCodeStr), t: 'n', s: sTdCenter },
                    { f: sumDeptFundFormula('N', d.code, typeCodeStr), t: 'n', s: sTdMoneyNormal },
                    { f: sumDeptFundFormula('O', d.code, typeCodeStr), t: 'n', s: sTdMoneyNormal },
                    { f: sumDeptFundFormula('P', d.code, typeCodeStr), t: 'n', s: sTdMoneyNormal },
                    { f: sumDeptFundFormula('Q', d.code, typeCodeStr), t: 'n', s: sTdMoneyNormal },
                    { f: sumDeptFundFormula('R', d.code, typeCodeStr), t: 'n', s: sTdMoneyNormal },
                    { f: `SUM(C${rNum}:G${rNum})`, t: 'n', s: sTdUsed },
                    { f: `IF($H$${sumR}>0, H${rNum}/$H$${sumR}, 0)`, t: 'n', s: sTdPct },
                    { f: countDeptWaitFormula(d.code, typeCodeStr), t: 'n', s: { ...sTdCenter, fill: { fgColor: { rgb: "FDEDEC" } }, color: { rgb: "C0392B" } } },
                    { f: sumDeptWaitFormula(d.code, typeCodeStr), t: 'n', s: { ...sTdMoneyNormal, fill: { fgColor: { rgb: "FDEDEC" } }, font: { name: fontName, sz: 13.5, bold: true, color: { rgb: "C0392B" } } } }
                ]);
                dHeights.push({ hpt: 30 });
            });

            dRows.push([
                { v: "รวมทั้งสิ้น", s: { ...sTotalRow, alignment: { horizontal: "center", vertical: "center" } } }, { f: `SUM(B${firstDataR}:B${lastDataR})`, t: 'n', s: { ...sTotalRow, alignment: { horizontal: "center", vertical: "center" }, numFmt: "#,##0" } },
                { f: `SUM(C${firstDataR}:C${lastDataR})`, t: 'n', s: sTotalRow }, { f: `SUM(D${firstDataR}:D${lastDataR})`, t: 'n', s: sTotalRow }, { f: `SUM(E${firstDataR}:E${lastDataR})`, t: 'n', s: sTotalRow },
                { f: `SUM(F${firstDataR}:F${lastDataR})`, t: 'n', s: sTotalRow }, { f: `SUM(G${firstDataR}:G${lastDataR})`, t: 'n', s: sTotalRow }, { f: `SUM(H${firstDataR}:H${lastDataR})`, t: 'n', s: sTotalRow },
                { f: `SUM(I${firstDataR}:I${lastDataR})`, t: 'n', s: sTotalPct }, { f: `SUM(J${firstDataR}:J${lastDataR})`, t: 'n', s: sTdHighlightWaitCount }, { f: `SUM(K${firstDataR}:K${lastDataR})`, t: 'n', s: sTdHighlightWait }
            ]);
            dHeights.push({ hpt: 32 });
        };

        appendDeptBreakdownTable("3.1 สรุปงบประมาณจำแนกตาม 4 กลุ่มบริหารงาน - เฉพาะ [งบพัฒนาคุณภาพการศึกษา] (รหัส K = 1)", "1", sThDeptDev);
        dRows.push([]); dHeights.push({ hpt: 12 });
        appendDeptBreakdownTable("3.2 สรุปงบประมาณจำแนกตาม 4 กลุ่มบริหารงาน - เฉพาะ [งบบริหารจัดการ / รายจ่ายประจำ] (รหัส K = 2)", "2", sThDeptRoutine);

        const wsDash = XLSX.utils.aoa_to_sheet(dRows);
        wsDash['!merges'] = dMerges; wsDash['!rows'] = dHeights;
        wsDash['!cols'] = [{ wch: 28 }, { wch: 15 }, { wch: 20 }, { wch: 20 }, { wch: 22 }, { wch: 20 }, { wch: 22 }, { wch: 22 }, { wch: 16 }, { wch: 18 }, { wch: 22 }];
        wsDash['!pageSetup'] = { paperSize: 9, orientation: 'landscape', footer: '&Cหน้า &P จาก &N' };
        
        return wsDash;
    };

    const wsDashboard = buildLivestreamDashboardSheet();
    XLSX.utils.book_append_sheet(wb, wsDashboard, "Dashboard_จอประชุม");

    // ========================================================
    // 🌟 ส่วนที่เพิ่มใหม่: แผนการใช้จ่ายงบประมาณ (Cash Flow)
    // ========================================================
    const buildCashFlowSheet = (aYear) => {
        const fontName = "TH Sarabun New";
        const borderThin = { top: { style: "thin", color: { rgb: "000000" } }, bottom: { style: "thin", color: { rgb: "000000" } }, left: { style: "thin", color: { rgb: "000000" } }, right: { style: "thin", color: { rgb: "000000" } } };
        
        const styleTitle = { font: { name: fontName, sz: 16, bold: true, color: { rgb: "2C3E50" } }, alignment: { horizontal: "left", vertical: "center" } };
        const styleHeader = { font: { name: fontName, sz: 14, bold: true, color: { rgb: "FFFFFF" } }, fill: { fgColor: { rgb: "9B59B6" } }, alignment: { horizontal: "center", vertical: "center", wrapText: true }, border: borderThin };
        const styleCellCenter = { font: { name: fontName, sz: 14, bold: true, color: { rgb: "000000" } }, alignment: { horizontal: "center", vertical: "center" }, border: borderThin };
        const styleCellLeft = { font: { name: fontName, sz: 14, bold: true, color: { rgb: "000000" } }, alignment: { horizontal: "left", vertical: "center" }, border: borderThin };
        const styleCellMoney = { font: { name: fontName, sz: 14 }, alignment: { horizontal: "right", vertical: "center" }, numFmt: "#,##0", border: borderThin };
        const styleFooterTotal = { font: { name: fontName, sz: 14, bold: true, color: { rgb: "000000" } }, fill: { fgColor: { rgb: "E8DAEF" } }, alignment: { horizontal: "center", vertical: "center" }, border: borderThin };
        const styleFooterMoney = { font: { name: fontName, sz: 14, bold: true, color: { rgb: "000000" } }, fill: { fgColor: { rgb: "E8DAEF" } }, alignment: { horizontal: "right", vertical: "center" }, numFmt: "#,##0", border: borderThin };
        
        let cRows = []; let cMerges = []; let cHeights = [];
        let py = parseInt(aYear, 10);
        let prevY = py - 1;
        
        cRows.push([{ v: `แผนการใช้จ่ายงบประมาณ (เฉพาะโครงการพัฒนาคุณภาพการศึกษา) - ปีงบประมาณ ${py}`, s: styleTitle }, "", "", "", "", "", ""]);
        cMerges.push({ s: { r: 0, c: 0 }, e: { r: 0, c: 6 } });
        cHeights.push({ hpt: 30 });
        
        cRows.push([
            { v: "ที่", s: styleHeader }, 
            { v: "แหล่งงบประมาณ", s: styleHeader }, 
            { v: "งบประมาณ\nที่ได้รับจัดสรร", s: styleHeader }, 
            { v: "แผนการใช้จ่ายงบประมาณ", s: styleHeader }, "", "", ""
        ]);
        cMerges.push({ s: { r: 1, c: 0 }, e: { r: 2, c: 0 } });
        cMerges.push({ s: { r: 1, c: 1 }, e: { r: 2, c: 1 } });
        cMerges.push({ s: { r: 1, c: 2 }, e: { r: 2, c: 2 } });
        cMerges.push({ s: { r: 1, c: 3 }, e: { r: 1, c: 6 } });
        cHeights.push({ hpt: 30 });

        cRows.push([
            "", "", "", 
            { v: `ไตรมาส 1\n(ต.ค.-ธ.ค.${prevY})`, s: styleHeader },
            { v: `ไตรมาส 2\n(ม.ค.-มี.ค.${py})`, s: styleHeader },
            { v: `ไตรมาส 3\n(เม.ย.-มิ.ย.${py})`, s: styleHeader },
            { v: `ไตรมาส 4\n(ก.ค.-ก.ย.${py})`, s: styleHeader }
        ]);
        cHeights.push({ hpt: 40 });

        const funds = [
            { code: "1", name: "อุดหนุนรายหัว", col: "N" },
            { code: "2", name: "กิจกรรมพัฒนาผู้เรียน", col: "O" },
            { code: "3", name: "รายได้สถานศึกษา", col: "P" },
            { code: "4", name: `รายได้สถานศึกษา (ผ้าป่า ${py})`, col: "Q" },
            { code: "5", name: "ลูกเสือ", col: "R" }
        ];

        // สูตรนี้จะดึงยอดเฉพาะ K=1 และแยกตามไตรมาส (1,2,3,4) + จับไตรมาส 5 มาหาร 4
        const buildQFormula = (fCol, qVal) => `SUMIFS('ตารางตัดงบ_ทั่วไป'!${fCol}4:${fCol}500, 'ตารางตัดงบ_ทั่วไป'!L4:L500, "1", 'ตารางตัดงบ_ทั่วไป'!U4:U500, "${qVal}") + IFERROR(SUMIFS('ค่ายและวิชาการ'!${fCol}4:${fCol}500, 'ค่ายและวิชาการ'!L4:L500, "1", 'ค่ายและวิชาการ'!U4:U500, "${qVal}"), 0) + ((SUMIFS('ตารางตัดงบ_ทั่วไป'!${fCol}4:${fCol}500, 'ตารางตัดงบ_ทั่วไป'!L4:L500, "1", 'ตารางตัดงบ_ทั่วไป'!U4:U500, "5") + IFERROR(SUMIFS('ค่ายและวิชาการ'!${fCol}4:${fCol}500, 'ค่ายและวิชาการ'!L4:L500, "1", 'ค่ายและวิชาการ'!U4:U500, "5"), 0)) / 4)`;

        funds.forEach((f, idx) => {
            let rowNum = idx + 4; // แถวใน Excel (เริ่มที่ 4)
            cRows.push([
                { v: idx + 1, t: 'n', s: styleCellCenter },
                { v: f.name, s: styleCellLeft },
                { f: `SUM(D${rowNum}:G${rowNum})`, t: 'n', s: styleCellMoney },
                { f: buildQFormula(f.col, "1"), t: 'n', s: styleCellMoney },
                { f: buildQFormula(f.col, "2"), t: 'n', s: styleCellMoney },
                { f: buildQFormula(f.col, "3"), t: 'n', s: styleCellMoney },
                { f: buildQFormula(f.col, "4"), t: 'n', s: styleCellMoney }
            ]);
            cHeights.push({ hpt: 25 });
        });

        let totalRowIdx = funds.length + 4;
        cRows.push([
            { v: "รวม", s: styleFooterTotal }, "", 
            { f: `SUM(C4:C${totalRowIdx-1})`, t: 'n', s: styleFooterMoney },
            { f: `SUM(D4:D${totalRowIdx-1})`, t: 'n', s: styleFooterMoney },
            { f: `SUM(E4:E${totalRowIdx-1})`, t: 'n', s: styleFooterMoney },
            { f: `SUM(F4:F${totalRowIdx-1})`, t: 'n', s: styleFooterMoney },
            { f: `SUM(G4:G${totalRowIdx-1})`, t: 'n', s: styleFooterMoney }
        ]);
        cMerges.push({ s: { r: totalRowIdx - 1, c: 0 }, e: { r: totalRowIdx - 1, c: 1 } });
        cHeights.push({ hpt: 30 });

        let pctRowIdx = totalRowIdx + 1;
        cRows.push([
            { v: "ร้อยละ", s: styleFooterTotal }, "",
            { v: 100, t: 'n', s: styleFooterTotal },
            { f: `IF(C${totalRowIdx}>0, ROUND(D${totalRowIdx}/C${totalRowIdx}*100, 0), 0)`, t: 'n', s: styleFooterMoney },
            { f: `IF(C${totalRowIdx}>0, ROUND(E${totalRowIdx}/C${totalRowIdx}*100, 0), 0)`, t: 'n', s: styleFooterMoney },
            { f: `IF(C${totalRowIdx}>0, ROUND(F${totalRowIdx}/C${totalRowIdx}*100, 0), 0)`, t: 'n', s: styleFooterMoney },
            { f: `IF(C${totalRowIdx}>0, ROUND(G${totalRowIdx}/C${totalRowIdx}*100, 0), 0)`, t: 'n', s: styleFooterMoney }
        ]);
        cMerges.push({ s: { r: pctRowIdx - 1, c: 0 }, e: { r: pctRowIdx - 1, c: 1 } });
        cHeights.push({ hpt: 30 });

        const wsCashFlow = XLSX.utils.aoa_to_sheet(cRows);
        wsCashFlow['!merges'] = cMerges; 
        wsCashFlow['!rows'] = cHeights;
        wsCashFlow['!cols'] = [{ wch: 6 }, { wch: 30 }, { wch: 18 }, { wch: 18 }, { wch: 18 }, { wch: 18 }, { wch: 18 }];
        return wsCashFlow;
    };

    const wsCashFlow = buildCashFlowSheet(activeYear);
    XLSX.utils.book_append_sheet(wb, wsCashFlow, "แผนการใช้จ่ายงบประมาณ");
    // ========================================================

    XLSX.writeFile(wb, `ตารางตัดงบ_ผง1_พร้อมจอ_Livestream_${new Date().getTime()}.xlsx`);
}

// ==========================================
// 🌟 อัปเดตฟังก์ชัน Bulk Import (รองรับคอลัมน์ลำดับด้านหน้าสุด)
// ==========================================
function processBulkPastedData() {
    const rawData = document.getElementById('bulk-paste-area').value.trim();
    if (!rawData) { showAppSwal("กรุณาวางข้อมูลก่อนครับ"); return; }

    const rows = rawData.split('\n');
    let parsedData = [];

    rows.forEach(r => {
        const cols = r.split('\t');
        // 🌟 ตรวจสอบว่าคอลัมน์ที่ 2 (Index 1) คือ รหัสโครงการ (เพราะ Index 0 คือ ลำดับ)
        if (cols.length >= 11 && /^\d{2}-\d{2}/.test((cols[1] || "").trim())) {
            
            // 🌟 เลื่อน Index ให้ตรงกับตารางใหม่ (J = 9, K = 10, L = 11, M = 12)
            let rawBudget = (cols[9] || "").trim().replace(/,/g, '');
            let rawSourceCode = (cols[10] || "").trim();
            let fullSourceName = parseFundingSourceCode(rawSourceCode);

            let projTypeStr = "โครงการพัฒนาคุณภาพ";
            let commentText = "";
            
            if (cols.length >= 13) {
                let rawType = (cols[11] || "").trim();
                projTypeStr = (rawType === "2" || rawType.includes("บริหาร") || rawType.includes("ประจำ")) ? "งบบริหารจัดการ/ประจำ" : "โครงการพัฒนาคุณภาพ";
                commentText = cols[12] ? cols[12].trim() : "";
            } else if (cols.length >= 12) {
                commentText = cols[11] ? cols[11].trim() : "";
            }

            parsedData.push({
                id: cols[1].trim(), // รหัสโครงการคือคอลัมน์ B (Index 1)
                budget: rawBudget,
                source: fullSourceName,
                projectType: projTypeStr,
                comment: commentText,
                startMonth: "",
                endMonth: ""
            });
        }
    });

    if (parsedData.length === 0) {
        showAppSwal("ไม่พบแถวข้อมูลโครงการที่ถูกต้อง กรุณาก๊อปปี้ตั้งแต่คอลัมน์ A (ลำดับ) ถึงคอลัมน์ M (ข้อเสนอแนะแอดมิน) มาวางครับ");
        return;
    }

    let previewLines = parsedData.slice(0, 5).map(p => 
        `<div style="background:#f9fbfc; border-left:4px solid #3498db; padding:8px; margin-bottom:5px; border-radius:4px; text-align:left;">
            <strong style="color:#2c3e50;">[${p.id}]</strong> งบ <strong style="color:#e67e22;">${Number(p.budget || 0).toLocaleString()} ฿</strong><br>
            <span style="font-size:0.85rem; color:#7f8c8d;">${p.source || 'ไม่ระบุ'} | ${p.projectType}</span>
         </div>`
    ).join('');
    
    if (parsedData.length > 5) {
        previewLines += `<div style="text-align:center; color:#95a5a6; font-size:0.9rem; margin-top:10px;">...และอีก ${parsedData.length - 5} โครงการ</div>`;
    }

    // ใช้ SweetAlert2 แทน confirm ธรรมดา
    Swal.fire({
        title: 'ตรวจสอบความถูกต้อง',
        html: `<div style="font-size:1.1rem; color:#27ae60; font-weight:bold; margin-bottom:15px;">อ่านข้อมูลสำเร็จ ${parsedData.length} โครงการ</div>
               <div style="font-size:0.9rem; color:#d35400; font-weight:bold; text-align:left; margin-bottom:5px;">ตัวอย่างการดึงข้อมูล 5 รายการแรก:</div>
               ${previewLines}
               <div style="margin-top:20px; font-size:0.95rem; color:#c0392b; font-weight:bold;">
                  หากกดยืนยัน ระบบจะบันทึกข้อมูลและส่ง LINE แจ้งเตือนทันที!
               </div>`,
        icon: 'info',
        showCancelButton: true,
        confirmButtonColor: '#27ae60',
        cancelButtonColor: '#bdc3c7',
        confirmButtonText: 'ยืนยันและส่งแจ้งเตือน',
        cancelButtonText: 'ยกเลิก',
        customClass: { container: 'kanit-font' }
    }).then((result) => {
        if (result.isConfirmed) {
            const btn = document.getElementById('btn-process-bulk');
            if (btn) {
                btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> กำลังประมวลผล...'; 
                btn.disabled = true;
            }

            Swal.fire({
                title: 'กำลังประมวลผลและส่ง LINE...',
                allowOutsideClick: false,
                didOpen: () => Swal.showLoading(),
                customClass: { container: 'kanit-font' }
            });

            google.script.run
              .withSuccessHandler(function(res) {
                  Swal.fire('สำเร็จ!', res.message, 'success').then(() => {
                      const modal = document.getElementById('bulkImportModal');
                      if (modal) modal.remove();
                      if(typeof loadPendingApprovals === 'function') loadPendingApprovals();
                      else location.reload();
                  });
              })
              .withFailureHandler(function(err) {
                  Swal.fire('ผิดพลาด', err.message, 'error');
                  if (btn) {
                      btn.innerHTML = '<i class="fas fa-magic"></i> ประมวลผลและส่งไลน์แจ้งเตือน'; 
                      btn.disabled = false;
                  }
              })
              .processSmartBulkScreening(parsedData);
        }
    });
}

// 🌟 ตัวดักจับเพื่อแทรกปุ่มลงไปในหน้า "พิจารณาโครงการ" (ด่าน Admin) อัตโนมัติ
document.addEventListener("DOMContentLoaded", function() {
    // รอดูว่าตารางโหลดเสร็จเมื่อไหร่ แล้วเอาปุ่มไปแปะข้างบน
    const checkExist = setInterval(function() {
       const section = document.getElementById('section-admin-screening');
       if (section && !document.getElementById('btn-export-doc-screening')) {
          const btnHtml = `<button id="btn-export-doc-screening" onclick="exportScreeningData()" style="margin-bottom:15px; background:#2980b9; color:white; border:none; padding:8px 15px; border-radius:6px; cursor:pointer; font-family:'Kanit'; font-weight:bold; box-shadow:0 2px 4px rgba(0,0,0,0.1);"><i class="fas fa-robot"></i> อ่านไฟล์ Docs สร้างตารางตัดงบ (Excel)</button>`;
          section.insertAdjacentHTML('afterbegin', btnHtml);
          clearInterval(checkExist);
       }
    }, 1000);
});

  function toggleOtherSource() {
    const select = document.getElementById('budgetSourceSelect');
    const otherInput = document.getElementById('budgetSourceOther');
    if(select && select.value === 'other') { otherInput.style.display = 'block'; } else if(otherInput) { otherInput.style.display = 'none'; }
  }

// ==========================================
  // 🌟 ระบบเพิ่มแหล่งงบประมาณแบบแยกยอดเงิน (Dynamic Funding Rows)
  // ==========================================
  function addFundingRow(sourceVal = "", amountVal = "") {
      const container = document.getElementById('dynamic-funding-container');
      const rowId = 'fund-row-' + Date.now() + Math.floor(Math.random()*1000);
      
      const row = document.createElement('div');
      row.id = rowId;
      row.className = 'funding-row-item';
      row.style.cssText = "display: flex; gap: 10px; margin-bottom: 8px; align-items: center;";
      
      // เช็คว่าเป็นตัวเลือก "อื่นๆ" หรือไม่
      let isCustom = sourceVal !== '' && !['เงินอุดหนุนรายหัว','เงินรายได้สถานศึกษา','เงินค่ากิจกรรมพัฒนาผู้เรียน'].includes(sourceVal);
      let displaySelect = isCustom ? 'other' : sourceVal;
      
      row.innerHTML = `
          <select class="dyn-source-select" onchange="checkOtherSource('${rowId}')" style="flex: 2; padding: 8px; border: 1px solid #ccc; border-radius: 4px; font-family: 'Kanit';">
              <option value="">-- เลือกแหล่งงบ --</option>
              <option value="เงินอุดหนุนรายหัว" ${displaySelect==='เงินอุดหนุนรายหัว'?'selected':''}>เงินอุดหนุนรายหัว</option>
              <option value="เงินรายได้สถานศึกษา" ${displaySelect==='เงินรายได้สถานศึกษา'?'selected':''}>เงินรายได้สถานศึกษา</option>
              <option value="เงินค่ากิจกรรมพัฒนาผู้เรียน" ${displaySelect==='เงินค่ากิจกรรมพัฒนาผู้เรียน'?'selected':''}>เงินค่ากิจกรรมพัฒนาผู้เรียน</option>
              <option value="other" ${displaySelect==='other'?'selected':''}>อื่น ๆ (ระบุ)</option>
          </select>
          <input type="text" class="dyn-source-other" placeholder="พิมพ์ชื่อแหล่งเงิน..." value="${isCustom ? sourceVal : ''}" style="flex: 1.5; padding: 8px; border: 1px solid #ccc; border-radius: 4px; font-family: 'Kanit'; display: ${isCustom ? 'block' : 'none'};">
          <input type="number" class="dyn-amount-input" placeholder="ยอดเงิน (บาท)" value="${amountVal}" oninput="calcTotalAllocated()" style="flex: 1.5; padding: 8px; text-align: right; border: 1px solid #ccc; border-radius: 4px; font-family: 'Kanit';">
          <button type="button" onclick="document.getElementById('${rowId}').remove(); calcTotalAllocated();" style="background:#e74c3c; color:white; border:none; padding:8px 12px; border-radius:4px; cursor:pointer;" title="ลบแถวนี้"><i class="fas fa-trash"></i></button>
      `;
      container.appendChild(row);
      calcTotalAllocated();
  }


  function checkOtherSource(rowId) {
      const row = document.getElementById(rowId);
      const sel = row.querySelector('.dyn-source-select');
      const other = row.querySelector('.dyn-source-other');
      other.style.display = sel.value === 'other' ? 'block' : 'none';
      calcTotalAllocated();
  }


  function calcTotalAllocated() {
      let total = 0;
      let sourceArray = [];
      document.querySelectorAll('.funding-row-item').forEach(row => {
          let amt = Number(row.querySelector('.dyn-amount-input').value) || 0;
          let sel = row.querySelector('.dyn-source-select').value;
          let srcName = sel === 'other' ? row.querySelector('.dyn-source-other').value.trim() : sel;
          
          if (srcName && amt > 0) {
              total += amt;
              // จัดฟอร์แมตให้หลังบ้านอ่านง่าย เช่น "เงินรายหัว=20000"
              sourceArray.push(`${srcName}=${amt}`); 
          }
      });
      
      document.getElementById('total-allocated-display').innerText = total.toLocaleString();
      document.getElementById('hidden-approved-budget').value = total;
      document.getElementById('hidden-budget-source').value = sourceArray.join(', '); // กลายเป็น "เงินรายหัว=20000, รายได้=5000"
  }

  function openScreeningModal(projectId) {
    document.getElementById('screen-id').value = projectId;
    
    const form = document.getElementById('screeningForm');
    form.reset(); 
    
    // 🌟 ล้างตารางแหล่งเงินเดิมออกให้หมดก่อน
    const dynamicContainer = document.getElementById('dynamic-funding-container');
    if (dynamicContainer) dynamicContainer.innerHTML = ''; 
    
    // 🌟 สร้าง Dropdown รายชื่อเดือน พร้อมปีงบประมาณอัตโนมัติ
    let pYear = parseInt(projectId.substring(0, 2), 10);
    if (!isNaN(pYear)) {
       let fYear = 2500 + pYear;
       let optionsHtml = '<option value="">-- เลือกเดือน --</option>';
       const months = [
         { name: "ตุลาคม", y: fYear - 1 }, { name: "พฤศจิกายน", y: fYear - 1 }, { name: "ธันวาคม", y: fYear - 1 },
         { name: "มกราคม", y: fYear }, { name: "กุมภาพันธ์", y: fYear }, { name: "มีนาคม", y: fYear },
         { name: "เมษายน", y: fYear }, { name: "พฤษภาคม", y: fYear }, { name: "มิถุนายน", y: fYear },
         { name: "กรกฎาคม", y: fYear }, { name: "สิงหาคม", y: fYear }, { name: "กันยายน", y: fYear }
       ];
       months.forEach(m => { optionsHtml += `<option value="${m.name} ${m.y}">${m.name} ${m.y}</option>`; });
       
       const startDateElem = document.getElementById('screen-start-date');
       const endDateElem = document.getElementById('screen-end-date');
       if(startDateElem) startDateElem.innerHTML = optionsHtml;
       if(endDateElem) endDateElem.innerHTML = optionsHtml;
    }

    // โชว์สถานะกำลังโหลด
    const titleDisplay = document.getElementById('screening-project-id');
    if(titleDisplay) titleDisplay.innerHTML = `รหัสโครงการ: ${projectId} <i class="fas fa-spinner fa-spin" style="color:#f39c12; font-size:0.8rem; margin-left:5px;"></i>`;

    // 🌟 วิ่งไปดึงข้อมูลที่แอดมินเคยกรอกไว้
    google.script.run
      .withSuccessHandler(function(data) {
         if (data) {
            // 🌟 สร้างปุ่มเปิดเอกสาร (ถ้ามีลิงก์)
            let docLinkHtml = "";
            if (data.docUrl && data.docUrl.startsWith("http")) {
                docLinkHtml = `<a href="${data.docUrl}" target="_blank" style="margin-left: 15px; background: #e8f4f8; color: #2980b9; padding: 4px 10px; border-radius: 4px; text-decoration: none; font-size: 0.85rem; border: 1px solid #3498db; display: inline-block; box-shadow: 0 1px 2px rgba(0,0,0,0.05);"><i class="fas fa-external-link-alt"></i> เปิดเอกสารตรวจสอบ</a>`;
            }

            // อัปเดตหัว Modal ให้มีทั้งรหัสและปุ่มเปิดเอกสาร
            if(titleDisplay) titleDisplay.innerHTML = `รหัสโครงการ: ${projectId} ${docLinkHtml}`; 
            
            // หยอดไตรมาส
            const quarterElem = form.querySelector('[name="quarter"]');
            if(quarterElem && data.quarter) quarterElem.value = data.quarter;

            // หยอดประเภทโครงการ
            const typeElem = form.querySelector('[name="projectType"]');
            if(typeElem && data.type) typeElem.value = data.type;

            // หยอดเดือนที่เริ่ม-สิ้นสุด
            const startElem = document.getElementById('screen-start-date');
            if(startElem && data.start) startElem.value = data.start;

            const endElem = document.getElementById('screen-end-date');
            if(endElem && data.end) endElem.value = data.end;
            
            // 🌟 จุดที่ต้องแก้: นำข้อมูลแหล่งเงินเก่ามาสวมลงในแถว Dynamic Rows 🌟
            if (data.source && data.source.includes('=')) {
                let parts = data.source.split(',');
                parts.forEach(p => {
                    let s = p.split('=');
                    if (s.length === 2 && typeof addFundingRow === 'function') {
                        addFundingRow(s[0].trim(), s[1].trim());
                    }
                });
            } else if (data.source && data.budget) {
                if (typeof addFundingRow === 'function') addFundingRow(data.source, data.budget);
            } else {
                if (typeof addFundingRow === 'function') addFundingRow(); // สร้างแถวว่างรอไว้ 1 แถวเสมอ
            }
            
            // หยอดข้อเสนอแนะเดิม
            const commentElem = document.getElementById('admin-comment-box');
            if(commentElem && data.comment) {
                commentElem.value = data.comment;
            }
         } else {
            // กรณีไม่มีข้อมูลร่าง
            if(titleDisplay) titleDisplay.innerText = "รหัสโครงการ: " + projectId; 
            if (typeof addFundingRow === 'function') addFundingRow();
         }
      })
      .withFailureHandler(function(err) {
         if(titleDisplay) titleDisplay.innerText = "รหัสโครงการ: " + projectId; 
         if (typeof addFundingRow === 'function') addFundingRow();
         showAppSwal("ดึงข้อมูลร่างล้มเหลว: " + err.message);
      })
      .getProjectDraftScreeningData(projectId);

    document.getElementById('screeningModal').style.display = 'flex';
  }


  function closeScreeningModal() { 
    document.getElementById('screeningModal').style.display = 'none'; 
    document.getElementById('screeningForm').reset(); 
    const dynamicContainer = document.getElementById('dynamic-funding-container');
    if (dynamicContainer) dynamicContainer.innerHTML = ''; 
  }


  function processScreening(action) {
    const form = document.getElementById('screeningForm');
    const projectId = form.projectId.value;
    const comments = form.adminComments.value.trim();

    if ((action === 'reject' || action === 'return') && !comments) { 
        showAppSwal('กรุณาระบุข้อเสนอแนะหรือเหตุผล ในช่องข้อเสนอแนะ'); 
        return; 
    }

    // 🌟 บังคับคำนวณยอดเงินและแหล่งเงินทั้งหมดให้เป็นปัจจุบันที่สุด
    if(typeof calcTotalAllocated === 'function') calcTotalAllocated(); 
    
    // 🌟 ดึงค่ายอดรวมและแหล่งเงินจาก Hidden Inputs ที่ถูกคำนวณไว้
    let finalSource = document.getElementById('hidden-budget-source') ? document.getElementById('hidden-budget-source').value : '';
    const totalBudget = document.getElementById('hidden-approved-budget') ? document.getElementById('hidden-approved-budget').value : '0';
    const numericBudget = Number(totalBudget) || 0;

    if (action === 'approve') {
      // 🟢 หากงบประมาณเป็น 0 บาท แล้วไม่ได้เลือกแหล่งเงิน ให้กำหนดเป็น "ไม่ใช้งบประมาณ" อัตโนมัติ
      if (numericBudget === 0 && (!finalSource || finalSource.trim() === '')) {
        finalSource = 'ไม่ใช้งบประมาณ';
      }

      // 🟢 เปลี่ยนจาก <= 0 เป็น < 0 เพื่อยอมรับยอดเงิน 0 บาทได้
      if (numericBudget < 0 || !finalSource || !form.quarter.value || !form.startDate.value || !form.endDate.value || !form.projectType.value) {
        showAppSwal('กรุณาระบุยอดเงินจัดสรรแต่ละแหล่ง ประเภทโครงการ และระยะเวลาให้ครบถ้วนก่อนกด "อนุมัติ"'); 
        return;
      }
    }

    let confirmTitle = action === 'approve' ? 'ยืนยันอนุมัติหลักการ?' : (action === 'return' ? 'ยืนยันส่งกลับแก้ไข?' : 'ยืนยันไม่อนุมัติโครงการ?');
    let confirmMsg = action === 'approve' ? 'อนุมัติหลักการและส่งต่อให้หัวหน้างานพิจารณา ใช่หรือไม่?' : (action === 'return' ? 'ส่งกลับไปให้เจ้าของโครงการแก้ไข ใช่หรือไม่?' : 'ไม่อนุมัติโครงการนี้ ใช่หรือไม่?');
    let btnColor = action === 'approve' ? '#27ae60' : (action === 'return' ? '#e67e22' : '#e74c3c');

    Swal.fire({
      icon: action === 'approve' ? 'question' : 'warning',
      title: confirmTitle,
      text: confirmMsg,
      showCancelButton: true,
      confirmButtonText: 'ยืนยันดำเนินการ',
      cancelButtonText: 'ยกเลิก',
      confirmButtonColor: btnColor,
      cancelButtonColor: '#bdc3c7',
      customClass: { container: 'kanit-font' }
    }).then(result => {
      if (!result.isConfirmed) return;

      const useCentralCheckbox = document.getElementById('useCentralBudget');
      const useCentralVal = useCentralCheckbox ? useCentralCheckbox.checked : false;

      const formData = {
          projectId: projectId,
          action: action,
          approvedBudget: numericBudget,
          quarter: form.quarter.value,
          budgetSource: finalSource,
          startDate: form.startDate.value,
          endDate: form.endDate.value,
          projectType: form.projectType.value,
          adminComments: comments,
          useCentralBudget: useCentralVal
      };

      const loader = document.createElement('div');
      loader.id = 'screen-loader';
      loader.style = 'position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(255,255,255,0.8); z-index:10000; display:flex; flex-direction:column; justify-content:center; align-items:center;';
      loader.innerHTML = '<i class="fas fa-spinner fa-spin fa-3x" style="color:#9b59b6; margin-bottom:15px;"></i><h3 style="font-family:\'Kanit\'; color:#333;">กำลังบันทึกข้อมูล...</h3>';
      document.body.appendChild(loader);

      google.script.run
        .withSuccessHandler(function(res) { document.body.removeChild(loader); showAppSwal("สำเร็จ! " + res.message); closeScreeningModal(); loadPendingApprovals(); })
        .withFailureHandler(function(err) { document.body.removeChild(loader); showAppSwal("ผิดพลาด: " + err.message); })
        .submitPrincipalScreening(formData);
    });
}


  function loadA1Approvals() {
    const tbody = document.getElementById('a1-projects-tbody');
    if(!tbody) return;
    tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; padding: 30px;"><i class="fas fa-spinner fa-spin fa-2x" style="color:#00bcd4;"></i></td></tr>';
    google.script.run
      .withSuccessHandler(function(projects) {
        if(projects.length === 0) { tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color:#666;">ไม่มีโครงการรอพิจารณาในส่วนของคุณ</td></tr>`; return; }
        let html = '';
        projects.forEach(p => {
          // ปุ่มเปิดเอกสาร
          let btnDoc = p.url && p.url !== '-' ? `<a href="${p.url}" target="_blank" style="background: #f4f6f8; color: #2980b9; padding: 6px 12px; border-radius: 20px; text-decoration: none; font-size: 0.85rem; display: inline-block; white-space: nowrap; border: 1px solid #d9e2ec; transition: 0.2s;"><i class="fas fa-external-link-alt"></i> เปิดดู</a>` : '-';
          
          // แสดงข้อมูลงบประมาณและแหล่งงบ
          let budgetDisplay = p.budget ? Number(p.budget).toLocaleString() + ' บาท' : '<span style="color:#95a5a6; font-size:0.85em;">รอแอดมินจัดสรร</span>';
          let sourceDisplay = p.source ? `<br><small style="color:#666;">(${p.source})</small>` : '';

          // ปุ่มประวัติคอมเมนต์
          let encodedHistory = encodeURIComponent(p.history);
          let historyBtn = p.history ? `<button onclick="showProjectComment('${p.id}', '${encodedHistory}')" style="background: #f39c12; color: white; border: none; padding: 4px 8px; border-radius: 4px; cursor: pointer; font-size: 0.8rem; margin-right: 5px;" title="ดูประวัติการแก้ไข"><i class="fas fa-history"></i></button>` : '';

          // รวมกลุ่มปุ่มจัดการ
          let actionBtn = `<div style="display: flex; gap: 5px; justify-content: center;">
                            ${historyBtn}
                            <button onclick="openA1Modal('${p.id}')" style="background: linear-gradient(135deg, #00bcd4, #0097a7); color: white; border: none; padding: 6px 16px; border-radius: 20px; cursor: pointer; font-family: 'Kanit', sans-serif; font-size: 0.85rem; font-weight: 500; box-shadow: 0 3px 6px rgba(0, 188, 212, 0.3);"><i class="fas fa-search"></i> พิจารณา</button>
                           </div>`;

          // 🌟 สร้าง HTML ตารางให้ครบ 6 คอลัมน์ (<td>) ตรงกับหัวตาราง
          html += `<tr style="border-bottom: 1px solid #eee;">
                    <td style="padding: 12px; font-weight: 500; color: #00bcd4;">${p.id}</td>
                    <td style="padding: 12px;">${p.name}</td>
                    <td style="padding: 12px;">${p.owner}</td>
                    <td style="padding: 12px;">${budgetDisplay} ${sourceDisplay}</td>
                    <td style="padding: 12px; text-align: center;">${btnDoc}</td>
                    <td style="padding: 12px; text-align: center;">${actionBtn}</td>
                  </tr>`;
        });
        tbody.innerHTML = html;
      })
      .withFailureHandler(function(err) { tbody.innerHTML = `<tr><td colspan="6" style="color: red;">${err.message}</td></tr>`; })
      .getPendingA1Projects();
  }


  function openA1Modal(projectId) { document.getElementById('a1-project-id').value = projectId; document.getElementById('a1-project-id-display').innerText = "รหัสโครงการ: " + projectId; document.getElementById('a1Modal').style.display = 'flex'; }

  function closeA1Modal() { document.getElementById('a1Modal').style.display = 'none'; document.getElementById('a1Form').reset(); }


  function processA1(action) {
    const projectId = document.getElementById('a1-project-id').value;
    const comment = document.getElementById('a1-comment').value;
    
    if(action === 'reject' && !comment.trim()) { 
        showAppSwal('กรุณาระบุข้อเสนอแนะหรือเหตุผล หากต้องการส่งกลับแก้ไข'); 
        return; 
    }
    
    // 🌟 ใช้ SweetAlert แทน confirm() เดิม
    let confirmTitle = action === 'approve' ? 'ยืนยันการเห็นชอบ?' : 'ยืนยันการตีกลับ?';
    let confirmText = action === 'approve' ? `คุณต้องการ "เห็นชอบ" โครงการ ${projectId} ใช่หรือไม่?` : `คุณต้องการ "ส่งกลับแก้ไข" โครงการ ${projectId} ใช่หรือไม่?`;
    let btnColor = action === 'approve' ? '#00bcd4' : '#e74c3c';

    Swal.fire({
      title: confirmTitle,
      text: confirmText,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: btnColor,
      cancelButtonColor: '#bdc3c7',
      confirmButtonText: 'ใช่, ดำเนินการเลย!',
      cancelButtonText: 'ยกเลิก'
    }).then((result) => {
      
      // 🌟 ถ้าผู้ใช้กด "ใช่" ค่อยให้โค้ดทำงานต่อตรงนี้
      if (result.isConfirmed) {
        
        const loader = document.createElement('div');
        loader.id = 'a1-loader';
        loader.style = 'position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(255,255,255,0.8); z-index:10000; display:flex; flex-direction:column; justify-content:center; align-items:center;';
        loader.innerHTML = '<i class="fas fa-spinner fa-spin fa-3x" style="color:#00bcd4; margin-bottom:15px;"></i><h3 style="font-family:\'Kanit\'; color:#333;">กำลังประมวลผล...</h3>';
        document.body.appendChild(loader);

        google.script.run
          .withSuccessHandler(function(res) { document.body.removeChild(loader); showAppSwal(res.message); closeA1Modal(); loadA1Approvals(); })
          .withFailureHandler(function(err) { document.body.removeChild(loader); showAppSwal("ผิดพลาด: " + err.message); })
          .submitA1Approval({ projectId: projectId, action: action, comment: comment });
      }
    });
  }


  function loadA2Approvals() {
    const tbody = document.getElementById('a2-projects-tbody');
    
    if(!tbody) return;
    tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; padding: 30px;"><i class="fas fa-spinner fa-spin fa-2x" style="color:#2980b9;"></i></td></tr>';
    
    google.script.run
      .withSuccessHandler(function(projects) {
        if(projects.length === 0) { tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color:#666;">ไม่มีโครงการรอพิจารณาในส่วนของคุณ</td></tr>`; return; }
        
        let html = '';
        projects.forEach(p => {
          let btnDoc = p.url ? `<a href="${p.url}" target="_blank" style="background: #f4f6f8; color: #2980b9; padding: 6px 12px; border-radius: 20px; text-decoration: none; font-size: 0.85rem; display: inline-block; white-space: nowrap; border: 1px solid #d9e2ec; transition: 0.2s;"><i class="fas fa-external-link-alt"></i> เปิดดู</a>` : '-';
          let budgetDisplay = p.budget && p.budget !== '-' ? Number(p.budget).toLocaleString() + ' บาท' : '-';
          let sourceDisplay = p.source && p.source !== '-' ? `<br><small style="color:#666;">(${p.source})</small>` : '';

          let encodedHistory = encodeURIComponent(p.history);
          let historyBtn = p.history ? `<button onclick="showProjectComment('${p.id}', '${encodedHistory}')" style="background: #f39c12; color: white; border: none; padding: 4px 8px; border-radius: 4px; cursor: pointer; font-size: 0.8rem; margin-right: 5px;" title="ดูประวัติการแก้ไข"><i class="fas fa-history"></i></button>` : '';

          let actionBtn = '';
          let badgePrefix = '';
          
          if (p.type === 'report') {
             // 🌟 ถ้าเป็นรายงาน (Report)
             badgePrefix = `<span style="background:#e67e22; color:white; padding:3px 8px; border-radius:12px; font-size:0.75rem; margin-right:5px;"><i class="fas fa-file-signature"></i> รายงาน</span>`;
             actionBtn = `<div style="display: flex; gap: 5px; justify-content: center;">
                            ${historyBtn}
                            <button onclick="openReportReviewModal('${p.id}', '${encodeURIComponent(String(p.url || ''))}')" style="background: #e67e22; color: white; border: none; padding: 6px 16px; border-radius: 20px; cursor: pointer; font-family: 'Kanit', sans-serif; font-size: 0.85rem; font-weight: 500; box-shadow: 0 3px 6px rgba(230, 126, 34, 0.3);"><i class="fas fa-search"></i> ตรวจรายงาน</button>
                           </div>`;
          } else {
             // 🌟 ถ้าเป็นโครงการ (Project)
             actionBtn = `<div style="display: flex; gap: 5px; justify-content: center;">
                            ${historyBtn}
                            <button onclick="openA2Modal('${p.id}')" style="background: linear-gradient(135deg, #2980b9, #1f618d); color: white; border: none; padding: 6px 16px; border-radius: 20px; cursor: pointer; font-family: 'Kanit', sans-serif; font-size: 0.85rem; font-weight: 500; box-shadow: 0 3px 6px rgba(41, 128, 185, 0.3);"><i class="fas fa-search"></i> พิจารณา</button>
                           </div>`;
          }

          html += `<tr style="border-bottom: 1px solid #eee;">
                    <td style="padding: 12px; font-weight: 500; color: #2980b9;">${p.id}</td>
                    <td style="padding: 12px;">${badgePrefix}${p.name}</td>
                    <td style="padding: 12px;">${p.owner}</td>
                    <td style="padding: 12px;">${budgetDisplay} ${sourceDisplay}</td>
                    <td style="padding: 12px; text-align: center;">${btnDoc}</td>
                    <td style="padding: 12px; text-align: center;">${actionBtn}</td>
                  </tr>`;
        });
        tbody.innerHTML = html;
      })
      .withFailureHandler(function(err) { 
        console.error("❌ [LOGGER A2-ERROR]:", err);
        tbody.innerHTML = `<tr><td colspan="6" style="color: red;">${err.message}</td></tr>`; 
      })
      .getPendingA2Projects();
}


  function openA2Modal(projectId) { document.getElementById('a2-project-id').value = projectId; document.getElementById('a2-project-id-display').innerText = "รหัสโครงการ: " + projectId; document.getElementById('a2Modal').style.display = 'flex'; }

  function closeA2Modal() { document.getElementById('a2Modal').style.display = 'none'; document.getElementById('a2Form').reset(); }


  function processA2(action) {
    const projectId = document.getElementById('a2-project-id').value;
    const comment = document.getElementById('a2-comment').value;

    if(action === 'reject' && !comment.trim()) { 
        showAppSwal('กรุณาระบุข้อเสนอแนะหรือเหตุผล หากต้องการส่งกลับแก้ไข'); 
        return; 
    }
    
    // 🌟 เปลี่ยนจาก confirm() เดิม มาใช้ SweetAlert2
    let confirmTitle = action === 'approve' ? 'ยืนยันการเห็นชอบ?' : 'ยืนยันการตีกลับ?';
    let confirmText = action === 'approve' ? `คุณต้องการ "เห็นชอบ" โครงการ ${projectId} และส่งต่อผู้อำนวยการ ใช่หรือไม่?` : `คุณต้องการ "ส่งกลับแก้ไข" โครงการ ${projectId} ใช่หรือไม่?`;
    let btnColor = action === 'approve' ? '#2980b9' : '#e74c3c'; // สีฟ้าสำหรับ A2

    Swal.fire({
      title: confirmTitle,
      text: confirmText,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: btnColor,
      cancelButtonColor: '#bdc3c7',
      confirmButtonText: 'ใช่, ดำเนินการเลย!',
      cancelButtonText: 'ยกเลิก',
      customClass: {
          container: 'kanit-font'
      }
    }).then((result) => {
      // 🌟 ถ้ากด "ใช่" (isConfirmed) ค่อยให้ระบบทำงาน
      if (result.isConfirmed) {
        const loader = document.createElement('div');
        loader.id = 'a2-loader';
        loader.style = 'position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(255,255,255,0.8); z-index:100000; display:flex; flex-direction:column; justify-content:center; align-items:center;';
        loader.innerHTML = '<i class="fas fa-spinner fa-spin fa-3x" style="color:#2980b9; margin-bottom:15px;"></i><h3 style="font-family:\'Kanit\'; color:#333;">กำลังประมวลผล...</h3>';
        document.body.appendChild(loader);

        google.script.run
          .withSuccessHandler(function(res) { document.body.removeChild(loader); showAppSwal(res.message); closeA2Modal(); loadA2Approvals(); })
          .withFailureHandler(function(err) { document.body.removeChild(loader); showAppSwal("ผิดพลาด: " + err.message); })
          .submitA2Approval({ projectId: projectId, action: action, comment: comment });
      }
    });
  }


  function loadA3Approvals() {
    const tbody = document.getElementById('a3-projects-tbody');
    
    if(!tbody) return;
    tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; padding: 30px;"><i class="fas fa-spinner fa-spin fa-2x" style="color:#27ae60;"></i></td></tr>';
    
    google.script.run
      .withSuccessHandler(function(projects) {
        if(projects.length === 0) { tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color:#666;">ไม่มีโครงการรออนุมัติ</td></tr>`; return; }
        
        let html = '';
        projects.forEach(p => {
          let btnDoc = p.url ? `<a href="${p.url}" target="_blank" style="background: #f4f6f8; color: #2980b9; padding: 6px 12px; border-radius: 20px; text-decoration: none; font-size: 0.85rem; display: inline-block; white-space: nowrap; border: 1px solid #d9e2ec; transition: 0.2s;"><i class="fas fa-external-link-alt"></i> เปิดดู</a>` : '-';
          let budgetDisplay = p.budget && p.budget !== '-' ? Number(p.budget).toLocaleString() + ' บาท' : '-';
          let sourceDisplay = p.source && p.source !== '-' ? `<br><small style="color:#666;">(${p.source})</small>` : '';

          let encodedHistory = encodeURIComponent(p.history);
          let historyBtn = p.history ? `<button onclick="showProjectComment('${p.id}', '${encodedHistory}')" style="background: #f39c12; color: white; border: none; padding: 4px 8px; border-radius: 4px; cursor: pointer; font-size: 0.8rem; margin-right: 5px;" title="ดูประวัติการแก้ไข"><i class="fas fa-history"></i></button>` : '';

          let actionBtn = '';
          let badgePrefix = '';
          
          if (p.type === 'report') {
             // 🌟 ถ้าเป็นรายงาน (Report)
             badgePrefix = `<span style="background:#e67e22; color:white; padding:3px 8px; border-radius:12px; font-size:0.75rem; margin-right:5px;"><i class="fas fa-file-signature"></i> รายงาน</span>`;
             actionBtn = `<div style="display: flex; gap: 5px; justify-content: center;">
                            ${historyBtn}
                            <button onclick="openReportReviewModal('${p.id}', '${encodeURIComponent(String(p.url || ''))}')" style="background: #e67e22; color: white; border: none; padding: 6px 16px; border-radius: 20px; cursor: pointer; font-family: 'Kanit', sans-serif; font-size: 0.85rem; font-weight: 500; box-shadow: 0 3px 6px rgba(230, 126, 34, 0.3);"><i class="fas fa-search"></i> ตรวจรายงาน</button>
                           </div>`;
          } else {
             // 🌟 ถ้าเป็นโครงการ (Project)
             actionBtn = `<div style="display: flex; gap: 5px; justify-content: center;">
                            ${historyBtn}
                            <button onclick="openA3Modal('${p.id}')" style="background: linear-gradient(135deg, #27ae60, #1e8449); color: white; border: none; padding: 6px 16px; border-radius: 20px; cursor: pointer; font-family: 'Kanit', sans-serif; font-size: 0.85rem; font-weight: 500; box-shadow: 0 3px 6px rgba(39, 174, 96, 0.3);"><i class="fas fa-stamp"></i> พิจารณาอนุมัติ</button>
                           </div>`;
          }

          html += `<tr style="border-bottom: 1px solid #eee;">
                    <td style="padding: 12px; font-weight: 500; color: #27ae60;">${p.id}</td>
                    <td style="padding: 12px;">${badgePrefix}${p.name}</td>
                    <td style="padding: 12px;">${p.owner}</td>
                    <td style="padding: 12px;">${budgetDisplay} ${sourceDisplay}</td>
                    <td style="padding: 12px; text-align: center;">${btnDoc}</td>
                    <td style="padding: 12px; text-align: center;">${actionBtn}</td>
                  </tr>`;
        });
        tbody.innerHTML = html;
      })
      .withFailureHandler(function(err) { 
        console.error("❌ [LOGGER A3-ERROR]:", err);
        tbody.innerHTML = `<tr><td colspan="6" style="color: red;">${err.message}</td></tr>`; 
      })
      .getPendingA3Projects();
}


  function openA3Modal(projectId) { document.getElementById('a3-project-id').value = projectId; document.getElementById('a3-project-id-display').innerText = "รหัสโครงการ: " + projectId; document.getElementById('a3Modal').style.display = 'flex'; }

  function closeA3Modal() { document.getElementById('a3Modal').style.display = 'none'; document.getElementById('a3Form').reset(); }


  function processA3(action) {
    const projectId = document.getElementById('a3-project-id').value;
    const comment = document.getElementById('a3-comment').value;

    if(action === 'reject' && !comment.trim()) { 
        showAppSwal('กรุณาระบุข้อเสนอแนะหรือเหตุผล หากต้องการส่งกลับแก้ไข'); 
        return; 
    }
    
    // 🌟 เปลี่ยนจาก confirm() เดิม มาใช้ SweetAlert2
    let confirmTitle = action === 'approve' ? 'ยืนยันการอนุมัติ?' : 'ยืนยันการตีกลับ?';
    let confirmText = action === 'approve' ? `คุณต้องการ "อนุมัติสมบูรณ์" โครงการ ${projectId} ใช่หรือไม่? (สถานะจะสิ้นสุดและประทับลายเซ็นทันที)` : `คุณต้องการ "ส่งกลับแก้ไข" โครงการ ${projectId} ใช่หรือไม่?`;
    let btnColor = action === 'approve' ? '#27ae60' : '#e74c3c'; // สีเขียวสำหรับ A3

    Swal.fire({
      title: confirmTitle,
      text: confirmText,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: btnColor,
      cancelButtonColor: '#bdc3c7',
      confirmButtonText: action === 'approve' ? 'ใช่, อนุมัติเลย!' : 'ใช่, ตีกลับเลย!',
      cancelButtonText: 'ยกเลิก',
      customClass: {
          container: 'kanit-font'
      }
    }).then((result) => {
      // 🌟 ถ้ากด "ใช่" (isConfirmed) ค่อยให้ระบบทำงาน
      if (result.isConfirmed) {
        const loader = document.createElement('div');
        loader.id = 'a3-loader';
        loader.style = 'position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(255,255,255,0.8); z-index:100000; display:flex; flex-direction:column; justify-content:center; align-items:center;';
        loader.innerHTML = '<i class="fas fa-spinner fa-spin fa-3x" style="color:#27ae60; margin-bottom:15px;"></i><h3 style="font-family:\'Kanit\'; color:#333;">กำลังประมวลผล...</h3>';
        document.body.appendChild(loader);

        google.script.run
          .withSuccessHandler(function(res) { document.body.removeChild(loader); showAppSwal(res.message); closeA3Modal(); loadA3Approvals(); })
          .withFailureHandler(function(err) { document.body.removeChild(loader); showAppSwal("ผิดพลาด: " + err.message); })
          .submitA3Approval({ projectId: projectId, action: action, comment: comment });
      }
    });
  }


  // ==========================================
  // ระบบดูประวัติข้อเสนอแนะ (History Modal)
  // ==========================================
  function showProjectComment(encodedProjectId, encodedComment) {
    try {
      const projectId = decodeURIComponent(encodedProjectId);
      const comment = decodeURIComponent(encodedComment);
      const modal = document.getElementById('commentHistoryModal');
      
      if (modal) {
        document.getElementById('history-project-id-display').innerText = "รหัสโครงการ: " + projectId;
        document.getElementById('history-content').innerText = comment ? comment : "ไม่มีประวัติข้อเสนอแนะ";
        modal.style.display = 'flex';
      }
    } catch (error) {
      showAppSwal("เกิดข้อผิดพลาดในการเปิดประวัติ: " + error.message);
    }
  }


  function closeCommentHistoryModal() {
    const modal = document.getElementById('commentHistoryModal');
    if (modal) modal.style.display = 'none';
  }

function calcReportKpiPreview() {
  const target = parseFloat(document.getElementById('report-kpi-target')?.value);
  const actual = parseFloat(document.getElementById('report-kpi-actual')?.value);
  const preview = document.getElementById('report-kpi-preview');
  if (!preview) return { pct: "", status: "" };

  if (!isNaN(target) && target > 0 && !isNaN(actual)) {
    const pct = Math.min((actual / target) * 100, 100).toFixed(2);
    const pass = Number(pct) >= 80;
    const status = pass ? 'บรรลุเป้าหมาย' : 'ต่ำกว่าเป้าหมาย';
    preview.innerHTML = `<span style="color:${pass ? '#27ae60' : '#e67e22'};"><i class="fas ${pass ? 'fa-check-circle' : 'fa-exclamation-circle'}"></i> บรรลุเป้าหมาย ${pct}% (${status})</span>`;
    return { pct: pct, status: status };
  }
  preview.innerHTML = '';
  return { pct: "", status: "" };
}

  // ==========================================
  // ระบบรายงานผลโครงการ (Project Reporting)
  // ==========================================
  function openReportModal(projectId, encodedProjectName, projectUrl) {
  document.getElementById('report-project-id').value = projectId;
  const projectName = decodeURIComponent(encodedProjectName);
  const defaultReportName = "รายงานผลการดำเนินการโครงการ " + projectName;

  const form = document.getElementById('reportForm');
  let viewProjBtn = document.getElementById('btn-view-proj-doc');
  
  if (!viewProjBtn) {
     viewProjBtn = document.createElement('a');
     viewProjBtn.id = 'btn-view-proj-doc';
     viewProjBtn.target = '_blank';
     viewProjBtn.innerHTML = '<i class="fas fa-external-link-alt"></i> เปิดดูเอกสารโครงการ (ผง.1) เพื่อดูเป้าหมายประกอบ';
     viewProjBtn.style.cssText = 'display:inline-block; margin-bottom:15px; background:#f9fbfc; color:#8e44ad; padding:8px 15px; border-radius:4px; text-decoration:none; font-size:0.9rem; border:1px solid #ebdef0; font-family:"Kanit"; font-weight:bold; box-shadow:0 2px 4px rgba(0,0,0,0.05); width:100%; box-sizing:border-box; text-align:center; transition:0.2s;';
     form.parentNode.insertBefore(viewProjBtn, form);
  }
  
  if (projectUrl && projectUrl !== '-' && projectUrl !== 'undefined') {
     viewProjBtn.href = projectUrl;
     viewProjBtn.style.display = 'inline-block';
  } else {
     viewProjBtn.style.display = 'none';
  }

  const loader = document.createElement('div');
  loader.id = 'fetch-report-loader';
  loader.style.cssText = 'position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(255,255,255,0.8); z-index:2001; display:flex; flex-direction:column; justify-content:center; align-items:center;';
  loader.innerHTML = `<i class="fas fa-spinner fa-spin fa-3x" style="color:#2980b9; margin-bottom:15px;"></i><h3 style="font-family:'Kanit';">กำลังดึงข้อมูลรายงาน...</h3>`;
  document.body.appendChild(loader);

  document.getElementById('reportModal').style.display = 'flex';

  google.script.run
    .withSuccessHandler(function(reportData) {
      document.body.removeChild(loader);
      form.reset(); 
      form.reportName.value = defaultReportName;
      
      const footerDiv = document.getElementById('report-status-badge').nextElementSibling;
      const refBox = document.getElementById('report-kpi-ref-box');
      const refText = document.getElementById('report-kpi-ref-text');
      if (refBox && refText) {
        if (reportData && reportData.projectKpiReference) {
          refText.innerText = reportData.projectKpiReference;
          refBox.style.display = 'block';
        } else {
          refBox.style.display = 'none';
        }
      }
      if (reportData && reportData.ReportStatus) { 
        form.operationalStatus.value = reportData.OperationalStatus || "ดำเนินการเสร็จสิ้น";
        form.quantitativeResult.value = reportData.QuantitativeResult || "";
        form.qualitativeResult.value = reportData.QualitativeResult || "";
        form.summaryOfOutcomes.value = reportData.SummaryOfOutcomes || "";
        form.problemsObstacles.value = reportData.ProblemsObstacles || "";
        form.suggestions.value = reportData.Suggestions || "";
        if (form.kpiTarget) form.kpiTarget.value = reportData.KpiTarget || "";
        if (form.kpiActual) form.kpiActual.value = reportData.KpiActual || "";
        if (form.kpiUnit) form.kpiUnit.value = reportData.KpiUnit || "";
        if (form.satisfactionPercent) form.satisfactionPercent.value = reportData.SatisfactionPercent || "";
        calcReportKpiPreview();
        document.getElementById('report-status-badge').innerText = "สถานะปัจจุบัน: " + (reportData.ReportStatus || "แบบร่าง");

        // 🌟 แสดงกล่องเหตุผลที่ถูกส่งกลับแก้ไข + ลิงก์เปิดเอกสารรายงาน Docs (ถ้าสร้างแล้ว)
        let extraBannerWrap = document.getElementById('report-modal-extra-banners');
        if (!extraBannerWrap) {
          extraBannerWrap = document.createElement('div');
          extraBannerWrap.id = 'report-modal-extra-banners';
          form.parentNode.insertBefore(extraBannerWrap, form);
        }
        let bannersHtml = '';
        const repComments = [
          reportData.AdminComment ? `• งานแผนงาน: ${reportData.AdminComment}` : '',
          reportData.Approver2Comment ? `• รองผู้อำนวยการ: ${reportData.Approver2Comment}` : '',
          reportData.Approver3Comment ? `• ผู้อำนวยการ: ${reportData.Approver3Comment}` : ''
        ].filter(Boolean).join('\n');

        if ((String(reportData.ReportStatus || '').includes('ส่งกลับ') || String(reportData.ReportStatus || '').includes('แก้ไข')) && repComments) {
          bannersHtml += `<div style="background:#fdedec; border-left:4px solid #e74c3c; padding:10px 14px; border-radius:6px; margin-bottom:12px; font-size:0.86rem; color:#922b21;">
            <div style="font-weight:bold; margin-bottom:4px;"><i class="fas fa-exclamation-triangle"></i> ข้อเสนอแนะที่ต้องแก้ไข:</div>
            <div style="white-space:pre-wrap; background:rgba(255,255,255,0.7); padding:7px 10px; border-radius:4px;">${repComments.replace(/</g, '&lt;')}</div>
          </div>`;
        }
        if (reportData.ReportDocID && reportData.ReportDocID !== "" && reportData.ReportURL) {
          bannersHtml += `<div style="background:#eafaf1; border:1px solid #a9dfbf; border-left:4px solid #27ae60; padding:10px 14px; border-radius:6px; margin-bottom:12px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <div style="font-size:0.85rem; color:#1e8449;">
              <b><i class="fas fa-check-circle"></i> สร้างไฟล์เอกสารรายงาน (Google Docs) แล้ว</b><br>
              <span style="font-size:0.78rem; color:#566573;">สามารถเปิดไฟล์เพื่อแทรกรูปกิจกรรม/จัดหน้า หรือหากแก้ตัวเลขในฟอร์มนี้ให้กด "สร้าง Docs ใหม่"</span>
            </div>
            <a href="${reportData.ReportURL}" target="_blank" style="background:#27ae60; color:#fff; padding:7px 14px; border-radius:6px; text-decoration:none; font-size:0.84rem; font-weight:bold; white-space:nowrap;">
              <i class="fas fa-file-word"></i> เปิดเอกสารรายงาน
            </a>
          </div>`;
        }
        extraBannerWrap.innerHTML = bannersHtml;

        // 🌟 แยกการแสดงปุ่ม: ถ้าเคยสร้างไฟล์ Docs แล้วให้โชว์ปุ่ม บันทึก / สร้าง Docs ใหม่ / ส่งให้แอดมิน
        if (reportData.ReportDocID && reportData.ReportDocID !== "") {
            footerDiv.innerHTML = `
              <button type="button" onclick="closeReportModal()" style="background:#bbb; color:white; border:none; padding:9px 13px; border-radius:4px; cursor:pointer; font-family:'Kanit'; margin-right:4px;">ยกเลิก</button>
              <button type="button" onclick="submitProjectReport('draft')" id="btn-draft-report" style="background:#f39c12; color:white; border:none; padding:9px 13px; border-radius:4px; cursor:pointer; font-family:'Kanit'; margin-right:4px;"><i class="fas fa-save"></i> บันทึกข้อมูล</button>
              <button type="button" onclick="submitProjectReport('recreate_doc')" id="btn-recreate-doc" style="background:#8e44ad; color:white; border:none; padding:9px 13px; border-radius:4px; cursor:pointer; font-family:'Kanit'; margin-right:4px;" title="สร้างไฟล์ Google Docs ฉบับใหม่จากข้อมูลในฟอร์มนี้"><i class="fas fa-sync-alt"></i> สร้าง Docs ใหม่</button>
              <button type="button" onclick="submitProjectReport('submit')" id="btn-submit-report" style="background:#27ae60; color:white; border:none; padding:9px 18px; border-radius:4px; cursor:pointer; font-family:'Kanit'; font-weight:bold;"><i class="fas fa-paper-plane"></i> ส่งรายงานให้แอดมิน</button>
            `;
        } else {
            footerDiv.innerHTML = `
              <button type="button" onclick="closeReportModal()" style="background:#bbb; color:white; border:none; padding:10px 15px; border-radius:4px; cursor:pointer; font-family:'Kanit'; margin-right:5px;">ยกเลิก</button>
              <button type="button" onclick="submitProjectReport('draft')" id="btn-draft-report" style="background:#f39c12; color:white; border:none; padding:10px 15px; border-radius:4px; cursor:pointer; font-family:'Kanit'; margin-right:5px;"><i class="fas fa-save"></i> บันทึกร่าง</button>
              <button type="button" onclick="submitProjectReport('create_doc')" id="btn-create-doc" style="background:#2980b9; color:white; border:none; padding:10px 20px; border-radius:4px; cursor:pointer; font-family:'Kanit'; font-weight:bold;"><i class="fas fa-file-word"></i> สร้างเอกสารรายงาน</button>
            `;
        }
      } else {
        let extraBannerWrap = document.getElementById('report-modal-extra-banners');
        if (extraBannerWrap) extraBannerWrap.innerHTML = '';
        calcReportKpiPreview();
        document.getElementById('report-status-badge').innerText = "สถานะปัจจุบัน: ยังไม่เคยรายงาน";
        footerDiv.innerHTML = `
          <button type="button" onclick="closeReportModal()" style="background:#bbb; color:white; border:none; padding:10px 15px; border-radius:4px; cursor:pointer; font-family:'Kanit'; margin-right:5px;">ยกเลิก</button>
          <button type="button" onclick="submitProjectReport('draft')" id="btn-draft-report" style="background:#f39c12; color:white; border:none; padding:10px 15px; border-radius:4px; cursor:pointer; font-family:'Kanit'; margin-right:5px;"><i class="fas fa-save"></i> บันทึกร่าง</button>
          <button type="button" onclick="submitProjectReport('create_doc')" id="btn-create-doc" style="background:#2980b9; color:white; border:none; padding:10px 20px; border-radius:4px; cursor:pointer; font-family:'Kanit'; font-weight:bold;"><i class="fas fa-file-word"></i> สร้างเอกสารรายงาน</button>
        `;
      }
    })
    .withFailureHandler(function(err) {
      document.body.removeChild(loader);
      showAppSwal("ไม่สามารถดึงข้อมูลรายงานได้: " + err.message);
    })
    .getProjectReport(projectId);
}


  function closeReportModal() { document.getElementById('reportModal').style.display = 'none'; }


function submitProjectReport(actionType) {
  const form = document.getElementById('reportForm');
  
  // 🌟 ถ้ากดปุ่ม "สร้างเอกสารรายงาน" หรือ "สร้าง Docs ใหม่"
  if (actionType === 'create_doc' || actionType === 'recreate_doc') {
    if (!form.summaryOfOutcomes.value.trim()) { showAppSwal("กรุณากรอก 'สรุปผลสัมฤทธิ์' ให้ครบถ้วนก่อนสร้างเอกสารครับ"); return; }
    const isRecreate = (actionType === 'recreate_doc');
    Swal.fire({
      title: isRecreate ? 'ยืนยันสร้างไฟล์ Docs ฉบับใหม่?' : 'ยืนยันการสร้างเอกสารรายงาน?',
      text: isRecreate
        ? 'ระบบจะสร้างไฟล์ Google Docs ฉบับใหม่จากข้อมูลล่าสุดในฟอร์มนี้แทนไฟล์เดิม (หากเคยแทรกรูปกิจกรรมไว้ในไฟล์เก่า จะต้องแทรกรูปใหม่อีกครั้ง)'
        : 'ระบบจะนำข้อมูลที่คุณกรอกไปสร้างไฟล์ Google Docs หลังจากนั้นคุณสามารถเข้าไปจัดหน้า หรือแทรกรูปภาพในไฟล์ได้ ก่อนที่จะกด "ส่งรายงานให้แอดมิน" ในภายหลังครับ',
      icon: isRecreate ? 'warning' : 'info',
      showCancelButton: true,
      confirmButtonColor: isRecreate ? '#8e44ad' : '#2980b9',
      cancelButtonColor: '#bdc3c7',
      confirmButtonText: isRecreate ? 'สร้าง Docs ใหม่เลย' : 'สร้างเอกสารเลย!',
      cancelButtonText: 'ยกเลิก',
      customClass: { container: 'kanit-font' }
    }).then((result) => {
      if (result.isConfirmed) executeSubmitReport(form, actionType);
    });
    return;
  }
  
  // 🌟 ถ้ากดปุ่ม "ส่งรายงานให้แอดมิน"
  if (actionType === 'submit') {
    if (!form.summaryOfOutcomes.value.trim()) { showAppSwal("กรุณากรอก 'สรุปผลสัมฤทธิ์' ให้ครบถ้วนก่อนส่งครับ"); return; }
    
    Swal.fire({
      title: 'ยืนยันการส่งรายงาน?',
      text: 'ตรวจสอบความถูกต้องและแทรกรูปภาพในเอกสาร Google Docs เรียบร้อยแล้วใช่หรือไม่? หากส่งรายงานแล้วจะไม่สามารถแก้ไขได้จนกว่าแอดมินจะตีกลับครับ',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#27ae60',
      cancelButtonColor: '#bdc3c7',
      confirmButtonText: 'ใช่, ส่งรายงานเลย!',
      cancelButtonText: 'ยกเลิก',
      customClass: { container: 'kanit-font' }
    }).then((result) => {
      if (result.isConfirmed) executeSubmitReport(form, actionType);
    });
    return; 
  }
  
  // 🌟 ถ้ากด "บันทึกข้อมูล" (draft) ข้ามไปทำได้เลยไม่ต้องเตือน
  executeSubmitReport(form, actionType);
}


  // 🌟 ฟังก์ชันตัวช่วย: ทำหน้าที่บันทึกและส่งข้อมูลไปหลังบ้าน (อัปเกรด Spinner)
function executeSubmitReport(form, actionType) {
  const btnDraft = document.getElementById('btn-draft-report');
  const btnSubmit = document.getElementById('btn-submit-report');
  const btnCreate = document.getElementById('btn-create-doc');
  const btnRecreate = document.getElementById('btn-recreate-doc');
  const isDocGen = (actionType === 'create_doc' || actionType === 'recreate_doc');

  if (btnDraft) btnDraft.disabled = true;
  if (btnSubmit) btnSubmit.disabled = true;
  if (btnCreate) btnCreate.disabled = true;
  if (btnRecreate) btnRecreate.disabled = true;

  Swal.fire({
    title: isDocGen ? 'กำลังสร้างเอกสารรายงาน...' : 'กำลังบันทึกข้อมูล...',
    text: isDocGen ? 'ระบบกำลังเชื่อมต่อ Google Drive เพื่อสร้างไฟล์ กรุณารอสักครู่' : 'กรุณารอสักครู่',
    allowOutsideClick: false,
    didOpen: () => Swal.showLoading(),
    customClass: { container: 'kanit-font' }
  });

  const kpiCalc = calcReportKpiPreview();
  const formData = {
    projectId: form.projectId.value, reportName: form.reportName.value, operationalStatus: form.operationalStatus.value,
    actualExpenses: "", reportUrl: "", quantitativeResult: form.quantitativeResult.value,
    qualitativeResult: form.qualitativeResult.value, summaryOfOutcomes: form.summaryOfOutcomes.value,
    problemsObstacles: form.problemsObstacles.value, suggestions: form.suggestions.value,
    kpiTarget: form.kpiTarget ? form.kpiTarget.value : "",
    kpiActual: form.kpiActual ? form.kpiActual.value : "",
    kpiUnit: form.kpiUnit ? form.kpiUnit.value : "",
    kpiPercent: kpiCalc.pct,
    satisfactionPercent: form.satisfactionPercent ? form.satisfactionPercent.value : "",
    kpiPassStatus: kpiCalc.status
  };

  google.script.run
    .withSuccessHandler(function(response) {
      if (window.AppCache) window.AppCache.myProjectsByYear = {};
      closeReportModal();
      if (typeof loadMyProjects === 'function') loadMyProjects(true);
      if (typeof loadMyReports === 'function') loadMyReports();
      if (typeof updateNavBadges === 'function') updateNavBadges(true);

      if (isDocGen && response && response.reportUrl) {
        Swal.fire({
          icon: 'success',
          title: 'สร้างเอกสารรายงานสำเร็จ!',
          text: response.message,
          showCancelButton: true,
          confirmButtonText: '<i class="fas fa-external-link-alt"></i> เปิดไฟล์ Google Docs ตอนนี้',
          cancelButtonText: 'ปิดหน้าต่าง',
          confirmButtonColor: '#2980b9',
          customClass: { container: 'kanit-font' }
        }).then(r => {
          if (r.isConfirmed) window.open(response.reportUrl, '_blank');
        });
      } else {
        Swal.fire({ icon: 'success', title: 'สำเร็จ', text: response.message, customClass: { container: 'kanit-font' } });
      }
    })
    .withFailureHandler(function(error) {
      Swal.fire({ icon: 'error', title: 'ผิดพลาด', text: error.message, customClass: { container: 'kanit-font' } });
      if (btnDraft) { btnDraft.disabled = false; btnDraft.innerHTML = '<i class="fas fa-save"></i> บันทึกข้อมูล'; }
      if (btnSubmit) { btnSubmit.disabled = false; btnSubmit.innerHTML = '<i class="fas fa-paper-plane"></i> ส่งรายงานให้แอดมิน'; }
      if (btnCreate) { btnCreate.disabled = false; btnCreate.innerHTML = '<i class="fas fa-file-word"></i> สร้างเอกสารรายงาน'; }
      if (btnRecreate) { btnRecreate.disabled = false; btnRecreate.innerHTML = '<i class="fas fa-sync-alt"></i> สร้าง Docs ใหม่'; }
    })
    .saveProjectReport(formData, actionType);
}

  
  // ==========================================
  // ระบบรายงานของฉัน (My Reports Page)
  // ==========================================
  function loadMyReports() {
    const tbody = document.getElementById('my-reports-tbody');
    const selectElem = document.getElementById('myreports-year-filter');
    const selectedYear = selectElem ? selectElem.value : "all"; 
    
    if(!tbody) return;
    tbody.innerHTML = '<tr><td colspan="5" style="text-align: center; padding: 40px;"><i class="fas fa-spinner fa-spin fa-2x" style="color:#2980b9;"></i><br>กำลังประมวลผลข้อมูล...</td></tr>';

    // 1. ดึงการตั้งค่า Template รายงาน
    google.script.run.withSuccessHandler(function(settings) {
      const inputTemplate = document.getElementById('display-template-report');
      const btnTemplate = document.getElementById('btn-open-report-template');
      if (settings['TemplateReport'] && settings['TemplateReport'].trim() !== '') {
        if(inputTemplate) inputTemplate.value = settings['TemplateReport']; 
        if(btnTemplate) {
            btnTemplate.href = settings['TemplateReport']; 
            btnTemplate.style.display = 'inline-block';
        }
      } else {
        if(inputTemplate) inputTemplate.value = "ยังไม่ได้ตั้งค่าลิงก์ Template"; 
        if(btnTemplate) btnTemplate.style.display = 'none';
      }
    }).getSystemSettings();
    
    // 2. ดึงข้อมูลโครงการเพื่อสร้างตาราง
    google.script.run
      .withSuccessHandler(function(projects) {
        // กรองเอาเฉพาะโครงการที่ "อนุมัติ" แล้วเท่านั้น
        const approvedProjects = projects.filter(p => p.status.includes('อนุมัติ'));
        
        if(approvedProjects.length === 0) { 
            tbody.innerHTML = `<tr><td colspan="5" style="text-align: center; padding: 30px; color:#e74c3c;">ไม่พบโครงการที่อนุมัติในปีงบประมาณนี้</td></tr>`; 
            return; 
        }

        let html = '';
        approvedProjects.forEach(p => {
          // 🌟 ป้ายสถานะการดำเนินงาน
          let execColor = '#e9ecef'; let execText = '#333';
          let safeExec = String(p.execStatus || "").trim();
          
          if(safeExec === 'รอดำเนินการ') { execColor = '#3498db'; execText = '#fff'; }
          else if(safeExec === 'กำลังดำเนินการ') { execColor = '#9b59b6'; execText = '#fff'; }
          else if(safeExec.includes('เสร็จสิ้น')) { execColor = '#27ae60'; execText = '#fff'; }
          else if(safeExec.includes('ไม่ได้') || safeExec.includes('ยกเลิก')) { execColor = '#e74c3c'; execText = '#fff'; }
          let execBadge = (safeExec !== '' && safeExec !== '-') ? `<span style="background: ${execColor}; color: ${execText}; padding: 4px 10px; border-radius: 12px; font-size: 0.85em; display: inline-block; white-space: nowrap;">${safeExec}</span>` : `<span style="color:#aaa;">-</span>`;

          // 🌟 ป้ายสถานะรายงาน
          let repColor = '#e9ecef'; let repText = '#333';
          let safeRep = String(p.reportStatus || "").trim();
          
          if(safeRep === 'แบบร่าง') { repColor = '#95a5a6'; repText = '#fff'; }
          else if(safeRep.includes('อนุมัติ') || safeRep.includes('ผ่าน') || safeRep.includes('สมบูรณ์')) { repColor = '#27ae60'; repText = '#fff'; }
          else if(safeRep.includes('รอ')) { repColor = '#3498db'; repText = '#fff'; }
          else if(safeRep.includes('แก้ไข') || safeRep.includes('ส่งกลับ')) { repColor = '#f39c12'; repText = '#fff'; }
          let repBadge = (safeRep !== '' && safeRep !== '-') ? `<span style="background: ${repColor}; color: ${repText}; padding: 4px 10px; border-radius: 12px; font-size: 0.85em; display: inline-block; white-space: nowrap;">${safeRep}</span>` : `<span style="color:#aaa;">-</span>`;

          // 🌟 เข้ารหัสชื่อโครงการเพื่อส่งข้ามฟังก์ชัน
          let safeProjectName = encodeURIComponent(String(p.name || "")).replace(/'/g, "%27");

          // 🌟 สร้างปุ่ม และ ล็อคปุ่มกุญแจ 🔒 ถ้ารอกระทบยอด
          let reportBtn = '';
          let rptBg = (safeRep === 'แบบร่าง' || safeRep.includes('แก้ไข') || safeRep.includes('ส่งกลับ')) ? '#f39c12' : '#2980b9';
          let rptText = (safeRep === 'แบบร่าง' || safeRep.includes('แก้ไข') || safeRep.includes('ส่งกลับ')) ? '<i class="fas fa-edit"></i> ทำรายงานต่อ' : '<i class="fas fa-file-signature"></i> ทำรายงาน';

          if (p.hasPendingRecon) {
             // ถ้าบัญชียังกระทบยอดไม่เสร็จ (บิลยังไม่เคลียร์) ให้ล็อคปุ่ม
             reportBtn = `<button disabled title="ต้องรอเคลียร์บิลเบิกจ่าย/กระทบยอดให้เสร็จสิ้นก่อนครับ" style="background: #bdc3c7; color: white; border: none; padding: 6px 15px; border-radius: 4px; cursor: not-allowed; font-family: 'Kanit'; font-size: 0.85rem; box-shadow: 0 1px 3px rgba(0,0,0,0.1);"><i class="fas fa-lock"></i> รอกระทบยอด</button>`;
          } else {
             // ถ้าเคลียร์บิลเรียบร้อยแล้ว หรือไม่เคยเบิกเลย เปิดให้กดทำรายงานได้
             reportBtn = `<button onclick="openReportModal('${p.id}', '${safeProjectName}', '${p.url}')" style="background: ${rptBg}; color: white; border: none; padding: 6px 15px; border-radius: 4px; cursor: pointer; font-family: 'Kanit'; font-size: 0.85rem; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">${rptText}</button>`;
          }

          // 🌟 ประกอบร่างตาราง
          html += `<tr style="border-bottom: 1px solid #eee; transition: 0.2s;" onmouseover="this.style.background='#f9fbfc'" onmouseout="this.style.background='transparent'">
                    <td style="padding: 15px; font-weight: bold; color: #2980b9; font-size: 1.05rem;">${p.id}</td>
                    <td style="padding: 15px; font-weight: 500; color: #2c3e50;">${p.name}</td>
                    <td style="padding: 15px; text-align: center;">${execBadge}</td>
                    <td style="padding: 15px; text-align: center;">${repBadge}</td>
                    <td style="padding: 15px; text-align: center;">${reportBtn}</td>
                  </tr>`;
        });
        
        tbody.innerHTML = html;
      })
      .withFailureHandler(function(error) { 
        tbody.innerHTML = `<tr><td colspan="5" style="text-align: center; color: red; padding: 20px;">โหลดข้อมูลล้มเหลว: ${error.message}</td></tr>`; 
      })
      .getMyProjectsData(selectedYear);
  }

// ==========================================
// 🌟 ฟังก์ชันเปิดหน้าต่างนำเข้าข้อมูล (Bulk Import)
// ==========================================
function openBulkImportModal() {
    const oldModal = document.getElementById('bulkImportModal');
    if (oldModal) oldModal.remove();

    const modal = document.createElement('div');
    modal.id = 'bulkImportModal';
    modal.style.cssText = "position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.7); z-index:99999; display:flex; justify-content:center; align-items:center;";
    
    modal.innerHTML = `
      <div style="background:white; width:90%; max-width:800px; border-radius:10px; box-shadow:0 10px 25px rgba(0,0,0,0.3); overflow:hidden; font-family:'Kanit', sans-serif;">
        <div style="background:#27ae60; color:white; padding:15px 20px; display:flex; justify-content:space-between; align-items:center;">
          <h3 style="margin:0;"><i class="fas fa-file-import"></i> นำเข้าข้อมูลพิจารณาโครงการ (Bulk Import)</h3>
          <button onclick="document.getElementById('bulkImportModal').remove()" style="background:none; border:none; color:white; font-size:1.5rem; cursor:pointer;">&times;</button>
        </div>
        <div style="padding:20px;">
          <p style="color:#e67e22; font-weight:bold; margin-top:0;">วิธีใช้: ก๊อปปี้ข้อมูลแถวจากไฟล์ Excel (เฉพาะแถวข้อมูล ไม่เอาหัวตาราง) มาวางในกล่องด้านล่างนี้</p>
          <textarea id="bulk-paste-area" rows="10" placeholder="คลิกขวา -> Paste วางข้อมูลจาก Excel ที่นี่..." style="width:100%; padding:10px; border:2px dashed #bdc3c7; border-radius:6px; font-family:'Kanit'; white-space:pre; overflow-wrap:normal; box-sizing:border-box;"></textarea>
        </div>
        <div style="padding:15px 20px; background:#f4f6f8; display:flex; justify-content:space-between;">
          <button onclick="document.getElementById('bulkImportModal').remove()" style="background:#bbb; color:white; border:none; padding:10px 20px; border-radius:6px; cursor:pointer;">ยกเลิก</button>
          <button onclick="processBulkPastedData()" id="btn-process-bulk" style="background:#27ae60; color:white; border:none; padding:10px 20px; border-radius:6px; cursor:pointer; font-weight:bold;"><i class="fas fa-magic"></i> ประมวลผลและส่งไลน์แจ้งเตือน</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
}


// 🌟 เพิ่มปุ่มนำเข้าไว้คู่กับปุ่ม Export ในหน้าจอ 🌟
document.addEventListener("DOMContentLoaded", function() {
    const checkExist = setInterval(function() {
       const section = document.getElementById('section-admin-screening');
       // หาปุ่ม Export เดิมที่เราเคยทำไว้
       const btnExport = document.getElementById('btn-export-doc-screening');
       if (section && btnExport && !document.getElementById('btn-bulk-import')) {
          
          const importBtn = `<button id="btn-bulk-import" onclick="openBulkImportModal()" style="margin-left:10px; margin-bottom:15px; background:#27ae60; color:white; border:none; padding:8px 15px; border-radius:6px; cursor:pointer; font-family:'Kanit'; font-weight:bold; box-shadow:0 2px 4px rgba(0,0,0,0.1);"><i class="fas fa-upload"></i> นำเข้าข้อมูล (Bulk Import)</button>`;
          btnExport.insertAdjacentHTML('afterend', importBtn);
          
          clearInterval(checkExist);
       }
    }, 1000);
});

// ==========================================
// 🌟 ฟังก์ชันพิจารณารายงาน (สำหรับ Admin งานแผน)
// ==========================================
function loadPendingReportsAdmin() {
  const tbody = document.getElementById('admin-report-tbody');
  if(!tbody) return;
  tbody.innerHTML = '<tr><td colspan="5" style="text-align: center; padding: 30px;"><i class="fas fa-spinner fa-spin fa-2x" style="color:#27ae60;"></i><br>กำลังค้นหารายงาน...</td></tr>';
  
  google.script.run
    .withSuccessHandler(function(reports) {
      if(reports.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align: center; color:#7f8c8d; padding: 30px;">เยี่ยมมาก! ไม่มีรายงานรอตรวจสอบ</td></tr>';
        return;
      }
      let html = '';
      reports.forEach(r => {
         let safeData = encodeURIComponent(JSON.stringify(r));
         html += `<tr style="border-bottom: 1px solid #ecf0f1; transition:0.2s;" onmouseover="this.style.background='#f9fbfc'" onmouseout="this.style.background='transparent'">
           <td style="padding: 12px; font-weight: bold; color: #27ae60;">${r.id}</td>
           <td style="padding: 12px; color: #2c3e50;">${r.name}</td>
           <td style="padding: 12px; color: #7f8c8d;"><i class="fas fa-user"></i> ${r.owner}</td>
           <td style="padding: 12px; text-align: center;"><span style="background:#f39c12; color:white; padding:4px 8px; border-radius:12px; font-size:0.75rem;">${r.reportStatus}</span></td>
           <td style="padding: 12px; text-align: center;">
             <button onclick="openReportReviewModal('${safeData}')" style="background:#27ae60; color:white; border:none; padding:6px 15px; border-radius:4px; cursor:pointer; font-family:'Kanit'; box-shadow:0 2px 4px rgba(0,0,0,0.1);"><i class="fas fa-search"></i> ตรวจสอบ</button>
           </td>
         </tr>`;
      });
      tbody.innerHTML = html;
    })
    .withFailureHandler(function(err) {
      tbody.innerHTML = `<tr><td colspan="5" style="color:red; text-align:center;">เกิดข้อผิดพลาด: ${err.message}</td></tr>`;
    })
    .getPendingReportsForAdmin();
}




function submitReportReview(action) {
  const projectId = document.getElementById('rev-rep-id').innerText;
  const comment = document.getElementById('rev-rep-comment').value.trim();
  
  if(action === 'return' && !comment) {
    Swal.fire({icon: 'warning', title: 'โปรดระบุเหตุผล', text: 'กรุณาระบุสิ่งที่ต้องแก้ไข เพื่อให้คุณครูแก้ไขได้ตรงจุดครับ', customClass: {container: 'kanit-font'}});
    return;
  }
  
  let confirmTitle = action === 'approve' ? 'ยืนยันการอนุมัติรายงาน?' : 'ยืนยันการตีกลับ?';
  let confirmText = action === 'approve' ? 'คุณตรวจสอบแล้วพบว่ารายงานนี้สมบูรณ์ใช่หรือไม่?' : 'คุณต้องการส่งกลับให้ผู้รับผิดชอบแก้ไขใช่หรือไม่?';
  
  Swal.fire({
    title: confirmTitle,
    text: confirmText,
    icon: 'question',
    showCancelButton: true,
    confirmButtonColor: action === 'approve' ? '#27ae60' : '#e74c3c',
    cancelButtonColor: '#bdc3c7',
    confirmButtonText: 'ใช่, ดำเนินการ!',
    cancelButtonText: 'ยกเลิก',
    customClass: {container: 'kanit-font'}
  }).then((result) => {
    if (result.isConfirmed) {
      document.getElementById('reportReviewModal').style.display = 'none';
      Swal.fire({title: 'กำลังประมวลผล...', allowOutsideClick: false, didOpen: () => Swal.showLoading()});
      
      google.script.run
        .withSuccessHandler(res => {
          Swal.fire({icon: 'success', title: 'สำเร็จ', text: res.message, customClass: {container: 'kanit-font'}});
          loadPendingReportsAdmin(); // โหลดตารางซ้ำ
        })
        .withFailureHandler(err => {
          Swal.fire({icon: 'error', title: 'ผิดพลาด', text: err.message, customClass: {container: 'kanit-font'}});
        })
        .processReportApproval({ reqId: projectId, action: action, comment: comment });
    }
  });
}

function adminRebuildPDF(projectId) {
    Swal.fire({
      title: 'สร้าง PDF ใหม่?',
      text: "ระบบจะแปลงไฟล์ Google Docs ล่าสุดเป็น PDF อีกครั้ง ใช้ในกรณีฟอนต์เพี้ยนหรือเอกสารไม่สมบูรณ์",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#f39c12',
      cancelButtonColor: '#bdc3c7',
      confirmButtonText: 'ใช่, สร้างใหม่เลย',
      customClass: { container: 'kanit-font' }
    }).then((result) => {
      if (result.isConfirmed) {
        Swal.fire({ title: 'กำลังสร้าง PDF...', text: 'อาจใช้เวลา 5-10 วินาที กรุณารอสักครู่', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
        google.script.run
          .withSuccessHandler(res => { Swal.fire({icon:'success', title:'สำเร็จ', text:res.message}); loadAllProjects(); })
          .withFailureHandler(err => { Swal.fire({icon:'error', title:'ผิดพลาด', text:err.message}); })
          .adminRebuildPDFBackend(projectId);
      }
    });
  }





// ==========================================
// 🌟 ฟังก์ชันยืนยันและสั่งลบโครงการ (ฝั่งหน้าเว็บ)
// ==========================================
function deleteProject(projectId, projectName) {
    let decodedName = decodeURIComponent(projectName);
    Swal.fire({
      title: 'ยืนยันการลบโครงการ?',
      text: `คุณต้องการลบโครงการ "${decodedName}" ใช่หรือไม่? (ข้อมูลและไฟล์เอกสารจะถูกลบถาวร)`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#e74c3c',
      cancelButtonColor: '#95a5a6',
      confirmButtonText: 'ใช่, ลบเลย!',
      cancelButtonText: 'ยกเลิก'
    }).then((result) => {
      if (result.isConfirmed) {
        Swal.fire({ title: 'กำลังลบข้อมูล...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
        google.script.run
          .withSuccessHandler(function(res) {
            Swal.fire('สำเร็จ!', res.message, 'success').then(() => {
              loadMyProjects();
              if (typeof loadDashboardData === 'function') loadDashboardData();
            });
          })
          .withFailureHandler(function(err) {
            Swal.fire('เกิดข้อผิดพลาด', err.message, 'error');
          })
          .deleteProjectById(projectId);
      }
    });
  }

// ==============================================================
// 🌟 เปลี่ยนปุ่ม "สร้างตารางสรุปแผนปฏิบัติการ" ให้โหลดเป็นไฟล์ Excel แท็บครบชุด
// ==============================================================
function openExecutiveSummaryReport() {
    const selectElem = document.getElementById('all-year-filter') || document.getElementById('myprojects-year-filter');
    let targetYear = selectElem ? selectElem.value : "";
    
    // ถ้าปีเป็น ALL หรือว่างเปล่า ให้หาค่าปีปัจจุบัน
    if (!targetYear || targetYear === 'all' || targetYear === 'ALL') {
        let d = new Date(); let curr = d.getFullYear() + 543;
        if (d.getMonth() >= 9) curr += 1;
        targetYear = String(curr).substring(2);
    }

    Swal.fire({
      title: 'กำลังสร้างไฟล์ Excel แผนปฏิบัติการ...',
      text: 'ระบบกำลังดึงข้อมูลทุกโครงการและแบ่งไตรมาส',
      allowOutsideClick: false,
      didOpen: () => { Swal.showLoading(); },
      customClass: { container: 'kanit-font' }
    });

    const ensureXLSXStyleLoaded = (callback) => {
        if (window.isXlsxStyleLoaded === true) {
            callback();
        } else {
            const script = document.createElement('script');
            script.src = "https://cdn.jsdelivr.net/npm/xlsx-js-style@1.2.0/dist/xlsx.bundle.js";
            script.onload = () => { window.isXlsxStyleLoaded = true; callback(); };
            script.onerror = () => { Swal.fire('ผิดพลาด', 'ไม่สามารถโหลดระบบสร้าง Excel ได้', 'error'); };
            document.head.appendChild(script);
        }
    };

    // 🌟 1. ดึงข้อมูลรายโครงการทั้งหมด (เพื่อทำแท็บที่ 1 จัดเรียงทุกโครงการ)
    google.script.run
      .withSuccessHandler(function(projDataList) {
          
          // 🌟 2. ดึงข้อมูล Dashboard (เพื่อให้ยอดไตรมาสแม่นยำ)
          google.script.run
            .withSuccessHandler(function(dashData) {
                ensureXLSXStyleLoaded(() => {
                   try {
                     const wb = XLSX.utils.book_new();
                     const fontName = "TH Sarabun New";
                     const borderThin = { top: { style: "thin", color: { rgb: "000000" } }, bottom: { style: "thin", color: { rgb: "000000" } }, left: { style: "thin", color: { rgb: "000000" } }, right: { style: "thin", color: { rgb: "000000" } } };
                     
                     const sTitle = { font: { name: fontName, sz: 16, bold: true }, alignment: { horizontal: "center", vertical: "center" } };
                     const sHead1 = { font: { name: fontName, sz: 14, bold: true, color: { rgb: "FFFFFF" } }, fill: { fgColor: { rgb: "2C3E50" } }, alignment: { horizontal: "center", vertical: "center", wrapText: true }, border: borderThin };
                     const sHead2 = { font: { name: fontName, sz: 14, bold: true, color: { rgb: "FFFFFF" } }, fill: { fgColor: { rgb: "27AE60" } }, alignment: { horizontal: "center", vertical: "center", wrapText: true }, border: borderThin };
                     const sLeft = { font: { name: fontName, sz: 14 }, alignment: { horizontal: "left", vertical: "top", wrapText: true }, border: borderThin };
                     const sCenter = { font: { name: fontName, sz: 14 }, alignment: { horizontal: "center", vertical: "top", wrapText: true }, border: borderThin };
                     const sMoney = { font: { name: fontName, sz: 14 }, alignment: { horizontal: "right", vertical: "top" }, numFmt: "#,##0.00", border: borderThin };
                     const sSumText = { font: { name: fontName, sz: 14, bold: true }, fill: { fgColor: { rgb: "D5F5E3" } }, alignment: { horizontal: "center", vertical: "center" }, border: borderThin };
                     const sSumMoney = { font: { name: fontName, sz: 14, bold: true }, fill: { fgColor: { rgb: "D5F5E3" } }, alignment: { horizontal: "right", vertical: "center" }, numFmt: "#,##0.00", border: borderThin };

                     // ===============================================
                     // 🌟 แท็บ 1: บทสรุปผู้บริหาร (จัดเรียงทุกโครงการ)
                     // ===============================================
                     let r1 = []; let m1 = [];
                     r1.push([{ v: `รายงานสรุปแผนปฏิบัติการและผลการดำเนินงานระดับโครงการ ปีงบประมาณ 25${targetYear}`, s: sTitle }, ...Array(16).fill("")]);
                     r1.push([{ v: `ข้อมูล ณ วันที่: ${new Date().toLocaleDateString('th-TH')}`, s: { font: { name: fontName, sz: 14 }, alignment: { horizontal: "left" } } }, ...Array(16).fill("")]);
                     r1.push(Array(17).fill(""));
                     m1.push({ s: { r: 0, c: 0 }, e: { r: 0, c: 16 } }, { s: { r: 1, c: 0 }, e: { r: 1, c: 16 } });

                     let h1 = ["ยุทธศาสตร์/แผนงาน (SF)", "โครงการหลัก (MP)", "รหัสกิจกรรม", "ชื่อโครงการ/กิจกรรม", "ผู้รับผิดชอบ", "แหล่งงบประมาณ", "งบตั้งต้น (บาท)", "เบิกจ่ายจริง (บาท)", "คงเหลือ (บาท)", "สถานะอนุมัติโครงการ", "สถานะการทำงาน", "สถานะการรายงาน", "ผลเชิงปริมาณ", "ผลเชิงคุณภาพ", "สรุปผลสัมฤทธิ์", "ปัญหาและอุปสรรค", "ข้อเสนอแนะ"];
                     r1.push(h1.map((h, i) => ({ v: h, s: i >= 12 ? sHead2 : sHead1 })));

                     let t1Bud = 0, t1Spent = 0;
                     projDataList.forEach(p => {
                         if(p.status.includes('ไม่อนุมัติ')) return; // กรองปัดตกทิ้ง
                         
                         let sfDisplay = (p.sfId && p.sfId !== "ไม่ได้ระบุ SF" && p.sfId !== "-") ? `[${p.sfId}] ${p.sfName}` : (p.sfId || "-");
                         let mpDisplay = (p.mpId && p.mpId !== "ไม่ได้ระบุ MP" && p.mpId !== "-") ? `[${p.mpId}] ${p.mpName}` : (p.mpId || "-");
                         let bSrc = p.fundingDetails && p.fundingDetails.length > 0 ? p.fundingDetails.map(f => f.source).join(', ') : "ไม่ระบุ";

                         t1Bud += p.budget; t1Spent += p.spent;

                         r1.push([
                             {v: sfDisplay, s: sLeft}, {v: mpDisplay, s: sLeft}, {v: p.id, s: sCenter}, {v: p.name, s: sLeft},
                             {v: p.owner, s: sLeft}, {v: bSrc, s: sLeft}, {v: p.budget, t: 'n', s: sMoney},
                             {v: p.spent, t: 'n', s: sMoney}, {v: p.remaining, t: 'n', s: sMoney}, {v: p.status, s: sCenter},
                             {v: p.execStatus === '-' ? 'ยังไม่ระบุ' : p.execStatus, s: sCenter},
                             {v: p.reportStatus === '-' ? 'ยังไม่รายงาน' : p.reportStatus, s: sCenter},
                             {v: p.quan || "-", s: sLeft}, {v: p.qual || "-", s: sLeft}, {v: p.summ || "-", s: sLeft},
                             {v: p.prob || "-", s: sLeft}, {v: p.sugg || "-", s: sLeft}
                         ]);
                     });

                     r1.push([
                         {v: "รวมทั้งสิ้น", s: sSumText}, "", "", "", "", "", 
                         {v: t1Bud, t: 'n', s: sSumMoney}, {v: t1Spent, t: 'n', s: sSumMoney}, {v: t1Bud - t1Spent, t: 'n', s: sSumMoney}, 
                         "", "", "", "", "", "", "", ""
                     ]);
                     m1.push({ s: { r: r1.length - 1, c: 0 }, e: { r: r1.length - 1, c: 5 } });

                     const ws1 = XLSX.utils.aoa_to_sheet(r1);
                     ws1['!merges'] = m1;
                     ws1['!cols'] = [{ wch: 25 }, { wch: 25 }, { wch: 12 }, { wch: 35 }, { wch: 18 }, { wch: 18 }, { wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 18 }, { wch: 15 }, { wch: 15 }, { wch: 25 }, { wch: 25 }, { wch: 30 }, { wch: 25 }, { wch: 25 }];
                     XLSX.utils.book_append_sheet(wb, ws1, "1.บทสรุปผู้บริหาร");

                     // ===============================================
                     // 🌟 แท็บ 2: แผนการใช้จ่ายงบประมาณ (Cash Flow)
                     // ===============================================
                     let cRows = []; let cMerges = [];
                     let py = parseInt(targetYear, 10);
                     let prevY = py - 1;
                     
                     const sCFHead = { font: { name: fontName, sz: 14, bold: true, color: { rgb: "FFFFFF" } }, fill: { fgColor: { rgb: "9B59B6" } }, alignment: { horizontal: "center", vertical: "center", wrapText: true }, border: borderThin };
                     const sCFMoney = { font: { name: fontName, sz: 14 }, alignment: { horizontal: "right", vertical: "center" }, numFmt: "#,##0", border: borderThin };
                     const sCFNumText = { font: { name: fontName, sz: 14, bold: true }, alignment: { horizontal: "center", vertical: "center" }, border: borderThin };
                     const sCFFoot = { font: { name: fontName, sz: 14, bold: true }, fill: { fgColor: { rgb: "E8DAEF" } }, alignment: { horizontal: "center", vertical: "center" }, border: borderThin };
                     const sCFFootMoney = { font: { name: fontName, sz: 14, bold: true }, fill: { fgColor: { rgb: "E8DAEF" } }, alignment: { horizontal: "right", vertical: "center" }, numFmt: "#,##0", border: borderThin };

                     cRows.push([{ v: `แผนการใช้จ่ายงบประมาณ (เฉพาะโครงการพัฒนาคุณภาพการศึกษา) - ปีงบประมาณ 25${py}`, s: sTitle }, ...Array(6).fill("")]);
                     cMerges.push({ s: { r: 0, c: 0 }, e: { r: 0, c: 6 } }); cRows.push([]);

                     cRows.push([
                         { v: "ที่", s: sCFHead }, { v: "แหล่งงบประมาณ", s: sCFHead }, { v: "งบประมาณ\nที่ได้รับจัดสรร", s: sCFHead }, 
                         { v: "แผนการใช้จ่ายงบประมาณ", s: sCFHead }, "", "", ""
                     ]);
                     cMerges.push({ s: { r: 2, c: 0 }, e: { r: 3, c: 0 } });
                     cMerges.push({ s: { r: 2, c: 1 }, e: { r: 3, c: 1 } });
                     cMerges.push({ s: { r: 2, c: 2 }, e: { r: 3, c: 2 } });
                     cMerges.push({ s: { r: 2, c: 3 }, e: { r: 2, c: 6 } });

                     cRows.push([
                         "", "", "", 
                         { v: `ไตรมาส 1\n(ต.ค.-ธ.ค.${prevY})`, s: sCFHead }, { v: `ไตรมาส 2\n(ม.ค.-มี.ค.${py})`, s: sCFHead },
                         { v: `ไตรมาส 3\n(เม.ย.-มิ.ย.${py})`, s: sCFHead }, { v: `ไตรมาส 4\n(ก.ค.-ก.ย.${py})`, s: sCFHead }
                     ]);

                     const fundsList = [
                         { name: "อุดหนุนรายหัว", kws: ["รายหัว"] },
                         { name: "กิจกรรมพัฒนาผู้เรียน", kws: ["พัฒนาผู้เรียน", "กิจกรรม"] },
                         { name: "รายได้สถานศึกษา", kws: ["รายได้"] },
                         { name: `รายได้สถานศึกษา (ผ้าป่า ${py})`, kws: ["ผ้าป่า"] },
                         { name: "ลูกเสือ", kws: ["ลูกเสือ"] }
                     ];

                     let totalReceived = 0; let totalQ1 = 0; let totalQ2 = 0; let totalQ3 = 0; let totalQ4 = 0;

                     fundsList.forEach((f, idx) => {
                         let q1 = 0; let q2 = 0; let q3 = 0; let q4 = 0;
                         
                         projDataList.forEach(p => {
                             // 🛑 กรองเฉพาะ K=1 (งบพัฒนาคุณภาพ)
                             let isK1 = p.projectType ? (!p.projectType.includes("บริหาร") && !p.projectType.includes("ประจำ") && !p.projectType.includes("ทั่วไป") && !p.projectType.includes("2")) : true;
                             if (!isK1 || !p.status.includes("อนุมัติ") || p.status.includes("ไม่อนุมัติ")) return; 

                             let qRaw = String(p.quarter || "1");
                             let isAllYear = (qRaw.includes("5") || qRaw.includes("ตลอด") || qRaw.includes("ทั้งปี"));
                             let qNum = parseInt(qRaw) || 1;
                             
                             if (p.fundingDetails && p.fundingDetails.length > 0) {
                                 p.fundingDetails.forEach(fd => {
                                     let sName = String(fd.source || "").trim();
                                     let amt = Number(fd.budget) || 0;
                                     if (amt <= 0) return;

                                     let matchedFund = fundsList.find(kwObj => kwObj.kws.some(kw => sName.includes(kw)));
                                     if (!matchedFund) matchedFund = fundsList[2]; 

                                     if (matchedFund.name === f.name) {
                                         if (isAllYear) {
                                             let split = amt / 4;
                                             q1 += split; q2 += split; q3 += split; q4 += split;
                                         } else {
                                             if(qNum===1) q1+=amt; else if(qNum===2) q2+=amt; else if(qNum===3) q3+=amt; else q4+=amt;
                                         }
                                     }
                                 });
                             }
                         });

                         let rowPlanTotal = q1 + q2 + q3 + q4;
                         totalReceived += rowPlanTotal;
                         totalQ1 += q1; totalQ2 += q2; totalQ3 += q3; totalQ4 += q4;

                         cRows.push([
                             {v: idx+1, t: 'n', s: sCFNumText}, {v: f.name, s: sLeft},
                             {v: rowPlanTotal, t: 'n', s: { ...sCFMoney, numFmt: "#,##0" }},
                             {v: q1, t: 'n', s: { ...sCFMoney, numFmt: "#,##0" }}, {v: q2, t: 'n', s: { ...sCFMoney, numFmt: "#,##0" }},
                             {v: q3, t: 'n', s: { ...sCFMoney, numFmt: "#,##0" }}, {v: q4, t: 'n', s: { ...sCFMoney, numFmt: "#,##0" }}
                         ]);
                     });

                     cRows.push([
                         { v: "รวม", s: sCFFoot }, "", { v: totalReceived, t: 'n', s: sCFFootMoney },
                         { v: totalQ1, t: 'n', s: sCFFootMoney }, { v: totalQ2, t: 'n', s: sCFFootMoney },
                         { v: totalQ3, t: 'n', s: sCFFootMoney }, { v: totalQ4, t: 'n', s: sCFFootMoney }
                     ]);
                     cMerges.push({ s: { r: cRows.length - 1, c: 0 }, e: { r: cRows.length - 1, c: 1 } });

                     let pQ1 = totalReceived > 0 ? Math.round((totalQ1 / totalReceived) * 100) : 0;
                     let pQ2 = totalReceived > 0 ? Math.round((totalQ2 / totalReceived) * 100) : 0;
                     let pQ3 = totalReceived > 0 ? Math.round((totalQ3 / totalReceived) * 100) : 0;
                     let pQ4 = totalReceived > 0 ? Math.round((totalQ4 / totalReceived) * 100) : 0;

                     cRows.push([
                         { v: "ร้อยละ", s: sCFFoot }, "", { v: 100, t: 'n', s: sCFFoot },
                         { v: pQ1, t: 'n', s: sCFFoot }, { v: pQ2, t: 'n', s: sCFFoot },
                         { v: pQ3, t: 'n', s: sCFFoot }, { v: pQ4, t: 'n', s: sCFFoot }
                     ]);
                     cMerges.push({ s: { r: cRows.length - 1, c: 0 }, e: { r: cRows.length - 1, c: 1 } });

                     const ws4 = XLSX.utils.aoa_to_sheet(cRows);
                     ws4['!merges'] = cMerges; 
                     ws4['!cols'] = [{ wch: 6 }, { wch: 30 }, { wch: 18 }, { wch: 18 }, { wch: 18 }, { wch: 18 }, { wch: 18 }];
                     XLSX.utils.book_append_sheet(wb, ws4, "2.แผนการใช้จ่ายงบประมาณ");

                     // 🌟 ดาวน์โหลดไฟล์ Excel ออกมา! 🌟
                     XLSX.writeFile(wb, `รายงานสรุปแผนปฏิบัติการ_ปี25${targetYear}_${new Date().getTime()}.xlsx`);
                     Swal.close();

                   } catch (err) {
                     Swal.fire('เกิดข้อผิดพลาดในการสร้างไฟล์ Excel', err.message, 'error');
                   }
                });
            })
            .withFailureHandler(err => Swal.fire('ผิดพลาดในการดึงข้อมูลไตรมาส', err.message, 'error'))
            .getDashboardData(targetYear);
      })
      .withFailureHandler(err => Swal.fire('ผิดพลาดในการดึงข้อมูลโครงการ', err.message, 'error'))
      .getAllProjectsData(targetYear);
}


// ==============================================================
// 🌟 ฟังก์ชันสร้างหน้าต่างรายงานสรุปผู้บริหาร (Executive Summary) 
// [อัปเดต: มีเส้นขอบตาราง 100% + แบ่งระดับ แผนงาน>โครงการหลัก>ย่อย]
// ==============================================================
function generateCombinedReportWindow(data) {
    const fmtMoney = (n) => Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const fmtPct = (n) => Number(n || 0).toFixed(2) + '%';

    // --- 1. ตารางที่ 1: สรุปรายจ่ายตามกลยุทธ์ ---
    let t1DevBody = data.table1Dev.map((r, i) => `<tr>
      <td style="text-align:center; border: 1px solid #000; padding: 6px;">${i + 1}</td>
      <td style="border: 1px solid #000; padding: 6px;">${r.name}</td>
      <td style="text-align:center; border: 1px solid #000; padding: 6px;">${r.count}</td>
      <td style="text-align:right; border: 1px solid #000; padding: 6px;">${fmtMoney(r.budget)}</td>
      <td style="text-align:right; border: 1px solid #000; padding: 6px;">${fmtPct(r.percent)}</td>
    </tr>`).join('');

    // --- 2. ฟังก์ชันสร้าง HTML ตาราง 4 กลุ่มบริหาร × แหล่งเงิน ---
    let sourceHeaders = data.fundingSources.map(s => `<th style="border: 1px solid #000; padding: 6px; background-color: #e8ecef;">${s}<br>(บาท)</th>`).join('');
    const renderDeptTableHtml = (title, tableObj, totalCount, totalBudget) => {
      let bodyHtml = tableObj.rows.map((r, i) => {
        let srcCells = data.fundingSources.map(s => `<td style="text-align:right; border: 1px solid #000; padding: 6px;">${fmtMoney(r.sourceAmts[s])}</td>`).join('');
        return `<tr>
          <td style="text-align:center; border: 1px solid #000; padding: 6px;">${i + 1}</td>
          <td style="border: 1px solid #000; padding: 6px;">${r.deptName}</td>
          <td style="text-align:center; border: 1px solid #000; padding: 6px;">${r.count}</td>
          ${srcCells}
          <td style="text-align:right; font-weight:bold; border: 1px solid #000; padding: 6px;">${fmtMoney(r.totalBudget)}</td>
          <td style="text-align:right; border: 1px solid #000; padding: 6px;">${fmtPct(r.percent)}</td>
        </tr>`;
      }).join('');

      let sumCells = data.fundingSources.map(s => `<td style="text-align:right; font-weight:bold; border: 1px solid #000; padding: 6px;">${fmtMoney(tableObj.totalBySource[s])}</td>`).join('');
      let pctCells = data.fundingSources.map(s => {
        let pct = totalBudget > 0 ? (tableObj.totalBySource[s] / totalBudget) * 100 : 0;
        return `<td style="text-align:right; font-weight:bold; border: 1px solid #000; padding: 6px;">${fmtPct(pct)}</td>`;
      }).join('');

      return `
        <h3 style="margin-top: 25px; color: #1f618d;">${title}</h3>
        <table border="1" style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
          <thead>
            <tr>
              <th style="width:5%; border: 1px solid #000; padding: 6px; background-color: #e8ecef;">ที่</th>
              <th style="border: 1px solid #000; padding: 6px; background-color: #e8ecef;">กลุ่มบริหารงาน</th>
              <th style="width:10%; border: 1px solid #000; padding: 6px; background-color: #e8ecef;">จำนวนโครงการ</th>
              ${sourceHeaders}
              <th style="border: 1px solid #000; padding: 6px; background-color: #e8ecef;">รวมงบประมาณ (บาท)</th>
              <th style="border: 1px solid #000; padding: 6px; background-color: #e8ecef;">ร้อยละ (%)</th>
            </tr>
          </thead>
          <tbody>
            ${bodyHtml}
            <tr class="total-row" style="background-color: #f8f9fa; font-weight: bold;">
              <td colspan="2" style="text-align:center; border: 1px solid #000; padding: 6px;">รวมทั้งสิ้น</td>
              <td style="text-align:center; border: 1px solid #000; padding: 6px;">${totalCount}</td>
              ${sumCells}
              <td style="text-align:right; border: 1px solid #000; padding: 6px;">${fmtMoney(totalBudget)}</td>
              <td style="text-align:right; border: 1px solid #000; padding: 6px;">${totalBudget > 0 ? '100.00%' : '0.00%'}</td>
            </tr>
            <tr class="total-row" style="background-color: #f8f9fa; font-weight: bold;">
              <td colspan="3" style="text-align:center; border: 1px solid #000; padding: 6px;">คิดเป็นร้อยละตามแหล่งงบประมาณ (%)</td>
              ${pctCells}
              <td colspan="2" style="text-align:right; border: 1px solid #000; padding: 6px;">${totalBudget > 0 ? '100.00%' : '0.00%'}</td>
            </tr>
          </tbody>
        </table>
      `;
    };

    const t2DevHtml = renderDeptTableHtml(`ตารางที่ 2.1 สรุปงบประมาณรายจ่ายจำแนกตามกลุ่มบริหารงานและแหล่งงบประมาณ (เฉพาะงบพัฒนาคุณภาพการศึกษา)`, data.table2Dev, data.devCount, data.devTotalBudget);
    const t2RoutineHtml = renderDeptTableHtml(`ตารางที่ 2.2 สรุปงบประมาณรายจ่ายจำแนกตามกลุ่มบริหารงานและแหล่งงบประมาณ (เฉพาะงบบริหารจัดการ / รายจ่ายประจำ)`, data.table2Routine, data.routineCount, data.routineTotalBudget);
    const t2AllHtml = renderDeptTableHtml(`ตารางที่ 2.3 สรุปภาพรวมงบประมาณรายจ่ายทั้งหมดของสถานศึกษา (งบพัฒนาคุณภาพ + งบบริหารจัดการ)`, data.table2All, data.grandTotalCount, data.grandTotalBudget);


    // ==============================================================
    // 🌟 3. ระบบวาดตารางส่วนที่ 3 (แผนงาน) และ 5 (กลุ่มงาน) (เพิ่มขอบตาราง)
    // ==============================================================
    const buildProjectTable = (title, groups, groupKey, subGroupKey) => {
        if (!groups || groups.length === 0) return "";
        let tHtml = `
        <div class="page-break"></div>
        <h2 style="margin-top:30px;">${title}</h2>
        <table border="1" style="width:100%; border-collapse: collapse; margin-top:15px; font-size:14pt;">
            <thead>
                <tr style="background-color: #8e44ad !important; -webkit-print-color-adjust: exact; color: white; text-align: center;">
                    <th style="border: 1px solid #000; padding: 10px; width: 5%; color: white;">ที่</th>
                    <th style="border: 1px solid #000; padding: 10px; width: 35%; color: white;">งาน/โครงการ/กิจกรรม</th>
                    <th style="border: 1px solid #000; padding: 10px; width: 12%; color: white;">แหล่งงบประมาณ</th>
                    <th style="border: 1px solid #000; padding: 10px; width: 12%; color: white;">งบประมาณ</th>
                    <th style="border: 1px solid #000; padding: 10px; width: 12%; color: white;">รวมทั้งสิ้น</th>
                    <th style="border: 1px solid #000; padding: 10px; width: 12%; color: white;">ผู้รับผิดชอบ</th>
                    <th style="border: 1px solid #000; padding: 10px; width: 12%; color: white;">ระยะเวลาดำเนินงาน</th>
                </tr>
            </thead>
            <tbody>`;

        groups.forEach((g, gIdx) => {
            let mainGroupText = groupKey === 'strategyName' ? `แผนงาน: ${g[groupKey]}` : g[groupKey];
            tHtml += `<tr style="background-color: #f1e0f5 !important; -webkit-print-color-adjust: exact; font-weight: bold;">
                        <td colspan="7" style="border: 1px solid #000; padding: 8px 10px; font-size: 15pt; color: #4a235a;">${mainGroupText}</td>
                      </tr>`;
            
            // 🌟 🌟 🌟 จัดกลุ่ม แผนงาน > โครงการหลัก > กิจกรรม (สำหรับส่วนที่ 3) 🌟 🌟 🌟
            if (groupKey === 'strategyName') {
                let mpMap = {};
                (g.projects || []).forEach(p => {
                    // ดึงชื่อโครงการหลัก ถ้าไม่มีจะแสดงรหัสแทน
                    let mpName = p.mpName || p.masterPlanName || p.mpId || 'ไม่ระบุโครงการหลัก (รออัปเดตข้อมูล)';
                    if (!mpMap[mpName]) mpMap[mpName] = [];
                    mpMap[mpName].push(p);
                });

                for (let mpName in mpMap) {
                    tHtml += `<tr style="background-color: #fdf2e9 !important; -webkit-print-color-adjust: exact; font-weight: bold;">
                                <td style="text-align:center; padding: 8px; border: 1px solid #000;"></td>
                                <td colspan="6" style="padding: 8px; border: 1px solid #000; color: #d35400;">โครงการหลัก: ${mpName}</td>
                              </tr>`;
                    let pCounter = 1;
                    mpMap[mpName].forEach(p => {
                        let sources = [], amounts = [], budget = 0;
                        if (p.fundBreakdown) {
                            sources = Object.keys(p.fundBreakdown);
                            amounts = sources.map(s => p.fundBreakdown[s]);
                            budget = p.budget || p.total || 0;
                        } else if (p.sources && p.amounts) {
                            sources = p.sources;
                            amounts = p.amounts;
                            budget = p.total || p.budget || 0;
                        }
                        let srcHtml = sources.map(s => s.replace('เงิน','')).join('<br>');
                        let amtHtml = amounts.map(a => Number(a).toLocaleString()).join('<br>');
                        tHtml += `<tr>
                            <td style="text-align:center; border: 1px solid #000; padding:8px;">${pCounter++}</td>
                            <td style="border: 1px solid #000; padding:8px;">${p.name}</td>
                            <td style="text-align:center; border: 1px solid #000; padding:8px;">${srcHtml}</td>
                            <td style="text-align:right; border: 1px solid #000; padding:8px;">${amtHtml}</td>
                            <td style="text-align:right; border: 1px solid #000; padding:8px; font-weight:bold;">${Number(budget).toLocaleString()}</td>
                            <td style="text-align:center; border: 1px solid #000; padding:8px;">${p.ownerName || p.owner || '-'}</td>
                            <td style="text-align:center; border: 1px solid #000; padding:8px;">${p.period || '-'}</td>
                        </tr>`;
                    });
                }
            } 
            // 🌟 สำหรับส่วนที่ 5 (กลุ่มงาน > งาน > โครงการย่อย)
            else if (subGroupKey && g[subGroupKey]) {
                let secCounter = 1;
                g[subGroupKey].forEach(sec => {
                    tHtml += `<tr style="background-color: #fcf4ff !important; -webkit-print-color-adjust: exact; font-weight: bold;">
                                <td style="text-align:center; padding: 8px; border: 1px solid #000;">(${secCounter})</td>
                                <td colspan="6" style="padding: 8px; border: 1px solid #000; color: #8e44ad;">งาน: ${sec.secName}</td>
                              </tr>`;
                    let pCounter = 1;
                    sec.projects.forEach(p => {
                        let srcHtml = p.sources.map(s => s.replace('เงิน','')).join('<br>');
                        let amtHtml = p.amounts.map(a => Number(a).toLocaleString()).join('<br>');
                        tHtml += `<tr>
                            <td style="text-align:center; border: 1px solid #000; padding:8px;">${pCounter++}</td>
                            <td style="border: 1px solid #000; padding:8px;">${p.name}</td>
                            <td style="text-align:center; border: 1px solid #000; padding:8px;">${srcHtml}</td>
                            <td style="text-align:right; border: 1px solid #000; padding:8px;">${amtHtml}</td>
                            <td style="text-align:right; border: 1px solid #000; padding:8px; font-weight:bold;">${Number(p.total).toLocaleString()}</td>
                            <td style="text-align:center; border: 1px solid #000; padding:8px;">${p.owner || '-'}</td>
                            <td style="text-align:center; border: 1px solid #000; padding:8px;">${p.period || '-'}</td>
                        </tr>`;
                    });
                    secCounter++;
                });
            } 
            // 🌟 กรณีอื่นๆ
            else {
                let pCounter = 1;
                g.projects.forEach(p => {
                    let sources = Object.keys(p.fundBreakdown || {});
                    let srcHtml = sources.map(s => s.replace('เงิน','')).join('<br>');
                    let amtHtml = sources.map(s => Number(p.fundBreakdown[s]).toLocaleString()).join('<br>');
                    tHtml += `<tr>
                        <td style="text-align:center; border: 1px solid #000; padding:8px;">${pCounter++}</td>
                        <td style="border: 1px solid #000; padding:8px;">${p.name}</td>
                        <td style="text-align:center; border: 1px solid #000; padding:8px;">${srcHtml}</td>
                        <td style="text-align:right; border: 1px solid #000; padding:8px;">${amtHtml}</td>
                        <td style="text-align:right; border: 1px solid #000; padding:8px; font-weight:bold;">${Number(p.budget).toLocaleString()}</td>
                        <td style="text-align:center; border: 1px solid #000; padding:8px;">${p.ownerName || '-'}</td>
                        <td style="text-align:center; border: 1px solid #000; padding:8px;">${p.period || '-'}</td>
                    </tr>`;
                });
            }
        });
        tHtml += `</tbody></table>`;
        return tHtml;
    };


    // ==============================================================
    // 🌟 4. ระบบวาดตารางส่วนที่ 4 (QA) แบบใหม่ (ตัดงบประมาณออก ป้องกันยอดซ้ำซ้อน)
    // ==============================================================
    const buildQATablePart4 = (title, groups) => {
        if (!groups || groups.length === 0) return "";
        let tHtml = `
        <div class="page-break"></div>
        <h2 style="margin-top:30px;">${title}</h2>
        <table border="1" style="width:100%; border-collapse: collapse; margin-top:15px; font-size:14pt;">
            <thead>
                <tr style="background-color: #27ae60 !important; -webkit-print-color-adjust: exact; color: white; text-align: center;">
                    <th style="border: 1px solid #000; padding: 10px; width: 40%; color: white;">มาตรฐานการศึกษา / ประเด็นพิจารณา</th>
                    <th style="border: 1px solid #000; padding: 10px; width: 10%; color: white;">จำนวนโครงการ</th>
                    <th style="border: 1px solid #000; padding: 10px; width: 50%; color: white;">โครงการ / กิจกรรมที่ตอบสนอง</th>
                </tr>
            </thead>
            <tbody>`;

        groups.forEach((g) => {
            let projListStr = "";
            if (g.projects && g.projects.length > 0) {
                projListStr = g.projects.map((p, i) => `<div style="margin-bottom:6px; text-align:left; line-height:1.4;">${i + 1}. <b>[${p.id || '-'}]</b> ${p.name} <br><span style="font-size:12pt; color:#555;">(ผู้รับผิดชอบ: ${p.ownerName || '-'})</span></div>`).join('');
            } else {
                projListStr = `<div style="text-align:center; color:#c0392b; font-style:italic;">- ไม่มีโครงการรองรับ -</div>`;
            }

            tHtml += `
            <tr style="vertical-align:top;">
                <td style="border: 1px solid #000; padding: 10px; font-weight: bold; background-color: #f9fbfc !important; -webkit-print-color-adjust: exact;">${g.qaName || g.name}</td>
                <td style="border: 1px solid #000; text-align:center; padding: 10px; font-weight: bold;">${g.projects ? g.projects.length : 0}</td>
                <td style="border: 1px solid #000; padding: 10px;">${projListStr}</td>
            </tr>`;
        });
        
        tHtml += `</tbody></table>`;
        return tHtml;
    };

    // --- ประกอบร่าง HTML รวม ---
    let extHtmlPart3 = buildProjectTable(`ส่วนที่ 3 สรุปโครงการจำแนกตามกลยุทธ์/แผนงาน ประจำปีงบประมาณ ${data.fiscalYear}`, data.table3Data, 'strategyName');
    let extHtmlPart4 = buildQATablePart4(`ส่วนที่ 4 สรุปความสอดคล้องของโครงการจำแนกตามมาตรฐานการศึกษา ประจำปีงบประมาณ ${data.fiscalYear}`, data.table4Data);
    let extHtmlPart5 = buildProjectTable(`ส่วนที่ 5 สรุปโครงการจำแนกตามกลุ่มบริหารงานและงาน ประจำปีงบประมาณ ${data.fiscalYear}`, data.table5Data, 'deptName', 'sections');

    const reportWin = window.open('', '_blank', 'width=1250,height=900');
    const fullHtml = `<!DOCTYPE html><html lang="th"><head><meta charset="UTF-8"><title>บทสรุปผู้บริหาร แผนปฏิบัติการประจำปี ${data.fiscalYear}</title>
      <link href="https://fonts.googleapis.com/css2?family=Sarabun:wght@400;600;700&display=swap" rel="stylesheet">
      <style>
        @page { size: A4 landscape; margin: 12mm 15mm; }
        body { font-family: 'Sarabun', sans-serif; font-size: 13pt; color: #000; margin: 0; padding: 20px; }
        h2 { text-align: center; font-size: 16pt; margin: 10px 0 15px 0; }
        h3 { font-size: 14pt; margin: 18px 0 8px 0; color: #1f618d; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
        th, td { border: 1px solid #000; padding: 5px 8px; font-size: 12pt; vertical-align: middle; }
        th { background-color: #e8ecef !important; -webkit-print-color-adjust: exact; font-weight: bold; text-align: center; }
        .total-row { background-color: #f8f9fa !important; -webkit-print-color-adjust: exact; font-weight: bold; }
        .page-break { page-break-before: always; }
        .toolbar { background: #2c3e50; color: #fff; padding: 12px 20px; border-radius: 6px; display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
        .btn { border: none; padding: 8px 16px; border-radius: 4px; cursor: pointer; font-family: 'Sarabun'; font-weight: bold; font-size: 14px; color: white; margin-left: 8px; }
        @media print { body { padding: 0; } .toolbar { display: none !important; } }
      </style></head><body>
      <div class="toolbar">
        <div>📊 <b>บทสรุปผู้บริหาร (Executive Summary) แผนปฏิบัติการประจำปี ${data.fiscalYear}</b></div>
        <div>
          <button class="btn" style="background:#27ae60;" onclick="exportAllToExcel()">📥 ดาวน์โหลดเป็น Excel (.xls)</button>
          <button class="btn" style="background:#e74c3c;" onclick="window.print()">🖨️ พิมพ์ / บันทึกเป็น PDF</button>
        </div>
      </div>

      <div id="export-content">
        <!-- ส่วนที่ 1: สรุปตามกลยุทธ์ -->
        <h2>ส่วนที่ 1: ตารางสรุปงบประมาณรายจ่ายจำแนกตามกลยุทธ์ของสถานศึกษา ประจำปีงบประมาณ ${data.fiscalYear}</h2>
        <h3>1.1 งบพัฒนาคุณภาพการศึกษา (คำนวณสัดส่วนร้อยละตามกลยุทธ์ของสถานศึกษา)</h3>
        <table border="1" style="border-collapse: collapse;">
          <thead><tr><th style="width:7%; border: 1px solid #000;">ที่</th><th style="border: 1px solid #000;">กลยุทธ์ของสถานศึกษา (งบพัฒนาคุณภาพ)</th><th style="width:15%; border: 1px solid #000;">จำนวนโครงการ</th><th style="width:20%; border: 1px solid #000;">งบประมาณ (บาท)</th><th style="width:15%; border: 1px solid #000;">คิดเป็นร้อยละ (%)</th></tr></thead>
          <tbody>
            ${t1DevBody}
            <tr class="total-row"><td colspan="2" style="text-align:center; border: 1px solid #000; padding:6px;">รวมงบพัฒนาคุณภาพการศึกษา</td><td style="text-align:center; border: 1px solid #000; padding:6px;">${data.devCount}</td><td style="text-align:right; border: 1px solid #000; padding:6px;">${fmtMoney(data.devTotalBudget)}</td><td style="text-align:right; border: 1px solid #000; padding:6px;">100.00%</td></tr>
          </tbody>
        </table>

        <h3>1.2 สรุปสัดส่วนงบประมาณภาพรวมของสถานศึกษา (งบพัฒนาคุณภาพ และ งบบริหารจัดการ/รายจ่ายประจำ)</h3>
        <table border="1" style="border-collapse: collapse;">
          <thead><tr><th style="width:7%; border: 1px solid #000;">ที่</th><th style="border: 1px solid #000;">ประเภทงบประมาณของสถานศึกษา</th><th style="width:15%; border: 1px solid #000;">จำนวนโครงการ</th><th style="width:20%; border: 1px solid #000;">งบประมาณ (บาท)</th><th style="width:15%; border: 1px solid #000;">สัดส่วนภาพรวม (%)</th></tr></thead>
          <tbody>
            <tr><td style="text-align:center; border: 1px solid #000; padding:6px;">1</td><td style="border: 1px solid #000; padding:6px;">งบพัฒนาคุณภาพการศึกษา (โครงการตามกลยุทธ์)</td><td style="text-align:center; border: 1px solid #000; padding:6px;">${data.devCount}</td><td style="text-align:right; border: 1px solid #000; padding:6px;">${fmtMoney(data.devTotalBudget)}</td><td style="text-align:right; border: 1px solid #000; padding:6px;">${fmtPct(data.grandTotalBudget > 0 ? (data.devTotalBudget / data.grandTotalBudget) * 100 : 0)}</td></tr>
            <tr><td style="text-align:center; border: 1px solid #000; padding:6px;">2</td><td style="border: 1px solid #000; padding:6px;">งบบริหารจัดการ / รายจ่ายประจำและสาธารณูปโภค</td><td style="text-align:center; border: 1px solid #000; padding:6px;">${data.routineCount}</td><td style="text-align:right; border: 1px solid #000; padding:6px;">${fmtMoney(data.routineTotalBudget)}</td><td style="text-align:right; border: 1px solid #000; padding:6px;">${fmtPct(data.grandTotalBudget > 0 ? (data.routineTotalBudget / data.grandTotalBudget) * 100 : 0)}</td></tr>
            <tr class="total-row"><td colspan="2" style="text-align:center; border: 1px solid #000; padding:6px;">รวมงบประมาณรายจ่ายทั้งสิ้น</td><td style="text-align:center; border: 1px solid #000; padding:6px;">${data.grandTotalCount}</td><td style="text-align:right; border: 1px solid #000; padding:6px;">${fmtMoney(data.grandTotalBudget)}</td><td style="text-align:right; border: 1px solid #000; padding:6px;">100.00%</td></tr>
          </tbody>
        </table>

        <!-- ส่วนที่ 2 -->
        <div class="page-break"></div>
        <h2>ส่วนที่ 2: ตารางสรุปงบประมาณรายจ่ายจำแนกตาม 4 กลุ่มบริหารงานและแหล่งงบประมาณ ประจำปีงบประมาณ ${data.fiscalYear}</h2>
        ${t2DevHtml}
        ${t2RoutineHtml}
        ${t2AllHtml}

        <!-- 🌟 ส่วนที่ 3, 4, 5 (รูปแบบใหม่ A4) -->
        ${extHtmlPart3}
        ${extHtmlPart4}
        ${extHtmlPart5}

      </div>

      <scr` + `ipt>
        function exportAllToExcel() {
          const content = document.getElementById('export-content').innerHTML;
          const excelHtml = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"></head><body>' + content + '</body></html>';
          const blob = new Blob([excelHtml], { type: 'application/vnd.ms-excel' });
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = 'บทสรุปผู้บริหาร_แผนปฏิบัติการ_ปี${data.fiscalYear}.xls';
          a.click();
        }
      </scr` + `ipt>
      </body></html>`;
    
    reportWin.document.open();
    reportWin.document.write(fullHtml);
    reportWin.document.close();
}

// ==========================================
// 🌟 ฟังก์ชันเปิดหน้าต่างตรวจรายงานผล (ใช้ SweetAlert2)
// ==========================================
function openReportReviewModal(reportId, encodedReportUrl) {
    const decodedUrl = encodedReportUrl ? decodeURIComponent(encodedReportUrl) : '';
    const openDocHtml = (decodedUrl && decodedUrl.startsWith('http'))
      ? `<div style="margin-bottom:12px;"><a href="${decodedUrl}" target="_blank" style="display:inline-flex; align-items:center; gap:6px; background:#eaf2f8; color:#2471a3; border:1px solid #aed6f1; padding:7px 14px; border-radius:8px; text-decoration:none; font-size:0.88rem; font-weight:600;"><i class="fas fa-file-word"></i> เปิดอ่านเอกสารรายงานผล (Google Docs)</a></div>`
      : '';
    Swal.fire({
        title: '<span style="color:#e67e22;"><i class="fas fa-file-signature"></i> พิจารณารายงานผลโครงการ</span>',
        html: `
            <div style="font-size:0.9rem; color:#7f8c8d; margin-bottom:10px;">รหัสรายงาน: <b>${reportId}</b></div>
            ${openDocHtml}
            <div style="text-align:left; font-weight:bold; color:#2c3e50; font-size:0.95rem; margin-bottom:5px;">ข้อเสนอแนะ/ความเห็น (บังคับกรอกกรณีตีกลับ):</div>
            <textarea id="swal-report-comment" class="swal2-textarea" style="margin:0; width:100%; font-family:'Kanit'; font-size:0.95rem; height:80px;" placeholder="พิมพ์ข้อเสนอแนะ หรือเหตุผลการตีกลับ..."></textarea>
        `,
        showCancelButton: true,
        showDenyButton: true,
        confirmButtonText: '<i class="fas fa-check"></i> รับทราบ / อนุมัติ',
        denyButtonText: '<i class="fas fa-undo"></i> ตีกลับแก้ไข',
        cancelButtonText: 'ปิดหน้าต่าง',
        confirmButtonColor: '#27ae60',
        denyButtonColor: '#e74c3c',
        cancelButtonColor: '#bdc3c7',
        customClass: { container: 'kanit-font' },
        preConfirm: () => {
            return { action: 'approve', comment: document.getElementById('swal-report-comment').value.trim() };
        },
        preDeny: () => {
            const comment = document.getElementById('swal-report-comment').value.trim();
            if (!comment) {
                Swal.showValidationMessage('กรุณาระบุข้อเสนอแนะ หรือเหตุผลสำหรับการตีกลับด้วยครับ!');
                return false;
            }
            return { action: 'return', comment: comment };
        }
    }).then((result) => {
        if (result.isConfirmed) {
            executeReportApprovalDecision(reportId, result.value.action, result.value.comment);
        } else if (result.isDenied) {
            executeReportApprovalDecision(reportId, result.value.action, result.value.comment);
        }
    });
}


// ==========================================
// 🌟 ฟังก์ชันส่งคำสั่งประทับลายเซ็นไปหลังบ้าน
// ==========================================
function executeReportApprovalDecision(reportId, action, comment) {
    let loadingText = action === 'approve' ? 'ระบบกำลังบันทึกข้อมูลและประทับลายเซ็นลง Google Docs<br>กรุณารอสักครู่...' : 'ระบบกำลังส่งกลับให้เจ้าของแก้ไข...';
    
    Swal.fire({ 
        title: 'กำลังประมวลผล...', 
        html: loadingText, 
        allowOutsideClick: false, 
        didOpen: () => Swal.showLoading(),
        customClass: { container: 'kanit-font' }
    });

    google.script.run
        .withSuccessHandler(res => {
            if (res.success) {
                Swal.fire({ icon: 'success', title: 'สำเร็จ!', text: res.message, customClass: { container: 'kanit-font' } }).then(() => {
                    // โหลดตารางใหม่เพื่อให้ข้อมูลที่อนุมัติแล้วหายไปจากตะกร้า
                    if(typeof loadPendingApprovals === 'function') loadPendingApprovals();
                    if(typeof loadA2Approvals === 'function') loadA2Approvals();
                    if(typeof loadA3Approvals === 'function') loadA3Approvals();
                    if(typeof updateNavBadges === 'function') updateNavBadges(true);
                });
            } else {
                Swal.fire('ผิดพลาด', res.message, 'error');
            }
        })
        .withFailureHandler(err => Swal.fire('ผิดพลาด', err.message, 'error'))
        .processReportApproval({ reqId: reportId, action: action, comment: comment }); // ส่ง object ไปให้ backend
}

// =========================================================================
// ระบบสร้างรายงานผลการดำเนินงานรอบ 6 เดือน (พร้อมวางในเล่มรายงาน)
// =========================================================================
function openSixMonthReportModal(periodMode = '6M') {
  const yearSelect = document.getElementById('all-year-filter');
  let selectedYr = yearSelect ? String(yearSelect.value || '').trim() : '';
  if (!selectedYr || selectedYr.toLowerCase() === 'all') {
    selectedYr = (typeof currentFiscalYear !== 'undefined' && currentFiscalYear)
      ? String(currentFiscalYear).replace(/^25/, '')
      : '70';
  }
  const yr = selectedYr.replace(/^25/, '');

  Swal.fire({
    title: 'กำลังประมวลผลรายงานรอบ 6 เดือน...',
    allowOutsideClick: false,
    didOpen: () => Swal.showLoading()
  });

  google.script.run
    .withSuccessHandler(res => {
      const s = res.summary;
      const dev = res.devSummary || { count: 0, completed: 0, inProgress: 0, notStarted: 0, allocated: 0, spent: 0, remaining: 0, percent: 0 };
      const adm = res.adminSummary || { count: 0, completed: 0, inProgress: 0, notStarted: 0, allocated: 0, spent: 0, remaining: 0, percent: 0 };
      const fmt = n => Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      const pctOf = (n, total) => total > 0 ? ((n / total) * 100).toFixed(1) : '0.0';

      // =====================================================
      // 2.1 ตารางสรุปแยกประเภทงบประมาณ (พัฒนาคุณภาพ vs บริหารจัดการ)
      // =====================================================
      const budgetTypeRows = (res.budgetTypes || []).map((bt, idx) => `
        <tr>
          <td style="border:1px solid #000; padding:6px; text-align:center;">${idx + 1}</td>
          <td style="border:1px solid #000; padding:6px;">${bt.label}</td>
          <td style="border:1px solid #000; padding:6px; text-align:center;">${bt.count}</td>
          <td style="border:1px solid #000; padding:6px; text-align:center;">${bt.completed}</td>
          <td style="border:1px solid #000; padding:6px; text-align:center;">${bt.inProgress}</td>
          <td style="border:1px solid #000; padding:6px; text-align:center;">${bt.notStarted}</td>
          <td style="border:1px solid #000; padding:6px; text-align:right;">${fmt(bt.allocated)}</td>
          <td style="border:1px solid #000; padding:6px; text-align:right;">${fmt(bt.spent)}</td>
          <td style="border:1px solid #000; padding:6px; text-align:right;">${fmt(bt.remaining)}</td>
          <td style="border:1px solid #000; padding:6px; text-align:center;">${bt.percent.toFixed(2)}%</td>
        </tr>
      `).join('');

      // =====================================================
      // 2.2 ตารางสรุปแยกตาม 4 กลุ่มบริหารงาน
      // =====================================================
      const deptRows = (res.departments || []).map((d, idx) => `
        <tr>
          <td style="border:1px solid #000; padding:6px; text-align:center;">${idx + 1}</td>
          <td style="border:1px solid #000; padding:6px;">${d.deptName}</td>
          <td style="border:1px solid #000; padding:6px; text-align:center;">${d.count}</td>
          <td style="border:1px solid #000; padding:6px; text-align:center;">${d.completed}</td>
          <td style="border:1px solid #000; padding:6px; text-align:center;">${d.inProgress}</td>
          <td style="border:1px solid #000; padding:6px; text-align:center;">${d.notStarted}</td>
          <td style="border:1px solid #000; padding:6px; text-align:right;">${fmt(d.allocated)}</td>
          <td style="border:1px solid #000; padding:6px; text-align:right;">${fmt(d.spent)}</td>
          <td style="border:1px solid #000; padding:6px; text-align:right;">${fmt(d.remaining)}</td>
          <td style="border:1px solid #000; padding:6px; text-align:center;">${d.percent.toFixed(2)}%</td>
        </tr>
      `).join('');

      // =====================================================
      // 2.3 ตารางสรุปสถานะการเบิกจ่ายแยกตามแหล่งงบประมาณ
      // =====================================================
      const fundList = res.fundingSources || [];
      const fundAllocTotal = fundList.reduce((acc, f) => acc + f.allocated, 0);
      const fundSpentTotal = fundList.reduce((acc, f) => acc + f.spent, 0);
      const fundRemTotal = fundAllocTotal - fundSpentTotal;
      const fundPctTotal = fundAllocTotal > 0 ? ((fundSpentTotal / fundAllocTotal) * 100).toFixed(2) : '0.00';

      const fundRows = fundList.length > 0
        ? fundList.map((f, idx) => `
          <tr>
            <td style="border:1px solid #000; padding:6px; text-align:center;">${idx + 1}</td>
            <td style="border:1px solid #000; padding:6px;">${f.source}</td>
            <td style="border:1px solid #000; padding:6px; text-align:right;">${fmt(f.allocated)}</td>
            <td style="border:1px solid #000; padding:6px; text-align:right;">${fmt(f.spent)}</td>
            <td style="border:1px solid #000; padding:6px; text-align:right;">${fmt(f.remaining)}</td>
            <td style="border:1px solid #000; padding:6px; text-align:center;">${f.percent.toFixed(2)}%</td>
          </tr>
        `).join('')
        : `<tr><td colspan="6" style="border:1px solid #000; padding:8px; text-align:center;">ไม่พบข้อมูลแหล่งงบประมาณ</td></tr>`;

      const centralNote = s.centralSpent > 0
        ? `<p style="font-size:14.5pt; margin:4px 0 14px 0; color:#333;"><i>หมายเหตุ: ไม่รวมการเบิกจ่ายสมทบจากงบอำนวยการกลาง จำนวน ${fmt(s.centralSpent)} บาท</i></p>`
        : '';

      // =====================================================
      // ฟังก์ชันสร้างตารางรายโครงการแยกตาม กลุ่มบริหารงาน -> ชื่องานย่อย (Section)
      // ใช้เหมือนกันทั้งส่วนที่ 3 (งบพัฒนาคุณภาพ) และส่วนที่ 4 (งบบริหารจัดการ)
      // =====================================================
      const buildProjectGroupTables = (projList, categoryLabel) => {
        if (!projList || projList.length === 0) {
          return `<p style="margin:6px 0 14px 1.5em; color:#555;">ไม่มีโครงการที่ได้รับอนุมัติในหมวด${categoryLabel}</p>`;
        }

        const activeDepts = (res.departments || []).filter(dept =>
          projList.some(p => p.deptNum === dept.deptNum)
        );

        let groupHtml = activeDepts.map((dept, dIdx) => {
          const deptProjs = projList.filter(p => p.deptNum === dept.deptNum);
          const deptAlloc = deptProjs.reduce((sum, p) => sum + p.allocated, 0);
          const deptSpent = deptProjs.reduce((sum, p) => sum + p.spent, 0);
          const deptRem = deptAlloc - deptSpent;
          const deptPct = deptAlloc > 0 ? ((deptSpent / deptAlloc) * 100).toFixed(2) : '0.00';

          let currentSecKey = null;
          let projSeq = 0;
          let rowsHtml = '';

          deptProjs.forEach(p => {
            const secKey = `${p.secNum}||${p.secName}`;
            if (secKey !== currentSecKey) {
              currentSecKey = secKey;
              rowsHtml += `
                <tr style="background-color:#eef4fb; font-weight:bold;">
                  <td colspan="8" style="border:1px solid #000; padding:6px 8px;">${p.secName}</td>
                </tr>
              `;
            }
            projSeq++;
            rowsHtml += `
              <tr>
                <td style="border:1px solid #000; padding:5px; text-align:center;">${projSeq}</td>
                <td style="border:1px solid #000; padding:5px;">${p.name}</td>
                <td style="border:1px solid #000; padding:5px;">${p.owner}</td>
                <td style="border:1px solid #000; padding:5px; text-align:right;">${fmt(p.allocated)}</td>
                <td style="border:1px solid #000; padding:5px; text-align:right;">${fmt(p.spent)}</td>
                <td style="border:1px solid #000; padding:5px; text-align:right;">${fmt(p.remaining)}</td>
                <td style="border:1px solid #000; padding:5px; text-align:center;">${p.status}</td>
                <td style="border:1px solid #000; padding:5px;">${p.note}</td>
              </tr>
            `;
          });

          return `
            <p style="font-weight:bold; font-size:16pt; margin:14px 0 6px 0;">${dIdx + 1}. ${dept.deptName}</p>
            <table style="width:100%; border-collapse:collapse; font-size:14.5pt; margin-bottom:14px;">
              <thead>
                <tr style="background-color:#e9ecef; font-weight:bold; text-align:center;">
                  <th style="border:1px solid #000; padding:5px; width:5%;">ที่</th>
                  <th style="border:1px solid #000; padding:5px; width:24%;">ชื่อโครงการ</th>
                  <th style="border:1px solid #000; padding:5px; width:14%;">ผู้รับผิดชอบ</th>
                  <th style="border:1px solid #000; padding:5px; width:10%;">งบจัดสรร</th>
                  <th style="border:1px solid #000; padding:5px; width:10%;">เบิกจ่าย</th>
                  <th style="border:1px solid #000; padding:5px; width:10%;">คงเหลือ</th>
                  <th style="border:1px solid #000; padding:5px; width:11%;">สถานะ</th>
                  <th style="border:1px solid #000; padding:5px; width:16%;">ผลการดำเนินงาน / หมายเหตุ</th>
                </tr>
              </thead>
              <tbody>
                ${rowsHtml}
                <tr style="background-color:#f8f9fa; font-weight:bold;">
                  <td colspan="3" style="border:1px solid #000; padding:6px; text-align:center;">รวม${dept.deptName} (${deptProjs.length} โครงการ)</td>
                  <td style="border:1px solid #000; padding:6px; text-align:right;">${fmt(deptAlloc)}</td>
                  <td style="border:1px solid #000; padding:6px; text-align:right;">${fmt(deptSpent)}</td>
                  <td style="border:1px solid #000; padding:6px; text-align:right;">${fmt(deptRem)}</td>
                  <td colspan="2" style="border:1px solid #000; padding:6px; text-align:center;">เบิกจ่ายร้อยละ ${deptPct}</td>
                </tr>
              </tbody>
            </table>
          `;
        }).join('');

        return groupHtml;
      };

      const devSectionHtml = buildProjectGroupTables(res.devProjects || [], 'งบพัฒนาคุณภาพการศึกษา');
      const adminSectionHtml = buildProjectGroupTables(res.adminProjects || [], 'งบบริหารจัดการ');

      const reportHtml = `
        <div id="six-month-report-content" style="font-family:'TH Sarabun New','Sarabun',sans-serif; font-size:16pt; line-height:1.45; color:#000; text-align:left; background:#fff; padding:20px;">
          <div style="text-align:center; font-weight:bold; font-size:18pt; margin-bottom:12px;">
            รายงานผลการดำเนินงานตามแผนปฏิบัติการประจำปีงบประมาณ พ.ศ. ${s.fyFull}<br>
            ${s.periodLabel}
          </div>

          <p style="font-weight:bold; margin:12px 0 6px 0;">1. บทสรุปภาพรวมผลการดำเนินงาน</p>
          <p style="text-indent:2.5em; text-align:justify; margin:0 0 8px 0;">
            <strong>1.1 งบพัฒนาคุณภาพการศึกษา</strong> มีโครงการที่ได้รับอนุมัติจำนวน <strong>${dev.count} โครงการ</strong> 
            จำแนกเป็นโครงการที่ดำเนินการและส่งรายงานผลแล้วเสร็จจำนวน <strong>${dev.completed} โครงการ</strong> (ร้อยละ ${pctOf(dev.completed, dev.count)}) 
            อยู่ระหว่างดำเนินการจำนวน <strong>${dev.inProgress} โครงการ</strong> (ร้อยละ ${pctOf(dev.inProgress, dev.count)}) 
            และยังไม่เริ่มดำเนินการจำนวน <strong>${dev.notStarted} โครงการ</strong> (ร้อยละ ${pctOf(dev.notStarted, dev.count)}) 
            โดยได้รับจัดสรรงบประมาณทั้งสิ้น <strong>${fmt(dev.allocated)} บาท</strong> 
            เบิกจ่ายไปแล้วเป็นเงิน <strong>${fmt(dev.spent)} บาท</strong> (คิดเป็นร้อยละ <strong>${dev.percent.toFixed(2)}</strong>) 
            และคงเหลืองบประมาณเป็นเงิน <strong>${fmt(dev.remaining)} บาท</strong>
          </p>
          <p style="text-indent:2.5em; text-align:justify; margin:0 0 8px 0;">
            <strong>1.2 งบบริหารจัดการ</strong> มีโครงการและรายการที่ได้รับอนุมัติจำนวน <strong>${adm.count} โครงการ</strong> 
            จำแนกเป็นโครงการที่ดำเนินการและส่งรายงานผลแล้วเสร็จจำนวน <strong>${adm.completed} โครงการ</strong> (ร้อยละ ${pctOf(adm.completed, adm.count)}) 
            อยู่ระหว่างดำเนินการจำนวน <strong>${adm.inProgress} โครงการ</strong> (ร้อยละ ${pctOf(adm.inProgress, adm.count)}) 
            และยังไม่เริ่มดำเนินการจำนวน <strong>${adm.notStarted} โครงการ</strong> (ร้อยละ ${pctOf(adm.notStarted, adm.count)}) 
            โดยได้รับจัดสรรงบประมาณทั้งสิ้น <strong>${fmt(adm.allocated)} บาท</strong> 
            เบิกจ่ายไปแล้วเป็นเงิน <strong>${fmt(adm.spent)} บาท</strong> (คิดเป็นร้อยละ <strong>${adm.percent.toFixed(2)}</strong>) 
            และคงเหลืองบประมาณเป็นเงิน <strong>${fmt(adm.remaining)} บาท</strong>
          </p>
          <p style="text-indent:2.5em; text-align:justify; margin:0 0 14px 0;">
            <strong>1.3 สรุปภาพรวมทั้งโรงเรียน</strong> โรงเรียนโสภณศิริราษฎร์มีโครงการที่ได้รับอนุมัติตามแผนปฏิบัติการประจำปีงบประมาณ พ.ศ. ${s.fyFull} 
            รวมทั้งสิ้นจำนวน <strong>${s.totalProjects} โครงการ</strong> 
            ดำเนินการและรายงานผลแล้วเสร็จจำนวน <strong>${s.completedCount} โครงการ</strong> (ร้อยละ ${pctOf(s.completedCount, s.totalProjects)}) 
            อยู่ระหว่างดำเนินการจำนวน <strong>${s.inProgressCount} โครงการ</strong> (ร้อยละ ${pctOf(s.inProgressCount, s.totalProjects)}) 
            และยังไม่เริ่มดำเนินการจำนวน <strong>${s.notStartedCount} โครงการ</strong> (ร้อยละ ${pctOf(s.notStartedCount, s.totalProjects)}) 
            ได้รับจัดสรรงบประมาณรวมทั้งสิ้น <strong>${fmt(s.totalAllocated)} บาท</strong> 
            มีผลการเบิกจ่ายสะสมเป็นเงิน <strong>${fmt(s.totalSpent)} บาท</strong> (คิดเป็นร้อยละ <strong>${s.spentPercent.toFixed(2)}</strong> ของงบประมาณที่ได้รับจัดสรร) 
            และคงเหลืองบประมาณสำหรับดำเนินงานต่อไปเป็นเงิน <strong>${fmt(s.totalRemaining)} บาท</strong>
          </p>

          <p style="font-weight:bold; margin:14px 0 6px 0;">2. สรุปผลการดำเนินงานและผลการใช้จ่ายงบประมาณ</p>

          <p style="font-weight:bold; margin:8px 0 6px 0;">2.1 ตารางสรุปผลการดำเนินงานและผลการใช้จ่ายงบประมาณ จำแนกตามประเภทงบประมาณ</p>
          <table style="width:100%; border-collapse:collapse; font-size:15pt; margin-bottom:14px;">
            <thead>
              <tr style="background-color:#e9ecef; font-weight:bold; text-align:center;">
                <th style="border:1px solid #000; padding:6px;">ที่</th>
                <th style="border:1px solid #000; padding:6px;">ประเภทงบประมาณ</th>
                <th style="border:1px solid #000; padding:6px;">รวม (โครงการ)</th>
                <th style="border:1px solid #000; padding:6px;">แล้วเสร็จ (รายงานแล้ว)</th>
                <th style="border:1px solid #000; padding:6px;">อยู่ระหว่างดำเนินการ</th>
                <th style="border:1px solid #000; padding:6px;">ยังไม่เริ่ม</th>
                <th style="border:1px solid #000; padding:6px;">งบจัดสรร (บาท)</th>
                <th style="border:1px solid #000; padding:6px;">เบิกจ่าย (บาท)</th>
                <th style="border:1px solid #000; padding:6px;">คงเหลือ (บาท)</th>
                <th style="border:1px solid #000; padding:6px;">ร้อยละเบิกจ่าย</th>
              </tr>
            </thead>
            <tbody>
              ${budgetTypeRows}
              <tr style="background-color:#f8f9fa; font-weight:bold;">
                <td colspan="2" style="border:1px solid #000; padding:6px; text-align:center;">รวมทั้งสิ้น</td>
                <td style="border:1px solid #000; padding:6px; text-align:center;">${s.totalProjects}</td>
                <td style="border:1px solid #000; padding:6px; text-align:center;">${s.completedCount}</td>
                <td style="border:1px solid #000; padding:6px; text-align:center;">${s.inProgressCount}</td>
                <td style="border:1px solid #000; padding:6px; text-align:center;">${s.notStartedCount}</td>
                <td style="border:1px solid #000; padding:6px; text-align:right;">${fmt(s.totalAllocated)}</td>
                <td style="border:1px solid #000; padding:6px; text-align:right;">${fmt(s.totalSpent)}</td>
                <td style="border:1px solid #000; padding:6px; text-align:right;">${fmt(s.totalRemaining)}</td>
                <td style="border:1px solid #000; padding:6px; text-align:center;">${s.spentPercent.toFixed(2)}%</td>
              </tr>
            </tbody>
          </table>

          <p style="font-weight:bold; margin:12px 0 6px 0;">2.2 ตารางสรุปผลการดำเนินงานและผลการใช้จ่ายงบประมาณ จำแนกตามกลุ่มบริหารงาน</p>
          <table style="width:100%; border-collapse:collapse; font-size:15pt; margin-bottom:14px;">
            <thead>
              <tr style="background-color:#e9ecef; font-weight:bold; text-align:center;">
                <th style="border:1px solid #000; padding:6px;">ที่</th>
                <th style="border:1px solid #000; padding:6px;">กลุ่มบริหารงาน</th>
                <th style="border:1px solid #000; padding:6px;">รวม (โครงการ)</th>
                <th style="border:1px solid #000; padding:6px;">แล้วเสร็จ (รายงานแล้ว)</th>
                <th style="border:1px solid #000; padding:6px;">อยู่ระหว่างดำเนินการ</th>
                <th style="border:1px solid #000; padding:6px;">ยังไม่เริ่ม</th>
                <th style="border:1px solid #000; padding:6px;">งบจัดสรร (บาท)</th>
                <th style="border:1px solid #000; padding:6px;">เบิกจ่าย (บาท)</th>
                <th style="border:1px solid #000; padding:6px;">คงเหลือ (บาท)</th>
                <th style="border:1px solid #000; padding:6px;">ร้อยละเบิกจ่าย</th>
              </tr>
            </thead>
            <tbody>
              ${deptRows}
              <tr style="background-color:#f8f9fa; font-weight:bold;">
                <td colspan="2" style="border:1px solid #000; padding:6px; text-align:center;">รวมทั้งสิ้น</td>
                <td style="border:1px solid #000; padding:6px; text-align:center;">${s.totalProjects}</td>
                <td style="border:1px solid #000; padding:6px; text-align:center;">${s.completedCount}</td>
                <td style="border:1px solid #000; padding:6px; text-align:center;">${s.inProgressCount}</td>
                <td style="border:1px solid #000; padding:6px; text-align:center;">${s.notStartedCount}</td>
                <td style="border:1px solid #000; padding:6px; text-align:right;">${fmt(s.totalAllocated)}</td>
                <td style="border:1px solid #000; padding:6px; text-align:right;">${fmt(s.totalSpent)}</td>
                <td style="border:1px solid #000; padding:6px; text-align:right;">${fmt(s.totalRemaining)}</td>
                <td style="border:1px solid #000; padding:6px; text-align:center;">${s.spentPercent.toFixed(2)}%</td>
              </tr>
            </tbody>
          </table>

          <p style="font-weight:bold; margin:12px 0 6px 0;">2.3 ตารางสรุปสถานะการเบิกจ่ายงบประมาณ จำแนกตามแหล่งงบประมาณ</p>
          <table style="width:100%; border-collapse:collapse; font-size:15pt; margin-bottom:6px;">
            <thead>
              <tr style="background-color:#e9ecef; font-weight:bold; text-align:center;">
                <th style="border:1px solid #000; padding:6px; width:7%;">ที่</th>
                <th style="border:1px solid #000; padding:6px; width:35%;">แหล่งงบประมาณ</th>
                <th style="border:1px solid #000; padding:6px; width:15%;">งบจัดสรร (บาท)</th>
                <th style="border:1px solid #000; padding:6px; width:15%;">เบิกจ่ายแล้ว (บาท)</th>
                <th style="border:1px solid #000; padding:6px; width:15%;">คงเหลือ (บาท)</th>
                <th style="border:1px solid #000; padding:6px; width:13%;">ร้อยละเบิกจ่าย</th>
              </tr>
            </thead>
            <tbody>
              ${fundRows}
              <tr style="background-color:#f8f9fa; font-weight:bold;">
                <td colspan="2" style="border:1px solid #000; padding:6px; text-align:center;">รวมทั้งสิ้น</td>
                <td style="border:1px solid #000; padding:6px; text-align:right;">${fmt(fundAllocTotal)}</td>
                <td style="border:1px solid #000; padding:6px; text-align:right;">${fmt(fundSpentTotal)}</td>
                <td style="border:1px solid #000; padding:6px; text-align:right;">${fmt(fundRemTotal)}</td>
                <td style="border:1px solid #000; padding:6px; text-align:center;">${fundPctTotal}%</td>
              </tr>
            </tbody>
          </table>
          ${centralNote}

          <p style="font-weight:bold; margin:16px 0 4px 0;">3. รายละเอียดผลการดำเนินงานและผลการใช้จ่ายงบประมาณรายโครงการ (งบพัฒนาคุณภาพการศึกษา)</p>
          ${devSectionHtml}

          <p style="font-weight:bold; margin:18px 0 4px 0;">4. รายละเอียดผลการดำเนินงานและผลการใช้จ่ายงบประมาณรายโครงการ (งบบริหารจัดการ)</p>
          ${adminSectionHtml}
        </div>
      `;

      Swal.fire({
        title: `<span style="font-family:'Kanit'; font-size:1.15rem;">ตัวอย่างรายงานผลการดำเนินงาน (ปีงบประมาณ ${s.fyFull})</span>`,
        width: '94%',
        html: `
          <div style="display:flex; flex-wrap:wrap; gap:8px; justify-content:space-between; align-items:center; margin-bottom:10px; padding:10px; background:#f1f5f9; border-radius:8px; font-family:'Kanit';">
            <div>
              <label style="font-size:0.9rem; font-weight:bold; margin-right:6px;">ช่วงข้อมูล:</label>
              <select onchange="openSixMonthReportModal(this.value)" style="padding:5px 10px; border-radius:6px; border:1px solid #cbd5e1; font-family:'Kanit';">
                <option value="6M" ${periodMode === '6M' ? 'selected' : ''}>รอบ 6 เดือน (1 ต.ค. – 31 มี.ค.)</option>
                <option value="ALL" ${periodMode === 'ALL' ? 'selected' : ''}>ข้อมูลสะสมถึงปัจจุบัน</option>
              </select>
            </div>
            <div style="display:flex; gap:8px;">
              <button type="button" onclick="copySixMonthReportToClipboard()" style="background:#2980b9; color:#fff; border:none; padding:7px 14px; border-radius:6px; font-family:'Kanit'; cursor:pointer;">
                <i class="fas fa-copy"></i> คัดลอกทั้งหมด (วางใน Word ได้เลย)
              </button>
              <button type="button" onclick="downloadSixMonthReportDoc('${s.fyFull}')" style="background:#27ae60; color:#fff; border:none; padding:7px 14px; border-radius:6px; font-family:'Kanit'; cursor:pointer;">
                <i class="fas fa-file-word"></i> ดาวน์โหลดไฟล์ Word (.doc)
              </button>
            </div>
          </div>
          <div style="max-height:68vh; overflow-y:auto; border:1px solid #cbd5e1; border-radius:6px; box-shadow:inset 0 0 6px rgba(0,0,0,0.06);">
            ${reportHtml}
          </div>
        `,
        showConfirmButton: true,
        confirmButtonText: 'ปิดหน้าต่าง',
        confirmButtonColor: '#64748b'
      });
    })
    .withFailureHandler(err => {
      Swal.fire('เกิดข้อผิดพลาด', err.message || 'ไม่สามารถดึงข้อมูลรายงานได้', 'error');
    })
    .getSixMonthReportData(yr, periodMode);
}

// คัดลอกเนื้อหาพร้อมตารางลง Clipboard เพื่อไป Ctrl+V ใน Word
function copySixMonthReportToClipboard() {
  const el = document.getElementById('six-month-report-content');
  if (!el) return;

  const range = document.createRange();
  range.selectNode(el);
  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);

  try {
    document.execCommand('copy');
    selection.removeAllRanges();
    Swal.fire({
      toast: true,
      position: 'top-end',
      icon: 'success',
      title: 'คัดลอกรายงานเรียบร้อย! นำไปกด Ctrl+V ใน Word ได้เลยครับ',
      showConfirmButton: false,
      timer: 3000
    });
  } catch (e) {
    showAppSwal('คัดลอกไม่สำเร็จ กรุณากดปุ่มดาวน์โหลดไฟล์ Word แทนครับ');
  }
}


// ดาวน์โหลดเป็นไฟล์ .doc เปิดแก้ไขต่อใน Word ได้ทันที
function downloadSixMonthReportDoc(fyFull) {
  const el = document.getElementById('six-month-report-content');
  if (!el) return;

  const docHtml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <meta charset="utf-8">
      <style>
        @page { size: A4 portrait; margin: 2cm 2cm 2cm 2.5cm; }
        body { font-family: 'TH Sarabun New', 'Sarabun', sans-serif; font-size: 16pt; }
        table { border-collapse: collapse; width: 100%; }
        th, td { border: 1px solid #000000; padding: 5px; vertical-align: top; }
      </style>
    </head>
    <body>${el.innerHTML}</body>
    </html>
  `;

  const blob = new Blob(['\ufeff', docHtml], { type: 'application/msword;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `รายงานผลรอบ6เดือน_ปีงบประมาณ_${fyFull}.doc`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
