// ========================================
// DL Inspection System V3 - JavaScript Functions
// 3-Way Inspection: Passed / Correction (RE) / Damaged (TE)
// ========================================

/**
 * Validate quantities for 3-way inspection
 * Ensures: passed + correction + damaged = total quantity
 * logic: If user increases Correction/Damaged, reduce Passed automatically.
 * @param {string} itemId - UUID of the delivery item
 * @param {number} totalQty - Total quantity delivered
 */
function validateQuantities(itemId, totalQty) {
    const passedInput = document.getElementById(`passed-${itemId}`);
    const correctionInput = document.getElementById(`correction-${itemId}`);
    const damagedInput = document.getElementById(`damaged-${itemId}`);
    const noteInput = document.getElementById(`note-${itemId}`);

    if (!passedInput || !correctionInput || !damagedInput || !noteInput) return;

    let passed = parseInt(passedInput.value) || 0;
    let correction = parseInt(correctionInput.value) || 0;
    let damaged = parseInt(damagedInput.value) || 0;

    // Ensure non-negative values
    passed = Math.max(0, passed);
    correction = Math.max(0, correction);
    damaged = Math.max(0, damaged);

    const activeElement = document.activeElement;

    // CASE 1: User is typing in "Correction" or "Damaged"
    if (activeElement === correctionInput || activeElement === damagedInput) {
        // Calculate remaining allowance for Passed
        const otherTwo = correction + damaged;

        if (otherTwo > totalQty) {
            // Values exceed total, clamp the active one
            if (activeElement === correctionInput) {
                correction = totalQty - damaged;
                correctionInput.value = correction;
            } else {
                damaged = totalQty - correction;
                damagedInput.value = damaged;
            }
            passed = 0;
        } else {
            // Automatically reduce Passed to balance
            passed = totalQty - otherTwo;
        }
        passedInput.value = passed;
    }
    // CASE 2: User is typing in "Passed"
    else if (activeElement === passedInput) {
        const sumParts = correction + damaged; // These are fixed while typing passed

        // Passed cannot exceed (Total - Others)
        if (passed + sumParts > totalQty) {
            passed = totalQty - sumParts;
            passedInput.value = passed;
        }
        // Note: We don't auto-reduce correction/damaged when typing passed,
        // because we assume correction/damaged are the "exceptions" that take priority.
    }

    // Final Safety Check
    const sum = passed + correction + damaged;

    // Enable/disable note input based on correction or damaged quantities
    if (correction > 0 || damaged > 0) {
        noteInput.disabled = false;
        noteInput.classList.remove('error');
        noteInput.style.borderColor = 'rgba(245, 158, 11, 0.5)';
        noteInput.style.background = 'rgba(245, 158, 11, 0.05)';
        if (noteInput.value.trim() === '' && !noteInput.matches(':focus')) {
            // Optional: Highlight that note is required
        }
    } else {
        noteInput.disabled = true;
        noteInput.value = '';
        noteInput.classList.remove('error');
        noteInput.style.borderColor = 'rgba(255, 255, 255, 0.1)';
        noteInput.style.background = 'rgba(255, 255, 255, 0.05)';
    }

    // Update RE/TE Bills Preview
    updateREBillsPreview();

    // Update summary
    updateInspectionSummary();
}

/**
 * Update RE/TE Bills Preview Cards
 * Shows RE01-RE05 for corrections and TE for damaged items
 */
function updateREBillsPreview() {
    const container = document.getElementById('reBillsPreviewContainer');
    if (!container) return;

    // Get current document number
    // Try multiple sources in order of reliability
    let currentDocNum = null;
    let baseDocNum = null;

    // 1. Try global variable first (most reliable)
    if (typeof currentDoc !== 'undefined' && currentDoc && currentDoc.doc_number) {
        currentDocNum = currentDoc.doc_number;
    }

    // 2. Try to get from H1 if global not available
    if (!currentDocNum) {
        const docNumElement = document.querySelector('.doc-info h1');
        if (docNumElement) {
            currentDocNum = docNumElement.innerText.trim();
            // Remove status badge text if it got included
            const statusBadge = docNumElement.querySelector('.badge');
            if (statusBadge) {
                currentDocNum = currentDocNum.replace(statusBadge.innerText, '').trim();
            }
        }
    }

    // 3. Fallback to placeholder
    if (!currentDocNum || currentDocNum === '') {
        currentDocNum = 'DL-XXXXXXX';
        console.warn('Could not find document number, using placeholder');
    }

    // Logic to get Base DL Number (e.g. DL-20260101)
    baseDocNum = currentDocNum;

    // Handle RE/TE prefix stripping
    if (baseDocNum.includes('RE') || baseDocNum.includes('TE')) {
        const dlIndex = baseDocNum.indexOf('DL-');
        if (dlIndex !== -1) {
            baseDocNum = baseDocNum.substring(dlIndex);
        }
    }

    // Get RE level for next BILL
    // If current is DL, next is RE01. If current is RE01, next is RE02.
    // currentRELevel is derived from the *current document*, not the base.
    const currentRELevel = getCurrentRELevel(currentDocNum);

    let correctionItems = [];
    let damagedItems = [];

    // Collect items from all correction and damaged inputs
    document.querySelectorAll('.qty-input.correction').forEach((input) => {
        const itemId = input.id.replace('correction-', '');
        const qty = parseInt(input.value) || 0;

        if (qty > 0) {
            const row = input.closest('tr');
            if (!row) return;

            const cells = row.querySelectorAll('td');
            // Note: We don't pull note from DL note input anymore as default, 
            // or maybe we leave it empty as requested? 
            // User said: "และสาเหตุก็ต้องแยกกันกับทุก DL / RE / TE ช่องแยกกัน"
            // So we start empty or maybe let user decide. Let's start empty.

            correctionItems.push({
                index: correctionItems.length + 1,
                product_name: cells[1]?.innerText || 'Unknown',
                quantity: qty,
                unit: cells[3]?.innerText || '',
                employee_name: cells[4]?.innerText || '-',
                original_item_id: itemId
            });
        }
    });

    document.querySelectorAll('.qty-input.damaged').forEach((input) => {
        const itemId = input.id.replace('damaged-', '');
        const qty = parseInt(input.value) || 0;

        if (qty > 0) {
            const row = input.closest('tr');
            if (!row) return;

            const cells = row.querySelectorAll('td');

            damagedItems.push({
                index: damagedItems.length + 1,
                product_name: cells[1]?.innerText || 'Unknown',
                quantity: qty,
                unit: cells[3]?.innerText || '',
                employee_name: cells[4]?.innerText || '-',
                original_item_id: itemId
            });
        }
    });

    // Render Preview Cards
    let html = '';

    if (correctionItems.length > 0) {
        const nextRELevel = currentRELevel + 1;
        const rePrefix = nextRELevel <= 5 ? `RE${String(nextRELevel).padStart(2, '0')}` : 'RE05';
        html += renderREPreviewCard(rePrefix, baseDocNum, correctionItems, 'correction', nextRELevel);
    }

    if (damagedItems.length > 0) {
        html += renderREPreviewCard('TE', baseDocNum, damagedItems, 'damaged', 0);
    }

    container.innerHTML = html;
    container.style.display = (correctionItems.length > 0 || damagedItems.length > 0) ? 'block' : 'none';
}

/**
 * Get current RE level from document number
 * @param {string} docNum - Document number (e.g., "RE02-DL-20260101")
 * @returns {number} RE level (0 for DL, 1 for RE01, etc.)
 */
function getCurrentRELevel(docNum) {
    if (!docNum) return 0;

    const match = docNum.match(/RE(\d{2})-/);
    if (match) {
        return parseInt(match[1]);
    }
    return 0;
}

/**
 * Render RE/TE Preview Card
 * @param {string} billPrefix - 'RE01', 'RE02', ..., or 'TE'
 * @param {string} baseDocNum - Base DL Document Number (e.g. DL-20260101)
 * @param {Array} items - Array of items for this bill
 * @param {string} className - 'correction' or 'damaged'
 * @param {number} reLevel - RE level (0 for TE)
 * @returns {string} HTML string
 */
function renderREPreviewCard(billPrefix, baseDocNum, items, className, reLevel) {
    const isCorrection = className === 'correction';
    const icon = isCorrection ? '🔄' : '❌';
    const title = isCorrection ? `บิลส่งแก้ไข (ครั้งที่ ${reLevel})` : 'บิลสินค้าเสียหาย';
    const color = isCorrection ? '#f59e0b' : '#ef4444';

    // Generate new document number: RE01-DL-XXXX
    const newDocNum = `${billPrefix}-${baseDocNum}`;

    let itemsHtml = '';
    items.forEach(item => {
        // Unique ID for grabbing value later
        const inputId = `${className}-note-${item.original_item_id}`;

        itemsHtml += `
            <tr>
                <td style="text-align:center;">${item.index}</td>
                <td>${item.product_name}</td>
                <td style="text-align:center; font-weight:bold; color:${color};">${item.quantity}</td>
                <td style="text-align:center;">${item.unit}</td>
                <td style="color:#64748b; font-size:0.9rem;">${item.employee_name}</td>
                <td style="padding: 4px;">
                    <input type="text" 
                        class="form-input" 
                        id="${inputId}"
                        placeholder="หมายเหตุ..." 
                        style="width: 100%; font-size: 0.9rem; padding: 6px; border: 1px solid #ddd; border-radius: 4px;">
                </td>
            </tr>
        `;
    });

    return `
        <div class="re-preview-card ${className}">
            <h3 style="display:flex; align-items:center; gap:8px;">
                ${icon} ${title}
            </h3>
            <div class="doc-info" style="margin-top:10px; padding:10px; background:rgba(255,255,255,0.5); border-radius:6px;">
                <div style="display:grid; grid-template-columns: auto 1fr; gap: 4px 12px; font-size:0.95rem;">
                    <strong>เลขที่เอกสาร:</strong> <span>${newDocNum}</span>
                    <strong>อ้างอิงจาก:</strong> <span>${baseDocNum}</span>
                    <strong>จำนวนรายการ:</strong> <span>${items.length} รายการ</span>
                </div>
            </div>
            <table style="margin-top:10px; width:100%;">
                <thead>
                    <tr style="text-align:left; color: #666; font-size:0.9rem;">
                        <th style="width:5%; text-align:center;">ลำดับ</th>
                        <th style="width:25%;">สินค้า</th>
                        <th style="width:10%; text-align:center;">จำนวน</th>
                        <th style="width:8%; text-align:center;">หน่วย</th>
                        <th style="width:15%;">พนักงาน</th>
                        <th style="width:37%;">หมายเหตุ</th>
                    </tr>
                </thead>
                <tbody>${itemsHtml}</tbody>
            </table>
        </div>
    `;
}

/**
 * Update Inspection Summary (Total counts)
 */
function updateInspectionSummary() {
    const summaryContainer = document.getElementById('inspectionSummary');
    if (!summaryContainer) return;

    let totalPassed = 0;
    let totalCorrection = 0;
    let totalDamaged = 0;

    document.querySelectorAll('.qty-input.passed').forEach(input => {
        totalPassed += parseInt(input.value) || 0;
    });

    document.querySelectorAll('.qty-input.correction').forEach(input => {
        totalCorrection += parseInt(input.value) || 0;
    });

    document.querySelectorAll('.qty-input.damaged').forEach(input => {
        totalDamaged += parseInt(input.value) || 0;
    });

    summaryContainer.innerHTML = `
        <div class="summary-item passed">
            <div class="label">✅ ผ่านทั้งหมด</div>
            <div class="value">${totalPassed}</div>
        </div>
        <div class="summary-item correction">
            <div class="label">🔄 ส่งแก้ไข</div>
            <div class="value">${totalCorrection}</div>
        </div>
        <div class="summary-item damaged">
            <div class="label">❌ เสียหาย</div>
            <div class="value">${totalDamaged}</div>
        </div>
    `;
}

/**
 * Helper function to get product name from row
 */
function getProductName(itemId) {
    const input = document.getElementById(`passed-${itemId}`);
    if (!input) return '';
    const row = input.closest('tr');
    if (!row) return '';
    const cells = row.querySelectorAll('td');
    return cells[1]?.innerText || '';
}

/**
 * Helper function to get unit from row
 */
function getUnit(itemId) {
    const input = document.getElementById(`passed-${itemId}`);
    if (!input) return '';
    const row = input.closest('tr');
    if (!row) return '';
    const cells = row.querySelectorAll('td');
    return cells[3]?.innerText || '';
}

/**
 * Get item status based on quantities
 * @param {number} passed - Passed quantity
 * @param {number} correction - Correction quantity
 * @param {number} damaged - Damaged quantity
 * @returns {string} Status: 'passed', 'correction', 'damaged', 'mixed'
 */
function getItemStatus(passed, correction, damaged) {
    if (correction > 0 && damaged > 0) return 'mixed';
    if (correction > 0) return 'correction';
    if (damaged > 0) return 'damaged';
    return 'passed';
}

// Export functions for use in other scripts
if (typeof window !== 'undefined') {
    window.inspectionSystem = {
        validateQuantities,
        updateREBillsPreview,
        updateInspectionSummary,
        getCurrentRELevel,
        getItemStatus
    };
}
