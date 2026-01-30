// ========================================
// Document History Page Functions
// ========================================

let currentDocId = null;
let currentDoc = null;
let relatedDocs = [];

// Get document ID from URL
function getDocIdFromURL() {
    const params = new URLSearchParams(window.location.search);
    return params.get('id');
}

// Handle back button
function handleBack() {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('id');
    if (id) {
        window.location.href = `inspection.html?id=${id}`;
    } else {
        window.location.href = 'delivery.html';
    }
}

// Load document history
async function loadDocumentHistory() {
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
        // Fetch current document
        const { data: doc, error: docError } = await supabaseClient
            .from('delivery_documents')
            .select('*')
            .eq('id', currentDocId)
            .single();

        if (docError) throw docError;
        currentDoc = doc;

        // Update Breadcrumb/Title
        document.getElementById('currentDocBreadcrumb').innerText = currentDoc.doc_number;
        document.getElementById('pageTitle').innerText = `ประวัติกิจกรรม: ${currentDoc.doc_number}`;

        // Fetch Related Documents
        // Strategy: 
        // 1. Identify "Base DL".
        // 2. Fetch all docs related to this Base DL.

        let baseDL = currentDoc.original_dl_number || currentDoc.doc_number;

        // Clean baseDL if needed (e.g. if it has prefixes but shouldn't)
        // If it starts with RE/TE, we rely on original_dl_number which should be the clean DL.
        // If original_dl_number is null, then currentDoc IS the DL (or a stray).

        // Safety check: if baseDL is still RE..., try to strip
        if (baseDL.includes('DL-') && (baseDL.startsWith('RE') || baseDL.startsWith('TE'))) {
            const idx = baseDL.indexOf('DL-');
            baseDL = baseDL.substring(idx);
        }

        console.log('Base DL for History:', baseDL);

        const { data: related, error: relatedError } = await supabaseClient
            .from('delivery_documents')
            .select('*') // We need full info for history
            .or(`doc_number.eq.${baseDL},original_dl_number.eq.${baseDL}, doc_number.ilike.%${baseDL}%`) // Broaden search slightly to be safe, or stick to strict
            .order('created_at', { ascending: true }); // Chronological order

        if (relatedError) throw relatedError;

        // Filter out duplicates if any (though ID check should suffice)
        const uniqueDocs = [];
        const seenIds = new Set();
        (related || []).forEach(d => {
            if (!seenIds.has(d.id)) {
                seenIds.add(d.id);
                uniqueDocs.push(d);
            }
        });

        // Use strict check: Must match Base DL string somewhere or be the Base DL
        relatedDocs = uniqueDocs.filter(d => {
            const num = d.doc_number;
            const origin = d.original_dl_number;
            return num === baseDL || origin === baseDL || (origin && origin.includes(baseDL));
        });

        // Sort explicitly by created_at just in case
        relatedDocs.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));

        renderHistoryTimeline();

    } catch (error) {
        console.error('Error loading history:', error);
        // ไม่แสดง alert เพื่อป้องกันปัญหาตอน refresh เร็วๆ
    }
}

// Render Timeline
function renderHistoryTimeline() {
    const container = document.getElementById('historyContainer');

    if (relatedDocs.length === 0) {
        container.innerHTML = '<div style="text-align:center; padding:20px;">ไม่พบประวัติเอกสาร</div>';
        return;
    }

    let html = '<div class="history-timeline">';

    relatedDocs.forEach((doc, index) => {
        const isCurrent = doc.id == currentDocId; // loose equality for string/int IDs

        // Determine Icon & Color
        let icon = '📄';
        let markerClass = isCurrent ? 'history-marker current' : 'history-marker';
        // If visited/past (index < current), maybe mark as active?
        // Let's just use 'active' for all valid docs in chain
        if (!isCurrent) markerClass += ' active';

        if (doc.status === 1) icon = '✅'; // Approved
        if (doc.status === 3) icon = '🚫'; // Cancelled
        if (doc.doc_number.startsWith('RE')) icon = '🔄';
        if (doc.doc_number.startsWith('TE')) icon = '📦';

        // Title
        let title = doc.doc_number;
        let typeLabel = 'เอกสารส่งมอบ';
        if (doc.doc_number.startsWith('RE')) typeLabel = 'เอกสารส่งแก้ไข';
        if (doc.doc_number.startsWith('TE')) typeLabel = 'เอกสารส่งสินค้าชดเชย/เสียหาย';

        // Status Tag
        let statusTag = '';
        switch (doc.status) {
            case 0: statusTag = '<span class="history-tag" style="background:#fef3c7; color:#d97706;">รอตรวจสอบ</span>'; break;
            case 1: statusTag = '<span class="history-tag" style="background:#d1fae5; color:#059669;">สำเร็จ</span>'; break;
            case 2: statusTag = '<span class="history-tag" style="background:#fef3c7; color:#d97706;">ส่งแก้ไข (RE)</span>'; break;
            case 3: statusTag = '<span class="history-tag" style="background:#fee2e2; color:#dc2626;">ยกเลิก</span>'; break;
        }

        // Date
        const date = new Date(doc.created_at).toLocaleString('th-TH');

        // Details (Optional: Item count?)
        // Fetching item count might require separate queries or we can just infer if we joined (but we didn't).
        // Let's keep it simple for now.

        html += `
            <div class="history-item">
                <div class="${markerClass}">
                    ${icon}
                </div>
                <div class="history-content" onclick="window.location.href='inspection.html?id=${doc.id}'">
                    <div class="history-header">
                        <div class="history-title">${title}</div>
                        ${statusTag}
                    </div>
                    <div class="history-date">📅 ${date}</div>
                    <div class="history-details">
                        <div><strong>ประเภท:</strong> ${typeLabel}</div>
                        ${doc.original_dl_number ? `<div><strong>อ้างอิง:</strong> ${doc.original_dl_number}</div>` : ''}
                        ${doc.note ? `<div style="margin-top:4px; color:#4b5563;">📝 ${doc.note}</div>` : ''}
                    </div>
                    ${isCurrent ? '<div style="margin-top:10px; font-weight:600; color:var(--primary-color);">📍 รายการปัจจุบัน</div>' : ''}
                </div>
            </div>
        `;
    });

    html += '</div>';
    container.innerHTML = html;
}

// Initialize
document.addEventListener('DOMContentLoaded', function () {
    setTimeout(loadDocumentHistory, 500); // Small delay to ensure auth/supabase ready
});
