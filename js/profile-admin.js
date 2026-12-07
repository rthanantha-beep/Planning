// ==========================================================================
// 📦 Module: js/profile-admin.js
// 📝 โปรไฟล์ผู้ใช้, ลายเซ็นดิจิทัล, LINE OA, ตั้งค่าระบบ และสิทธิ์เมนู (Admin)
// ==========================================================================


 

  function submitSettings(event) {
    event.preventDefault();
    const btn = document.getElementById('btn-save-settings');
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>'; btn.disabled = true;

    // 🌟 บันทึกลิงก์ Template กลับไปที่ฐานข้อมูล
    const newSettings = { 
        'ActiveProjectYear': document.getElementById('input-active-project').value, 
        'ActiveReportYear': document.getElementById('input-active-report').value,
        'TemplateProject': document.getElementById('input-template-project').value,
        'TemplateReport': document.getElementById('input-template-report').value
    };

    google.script.run
      .withSuccessHandler(function(res) { 
        showAppSwal(res.message); 
        btn.innerHTML = '<i class="fas fa-save"></i> <span>บันทึกการตั้งค่า</span>'; 
        btn.disabled = false; 
      })
      .withFailureHandler(function(err) { 
        showAppSwal(err.message); 
        btn.innerHTML = '<i class="fas fa-save"></i> <span>บันทึกการตั้งค่า</span>'; 
        btn.disabled = false; 
      })
      .saveSystemSettings(newSettings);
  }

// ==========================================
  // 🌟 ระบบโปรไฟล์ ลายเซ็น และ LINE OA (รองรับวาด + อัปโหลดภาพ)
  // ==========================================
  let signaturePadCanvas, ctxSignature;

  let isDrawing = false;

  let hasSigned = false; // เช็คว่ามีการวาดหรือยัง

  let currentSigMode = 'draw'; // ค่าเริ่มต้นให้เป็นโหมดวาด

  let uploadedSignatureBase64 = ""; // เก็บรูปภาพที่อัปโหลด


  // 🌟 ฟังก์ชันสลับแท็บ (วาด vs อัปโหลด)
  function switchSigTab(mode) {
    currentSigMode = mode;
    const btnDraw = document.getElementById('btn-tab-draw');
    const btnUpload = document.getElementById('btn-tab-upload');
    const areaDraw = document.getElementById('sig-area-draw');
    const areaUpload = document.getElementById('sig-area-upload');

    if (mode === 'draw') {
      btnDraw.style.background = '#2980b9'; btnDraw.style.color = 'white';
      btnUpload.style.background = '#ecf0f1'; btnUpload.style.color = '#7f8c8d';
      areaDraw.style.display = 'block';
      areaUpload.style.display = 'none';
    } else {
      btnUpload.style.background = '#8e44ad'; btnUpload.style.color = 'white';
      btnDraw.style.background = '#ecf0f1'; btnDraw.style.color = '#7f8c8d';
      areaUpload.style.display = 'block';
      areaDraw.style.display = 'none';
    }
  }


  // 🌟 ฟังก์ชันจัดการไฟล์อัปโหลด
  // 🌟 ฟังก์ชันจัดการไฟล์อัปโหลด (ย่อขนาดอัตโนมัติให้ไม่เกินขีดจำกัด Google Sheets)
  function handleSignatureUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      showAppSwal("ไฟล์รูปภาพมีขนาดใหญ่เกิน 10MB กรุณาเลือกไฟล์ที่เล็กลงครับ");
      event.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = function(e) {
      const img = new Image();
      img.onload = function() {
        const maxW = 360;
        const maxH = 150;
        let w = img.width;
        let h = img.height;
        const ratio = Math.min(maxW / w, maxH / h, 1);
        w = Math.max(1, Math.round(w * ratio));
        h = Math.max(1, Math.round(h * ratio));

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);

        // บันทึกเป็น PNG ก่อนเพื่อรักษาพื้นหลังโปร่งใส ถ้าใหญ่เกิน 48,000 ตัวอักษรค่อยบีบเป็น JPEG
        let dataUrl = canvas.toDataURL('image/png');
        if (dataUrl.length > 48000) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          dataUrl = canvas.toDataURL('image/jpeg', 0.8);
        }

        uploadedSignatureBase64 = dataUrl;
        const preview = document.getElementById('upload-preview');
        if (preview) {
          preview.src = uploadedSignatureBase64;
          preview.style.display = 'block';
        }
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }


  function initSignaturePad() {
    signaturePadCanvas = document.getElementById('signature-pad');
    if (!signaturePadCanvas) return;
    
    ctxSignature = signaturePadCanvas.getContext('2d');
    ctxSignature.lineWidth = 3;
    ctxSignature.lineCap = 'round';
    ctxSignature.strokeStyle = '#000080'; // ลายเซ็นหมึกสีน้ำเงิน

    // รองรับเมาส์
    signaturePadCanvas.addEventListener('mousedown', startDrawing);
    signaturePadCanvas.addEventListener('mousemove', draw);
    signaturePadCanvas.addEventListener('mouseup', stopDrawing);
    signaturePadCanvas.addEventListener('mouseout', stopDrawing);

    // รองรับการทัชสกรีนบนมือถือ/แท็บเล็ต
    signaturePadCanvas.addEventListener('touchstart', handleTouchStart, {passive: false});
    signaturePadCanvas.addEventListener('touchmove', handleTouchMove, {passive: false});
    signaturePadCanvas.addEventListener('touchend', stopDrawing);
  }


  function startDrawing(e) {
    isDrawing = true;
    hasSigned = true;
    draw(e);
  }


  function draw(e) {
    if (!isDrawing) return;
    const rect = signaturePadCanvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    ctxSignature.lineTo(x, y);
    ctxSignature.stroke();
    ctxSignature.beginPath();
    ctxSignature.moveTo(x, y);
  }


  function stopDrawing() {
    isDrawing = false;
    ctxSignature.beginPath();
  }


  // ฟังก์ชันช่วยแปลง Touch เป็นพิกัดเมาส์
  function handleTouchStart(e) {
    e.preventDefault();
    const touch = e.touches[0];
    const mouseEvent = new MouseEvent("mousedown", { clientX: touch.clientX, clientY: touch.clientY });
    signaturePadCanvas.dispatchEvent(mouseEvent);
  }


  function handleTouchMove(e) {
    e.preventDefault();
    const touch = e.touches[0];
    const mouseEvent = new MouseEvent("mousemove", { clientX: touch.clientX, clientY: touch.clientY });
    signaturePadCanvas.dispatchEvent(mouseEvent);
  }


  function clearSignature() {
    if (!ctxSignature) return;
    ctxSignature.clearRect(0, 0, signaturePadCanvas.width, signaturePadCanvas.height);
    hasSigned = false;
  }


  function loadProfilePage() {
    document.getElementById('profile-name').innerText = "กำลังโหลด...";
    
    google.script.run
      .withSuccessHandler(function(profile) {
         document.getElementById('profile-name').innerText = profile.name;
         document.getElementById('profile-email').innerText = profile.email;
         document.getElementById('profile-role').innerText = profile.role;
         document.getElementById('profile-status').innerText = profile.status;

         const imgSig = document.getElementById('current-signature-img');
         const noSig = document.getElementById('no-signature-text');
         if (profile.signature && profile.signature !== "") {
            imgSig.src = profile.signature.startsWith('data:image') ? profile.signature : `data:image/png;base64,${profile.signature}`;
            imgSig.style.display = 'block';
            noSig.style.display = 'none';
         } else {
            imgSig.style.display = 'none';
            noSig.style.display = 'block';
         }

         // 🌟 จัดการกล่อง LINE Official Account 🌟
         const lineBox = document.getElementById('profile-line-status');
         if (profile.lineUserID && profile.lineUserID !== "") {
            lineBox.style.background = "#e9f7ef";
            lineBox.innerHTML = `
              <div style="color:#27ae60; font-weight:bold; font-size:1.1rem;"><i class="fas fa-check-circle"></i> ผูกบัญชีกับ "น้องแผนดี" แล้ว</div>
              <div style="font-size:0.85rem; color:#7f8c8d; margin-top:5px;">ระบบพร้อมแจ้งเตือนงานแผนงานถึงคุณโดยตรง</div>
              <div style="margin-top:15px; display:flex; gap:10px; justify-content:center;">
                <button onclick="testLineOANotify()" style="background:#f39c12; color:white; border:none; padding:8px 15px; border-radius:20px; font-family:'Kanit'; cursor:pointer; font-size:0.85rem; font-weight:bold;"><i class="fas fa-bell"></i> ทดสอบแจ้งเตือน</button>
                <button onclick="revokeLineUserID()" style="background:#e74c3c; color:white; border:none; padding:8px 15px; border-radius:20px; font-family:'Kanit'; cursor:pointer; font-size:0.85rem; font-weight:bold;"><i class="fas fa-unlink"></i> ยกเลิกผูกบัญชี</button>
              </div>`;
         } else {
            lineBox.style.background = "#fdf2e9";
            lineBox.innerHTML = `
              <div style="color:#d35400; font-weight:bold; font-size:1.1rem;"><i class="fas fa-exclamation-triangle"></i> ยังไม่ได้เชื่อมต่อ LINE</div>
              <div style="font-size:0.9rem; color:#555; margin-top:10px; text-align:left; background:#fff; padding:10px; border-radius:6px; border:1px dashed #e67e22;">
                1. แอดไลน์ OA: <b>@น้องแผนดี</b><br>
                2. กดปุ่มเพื่อรับรหัสยืนยัน 5 หลัก<br>
                3. นำรหัสไปพิมพ์ส่งในแชทของน้องแผนดี
              </div>
              <div id="line-code-display" style="margin-top:15px;">
                <button onclick="generateLineCode()" style="background:#00b900; color:white; border:none; padding:8px 20px; border-radius:20px; font-family:'Kanit'; cursor:pointer; font-weight:bold;"><i class="fas fa-key"></i> สร้างรหัสเชื่อมต่อ 5 หลัก</button>
              </div>`;
         }

         initSignaturePad();
      })
      .getUserProfileData();
  }


  // ฟังก์ชันสร้างรหัส 5 หลัก และดึงข้อมูลจาก Properties
  function generateLineCode() {
    const display = document.getElementById('line-code-display');
    display.innerHTML = '<i class="fas fa-spinner fa-spin" style="color:#00b900;"></i> กำลังสร้างรหัสและดึงข้อมูล LINE...';
    
    google.script.run
      .withSuccessHandler(function(res) {
         display.innerHTML = '<button onclick="generateLineCode()" style="background:#00b900; color:white; border:none; padding:8px 20px; border-radius:20px; font-family:\'Kanit\'; cursor:pointer; font-weight:bold;"><i class="fas fa-key"></i> สร้างรหัสเชื่อมต่อ 5 หลักอีกครั้ง</button>';
         showLineAuthModal(res.code, res.lineOaId, res.lineOaQrUrl);
      })
      .withFailureHandler(function(err) { showAppSwal("ผิดพลาด: " + err.message); loadProfilePage(); })
      .createLineAuthCode();
  }


  function showLineAuthModal(code, lineId, qrUrl) {
      const oldModal = document.getElementById('lineAuthModal');
      if (oldModal) oldModal.remove();

      const modal = document.createElement('div');
      modal.id = 'lineAuthModal';
      modal.style.cssText = "position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.7); z-index:99999; display:flex; justify-content:center; align-items:center;";
      
      modal.innerHTML = `
        <div style="background:white; width:90%; max-width:400px; border-radius:12px; box-shadow:0 10px 25px rgba(0,0,0,0.3); overflow:hidden; font-family:'Kanit', sans-serif; text-align:center;">
          <div style="background:#00b900; color:white; padding:15px 20px; display:flex; justify-content:space-between; align-items:center;">
            <h3 style="margin:0; font-size:1.2rem;"><i class="fab fa-line"></i> เชื่อมต่อ "น้องแผนดี"</h3>
            <button onclick="document.getElementById('lineAuthModal').remove()" style="background:none; border:none; color:white; font-size:1.5rem; cursor:pointer;">&times;</button>
          </div>
          <div style="padding:25px;">
            <p style="color:#34495e; margin-top:0; font-size:0.95rem; font-weight:bold;">1. สแกน QR Code หรือแอดไอดี <span style="color:#00b900;">${lineId}</span></p>
            <img src="${qrUrl}" alt="LINE OA QR" style="width:160px; height:160px; margin-bottom:15px; border:1px solid #ecf0f1; border-radius:8px; padding:5px; box-shadow:0 2px 4px rgba(0,0,0,0.05);">
            <p style="color:#34495e; margin-bottom:5px; font-size:0.95rem; font-weight:bold;">2. พิมพ์รหัส 5 หลักนี้ ส่งเข้าไปในแชท</p>
            <div style="background:#f4fdf7; border:2px dashed #27ae60; padding:15px; border-radius:8px; margin-bottom:20px;">
               <div style="font-size:2.8rem; font-weight:bold; color:#27ae60; letter-spacing:8px;">${code}</div>
            </div>
            <button onclick="document.getElementById('lineAuthModal').remove(); loadProfilePage();" style="background:#3498db; color:white; border:none; padding:10px 20px; border-radius:20px; font-family:'Kanit'; cursor:pointer; font-size:0.95rem; width:100%; font-weight:bold; box-shadow:0 4px 6px rgba(52,152,219,0.2);">
              <i class="fas fa-check-circle"></i> ฉันพิมพ์รหัสในไลน์เรียบร้อยแล้ว
            </button>
          </div>
        </div>
      `;
      document.body.appendChild(modal);
  }


  function revokeLineUserID() {
    Swal.fire({
      icon: 'warning',
      title: 'ยกเลิกการผูกบัญชี LINE?',
      text: 'คุณจะไม่ได้รับข้อความแจ้งเตือนจากน้องแผนดีจนกว่าจะเชื่อมต่อใหม่',
      showCancelButton: true,
      confirmButtonText: 'ยืนยันยกเลิก',
      cancelButtonText: 'ปิด',
      confirmButtonColor: '#e74c3c',
      cancelButtonColor: '#bdc3c7',
      customClass: { container: 'kanit-font' }
    }).then(result => {
      if (!result.isConfirmed) return;
      document.getElementById('profile-line-status').innerHTML = '<i class="fas fa-spinner fa-spin fa-2x" style="color:#e74c3c;"></i><br>กำลังยกเลิก...';
      google.script.run
        .withSuccessHandler(function(res) { showAppSwal(res.message); loadProfilePage(); })
        .withFailureHandler(function(err) { showAppSwal("ผิดพลาด: " + err.message); loadProfilePage(); })
        .removeLineUserID();
    });
  }


  function testLineOANotify() {
    google.script.run
      .withSuccessHandler(function(res) { showAppSwal(res.message); })
      .withFailureHandler(function(err) { showAppSwal("ไม่สามารถส่งแจ้งเตือนได้: " + err.message); })
      .testLinePushMessage();
  }


  // 🌟 อัปเดตฟังก์ชันบันทึก ให้แยกว่ากำลังใช้โหมดวาด หรือ โหมดอัปโหลด
  function saveSignature() {
    let finalBase64Img = "";

    if (currentSigMode === 'draw') {
      if (!hasSigned) { showAppSwal("กรุณาวาดลายเซ็นก่อนกดบันทึกครับ"); return; }
      finalBase64Img = signaturePadCanvas.toDataURL("image/png");
    } else {
      if (!uploadedSignatureBase64) { showAppSwal("กรุณาอัปโหลดไฟล์รูปภาพลายเซ็นก่อนครับ"); return; }
      finalBase64Img = uploadedSignatureBase64;
    }

    Swal.fire({
      icon: 'question',
      title: 'บันทึกลายเซ็นดิจิทัล?',
      text: 'ต้องการใช้ลายเซ็นนี้เป็นลายเซ็นหลักในระบบใช่หรือไม่?',
      showCancelButton: true,
      confirmButtonText: 'ยืนยันบันทึก',
      cancelButtonText: 'ยกเลิก',
      confirmButtonColor: '#27ae60',
      cancelButtonColor: '#bdc3c7',
      customClass: { container: 'kanit-font' }
    }).then(result => {
      if (!result.isConfirmed) return;
      const btn = document.getElementById('btn-save-signature');
      btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> กำลังบันทึก...';
      btn.disabled = true;

      google.script.run
        .withSuccessHandler(function(res) {
           showAppSwal(res.message);
           btn.innerHTML = '<i class="fas fa-save"></i> บันทึกลายเซ็น';
           btn.disabled = false;
           const sigBanner = document.getElementById('missing-signature-banner');
           if (sigBanner) sigBanner.style.display = 'none';
           loadProfilePage();
           if (currentSigMode === 'draw') clearSignature();
        })
        .withFailureHandler(function(err) {
           showAppSwal("ผิดพลาด: " + err.message);
           btn.innerHTML = '<i class="fas fa-save"></i> บันทึกลายเซ็น';
           btn.disabled = false;
        })
        .updateUserSignature(finalBase64Img);
    });
  }

function executeReminders() {
   Swal.fire({
      title: 'เลือกด่านที่ต้องการทวงงาน',
      html: `
        <div style="text-align: left; font-size: 1.05rem; padding: 10px; font-family: 'Kanit';">
            <p style="color: #7f8c8d; font-size: 0.95rem; margin-top: 0; line-height: 1.4;">
                ระบุแผนก/บุคคล ที่ต้องการให้ระบบสแกนงานที่ค้างอยู่ แล้วมัดรวมสรุปยอดส่งไปแจ้งเตือนใน LINE ครับ
            </p>
            <div style="background: #fdf2e9; border: 1px solid #f5b041; padding: 15px; border-radius: 8px;">
                <label style="display: block; margin-bottom: 8px; cursor: pointer; color: #2c3e50;">
                    <input type="checkbox" id="rem-a1" value="a1" style="transform: scale(1.3); margin-right: 10px;" checked> <b>หัวหน้างาน / กลุ่มสาระ (A1)</b>
                </label>
                <label style="display: block; margin-bottom: 8px; cursor: pointer; color: #2c3e50;">
                    <input type="checkbox" id="rem-a2" value="a2" style="transform: scale(1.3); margin-right: 10px;" checked> <b>รองผู้อำนวยการ (A2)</b>
                </label>
                <label style="display: block; margin-bottom: 8px; cursor: pointer; color: #2c3e50;">
                    <input type="checkbox" id="rem-a3" value="a3" style="transform: scale(1.3); margin-right: 10px;" checked> <b>ผู้อำนวยการ (A3)</b>
                </label>
                <hr style="border: 0; border-top: 1px dashed #e67e22; margin: 12px 0;">
                <label style="display: block; margin-bottom: 8px; cursor: pointer; color: #2c3e50;">
                    <input type="checkbox" id="rem-supply" value="supply" style="transform: scale(1.3); margin-right: 10px;"> <b>งานพัสดุ</b>
                </label>
                <label style="display: block; margin-bottom: 0; cursor: pointer; color: #2c3e50;">
                    <input type="checkbox" id="rem-finance" value="finance" style="transform: scale(1.3); margin-right: 10px;"> <b>งานการเงิน</b>
                </label>
            </div>
        </div>
      `,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'ส่งแจ้งเตือน',
      cancelButtonText: 'ยกเลิก',
      confirmButtonColor: '#e67e22',
      customClass: { container: 'kanit-font' },
      preConfirm: () => {
          let selected = [];
          if (document.getElementById('rem-a1').checked) selected.push('a1');
          if (document.getElementById('rem-a2').checked) selected.push('a2');
          if (document.getElementById('rem-a3').checked) selected.push('a3');
          if (document.getElementById('rem-supply').checked) selected.push('supply');
          if (document.getElementById('rem-finance').checked) selected.push('finance');
          
          if (selected.length === 0) {
              Swal.showValidationMessage('กรุณาติ๊กเลือกอย่างน้อย 1 ตำแหน่งครับ');
          }
          return selected;
      }
   }).then((result) => {
      if (result.isConfirmed) {
          const roles = result.value;
          Swal.fire({ title: 'กำลังประมวลผลงานค้าง...', text: 'รอสักครู่ ระบบกำลังทยอยส่งข้อความครับ', allowOutsideClick: false, didOpen: () => Swal.showLoading(), customClass: { container: 'kanit-font' } });
          
          google.script.run
            .withSuccessHandler(res => Swal.fire({ title: 'สำเร็จ', html: res.message.replace(/\n/g, '<br>'), icon: 'success', customClass: { container: 'kanit-font' } }))
            .withFailureHandler(err => Swal.fire({ title: 'ผิดพลาด', text: err.message, icon: 'error', customClass: { container: 'kanit-font' } }))
            .triggerTargetedReminders(roles); // 🌟 เรียกใช้ฟังก์ชันใหม่
      }
   });
}


// ==========================================
// 🌟 ฟังก์ชันพิมพ์เอกสาร (ผง.2 ตัวใหม่สมบูรณ์ - แก้ชื่อ & คอมเมนต์ & VAT)
// ==========================================


 // ==========================================
  // 🌟 ฟังก์ชันจัดการตารางสิทธิ์เมนู (RBAC) 
  // ==========================================
  const menuNamesDict = {
    'menu-myprojects': 'โครงการของฉัน',
    'menu-disbursement': 'การเบิกจ่ายของฉัน',
    'menu-allprojects': 'โครงการทั้งหมด',
    'menu-admin': 'จัดการระบบ (Admin)',
    'menu-budget-admin': 'จัดการงบกลาง',
    'menu-approve': 'พิจารณาโครงการ',
    'menu-disb-approve': 'พิจารณาเบิกจ่าย (ผง.2)',
    'menu-supply-docs': 'ตะกร้างานพัสดุ',
    'menu-reconciliation': 'กระทบยอดเคลียร์บิล',
    'menu-strategy': 'โครงสร้างแผนงาน',
    'menu-qa': 'งานประกันคุณภาพ (QA)',
    'menu-financial-progress': 'ภาพรวมการเบิกจ่าย',
    'menu-amendment-docs': 'ทะเบียนคำร้องปรับเปลี่ยนรายละเอียดโครงการ (ผง.3)',
    'menu-all-disbursements': 'ประวัติเบิกจ่ายทั้งหมด'
  };

  // ==========================================
  // ⚙️ ฟังก์ชันหน้าจัดการระบบ (Admin Settings & Menu Permissions)
  // ==========================================
  const MENU_CONFIG_LIST = [
    { id: 'menu-myprojects', label: 'โครงการของฉัน' },
    { id: 'menu-disbursement', label: 'การเบิกจ่ายของฉัน' },
    { id: 'menu-approve', label: 'พิจารณาโครงการ' },
    { id: 'menu-disb-approve', label: 'พิจารณาเบิกจ่าย (ผง.2)' },
    { id: 'menu-allprojects', label: 'โครงการทั้งหมด' },
    { id: 'menu-amendment-docs', label: 'ทะเบียนคำร้อง (ผง.3)' },
    { id: 'menu-all-disbursements', label: 'ประวัติเบิกจ่ายทั้งหมด' },
    { id: 'menu-supply-docs', label: 'ตะกร้าใบขออนุมัติเบิกจ่าย' },
    { id: 'menu-reconciliation', label: 'กระทบยอดเคลียร์บิล' },
    { id: 'menu-budget-admin', label: 'จัดการงบกลาง' },
    { id: 'menu-strategy', label: 'โครงสร้างแผนงาน' },
    { id: 'menu-qa', label: 'งานประกันคุณภาพ' },
    { id: 'menu-admin', label: 'จัดการระบบ (Admin)' }
  ];


  
  function triggerNewFiscalYear() {
    Swal.fire({
      title: 'เปิดปีงบประมาณใหม่',
      text: 'กรุณาระบุปีงบประมาณใหม่ (ตัวเลข 2 หลัก เช่น 70):',
      input: 'number',
      inputAttributes: { min: 65, max: 99 },
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#e74c3c',
      cancelButtonColor: '#bdc3c7',
      confirmButtonText: 'ยืนยันการเปิดปีงบใหม่',
      cancelButtonText: 'ยกเลิก',
      customClass: { container: 'kanit-font' }
    }).then((result) => {
      if (result.isConfirmed && result.value) {
        Swal.fire({ title: 'กำลังสำรองข้อมูลและสร้างชีตปีงบใหม่...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
        google.script.run
          .withSuccessHandler(function(res) {
            Swal.fire('สำเร็จ!', res.message, 'success').then(() => loadSettings());
          })
          .withFailureHandler(function(err) {
            Swal.fire('เกิดข้อผิดพลาด', err.message, 'error');
          })
          .initializeNewFiscalYear(String(result.value).trim());
      }
    });
  }

 

  function loadMenuPermissionsTable() {
    const table = document.getElementById('menu-permissions-table');
    if (!table) return;
    table.innerHTML = '<tr><td style="padding:20px; text-align:center; color:#8e44ad;"><i class="fas fa-spinner fa-spin fa-2x"></i><br>กำลังโหลดตารางสิทธิ์เมนู...</td></tr>';

    google.script.run
      .withSuccessHandler(function(perms) {
        const menuKeys = Object.keys(menuNamesDict);
        let thead = '<thead><tr style="background:#34495e; color:white;"><th style="padding:10px; border:1px solid #ccc; min-width:150px;">ตำแหน่ง (Role)</th>';
        menuKeys.forEach(mKey => {
          thead += `<th style="padding:8px; border:1px solid #ccc; text-align:center; font-size:0.75rem;">${menuNamesDict[mKey]}</th>`;
        });
        thead += '</tr></thead>';

        let tbody = '<tbody>';
        for (let role in perms) {
          tbody += `<tr style="border-bottom:1px solid #eee;">
                      <td style="padding:10px; border:1px solid #ccc; font-weight:bold; color:#2c3e50; white-space:nowrap;">${perms[role].roleName || role}</td>`;
          menuKeys.forEach(mKey => {
            let isChecked = perms[role][mKey] ? 'checked' : '';
            tbody += `<td style="padding:8px; border:1px solid #ccc; text-align:center;">
                        <input type="checkbox" class="perm-checkbox" data-role="${role}" data-menu="${mKey}" ${isChecked} style="transform:scale(1.2); cursor:pointer;">
                      </td>`;
          });
          tbody += '</tr>';
        }
        tbody += '</tbody>';
        table.innerHTML = thead + tbody;
      })
      .withFailureHandler(function(err) {
        table.innerHTML = `<tr><td style="padding:20px; text-align:center; color:red;">โหลดตารางสิทธิ์ไม่สำเร็จ: ${err.message}</td></tr>`;
      })
      .getMenuPermissions();
  }


  function submitMenuPermissions() {
    Swal.fire({
      icon: 'question',
      title: 'บันทึกสิทธิ์การเข้าถึงเมนู?',
      text: 'ยืนยันการบันทึกการตั้งค่าสิทธิ์เมนูทั้งหมดใช่หรือไม่?',
      showCancelButton: true,
      confirmButtonText: 'ยืนยันบันทึก',
      cancelButtonText: 'ยกเลิก',
      confirmButtonColor: '#8e44ad',
      cancelButtonColor: '#bdc3c7',
      customClass: { container: 'kanit-font' }
    }).then(result => {
      if (!result.isConfirmed) return;
      const btn = document.getElementById('btn-save-menu-perms');
      if (btn) { btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> กำลังบันทึก...'; btn.disabled = true; }

      const checkboxes = document.querySelectorAll('.perm-checkbox');
      let newPerms = {};
      checkboxes.forEach(cb => {
         let role = cb.getAttribute('data-role');
         let menu = cb.getAttribute('data-menu');
         if (!newPerms[role]) newPerms[role] = {};
         newPerms[role][menu] = cb.checked;
      });

      google.script.run
        .withSuccessHandler(function(res) {
           showAppSwal(res.message);
           if (btn) { btn.innerHTML = '<i class="fas fa-save"></i> บันทึกสิทธิ์เมนู'; btn.disabled = false; }
        })
        .withFailureHandler(function(err) {
           showAppSwal("ผิดพลาด: " + err.message);
           if (btn) { btn.innerHTML = '<i class="fas fa-save"></i> บันทึกสิทธิ์เมนู'; btn.disabled = false; }
        })
        .saveMenuPermissions(newPerms);
    });
  }


function loadSettings() {
    const btn = document.getElementById('btn-save-settings');
    if(btn) { btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>'; btn.disabled = true; }

    google.script.run
      .withSuccessHandler(function(settings) {
        if (settings['ActiveProjectYear']) document.getElementById('input-active-project').value = settings['ActiveProjectYear'];
        if (settings['ActiveReportYear']) document.getElementById('input-active-report').value = settings['ActiveReportYear'];
        if (settings['TemplateProject']) document.getElementById('input-template-project').value = settings['TemplateProject'];
        if (settings['TemplateReport']) document.getElementById('input-template-report').value = settings['TemplateReport'];
        
        if (btn) { btn.innerHTML = '<i class="fas fa-save"></i> <span>บันทึกการตั้งค่า</span>'; btn.disabled = false; }
      })
      .withFailureHandler(function(err) { showAppSwal("โหลดการตั้งค่าล้มเหลว: " + err.message); })
      .getSystemSettings();
}
