// ==========================================================================
// 📦 Module: js/dashboard-calendar.js
// 📝 แดชบอร์ดผู้บริหาร (หน้าแรก) และปฏิทินปฏิบัติงาน (Roadmap)
// ==========================================================================

  

  function updateDashboardUI(stats) {
    if(document.getElementById('dash-total')) document.getElementById('dash-total').innerText = stats.total || 0;
    if(document.getElementById('dash-draft')) document.getElementById('dash-draft').innerText = stats.draft || 0;
    if(document.getElementById('dash-pending')) document.getElementById('dash-pending').innerText = stats.pending || 0;
    if(document.getElementById('dash-approved')) document.getElementById('dash-approved').innerText = stats.approved || 0;
  }

  
  function handleDashboardError(error) {
    if(document.getElementById('dash-total')) document.getElementById('dash-total').innerText = "Err";
  }


// =========================================================================
// 🌟 โหลดและวาดหน้าจอ Dashboard สรุปผล
// =========================================================================
let isDashboardYearLoaded = false; 

let fundChartInstance = null;      


function loadDashboardData() {
    const yearFilter = document.getElementById('dash-year-filter');
    const year = yearFilter ? yearFilter.value : 'ALL';
    Swal.fire({ title: 'กำลังโหลดข้อมูลแดชบอร์ด...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
    
    google.script.run
      .withSuccessHandler(function(res) {
          Swal.close();
          if (!res || !res.success) { 
              Swal.fire('ไม่พบข้อมูล', res ? res.message : 'เกิดข้อผิดพลาดในการโหลด', 'info'); 
              return; 
          }

          document.getElementById('dash-central-budget').innerText = (res.centralBudget || 0).toLocaleString(undefined, {minimumFractionDigits:2, maximumFractionDigits:2});
          document.getElementById('dash-central-spent').innerText = (res.centralSpent || 0).toLocaleString(undefined, {minimumFractionDigits:2, maximumFractionDigits:2});
          document.getElementById('dash-central-remaining').innerText = (res.centralRemaining || 0).toLocaleString(undefined, {minimumFractionDigits:2, maximumFractionDigits:2});

          document.getElementById('dash-stat-total').innerText = (res.stat && res.stat.total) || 0;
          document.getElementById('dash-stat-draft').innerText = (res.stat && res.stat.draft) || 0;
          document.getElementById('dash-stat-pending').innerText = (res.stat && res.stat.pending) || 0;
          document.getElementById('dash-stat-approved').innerText = (res.stat && res.stat.approved) || 0;

          document.getElementById('dash-stat-impl-pending').innerText = (res.impl && res.impl.pending) || 0;
          document.getElementById('dash-stat-impl-progress').innerText = (res.impl && res.impl.progress) || 0;
          document.getElementById('dash-stat-cancelled').innerText = (res.impl && res.impl.cancelled) || 0;

          document.getElementById('dash-stat-report-waiting').innerText = (res.rep && res.rep.waiting) || 0;
          document.getElementById('dash-stat-reported').innerText = (res.rep && res.rep.reported) || 0;

          let tSpent = res.totalSpent || 0;
          let tBud = res.totalBudget || 0;
          let pctOverall = tBud > 0 ? (tSpent / tBud) * 100 : 0;
          document.getElementById('dash-overall-percent').innerText = Math.round(pctOverall) + '%';
          document.getElementById('dash-overall-bar').style.width = Math.min(pctOverall, 100) + '%';
          document.getElementById('dash-overall-spent').innerText = tSpent.toLocaleString(undefined, {minimumFractionDigits:2});
          document.getElementById('dash-overall-budget').innerText = tBud.toLocaleString(undefined, {minimumFractionDigits:2});

          let qSpent = (res.catQ && res.catQ.spent) || 0; 
          let qBud = (res.catQ && res.catQ.budget) || 0;
          let pctQ = qBud > 0 ? (qSpent / qBud) * 100 : 0;
          document.getElementById('dash-q-pct').innerText = Math.round(pctQ) + '%';
          document.getElementById('dash-q-bar').style.width = Math.min(pctQ, 100) + '%';
          document.getElementById('dash-q-text').innerText = `ใช้จริง ${qSpent.toLocaleString()} / แผน ${qBud.toLocaleString()} บาท`;

          let aSpent = (res.catA && res.catA.spent) || 0; 
          let aBud = (res.catA && res.catA.budget) || 0;
          let pctA = aBud > 0 ? (aSpent / aBud) * 100 : 0;
          document.getElementById('dash-a-pct').innerText = Math.round(pctA) + '%';
          document.getElementById('dash-a-bar').style.width = Math.min(pctA, 100) + '%';
          document.getElementById('dash-a-text').innerText = `ใช้จริง ${aSpent.toLocaleString()} / แผน ${aBud.toLocaleString()} บาท`;

          if (typeof drawFundBarChart === 'function') {
              drawFundBarChart(res.funds || []);
          }

          let deptHtml = '';
          if (res.depts) {
              for (let dName in res.depts) {
                  let d = res.depts[dName];
                  deptHtml += `<tr style="border-bottom: 1px solid #ecf0f1;">
                     <td style="padding: 12px; text-align: left; font-weight: bold; color: #34495e;">${dName}</td>
                     <td style="padding: 12px; font-weight: bold;">${d.total}</td>
                     <td style="padding: 12px; color: #f39c12; font-weight: bold;">${d.pendingApprove}</td>
                     <td style="padding: 12px; color: #3498db; font-weight: bold;">${d.ready}</td>
                     <td style="padding: 12px; color: #9b59b6; font-weight: bold;">${d.progress}</td>
                     <td style="padding: 12px; color: #27ae60; font-weight: bold;">${d.completed}</td>
                     <td style="padding: 12px; color: #e74c3c; font-weight: bold;">${d.cancelled}</td>
                  </tr>`;
              }
          }
          if (!deptHtml) deptHtml = '<tr><td colspan="7" style="padding: 20px; text-align: center;">ไม่มีข้อมูลกลุ่มงาน</td></tr>';
          if (document.getElementById('dash-dept-tbody')) document.getElementById('dash-dept-tbody').innerHTML = deptHtml;

          let qHtml = '';
          if (res.quarterly) {
              let totalQ = { 1:{p:0, a:0}, 2:{p:0, a:0}, 3:{p:0, a:0}, 4:{p:0, a:0} };
              for (let src in res.quarterly) {
                  let q = res.quarterly[src];
                  totalQ[1].p += q[1].plan; totalQ[1].a += q[1].actual;
                  totalQ[2].p += q[2].plan; totalQ[2].a += q[2].actual;
                  totalQ[3].p += q[3].plan; totalQ[3].a += q[3].actual;
                  totalQ[4].p += q[4].plan; totalQ[4].a += q[4].actual;
                  
                  qHtml += `<tr style="border-bottom: 1px solid #ecf0f1;">
                     <td style="padding: 12px; text-align: left; font-weight: bold; color: #2c3e50; border-right: 1px solid #ecf0f1;">${src}</td>
                     <td style="padding: 12px;">${q[1].plan.toLocaleString()}</td><td style="padding: 12px; border-right: 1px solid #ecf0f1; color: #c0392b;">${q[1].actual.toLocaleString()}</td>
                     <td style="padding: 12px;">${q[2].plan.toLocaleString()}</td><td style="padding: 12px; border-right: 1px solid #ecf0f1; color: #c0392b;">${q[2].actual.toLocaleString()}</td>
                     <td style="padding: 12px;">${q[3].plan.toLocaleString()}</td><td style="padding: 12px; border-right: 1px solid #ecf0f1; color: #c0392b;">${q[3].actual.toLocaleString()}</td>
                     <td style="padding: 12px;">${q[4].plan.toLocaleString()}</td><td style="padding: 12px; color: #c0392b;">${q[4].actual.toLocaleString()}</td>
                  </tr>`;
              }
              qHtml += `<tr style="background: #fdfefe; border-top: 2px solid #bdc3c7;">
                 <td style="padding: 12px; text-align: right; font-weight: bold; color: #2c3e50; border-right: 1px solid #ecf0f1;">รวมทุกแหล่งงบ</td>
                 <td style="padding: 12px; font-weight: bold;">${totalQ[1].p.toLocaleString()}</td><td style="padding: 12px; border-right: 1px solid #ecf0f1; font-weight: bold; color: #c0392b;">${totalQ[1].a.toLocaleString()}</td>
                 <td style="padding: 12px; font-weight: bold;">${totalQ[2].p.toLocaleString()}</td><td style="padding: 12px; border-right: 1px solid #ecf0f1; font-weight: bold; color: #c0392b;">${totalQ[2].a.toLocaleString()}</td>
                 <td style="padding: 12px; font-weight: bold;">${totalQ[3].p.toLocaleString()}</td><td style="padding: 12px; border-right: 1px solid #ecf0f1; font-weight: bold; color: #c0392b;">${totalQ[3].a.toLocaleString()}</td>
                 <td style="padding: 12px; font-weight: bold;">${totalQ[4].p.toLocaleString()}</td><td style="padding: 12px; font-weight: bold; color: #c0392b;">${totalQ[4].a.toLocaleString()}</td>
              </tr>`;
          }
          if (!qHtml) qHtml = '<tr><td colspan="9" style="padding: 20px; text-align: center;">ไม่มีข้อมูลไตรมาส</td></tr>';
          if (document.getElementById('dash-quarterly-tbody')) document.getElementById('dash-quarterly-tbody').innerHTML = qHtml;
      })
      .withFailureHandler(function(err) {
          Swal.close();
          Swal.fire('ข้อผิดพลาด', 'ระบบเชื่อมต่อหลังบ้านไม่สำเร็จ: ' + err.message, 'error');
      })
      .getDashboardData(year);
  }


// =========================================================================
// 🌟 ฟังก์ชันวาดกราฟแท่ง (Chart.js) แยกตามกองเงิน
// =========================================================================
function drawFundBarChart(fundsData) {
    const ctx = document.getElementById('fundBarChart');
    if (!ctx) return;
    
    if (fundChartInstance) fundChartInstance.destroy();

    // 🌟 เอาเงื่อนไข filter 'อำนวยการ' ออก ปล่อยให้มันวาดข้อมูลอิสระ
    let activeFunds = fundsData.filter(f => f.budget > 0);
    
    let labels = activeFunds.map(f => f.source);
    let budgetData = activeFunds.map(f => f.budget);
    let spentData = activeFunds.map(f => f.spent);

    fundChartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'งบตามแผน (จัดสรรไว้)',
                    data: budgetData,
                    backgroundColor: 'rgba(52, 152, 219, 0.7)',
                    borderColor: 'rgba(41, 128, 185, 1)',
                    borderWidth: 1,
                    borderRadius: 4
                },
                {
                    label: 'ใช้จริงไปแล้ว',
                    data: spentData,
                    backgroundColor: 'rgba(231, 76, 60, 0.8)',
                    borderColor: 'rgba(192, 57, 43, 1)',
                    borderWidth: 1,
                    borderRadius: 4
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: 'top', labels: { font: { family: "'Kanit', sans-serif" } } },
                tooltip: { 
                    callbacks: { 
                        label: function(context) {
                            let val = context.raw || 0;
                            return context.dataset.label + ': ' + val.toLocaleString() + ' บาท';
                        }
                    },
                    titleFont: { family: "'Kanit', sans-serif" },
                    bodyFont: { family: "'Kanit', sans-serif" }
                }
            },
            scales: {
                y: { 
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) { return value.toLocaleString(); },
                        font: { family: "'Kanit', sans-serif" }
                    }
                },
                x: { ticks: { font: { family: "'Kanit', sans-serif" } } }
            }
        }
    });
}

// ==========================================
// 🌟 ระบบแผนภูมิระยะเวลาดำเนินโครงการ (Yearly Roadmap)
// ==========================================

function initCalendar() {
    // 1. ตั้งค่า Dropdown ปีงบประมาณ
    const d = new Date();
    let currentBuddhistYear = d.getFullYear() + 543;
    if (d.getMonth() >= 9) currentBuddhistYear += 1; 
    
    const yearSelect = document.getElementById('roadmap-year-filter');
    if (yearSelect && yearSelect.options.length === 0) {
        let opts = '';
        for (let y = currentBuddhistYear + 1; y >= currentBuddhistYear - 2; y--) {
            let isSelected = (y === currentBuddhistYear) ? 'selected' : '';
            opts += `<option value="${y}" ${isSelected}>ปีงบประมาณ 25${String(y).substring(2)}</option>`;
        }
        yearSelect.innerHTML = opts;
    }
    
    // 🌟 2. สั่งให้ไปดึงข้อมูลโครงการมาใหม่ทันที
    fetchAndRenderRoadmap();
}


// 🌟 ฟังก์ชันใหม่: ทำหน้าที่วิ่งไปขอข้อมูลจากหลังบ้าน
function fetchAndRenderRoadmap() {
    const tbody = document.getElementById('roadmap-tbody');
    if (!tbody) return;

    // โชว์หมุนๆ ระหว่างรอโหลด
    tbody.innerHTML = '<tr><td colspan="13" style="text-align:center; padding: 40px; color: #3498db;"><i class="fas fa-spinner fa-spin fa-2x"></i><br>กำลังดึงข้อมูลโครงการจากฐานข้อมูล...</td></tr>';

    // วิ่งไปขอข้อมูล (ดึงแบบ 'all' เพื่อให้ครอบคลุมโครงการที่คาบเกี่ยวข้ามปี)
    google.script.run
        .withSuccessHandler(function(projects) {
            globalAllProjectsData = projects; 
            renderRoadmap(); // โหลดเสร็จแล้วสั่งวาดกราฟเลย
        })
        .withFailureHandler(function(err) {
            tbody.innerHTML = `<tr><td colspan="13" style="text-align:center; color: red;">เกิดข้อผิดพลาด: ${err.message}</td></tr>`;
        })
        .getAllProjectsData('all');
}


// 🌟 ฟังก์ชันแปลงวันที่ภาษาไทย (เช่น "พฤศจิกายน 2569") ให้เป็น Date Object[cite: 12]
function parseThaiToDate(dateStr, isEndDate = false) {
    if (!dateStr || String(dateStr).trim() === '-' || String(dateStr).trim() === '') {
        return null;
    }
    let s = String(dateStr).trim();
    let year = null;
    let month = null; 
    
    // ดักจับภาษาไทย
    const thaiMonths = ['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน','กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'];
    let mIndex = -1;
    for (let i = 0; i < thaiMonths.length; i++) {
        if (s.includes(thaiMonths[i])) { mIndex = i; break; }
    }
    
    if (mIndex !== -1) {
        month = mIndex;
        let yearMatch = s.match(/\d{4}/);
        if (yearMatch) year = parseInt(yearMatch[0]);
    } else {
        // ดักจับรูปแบบ Date มาตรฐาน
        let d = new Date(s);
        if (!isNaN(d.getTime())) {
            year = d.getFullYear();
            month = d.getMonth();
        }
    }
    
    if (year !== null && month !== null) {
        if (year > 2400) year -= 543;
        
        let finalDate = isEndDate ? new Date(year, month + 1, 0, 23, 59, 59) : new Date(year, month, 1, 0, 0, 0);
        return finalDate;
    }
    
    console.warn(`⚠️ [LOGGER] ระบบแปลวันที่ไม่ได้: "${dateStr}"`);
    return null;
}


// 🌟 2. ฟังก์ชันวาดแผนผัง + Logger
function renderRoadmap() {
    console.log("===================================");
    console.log("🚀 [LOGGER-ROADMAP] เริ่มวาดปฏิทิน");
    
    const tbody = document.getElementById('roadmap-tbody');
    if (!tbody) return;

    if (!globalAllProjectsData || globalAllProjectsData.length === 0) {
        console.log("❌ [LOGGER-ROADMAP] ข้อมูลโครงการว่างเปล่า");
        tbody.innerHTML = '<tr><td colspan="13" style="text-align:center; padding: 40px; color: #f39c12;"><i class="fas fa-exclamation-circle fa-2x"></i><br>ไม่พบข้อมูลโครงการในระบบ</td></tr>';
        return;
    }

    console.log(`📦 [LOGGER-ROADMAP] พบข้อมูลทั้งหมด: ${globalAllProjectsData.length} โครงการ`);
    
    // ลองแอบดูข้อมูลโครงการตัวแรกสุดว่ามีวันที่ติดมาไหม
    if(globalAllProjectsData.length > 0) {
        console.log("🔍 [LOGGER-ROADMAP] ตัวอย่างโครงการ [0]: ", globalAllProjectsData[0].name);
        console.log("👉 startDate (ดิบ):", globalAllProjectsData[0].startDate);
        console.log("👉 endDate (ดิบ):", globalAllProjectsData[0].endDate);
    }

    const selectedBuddhistYear = parseInt(document.getElementById('roadmap-year-filter').value);
    const endYearCE = selectedBuddhistYear - 543; 
    const startYearCE = endYearCE - 1;

    console.log(`🗓️ [LOGGER-ROADMAP] ปีงบประมาณที่เลือก: ${selectedBuddhistYear} (ต.ค. ${startYearCE} - ก.ย. ${endYearCE})`);

    const fyMonths = [
        { m: 9, y: startYearCE },  { m: 10, y: startYearCE }, { m: 11, y: startYearCE }, 
        { m: 0, y: endYearCE },    { m: 1, y: endYearCE },    { m: 2, y: endYearCE },    
        { m: 3, y: endYearCE },    { m: 4, y: endYearCE },    { m: 5, y: endYearCE },    
        { m: 6, y: endYearCE },    { m: 7, y: endYearCE },    { m: 8, y: endYearCE }     
    ];

    let html = '';
    let hasData = false;

    globalAllProjectsData.forEach((p, index) => {
        hasData = true;

        let pStart = parseThaiToDate(p.startDate, false);
        let pEnd = parseThaiToDate(p.endDate, true);
        let hasValidDates = pStart && pEnd;

        // ปริ้นท์เช็คเฉพาะ 5 โครงการแรกกันตาลาย
        if (index < 5) {
             console.log(`\n📌 [โครงการ] ${p.name}`);
             console.log(`   > วันเริ่ม: ${p.startDate} => แปลงเป็น JS: ${pStart}`);
             console.log(`   > วันจบ: ${p.endDate} => แปลงเป็น JS: ${pEnd}`);
             console.log(`   > validDates?: ${hasValidDates}`);
        }

        let barColor = '#3498db'; 
        let statusText = p.execStatus || p.status || 'ไม่มีข้อมูล';

        if (p.status === 'แบบร่าง' || p.status.includes('รอ')) {
            barColor = '#bdc3c7'; 
            statusText = p.status; 
        } else if (p.status.includes('ไม่อนุมัติ') || (p.execStatus && p.execStatus.includes('ยกเลิก')) || (p.execStatus && p.execStatus.includes('ไม่ได้ดำเนินการ'))) {
            barColor = '#e74c3c'; 
            statusText = (p.execStatus && (p.execStatus.includes('ยกเลิก') || p.execStatus.includes('ไม่ได้'))) ? p.execStatus : p.status;
        } else if (p.execStatus && p.execStatus.includes('เสร็จสิ้น')) {
            barColor = '#27ae60'; 
        } else if (p.execStatus && (p.execStatus.includes('รอเบิก') || p.execStatus.includes('รายงานผล'))) {
            barColor = '#f39c12'; 
        }

        let startDateStr = p.startDate || 'ไม่ได้ระบุ';
        let endDateStr = p.endDate || 'ไม่ได้ระบุ';

        let rowHtml = `
            <tr style="border-bottom: 1px solid #ecf0f1; transition: 0.2s;" onmouseover="this.style.background='#fcfdfe'" onmouseout="this.style.background='transparent'">
                <td style="padding: 12px; border: 1px solid #ecf0f1; border-left: 4px solid ${barColor};">
                    <div style="font-weight:bold; color:#2c3e50; font-size:0.95rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 250px;" title="${p.name}">${p.name}</div>
                    <div style="font-size:0.8rem; color:#7f8c8d; margin-top: 3px;">
                        <i class="fas fa-user-circle"></i> ${p.owner} <br>
                        <span style="color:${barColor}; font-weight:bold;"><i class="fas fa-circle" style="font-size:0.6rem;"></i> ${statusText}</span>
                    </div>
                </td>`;

        fyMonths.forEach(mo => {
            if (hasValidDates) {
                let monthStart = new Date(mo.y, mo.m, 1);
                let monthEnd = new Date(mo.y, mo.m + 1, 0, 23, 59, 59);
                
                let isOverlap = (pStart <= monthEnd) && (pEnd >= monthStart);

                if (isOverlap) {
                    rowHtml += `<td style="padding: 0; border: 1px solid #ecf0f1; vertical-align: middle;">
                        <div title="เริ่ม: ${startDateStr}\nสิ้นสุด: ${endDateStr}\nสถานะ: ${statusText}" style="height: 24px; background-color: ${barColor}; margin: 2px 0; box-shadow: 0 1px 2px rgba(0,0,0,0.1); cursor: pointer; border-radius:2px;"></div>
                    </td>`;
                } else {
                    rowHtml += `<td style="padding: 0; border: 1px solid #ecf0f1; background-color: transparent;"></td>`;
                }
            } else {
                rowHtml += `<td style="padding: 0; border: 1px solid #ecf0f1; background-color: transparent;"></td>`;
            }
        });

        rowHtml += `</tr>`;
        html += rowHtml;
    });

    if (!hasData) {
        html = `<tr><td colspan="13" style="text-align:center; padding: 40px; color: #e74c3c; font-size: 1.1rem;"><i class="fas fa-folder-open fa-2x" style="color:#bdc3c7; margin-bottom:10px;"></i><br>ไม่มีโครงการในระบบ</td></tr>`;
    }

    tbody.innerHTML = html;
    console.log("✅ [LOGGER-ROADMAP] วาดตารางเสร็จสมบูรณ์");
    console.log("===================================");
}


// 🌟 ฟังก์ชันหาโครงการที่จัดในวันที่กำหนด (สำหรับ Calendar)
function getEventsForDate(year, month, day) {
    if (!globalAllProjectsData || globalAllProjectsData.length === 0) return '';
    
    let targetDate = new Date(year, month, day);
    targetDate.setHours(0,0,0,0);
    
    let eventsHtml = '';
    
    globalAllProjectsData.forEach(p => {
        let pStart = parseThaiToDate(p.startDate, false);
        let pEnd = parseThaiToDate(p.endDate, true);
        
        if (pStart && pEnd) {
            if (targetDate >= pStart && targetDate <= pEnd) {
                
                let bgColor = '#3498db'; 
                if (p.status === 'แบบร่าง' || p.status.includes('รอ')) bgColor = '#bdc3c7'; 
                else if (p.status.includes('ไม่อนุมัติ') || p.execStatus.includes('ยกเลิก') || p.execStatus.includes('ไม่ได้')) bgColor = '#e74c3c'; 
                else if (p.execStatus.includes('เสร็จสิ้น')) bgColor = '#27ae60'; 
                else if (p.execStatus.includes('รอเบิก') || p.execStatus.includes('รายงานผล')) bgColor = '#f39c12'; 
                
                let eventText = p.name;
                
                let isStartExact = (targetDate.getTime() === pStart.getTime());
                let isEndExact = (targetDate.getTime() === new Date(pEnd.getFullYear(), pEnd.getMonth(), pEnd.getDate(), 0,0,0).getTime());
                
                if (isStartExact) eventText = `🟢 เริ่ม: ${p.name}`;
                if (isEndExact) eventText = `🔴 จบ: ${p.name}`;

                let statusText = p.execStatus || p.status;
                eventsHtml += `<div style="background-color: ${bgColor}; color: white; font-size: 0.7rem; padding: 4px 6px; border-radius: 4px; margin-bottom:2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; cursor: pointer; box-shadow: 0 1px 2px rgba(0,0,0,0.1);" title="[${p.id}] ${p.name}\nผู้รับผิดชอบ: ${p.owner}\nสถานะ: ${statusText}">
                                 ${eventText}
                               </div>`;
            }
        }
    });
    
    return eventsHtml;
}
