// ========================================
// Print Document Script
// ========================================

async function loadPrintData() {
    // 1. Get Doc ID from URL
    const params = new URLSearchParams(window.location.search);
    const docId = params.get('id');

    if (!docId) {
        alert('ไม่พบรหัสเอกสาร');
        window.close();
        return;
    }

    if (!supabaseClient) {
        alert('ไม่สามารถเชื่อมต่อฐานข้อมูลได้');
        return;
    }

    try {
        // 2. Fetch Company Settings
        const { data: company, error: companyError } = await supabaseClient
            .from('company_settings')
            .select('*')
            .limit(1)
            .single();

        if (!companyError && company) {
            renderCompanyInfo(company);
        }

        // 3. Fetch Document Data
        const { data: doc, error: docError } = await supabaseClient
            .from('delivery_documents')
            .select('*')
            .eq('id', docId)
            .single();

        if (docError) throw docError;

        renderDocumentInfo(doc);

        // 4. Fetch Items
        const { data: items, error: itemsError } = await supabaseClient
            .from('delivery_items')
            .select('*')
            .eq('document_id', docId)
            .order('item_order', { ascending: true });

        if (itemsError) throw itemsError;

        renderItems(items);

        // Auto print after short delay
        setTimeout(() => {
            // window.print();
        }, 1000);

    } catch (error) {
        console.error('Error loading print data:', error);
        alert('เกิดข้อผิดพลาดในการโหลดข้อมูล: ' + error.message);
    }
}

function renderCompanyInfo(company) {
    document.getElementById('companyName').textContent = company.company_name || '[ชื่อบริษัท]';

    // Address format: Address + Phone + TaxID
    let addressHtml = `${company.address || '-'}<br>`;
    addressHtml += `โทร: ${company.phone || '-'} | เลขประจำตัวผู้เสียภาษี: ${company.tax_id || '-'}`;
    document.getElementById('companyAddress').innerHTML = addressHtml;

    if (company.logo_url) {
        document.getElementById('companyLogo').innerHTML = `<img src="${company.logo_url}" alt="Logo" class="w-full h-full object-contain">`;
    }
}

function renderDocumentInfo(doc) {
    document.title = `เอกสารส่งมอบสินค้า_${doc.doc_number}`;
    document.getElementById('docNumber').textContent = doc.doc_number;

    let typeName = 'เอกสารส่งมอบสินค้าทั่วไป';
    if (doc.status === 3) typeName = 'เอกสารแจ้งของเสียหาย (TE)';
    else if (doc.bill_type === 'RE' || (doc.doc_number && doc.doc_number.startsWith('RE'))) typeName = `เอกสารส่งมอบแก้ไขสินค้า (RE Levels)`;

    document.getElementById('docType').textContent = typeName;

    const dateStr = new Date(doc.created_at).toLocaleDateString('th-TH', {
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit'
    });
    document.getElementById('docDate').textContent = dateStr;

    // People
    const creator = doc.sender_name || '-';
    const approver = doc.confirmed_by_name || '-';

    document.getElementById('creatorName').textContent = creator + ' / ' + approver;
    document.getElementById('receiverName').textContent = doc.receiver_name || '-';

    const approvedTime = doc.approved_at
        ? new Date(doc.approved_at).toLocaleDateString('th-TH', {
            year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', minute: '2-digit'
        })
        : '-';
    document.getElementById('approvedTime').textContent = approvedTime;

    // ===================================
    // RENDER SIGNATURES (Online Logic)
    // ===================================

    // 1. Creator Signature
    if (doc.creator_signature_url) {
        const area = document.getElementById('sig-creator-area');
        const txt = document.getElementById('footerCreator');

        area.innerHTML = `<img src="${doc.creator_signature_url}?t=${new Date().getTime()}" class="h-full max-h-[60px] object-contain mx-auto" />`;
        if (txt) txt.style.display = 'none';

        // Show timestamp if available
        if (doc.creator_signed_at) {
            const dateEl = document.getElementById('footerDate');
            if (dateEl) {
                const d = new Date(doc.creator_signed_at);
                dateEl.textContent = `วันที่: ${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear() + 543}`;
            }
        }
    } else {
        document.getElementById('footerCreator').textContent = `( ${creator} )`;
        document.getElementById('footerDate').textContent = `วันที่: ____/____/____`;
    }

    // 2. Approver Signature
    if (doc.approver_signature_url) {
        const area = document.getElementById('sig-approver-area');
        const txt = document.getElementById('footerApprover');

        area.innerHTML = `<img src="${doc.approver_signature_url}?t=${new Date().getTime()}" class="h-full max-h-[60px] object-contain mx-auto" />`;
        if (txt) txt.style.display = 'none';
    } else {
        document.getElementById('footerApprover').textContent = `( ${approver} )`;
    }

    document.getElementById('footerDate').parentNode.innerHTML = `ผู้จัดทำ (Creator) / <span id="footerDate">${document.getElementById('footerDate').textContent}</span>`; // Reset logic quirk fix
}

function renderItems(items) {
    const tbody = document.getElementById('itemsTableBody');
    tbody.innerHTML = '';

    let totalSent = 0;
    let totalPassed = 0;
    let totalCorrection = 0;
    let totalDamaged = 0;

    items.forEach((item, index) => {
        const sent = item.quantity || 0;
        const passed = item.passed_quantity || 0;
        const correction = item.correction_quantity || 0;
        const damaged = item.damaged_quantity || 0;

        totalSent += sent;
        totalPassed += passed;
        totalCorrection += correction;
        totalDamaged += damaged;

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td class="text-center italic font-bold text-blue-900">${index + 1}</td>
            <td>${item.product_code || 'UNKNOWN_CODE'}</td>
            <td class="font-semibold italic font-bold text-blue-900">${item.product_name}</td>
            <td class="text-center italic font-bold text-blue-900">${sent} ${item.unit}</td>
            <td class="text-center text-sm text-gray-600">${item.employee_name || '-'}</td>
            <td class="text-center text-green-700 font-bold">${passed > 0 ? passed : '-'}</td>
            <td class="text-center text-orange-500 font-bold">${correction > 0 ? correction : '-'}</td>
            <td class="text-center text-red-500 font-bold">${damaged > 0 ? damaged : '-'}</td>
            <td class="text-gray-400 italic text-sm">${item.rejection_note || item.item_note || '-'}</td>
        `;
        tbody.appendChild(tr);
    });

    // Update Summary
    document.getElementById('summaryTotalSent').textContent = `${totalSent} EA`;
    document.getElementById('summaryTotalPassed').textContent = totalPassed;
    document.getElementById('summaryCorrectionDamaged').textContent = `${totalCorrection} / ${totalDamaged}`;
    document.getElementById('summaryGrandTotal').textContent = totalPassed + totalCorrection + totalDamaged;
}

// Initial
// ========================================
// Digital Signature Logic (Online System)
// ========================================
let canvas, ctx;
let drawing = false;
let targetSignatureRole = ''; // 'creator' or 'approver'

// Initialize Realtime Subscription
function initRealtimeSubscription() {
    // Get docId from URL
    const params = new URLSearchParams(window.location.search);
    const docId = params.get('id');

    if (!docId) return;

    console.log('📡 Connecting to Realtime updates for Doc:', docId);

    const channel = supabaseClient.channel('document-update-channel')
        .on(
            'postgres_changes',
            {
                event: 'UPDATE',
                schema: 'public',
                table: 'delivery_documents',
                filter: `id=eq.${docId}`
            },
            (payload) => {
                console.log('🔔 Document Updated:', payload);
                // Reload data to show new signature/status
                loadPrintData();
            }
        )
        .subscribe();
}

// Add initRealtimeSubscription to DOMContentLoaded
document.addEventListener('DOMContentLoaded', () => {
    loadPrintData();
    initSignaturePad();
    initRealtimeSubscription();
});

function initSignaturePad() {
    canvas = document.getElementById('signature-pad');
    if (!canvas) return;

    ctx = canvas.getContext('2d');

    // Mouse Events
    canvas.addEventListener('mousedown', startDrawing);
    canvas.addEventListener('mousemove', draw);
    canvas.addEventListener('mouseup', stopDrawing);
    canvas.addEventListener('mouseleave', stopDrawing);

    // Touch Events
    canvas.addEventListener('touchstart', (e) => { e.preventDefault(); startDrawing(e.touches[0]); }, { passive: false });
    canvas.addEventListener('touchmove', (e) => { e.preventDefault(); draw(e.touches[0]); }, { passive: false });
    canvas.addEventListener('touchend', stopDrawing);
}

function startDrawing(e) {
    drawing = true;
    draw(e);
}

function stopDrawing() {
    drawing = false;
    ctx.beginPath();
}

function draw(e) {
    if (!drawing) return;

    // Calculate position
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX) - rect.left;
    const y = (e.clientY) - rect.top;

    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#000080'; // Blue Ink

    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y);
}

function clearCanvas() {
    if (ctx && canvas) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
}

// Global functions
window.openSignatureModal = function (role) {
    targetSignatureRole = role;
    const modal = document.getElementById('sig-modal');
    modal.classList.remove('hidden');

    requestAnimationFrame(() => {
        const rect = canvas.getBoundingClientRect();
        if (canvas.width !== rect.width) {
            canvas.width = rect.width;
            canvas.height = rect.height;
        }
        clearCanvas();
    });
};

window.closeSignatureModal = function () {
    document.getElementById('sig-modal').classList.add('hidden');
};

// ------------------------------------------------------------
// SAVE SIGNATURE ONLINE (Storage -> Database Update)
// ------------------------------------------------------------
window.saveSignature = async function () {
    if (!canvas) return;

    const params = new URLSearchParams(window.location.search);
    const docId = params.get('id');

    // 1. Convert Canvas to Blob (PNG Transparent)
    canvas.toBlob(async (blob) => {
        if (!blob) return;

        // Show local loading state if needed
        const btn = document.querySelector('#sig-modal button.bg-blue-600');
        const originalText = btn.innerText;
        btn.innerText = 'กำลังบันทึก...';
        btn.disabled = true;

        try {
            // 2. Upload to Supabase Storage
            // Path: [docId]/[role].png
            const fileName = `${docId}/${targetSignatureRole}.png`;

            const { data: uploadData, error: uploadError } = await supabaseClient
                .storage
                .from('signatures')
                .upload(fileName, blob, {
                    contentType: 'image/png',
                    upsert: true // Overwrite if exists
                });

            if (uploadError) throw uploadError;

            // 3. Get Public URL
            const { data: { publicUrl } } = supabaseClient
                .storage
                .from('signatures')
                .getPublicUrl(fileName);

            // 4. Update Database (URL + Status + Timestamp)
            const updates = {};
            const now = new Date().toISOString();

            if (targetSignatureRole === 'creator') {
                updates.creator_signature_url = publicUrl;
                updates.creator_signed_at = now;
                // If currently Pending_Creator -> move to Pending_Approver
                // We check current logic via rendering, but simplified here:
                updates.doc_status_text = 'Pending_Approver';
            } else {
                updates.approver_signature_url = publicUrl;
                updates.approver_signed_at = now;
                // If signed by approver -> Completed
                updates.doc_status_text = 'Completed';
            }

            const { error: dbError } = await supabaseClient
                .from('delivery_documents')
                .update(updates)
                .eq('id', docId);

            if (dbError) throw dbError;

            // Success
            alert('บันทึกลายเซ็นเรียบร้อยแล้ว');
            window.closeSignatureModal();

            // Note: Realtime subscription will auto-reload the UI!

        } catch (error) {
            console.error('Save Signature Error:', error);
            alert('เกิดข้อผิดพลาดในการบันทึก: ' + error.message);
        } finally {
            btn.innerText = originalText;
            btn.disabled = false;
        }

    }, 'image/png');
};

window.clearCanvas = clearCanvas;

// ========================================
// Menu Toggle Logic
// ========================================
window.toggleSignatureMenu = function () {
    const menu = document.getElementById('sig-menu');
    if (menu) {
        menu.classList.toggle('hidden');
    }
};

// Close menu when clicking outside
window.addEventListener('click', function (e) {
    const menu = document.getElementById('sig-menu');
    const btn = document.getElementById('sig-menu-btn');

    if (menu && !menu.classList.contains('hidden')) {
        if (!menu.contains(e.target) && !btn.contains(e.target)) {
            menu.classList.add('hidden');
        }
    }
});
