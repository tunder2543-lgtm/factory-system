// ========================================
// DL Inspection Approval System
// Handles approval with RE/TE bill creation
// ========================================

/**
 * Main approval function for DL inspection
 * Creates RE bills for corrections and TE bills for damaged items
 */
// Main approval function for DL inspection
async function confirmApproval() {
    const sessionForCheck = getSession();
    const userForCheck = sessionForCheck && sessionForCheck.user;
    if (userForCheck && userForCheck.Em_username === 'Factory01') {
        alert('ผู้ใช้งาน Factory01 ไม่สามารถยืนยันการตรวจสอบได้ (ดูข้อมูลได้อย่างเดียว)');
        return;
    }

    // 1. Get docId first to identify document type
    let docId = currentDocId;
    if (!docId) {
        const modal = document.getElementById('deliveryDetailModal');
        if (modal) docId = modal.dataset.docId;
    }

    // 2. Determine Doc Type (Using window.currentDoc if available, safe for UI actions)
    // If called from direct execution, we might need to fetch. 
    // Assuming UI context:
    const doc = window.currentDoc;
    const isRE = doc && ((doc.status === 2) || (doc.bill_type === 'RE') || (doc.doc_number && doc.doc_number.startsWith('RE')));

    // 3. Check Permission (SYSTEM OVERRIDE: Always Allow)
    const user = window.currentUser;
    let hasPermission = true;
    let requiredPerm = '';

    /* 
    Original check bypassed:
    if (isRE) { ... }
    */

    if (!docId) {
        const modal = document.getElementById('deliveryDetailModal');
        if (modal) docId = modal.dataset.docId;
    }
    if (!docId) {
        showStatusModal('error', 'ข้อผิดพลาด', 'ไม่พบรหัสเอกสาร');
        return;
    }

    // Collect and validate data
    const inputs = document.querySelectorAll('.qty-input.passed');
    let correctionItems = [];
    let damagedItems = [];
    let isValid = true;
    let totalSent = 0;

    // Arrays to hold data for processing (so we don't query DOM inside async loop ideally, but here simple is fine)
    const itemsToProcess = [];

    inputs.forEach(input => {
        const itemId = input.id.replace('passed-', '');
        const passedQty = parseInt(input.value) || 0;
        const correctionQty = parseInt(document.getElementById(`correction-${itemId}`)?.value) || 0;
        const damagedQty = parseInt(document.getElementById(`damaged-${itemId}`)?.value) || 0;

        // DL Note (Main Table)
        const noteInput = document.getElementById(`note-${itemId}`);
        const dlNote = noteInput?.value.trim() || '';

        const row = input.closest('tr');
        if (!row) return;

        const cells = row.querySelectorAll('td');
        const productName = cells[1]?.innerText || '';
        const sentQty = parseInt(cells[2]?.innerText) || 0;
        const unit = cells[3]?.innerText || '';
        // Employee name is in cell index 4 (5th column) based on inspection.js update
        const employeeName = cells[4]?.innerText !== '-' ? cells[4]?.innerText : null;

        totalSent += sentQty;

        // Validation: Sum check
        const sum = passedQty + correctionQty + damagedQty;
        if (sum !== sentQty) {
            input.classList.add('error');
            isValid = false;
        }

        // Prepare data for processing
        itemsToProcess.push({
            itemId,
            productName,
            unit,
            employeeName, // Add to process object
            passedQty,
            correctionQty,
            damagedQty,
            dlNote
        });

        // Collect correction items for RE bill
        if (correctionQty > 0) {
            // Get note from PREVIEW input (correction-note-{itemId})
            const reNoteInput = document.getElementById(`correction-note-${itemId}`);
            const reNote = reNoteInput?.value.trim() || '';

            correctionItems.push({
                product_name: productName,
                quantity: correctionQty,
                unit: unit,
                employee_name: employeeName, // Pass to correction item
                item_note: reNote, // Use separate note
                original_item_id: itemId
            });
        }

        // Collect damaged items for TE bill
        if (damagedQty > 0) {
            // Get note from PREVIEW input (damaged-note-{itemId})
            const teNoteInput = document.getElementById(`damaged-note-${itemId}`);
            const teNote = teNoteInput?.value.trim() || '';

            damagedItems.push({
                product_name: productName,
                quantity: damagedQty,
                unit: unit,
                employee_name: employeeName, // Pass to damaged item
                item_note: teNote, // Use separate note
                original_item_id: itemId
            });
        }
    });

    if (!isValid) {
        showStatusModal('error', 'ข้อมูลไม่ถูกต้อง', 'กรุณาตรวจสอบว่าผลรวม (ผ่าน + แก้ไข + เสียหาย) เท่ากับจำนวนที่ส่ง');
        return;
    }

    // Show Loading
    showLoading();

    try {
        const session = getSession();

        // Get user's login_users.id for confirmed_by
        let confirmedByUserId = null;
        let confirmedByUsername = null;
        let confirmedByName = null;
        let confirmedByEmail = null;

        if (session && session.user) {
            confirmedByUserId = session.user.id;
            confirmedByUsername = session.user.Em_username;
            confirmedByName = session.user.Em_name;
            confirmedByEmail = session.user.Em_mail;
        }

        // Validate that we found the confirming user
        if (!confirmedByUserId) {
            showStatusModal('error', 'ไม่พบข้อมูลผู้ยืนยัน', 'ไม่สามารถระบุตัวตนผู้ยืนยันได้ (Username: ' + (confirmedByUsername || 'ไม่พบ') + ')');
            hideLoading();
            return;
        }

        // 1. Update delivery_items with quantities and status
        for (const item of itemsToProcess) {
            const itemStatus = getItemStatus(item.passedQty, item.correctionQty, item.damagedQty);

            await supabaseClient.from('delivery_items').update({
                passed_quantity: item.passedQty,
                correction_quantity: item.correctionQty,
                damaged_quantity: item.damagedQty,
                rejection_note: item.dlNote, // Note for DL item
                item_status: itemStatus
            }).eq('id', item.itemId);
        }

        // 2. Update main document to status 1 (completed)
        // Also set confirmed_by to track who approved
        const { error: updateError } = await supabaseClient.from('delivery_documents').update({
            status: 1,
            approver_id: session.user.id,
            approved_at: new Date().toISOString(),
            confirmed_by: confirmedByUserId,
            confirmed_by_username: confirmedByUsername,
            confirmed_by_name: confirmedByName,
            confirmed_by_email: confirmedByEmail
        }).eq('id', docId);

        if (updateError) {
            console.error('Update Status Error:', updateError);
            throw updateError;
        }

        // 3. Get original document info for RE/TE bills
        const { data: orgDoc, error: fetchError } = await supabaseClient
            .from('delivery_documents')
            .select('doc_number, sender_user_id, sender_name, receiver_name, bill_type, re_level, original_dl_number')
            .eq('id', docId)
            .single();

        if (fetchError) throw fetchError;

        // LOGIC FOR BASE DOC NUMBER
        // 1. Get Base DL Number (Stripped of RE/TE) for creating NEW RE bills
        let baseDLNum = orgDoc.doc_number;
        if (orgDoc.original_dl_number) {
            baseDLNum = orgDoc.original_dl_number;
        } else if (baseDLNum.includes('RE') || baseDLNum.includes('TE')) {
            const dlIndex = baseDLNum.indexOf('DL-');
            if (dlIndex !== -1) {
                baseDLNum = baseDLNum.substring(dlIndex);
            }
        }

        // 4. Create RE bill if needed (Correction)
        let reDocNum = null;
        if (correctionItems.length > 0) {
            const currentRELevel = orgDoc.re_level || 0;
            const nextRELevel = currentRELevel + 1;

            if (nextRELevel > 5) {
                console.warn('RE Level exceeded 5');
            }

            const rePrefix = nextRELevel <= 5 ? `RE${String(nextRELevel).padStart(2, '0')}` : 'RE05';
            reDocNum = `${rePrefix}-${baseDLNum}`;

            const { data: newREDoc } = await supabaseClient
                .from('delivery_documents')
                .insert({
                    doc_number: reDocNum,
                    sender_user_id: orgDoc.sender_user_id,
                    sender_name: orgDoc.sender_name,
                    receiver_name: orgDoc.receiver_name,
                    status: 2, // Status = 2 (correction)
                    bill_type: 'RE',
                    re_level: nextRELevel,
                    original_dl_number: baseDLNum,
                    parent_doc_id: docId,
                    delivery_date: new Date().toISOString().split('T')[0],
                    created_by: session.user.id
                })
                .select()
                .single();

            if (newREDoc) {
                const reItemsToInsert = correctionItems.map((item, idx) => ({
                    document_id: newREDoc.id,
                    product_name: item.product_name,
                    quantity: item.quantity,
                    unit: item.unit,
                    employee_name: item.employee_name, // Insert into DB
                    item_note: item.item_note,
                    item_order: idx + 1,
                    original_item_id: item.original_item_id
                }));
                await supabaseClient.from('delivery_items').insert(reItemsToInsert);
            }
        }

        // 5. Create TE bill if needed (Damaged)
        // Uses orgDoc.doc_number (Current Doc) to generate TE-{CurrentDoc}
        let teDocNum = null;
        if (damagedItems.length > 0) {
            teDocNum = `TE-${orgDoc.doc_number}`;

            const { data: newTEDoc } = await supabaseClient
                .from('delivery_documents')
                .insert({
                    doc_number: teDocNum,
                    sender_user_id: orgDoc.sender_user_id,
                    sender_name: orgDoc.sender_name,
                    receiver_name: orgDoc.receiver_name,
                    status: 3, // Status = 3 (damaged)
                    bill_type: 'TE',
                    re_level: 0,
                    original_dl_number: baseDLNum,
                    parent_doc_id: docId,
                    delivery_date: new Date().toISOString().split('T')[0],
                    created_by: session.user.id
                })
                .select()
                .single();

            if (newTEDoc) {
                const teItemsToInsert = damagedItems.map((item, idx) => ({
                    document_id: newTEDoc.id,
                    product_name: item.product_name,
                    quantity: item.quantity,
                    unit: item.unit,
                    employee_name: item.employee_name, // Insert into DB
                    item_note: item.item_note,
                    item_order: idx + 1,
                    original_item_id: item.original_item_id
                }));
                await supabaseClient.from('delivery_items').insert(teItemsToInsert);
            }
        }

        // Success message
        let successMsg = 'บันทึกผลการตรวจสอบเรียบร้อยแล้ว';
        const createdBills = [];
        if (reDocNum) createdBills.push(reDocNum);
        if (teDocNum) createdBills.push(teDocNum);

        if (createdBills.length > 0) {
            successMsg += `<br>มีการสร้างเอกสารใหม่: <b>${createdBills.join(', ')}</b>`;
        }
        hideLoading();

        // 6. Auto-save Products to Inventory
        if (itemsToProcess.length > 0) {
            await updateProductStock(itemsToProcess);
        }

        showStatusModal('success', 'บันทึกสำเร็จ!', successMsg, () => {
            backToListView();
            if (typeof updateDashboardStats === 'function') {
                updateDashboardStats();
            }
        });

    } catch (e) {
        hideLoading();
        console.error('Error in confirmApproval:', e);
        showStatusModal('error', 'เกิดข้อผิดพลาด', e.message);
    }
}

// ========================================
// Product Auto-save Logic
// ========================================
async function updateProductStock(items) {
    console.log('🔄 Auto-saving products to inventory...', items);

    for (const item of items) {
        if (item.passedQty <= 0) continue; // Only save passed quantity

        try {
            // 1. Check if product exists by name
            const { data: existing, error: searchError } = await supabaseClient
                .from('products')
                .select('*')
                .eq('product_name', item.productName)
                .single();

            if (searchError && searchError.code !== 'PGRST116') { // PGRST116 is "No rows found"
                console.error('Error searching product:', item.productName, searchError);
                continue;
            }

            if (existing) {
                // 2. Update existing product stock
                const newStock = (existing.stock_qty || 0) + item.passedQty;
                await supabaseClient
                    .from('products')
                    .update({
                        stock_qty: newStock,
                        updated_at: new Date().toISOString()
                    })
                    .eq('id', existing.id);
            } else {
                // 3. Insert new product
                // Generate a simple SKU/Code if needed or leave empty
                const { error: insertError } = await supabaseClient
                    .from('products')
                    .insert({
                        product_name: item.productName,
                        product_code: 'AUTO-' + Date.now().toString().slice(-6), // Temp SKU
                        category: 'ทั่วไป', // Default category
                        unit: item.unit,
                        stock_qty: item.passedQty,
                        is_active: true
                    });

                if (insertError) console.error('Error adding new product:', insertError);
            }

        } catch (err) {
            console.error('Failed to update stock for:', item.productName, err);
        }
    }
    console.log('✅ Product auto-save completed');
}

// ========================================
// UI Helpers (Loading & Modals)
// ========================================

function showLoading() {
    // Check if exists
    if (document.getElementById('loadingOverlay')) return;

    const overlay = document.createElement('div');
    overlay.id = 'loadingOverlay';
    overlay.style.cssText = `
        position: fixed; top: 0; left: 0; width: 100%; height: 100%;
        background: rgba(255, 255, 255, 0.8);
        backdrop-filter: blur(4px);
        display: flex; flex-direction: column; justify-content: center; align-items: center;
        z-index: 9999;
    `;

    overlay.innerHTML = `
        <div class="spinner" style="width: 50px; height: 50px; border: 4px solid #f3f3f3; border-top: 4px solid #3b82f6; border-radius: 50%; animation: spin 1s linear infinite;"></div>
        <p style="margin-top: 16px; font-weight: 600; color: #1e293b;">กำลังบันทึกข้อมูล...</p>
        <style>@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }</style>
    `;

    document.body.appendChild(overlay);
}

function hideLoading() {
    const overlay = document.getElementById('loadingOverlay');
    if (overlay) overlay.remove();
}

function showStatusModal(type, title, message, callback) {
    // Remove existing
    const existing = document.getElementById('statusModal');
    if (existing) existing.remove();

    const color = type === 'success' ? '#10b981' : '#ef4444';
    const icon = type === 'success' ? '✅' : '⚠️';

    const modal = document.createElement('div');
    modal.id = 'statusModal';
    modal.style.cssText = `
        position: fixed; top: 0; left: 0; width: 100%; height: 100%;
        background: rgba(0, 0, 0, 0.5);
        display: flex; justify-content: center; align-items: center;
        z-index: 10000; animation: fadeIn 0.3s;
    `;

    modal.innerHTML = `
        <div style="background: white; padding: 2rem; border-radius: 16px; width: 90%; max-width: 400px; text-align: center; box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04); transform: scale(0.9); animation: popIn 0.3s forwards;">
            <div style="font-size: 3rem; margin-bottom: 1rem;">${icon}</div>
            <h3 style="font-size: 1.5rem; font-weight: 700; color: #1e293b; margin-bottom: 0.5rem;">${title}</h3>
            <div style="color: #64748b; margin-bottom: 1.5rem; line-height: 1.5;">${message}</div>
            <button id="statusModalBtn" style="background: ${color}; color: white; border: none; padding: 0.75rem 2rem; border-radius: 8px; font-weight: 600; cursor: pointer; transition: all 0.2s; width: 100%;">ตกลง</button>
        </div>
        <style>
            @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
            @keyframes popIn { from { transform: scale(0.9); opacity: 0; } to { transform: scale(1); opacity: 1; } }
        </style>
    `;

    document.body.appendChild(modal);

    const btn = document.getElementById('statusModalBtn');
    btn.onclick = () => {
        modal.style.opacity = '0';
        setTimeout(() => modal.remove(), 200);
        if (callback) callback();
    };

    btn.focus();
}

/**
 * Back to List View
 * Redirects to the delivery list page
 */
function backToListView() {
    window.location.href = 'delivery.html';
}
