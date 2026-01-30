// ========================================
// Inspection Page Functions
// ========================================

let currentDocId = null;
let currentDoc = null;
let currentItems = [];
let relatedDocs = [];
let confirmerInfo = null;
let creatorInfo = null;

// Get document ID from URL
function getDocIdFromURL() {
    const params = new URLSearchParams(window.location.search);
    return params.get('id');
}

// Load document and items
async function loadDocument() {
    currentDocId = getDocIdFromURL();

    if (!currentDocId) {
        alert('ไม่พบรหัสเอกสาร');
        window.location.href = 'delivery.html';
        return;
    }

    if (!supabaseClient) {
        console.warn('Supabase not initialized');
        return;
    }

    try {
        // Fetch document
        const { data: doc, error: docError } = await supabaseClient
            .from('delivery_documents')
            .select('*')
            .eq('id', currentDocId)
            .single();

        if (docError) throw docError;

        currentDoc = doc;

        const session = getSession();
        const user = session && session.user;
        if (user && user.Em_username === 'Factory01' && currentDoc.status === 0) {
            alert('ผู้ใช้งาน Factory01 ไม่สามารถเข้าดูเอกสารที่รอตรวจสอบได้');
            window.location.href = 'delivery.html';
            return;
        }

        // Fetch items
        const { data: items, error: itemsError } = await supabaseClient
            .from('delivery_items')
            .select('*')
            .eq('document_id', currentDocId)
            .order('item_order', { ascending: true });

        if (itemsError) throw itemsError;

        if (itemsError) throw itemsError;

        currentItems = items || [];

        // Fetch Related Documents (Chain)
        // 1. Determine Base DL Number
        let baseDL = currentDoc.original_dl_number || currentDoc.doc_number;
        // If current is DL but has RE like TE-DL..., strip prefix? 
        // Actually, original_dl_number should be set for RE/TE.
        // If it's the root DL, original_dl_number is null, so base is doc_number.

        // Clean baseDL if it accidentally has prefixes (though logic says it shouldn't for root)
        if (baseDL.includes('DL-') && (baseDL.startsWith('RE') || baseDL.startsWith('TE'))) {
            const idx = baseDL.indexOf('DL-');
            baseDL = baseDL.substring(idx);
        }

        const { data: related, error: relatedError } = await supabaseClient
            .from('delivery_documents')
            .select('id, doc_number, status, bill_type, created_at')
            .or(`doc_number.eq.${baseDL},original_dl_number.eq.${baseDL}`)
            .order('created_at', { ascending: true });

        if (!relatedError) {
            relatedDocs = related || [];
        }

        // Fetch User Info for Creator
        if (currentDoc.created_by) {
            const { data: creator } = await supabaseClient
                .from('login_users')
                .select('id, "Em_name", "Em_username", "Em_mail"')
                .eq('id', currentDoc.created_by) // Removed parseInt
                .single();
            if (creator) {
                creatorInfo = creator;
            }
        }

        // Fetch User Info for Confirmer
        if (currentDoc.confirmed_by) {
            const { data: confirmer } = await supabaseClient
                .from('login_users')
                .select('id, "Em_name", "Em_username", "Em_mail"')
                .eq('id', currentDoc.confirmed_by) // Removed parseInt
                .single();
            if (confirmer) {
                confirmerInfo = confirmer;
            }
        }

        // Render
        renderInspectionView();

    } catch (error) {
        console.error('Error loading document:', error);
        // ไม่แสดง alert และไม่ redirect เพื่อป้องกันปัญหาตอน refresh เร็วๆ
    }
}

// Render inspection view
function renderInspectionView() {
    const container = document.getElementById('inspectionContainer');

    const statusBadge = getStatusBadge(currentDoc.status);
    const date = new Date(currentDoc.delivery_date || currentDoc.created_at).toLocaleDateString('th-TH');

    // Check modes
    const isPending = currentDoc.status === 0;
    const isCorrectionBill = currentDoc.status === 2 && (currentDoc.bill_type === 'RE' || currentDoc.doc_number.startsWith('RE'));

    // Permission Check
    const user = window.currentUser;
    const isFactory01 = user && user.Em_username === 'Factory01';
    // SYSTEM OVERRIDE: Allow Manage All (User Request)
    const canManageDelivery = !isFactory01;

    // Editable if (Status requires edit) AND (User has Manage permission)
    const isEditable = (isPending || (isCorrectionBill && window.isInspecting === true)) && canManageDelivery;

    // Calculate Status Card Logic
    // 1. Bill Status (Formerly Payment Status) -> สถานะบิล/การชำระเงิน
    let paymentStatus = { label: 'รอตรวจสอบ', class: 'pill-warning', icon: '💰' };
    if (currentDoc.status === 1) paymentStatus = { label: 'ตรวจแล้ว', class: 'pill-success', icon: '💰' };
    else if (currentDoc.status === 2) paymentStatus = { label: 'แก้ไข', class: 'pill-warning', icon: '💰' };
    else if (currentDoc.status === 3) paymentStatus = { label: 'ยกเลิก', class: 'pill-error', icon: '💰' };

    // 2. Linked Bill Status (Formerly Transfer Status) -> สถานะบิลพ่วง
    let pendingRECount = 0;
    relatedDocs.forEach(d => {
        // If it's an RE bill AND NOT Success (1) AND NOT Canceled (3)
        if ((d.bill_type === 'RE' || d.doc_number.startsWith('RE')) && d.status !== 1 && d.status !== 3) {
            pendingRECount++;
        }
    });

    let transferStatus = { label: 'รอโอนสินค้า', class: 'pill-warning', onclick: '' };

    // Check if current doc is RE/TE
    const isChildBill = (currentDoc.bill_type === 'RE' || currentDoc.doc_number.startsWith('RE') || currentDoc.bill_type === 'TE' || currentDoc.doc_number.startsWith('TE'));

    if (isChildBill) {
        // It's a child bill (RE/TE) -> Show link to Original DL
        const originNum = currentDoc.original_dl_number;
        // Find origin doc object to get ID - try direct match or best guess
        const originDoc = relatedDocs.find(d => d.doc_number === originNum) ||
            relatedDocs.find(d => originNum && d.doc_number.includes(originNum) && !d.doc_number.startsWith('RE') && !d.doc_number.startsWith('TE'));

        if (originDoc) {
            transferStatus = {
                label: `ต้นฉบับ: ${originDoc.doc_number}`,
                class: 'pill-warning', // Use warning/yellow to stand out as actionable
                onclick: `window.location.href='inspection.html?id=${originDoc.id}'`
            };
        } else {
            transferStatus = {
                label: `ต้นฉบับ: ${originNum || '-'}`,
                class: 'pill-secondary',
                onclick: '' // No link if not found
            };
        }
    } else {
        // Original DL Logic
        if (currentDoc.status === 1) {
            if (pendingRECount > 0) {
                transferStatus = {
                    label: `รอปิดบิลแก้ไข RE (${pendingRECount})`,
                    class: 'pill-warning',
                    onclick: 'showPendingREBills()'
                };
            } else {
                transferStatus = { label: 'โอนสินค้าครบ', class: 'pill-success', onclick: '' };
            }
        } else if (currentDoc.status === 3) {
            transferStatus = { label: 'ยกเลิก', class: 'pill-error', onclick: '' };
        }
    }

    // 3. Shipping Status (Static)
    let shippingStatus = { label: 'ไปรษณีย์ไทย', class: 'text-primary' };


    // HTML Construction
    let html = `
        <!-- Zort Header -->
        <div class="zort-header-container">
            <div class="zort-breadcrumb">
                <span style="cursor:pointer;" onclick="window.location.href='delivery.html'">รายการขาย</span>
                <span>></span>
                <span>รายละเอียดส่งมอบสินค้า</span>
            </div>
            
            <div class="zort-title-row">
                <h1 class="zort-title">รายละเอียดส่งมอบสินค้า</h1>
            </div>

            <!-- Action Bar -->
            <div class="action-bar">
                <!-- Actions Dropdown -->
                <div class="btn-group">
                    <button class="btn-zort-white" onclick="toggleDropdown('actionDropdown')">
                        คำสั่ง <span>⌄</span>
                    </button>
                    <div id="actionDropdown" class="dropdown-menu">
                        <div class="dropdown-item" onclick="alert('คัดลอก')">คัดลอก</div>
                        <div class="dropdown-item" onclick="alert('แก้ไข')">แก้ไข</div>
                        <div class="dropdown-item" onclick="alert('เพิ่ม Tag')">เพิ่ม Tag</div>
                        <div class="dropdown-item" onclick="alert('ยกเลิกรายการ')">ยกเลิกรายการ</div>
                        <div class="dropdown-item text-danger" onclick="alert('ลบรายการ')">ลบรายการ</div>
                    </div>
                </div>

                <!-- Print Dropdown -->
                <div class="btn-group">
                    <button class="btn-zort-white" onclick="toggleDropdown('printDropdown')">
                        🖨️ พิมพ์เอกสาร <span>⌄</span>
                    </button>
                    <div id="printDropdown" class="dropdown-menu">
                        <div class="dropdown-item" onclick="window.open('printsettings.html?id=' + currentDocId, '_blank')">พิมพ์เอกสาร</div>
                        <div class="dropdown-item" onclick="alert('รออัพเดต')">รออัพเดต</div>
                    </div>
                </div>

                <button class="btn-zort-white">
                    🚚 บริการส่งสินค้า
                </button>
                <div class="btn-group">
                    <button class="btn-zort-white">
                        ส่ง SMS ให้ลูกค้า <span>⌄</span>
                    </button>
                </div>
                <button class="btn-zort-white" onclick="window.location.href='document_history.html?id=' + currentDocId">
                    ดูกิจกรรมของรายการ
                </button>
            </div>

            <!-- Status Cards -->
            <div class="status-cards-grid">
                <!-- Payment Status -->
                <div class="zort-status-card">
                    <div class="card-icon-circle icon-payment">💲</div>
                    <div>
                        <div class="card-label">สถานะบิล</div>
                        <div class="card-status-pill ${paymentStatus.class}">${paymentStatus.label}</div>
                    </div>
                </div>

                <!-- Transfer Status -->
                <div class="zort-status-card">
                    <div class="card-icon-circle icon-transfer">📦</div>
                    <div>
                        <div class="card-label">สถานะบิลพ่วง</div>
                        <div class="card-status-pill ${transferStatus.class}" 
                             ${transferStatus.onclick ? `onclick="${transferStatus.onclick}" style="cursor:pointer; text-decoration:underline;"` : ''}>
                            ${transferStatus.label}
                        </div>
                    </div>
                </div>

                <!-- Shipping Status -->
                <div class="zort-status-card">
                    <div class="card-icon-circle icon-shipping">🚚</div>
                    <div>
                        <div class="card-label">การจัดส่งสินค้า</div>
                        <div style="text-align:right; font-weight:600; font-size:1rem;">${shippingStatus.label}</div>
                    </div>
                </div>
            </div>

    `;

    // Determine Transaction Type Label
    let transactionType = 'เอกสารส่งมอบ';
    if (currentDoc.status === 3) transactionType = 'เอกสารยกเลิก/ชำรุด';
    else if (currentDoc.bill_type === 'RE' || currentDoc.doc_number.startsWith('RE')) transactionType = 'เอกสารส่งแก้ไขสินค้า';
    else if (currentDoc.bill_type === 'TE') transactionType = 'เอกสารยกเลิก/ชำรุด';

    // Info Section
    html += `
        <!-- Info Section -->
            <div style="display:grid; grid-template-columns: 1fr 1fr; gap:40px; margin-bottom:30px; background:white; padding:20px; border-radius:12px;">
                <!-- Info Column -->
                <div>
                    <h3 style="display:flex; align-items:center; gap:10px; margin-bottom:15px; font-size:1.1rem; color:var(--text-primary);">
                        <span style="background:#e0f2fe; padding:6px; border-radius:50%; color:#0284c7;">📄</span> ข้อมูล
                    </h3>
                    <div style="display:grid; grid-template-columns: 150px 1fr; gap:10px; font-size:0.9rem;">
                        <div style="color:var(--text-secondary);">รายการ</div>
                        <div>${currentDoc.doc_number}</div>

                        <div style="color:var(--text-secondary);">ประเภทรายการ</div>
                        <div>${transactionType}</div>


                        <div style="color:var(--text-secondary);">วันที่</div>
                        <div>${new Date(currentDoc.created_at).toLocaleString('th-TH')}</div>
                    </div>
                </div>

                <!-- Customer Column -->
            <div>
                <h3 style="display:flex; align-items:center; gap:10px; margin-bottom:15px; font-size:1.1rem; color:var(--text-primary);">
                    <span style="background:#e0e7ff; padding:6px; border-radius:50%; color:#4338ca;">👤</span> ลูกค้า
                </h3>
                <div style="display:grid; grid-template-columns: 150px 1fr; gap:10px; font-size:0.9rem;">
                    <div style="color:var(--text-secondary);">ผู้สร้างรายการ</div>
                    <div>${creatorInfo?.Em_name || creatorInfo?.Em_username || '-'}</div>

                    <div style="color:var(--text-secondary);">ชื่อผู้รับ</div>
                    <div style="color:var(--primary-blue);">${currentDoc.receiver_name || '-'}</div>

                    <div style="color:var(--text-secondary);">ผู้ยืนยัน</div>
                    <div>${currentDoc.confirmed_by_name || confirmerInfo?.Em_name || currentDoc.confirmed_by_username || confirmerInfo?.Em_username || '-'}</div>

                    <div style="color:var(--text-secondary);">เวลาที่ยืนยัน</div>
                    <div>${(currentDoc.approved_at || currentDoc.confirmed_at) ? new Date(currentDoc.approved_at || currentDoc.confirmed_at).toLocaleString('th-TH') : '-'}</div>
                </div>
            </div>
        </div>
    `;

    // Items Section
    html += `
        <h2 style="font-size:var(--text-xl); font-weight:600; margin-bottom:var(--spacing-md); display:flex; align-items:center; gap:10px;">
            <span style="background:#dbeafe; padding:6px; border-radius:50%; color:#2563eb; font-size:1rem;">📦</span> สินค้า
        </h2>
    `;

    // Render items table based on mode
    let itemsHTML = '';

    if (isEditable) {
        itemsHTML = `
            <table class="inspection-table" style="width:100%; border-collapse:collapse; margin-top:10px; background:white; border-radius:8px; overflow:hidden;">
                <thead style="background:#f1f5f9;">
                    <tr style="text-align:left;">
                        <th style="padding:12px; width:5%;">#</th>
                        <th style="padding:12px; width:18%;">รหัส / สินค้า</th>
                        <th style="padding:12px; width:7%; text-align:center;">จำนวน</th>
                        <th style="padding:12px; width:7%;">หน่วย</th>
                        <th style="padding:12px; width:12%;">พนักงาน</th>
                        <th style="padding:12px; width:10%; color:#10b981;">✅ ผ่าน</th>
                        <th style="padding:12px; width:10%; color:#f59e0b;">🔄 แก้ไข</th>
                        <th style="padding:12px; width:10%; color:#ef4444;">❌ เสียหาย</th>
                        <th style="padding:12px; width:21%;">หมายเหตุ</th>
                    </tr>
                </thead>
                <tbody>
        `;

        currentItems.forEach((item, index) => {
            itemsHTML += `
                <tr style="border-bottom:1px solid var(--border-light);">
                    <td style="padding:12px;">${index + 1}</td>
                    <td style="padding:12px;">
                        <div style="font-weight:600; color:var(--primary-blue);">UNKNOWN_CODE</div>
                        <div>${item.product_name.replace('UNKNOWN_CODE', '').trim()}</div>
                    </td>
                    <td style="padding:12px; text-align:center;"><strong>${item.quantity}</strong></td>
                    <td style="padding:12px;">${item.unit}</td>
                    <td style="padding:12px; color:#64748b; font-size:0.9rem;">${item.employee_name || '-'}</td>
                    <td style="padding:12px;">
                        <input type="number" class="qty-input passed" id="passed-${item.id}" value="${item.quantity}" max="${item.quantity}" min="0" onchange="validateQuantities('${item.id}', ${item.quantity})" oninput="validateQuantities('${item.id}', ${item.quantity})">
                    </td>
                    <td style="padding:12px;">
                        <input type="number" class="qty-input correction" id="correction-${item.id}" value="0" max="${item.quantity}" min="0" onchange="validateQuantities('${item.id}', ${item.quantity})" oninput="validateQuantities('${item.id}', ${item.quantity})">
                    </td>
                    <td style="padding:12px;">
                        <input type="number" class="qty-input damaged" id="damaged-${item.id}" value="0" max="${item.quantity}" min="0" onchange="validateQuantities('${item.id}', ${item.quantity})" oninput="validateQuantities('${item.id}', ${item.quantity})">
                    </td>
                    <td style="padding:12px;">
                        <input type="text" class="note-input" id="note-${item.id}" placeholder="หมายเหตุ..." disabled oninput="updateREBillsPreview()">
                    </td>
                </tr>
            `;
        });

        itemsHTML += `</tbody></table>`;

        // Add approval actions container
        // Permission Check: dl_check or re_check depending on doc type
        let approveBtnHtml = '';
        const user = window.currentUser; // from auth.js
        console.log('Current User Permissions:', user?.role?.permissions);
        const isFactory01 = user && user.Em_username === 'Factory01';

        // Determine Doc Type Logic
        // Status 0 = Pending DL
        // Status 2 = Correction/RE
        // Or check bill_type / doc_number
        const isRE = (currentDoc.status === 2) || (currentDoc.bill_type === 'RE') || (currentDoc.doc_number && currentDoc.doc_number.startsWith('RE'));

        // Strict check: must be 'all' to approve
        let canApprove = false;
        let permissionName = '';

        if (!isFactory01) {
            if (isRE) {
                // SYSTEM OVERRIDE: Allow Approve All
                canApprove = true;
                permissionName = 'ตรวจสอบ RE';
            } else {
                // Default to DL
                // SYSTEM OVERRIDE: Allow Approve All
                canApprove = true;
                permissionName = 'ตรวจสอบ DL';
            }
        } else {
            canApprove = false;
            permissionName = 'ผู้ใช้งาน Factory01 ดูได้อย่างเดียว';
        }

        if (canApprove) {
            approveBtnHtml = `<button onclick="confirmApproval()" class="btn btn-success" style="padding:12px 32px;">ยืนยันการตรวจสอบ (Approve)</button>`;
        } else {
            approveBtnHtml = `<button class="btn btn-secondary" disabled style="padding:12px 32px; opacity:0.6; cursor:not-allowed;" title="คุณไม่มีสิทธิ์ ${permissionName}">ไม่มีสิทธิ์อนุมัติ (${permissionName})</button>`;
        }

        itemsHTML += `
            <div id="reBillsPreviewContainer" style="display:none; margin-top:20px;"></div>
            <div id="inspectionSummary" class="inspection-summary" style="margin-top:20px;"></div>
            <div class="approval-actions" style="margin-top:30px; display:flex; justify-content:flex-end;">
                 ${approveBtnHtml}
            </div>
        `;

    } else {
        // View Only Table (Zort Style)
        itemsHTML = `
            <table class="table" style="width:100%; margin-top:10px; background:white; border-radius:8px; overflow:hidden;">
                <thead style="background:#f1f5f9;">
                    <tr>
                        <th style="padding:12px;">#</th>
                        <th style="padding:12px;">รหัส</th>
                        <th style="padding:12px;">ชื่อสินค้า</th>
                        <th style="padding:12px; text-align:center;">จำนวนที่ส่ง</th>
                        <th style="padding:12px;">พนักงาน</th>
                        <th style="padding:12px; width:100px; text-align:center; color:#10b981;">✅ ผ่าน</th>
                        <th style="padding:12px; width:100px; text-align:center; color:#f59e0b;">🔄 แก้ไข</th>
                        <th style="padding:12px; width:100px; text-align:center; color:#ef4444;">❌ เสียหาย</th>
                        <th style="padding:12px;">หมายเหตุ</th>
                    </tr>
                </thead>
                <tbody>
        `;

        let totalQuantity = 0;
        let totalPassed = 0;
        let totalCorrection = 0;
        let totalDamaged = 0;

        currentItems.forEach((item, index) => {
            const sent = item.quantity || 0;
            const passed = item.passed_quantity || 0;
            const correction = item.correction_quantity || 0;
            const damaged = item.damaged_quantity || 0;

            totalQuantity += sent;
            totalPassed += passed;
            totalCorrection += correction;
            totalDamaged += damaged;

            itemsHTML += `
                <tr style="border-bottom:1px solid var(--border-light);">
                    <td style="padding:12px;">${index + 1}</td>
                    <td style="padding:12px;" color:var(--primary-blue);">UNKNOWN_CODE</td>
                    <td style="padding:12px; color:var(--primary-blue);">${item.product_name.replace('UNKNOWN_CODE', '').trim()}</td>
                    <td style="padding:12px; text-align:center; font-weight:bold;">${sent} ${item.unit}</td>
                    <td style="padding:12px; color:#64748b; font-size:0.9rem;">${item.employee_name || '-'}</td>
                    <td style="padding:12px; text-align:center; color:#10b981;">${passed > 0 ? passed : '-'}</td>
                    <td style="padding:12px; text-align:center; color:#f59e0b;">${correction > 0 ? correction : '-'}</td>
                    <td style="padding:12px; text-align:center; color:#ef4444;">${damaged > 0 ? damaged : '-'}</td>
                    <td style="padding:12px; color:var(--text-secondary);">${item.rejection_note || '-'}</td>
                </tr>
            `;
        });

        itemsHTML += `</tbody></table>`;

        // Footer Section (Notes + Summary)
        itemsHTML += `
            <div style="display:flex; justify-content:flex-end; margin-top:20px; font-size:0.9rem;">
                


                <!-- Right: Quantity Summary -->
                <div style="width:40%;">
                    <div style="display:flex; justify-content:space-between; margin-bottom:8px;">
                        <span>จำนวนที่ส่งทั้งหมด</span>
                        <span>${totalQuantity}</span>
                    </div>
                    
                    <div style="display:flex; justify-content:space-between; margin-bottom:8px; color:#10b981;">
                        <span>✅ ผ่านทั้งหมด</span>
                        <span style="font-weight:bold;">${totalPassed}</span>
                    </div>
                    
                    <div style="display:flex; justify-content:space-between; margin-bottom:8px; color:#f59e0b;">
                        <span>🔄 ส่งแก้ไข</span>
                        <span style="font-weight:bold;">${totalCorrection}</span>
                    </div>

                    <div style="display:flex; justify-content:space-between; margin-bottom:15px; color:#ef4444;">
                        <span>❌ เสียหาย</span>
                        <span style="font-weight:bold;">${totalDamaged}</span>
                    </div>

                    <div style="display:flex; justify-content:space-between; background:#e2e8f0; padding:10px; border-radius:4px; font-weight:600; font-size:1.1rem;">
                        <span>รวมตรวจสอบแล้ว</span>
                        <span>${totalPassed + totalCorrection + totalDamaged}</span>
                    </div>
                </div>
            </div>
        `;

        if (isCorrectionBill) {
            itemsHTML += `
                <div style="margin-top:20px; text-align:right;">
                    <button onclick="startCorrectionInspection()" class="btn btn-primary">🔄 ส่งมอบสินค้าแก้ไข</button>
                </div>
            `;
        }
    }

    html += itemsHTML;

    container.innerHTML = html;

    if (isEditable && typeof updateInspectionSummary === 'function') {
        setTimeout(() => updateInspectionSummary(), 100);
    }
}

// Get status badge
function getStatusBadge(status) {
    switch (status) {
        case 0:
            return '<span class="badge badge-pending">รอตรวจสอบ</span>';
        case 1:
            return '<span class="badge badge-success">สำเร็จ</span>';
        case 2:
            return '<span class="badge badge-error">แก้ไข</span>';
        case 3:
            return '<span class="badge badge-error">ยกเลิก</span>';
        default:
            return '<span class="badge badge-info">-</span>';
    }
}

// Initialize
document.addEventListener('DOMContentLoaded', function () {
    setTimeout(() => {
        loadDocument();
    }, 500);
});

// Start inspection for correction bill
function startCorrectionInspection() {
    window.isInspecting = true;
    renderInspectionView();
}

// Handle back button
function handleBack() {
    if (window.isInspecting) {
        // Exit inspection mode and return to view only
        window.isInspecting = false;
        renderInspectionView();
    } else {
        // Go back to previous page
        window.location.href = 'delivery.html';
    }
}

// Toggle Dropdown
function toggleDropdown(id) {
    // Close all other dropdowns
    document.querySelectorAll('.dropdown-menu').forEach(menu => {
        if (menu.id !== id) menu.classList.remove('show');
    });

    // Toggle current
    const dropdown = document.getElementById(id);
    dropdown.classList.toggle('show');
}
// Close dropdowns when clicking outside
window.onclick = function (event) {
    if (!event.target.matches('.btn-zort-white') && !event.target.matches('.btn-zort-white *')) {
        var dropdowns = document.getElementsByClassName("dropdown-menu");
        for (var i = 0; i < dropdowns.length; i++) {
            var openDropdown = dropdowns[i];
            if (openDropdown.classList.contains('show')) {
                openDropdown.classList.remove('show');
            }
        }
    }
}

// Show Pending RE Bills
function showPendingREBills() {
    // Filter pending RE/TE bills
    const pendingDocs = relatedDocs.filter(d =>
        ((d.bill_type === 'RE' || d.doc_number.startsWith('RE')) || (d.bill_type === 'TE' || d.doc_number.startsWith('TE'))) &&
        d.status !== 1 && d.status !== 3
    );

    if (pendingDocs.length === 0) {
        alert('ไม่พบรายการที่รอดำเนินการ');
        return;
    }

    let listHtml = '<ul style="list-style:none; padding:0; margin:0;">';

    pendingDocs.forEach(doc => {
        let statusText = 'รอตรวจสอบ';
        let statusClass = 'text-warning';
        // status 2 is correction
        if (doc.status === 2) {
            statusText = 'แก้ไข';
            statusClass = 'text-warning';
        }

        listHtml += `
            <li onclick="window.location.href='inspection.html?id=${doc.id}'" 
                style="padding:12px; border-bottom:1px solid #eee; display:flex; justify-content:space-between; align-items:center; cursor:pointer; background:white; transition:background 0.2s;">
                <div style="font-weight:600; color:#2563eb;">${doc.doc_number}</div>
                <span style="font-size:0.85rem; padding:2px 8px; border-radius:12px; background:#fef3c7; color:#d97706;">${statusText}</span>
            </li>
        `;
    });
    listHtml += '</ul>';

    // Show Custom Modal
    const modalId = 'pendingREModal';
    const existing = document.getElementById(modalId);
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = modalId;
    overlay.style.cssText = `
        position: fixed; top: 0; left: 0; width: 100%; height: 100%;
        background: rgba(0, 0, 0, 0.5);
        display: flex; justify-content: center; align-items: center;
        z-index: 10000; animation: fadeIn 0.2s;
    `;

    overlay.innerHTML = `
        <div style="background: white; width: 90%; max-width: 400px; border-radius: 12px; box-shadow: 0 10px 15px -3px rgba(0,0,0,0.1); overflow:hidden; animation: slideIn 0.2s;">
            <div style="padding:16px; border-bottom:1px solid #e5e7eb; display:flex; justify-content:space-between; align-items:center; background:#f9fafb;">
                <h3 style="margin:0; font-size:1.1rem; font-weight:600; color:#1f2937;">รายการที่ต้องดำเนินการ</h3>
                <button onclick="document.getElementById('${modalId}').remove()" style="background:none; border:none; font-size:1.5rem; cursor:pointer; color:#6b7280;">&times;</button>
            </div>
            <div style="max-height:300px; overflow-y:auto;">
                ${listHtml}
            </div>
            <div style="padding:16px; text-align:right; background:#f9fafb; border-top:1px solid #e5e7eb;">
                <button onclick="document.getElementById('${modalId}').remove()" 
                    style="padding:8px 16px; background:#e5e7eb; border:none; border-radius:6px; cursor:pointer; font-weight:500; color:#374151;">ปิด</button>
            </div>
        </div>
        <style>
            @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
            @keyframes slideIn { from { transform: translateY(10px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
            #${modalId} li:hover { background-color: #f3f4f6 !important; }
        </style>
    `;

    document.body.appendChild(overlay);
}
