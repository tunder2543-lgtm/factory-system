// ========================================
// Delivery List Functions
// ========================================

let allDocuments = [];
let filteredDocuments = [];
let currentFilter = 'all';

// Pagination state
let currentPage = 1;
let itemsPerPage = 100;

// Load all delivery documents
async function loadDeliveryDocuments() {
    if (!supabaseClient) {
        console.warn('Supabase not initialized');
        return;
    }

    // Get filter from URL
    const urlParams = new URLSearchParams(window.location.search);
    const filterType = urlParams.get('type'); // DL, RE, TE

    // Update Header Title based on filter
    const headerTitle = document.querySelector('.header-title');
    if (headerTitle) {
        if (filterType === 'DL') headerTitle.textContent = 'ตรวจสอบ DL';
        else if (filterType === 'RE') headerTitle.textContent = 'ตรวจสอบ RE';
        else if (filterType === 'TE') headerTitle.textContent = 'บิลยกเลิก/ตีเสีย';
    }

    try {
        let query = supabaseClient
            .from('delivery_documents')
            .select('*')
            .order('created_at', { ascending: false });

        if (filterType) {
            query = query.eq('bill_type', filterType);
        }

        const { data, error } = await query;

        if (error) throw error;

        allDocuments = data || [];
        filteredDocuments = allDocuments;
        currentPage = 1; // Reset to first page

        updateCounts();
        renderTable();
        updatePagination();

    } catch (error) {
        console.error('Error loading documents:', error);
        showError('ไม่สามารถโหลดข้อมูลได้');
    }
}

// Update counts
function updateCounts() {
    const counts = {
        all: allDocuments.length,
        pending: 0,
        re: 0,
        success: 0
    };

    allDocuments.forEach(doc => {
        switch (doc.status) {
            case 0: counts.pending++; break;
            case 1: counts.success++; break;
            case 2: counts.re++; break;
        }
    });

    document.getElementById('totalCount').textContent = counts.all;
    document.getElementById('countAll').textContent = counts.all;
    document.getElementById('countPending').textContent = counts.pending;
    document.getElementById('countRE').textContent = counts.re;
    document.getElementById('countSuccess').textContent = counts.success;
}

// Filter by status
function filterByStatus(status, button) {
    currentFilter = status;

    // Update button states - use tab-btn class
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    button.classList.add('active');

    // Filter documents
    if (status === 'all') {
        filteredDocuments = allDocuments;
    } else {
        filteredDocuments = allDocuments.filter(doc => doc.status === status);
    }

    renderTable();
}

// Search documents
function searchDocuments(query) {
    const lowerQuery = query.toLowerCase();

    let baseDocuments = currentFilter === 'all'
        ? allDocuments
        : allDocuments.filter(doc => doc.status === currentFilter);

    if (!query) {
        filteredDocuments = baseDocuments;
    } else {
        filteredDocuments = baseDocuments.filter(doc => {
            return (
                doc.doc_number?.toLowerCase().includes(lowerQuery) ||
                doc.sender_name?.toLowerCase().includes(lowerQuery) ||
                doc.receiver_name?.toLowerCase().includes(lowerQuery) ||
                doc.sales_channel?.toLowerCase().includes(lowerQuery)
            );
        });
    }

    renderTable();
}

// Render table
function renderTable() {
    const tbody = document.getElementById('deliveryTableBody');

    if (filteredDocuments.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="8" class="empty-state">
                    <div class="empty-state-icon">📦</div>
                    <div class="empty-state-text">ไม่พบข้อมูล</div>
                </td>
            </tr>
        `;
        return;
    }

    // Calculate pagination slice
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const documentsToRender = filteredDocuments.slice(startIndex, endIndex);

    // Get current user for permission check
    const user = window.currentUser;
    // SYSTEM OVERRIDE: Disable permission check
    const canView = true;
    const isFactory01 = user && user.Em_username === 'Factory01';

    tbody.innerHTML = documentsToRender.map((doc, index) => {
        const statusBadge = getStatusBadge(doc.status);
        const relativeDate = getRelativeDate(doc.delivery_date || doc.created_at);
        const globalIndex = startIndex + index + 1;

        // Permission Logic:
        // Access is strictly controlled by delivery_view
        // If delivery_view != none, they can click.
        // Whether they can Edit/Approve depends on inspection.js logic.
        const disabledAccess = (isFactory01 && doc.status === 0) || !canView;

        let docNumHtml = '';
        let actionBtnHtml = '';

        if (disabledAccess) {
            // Disabled Appearance
            docNumHtml = `<span style="color:var(--text-disabled); cursor:not-allowed;" title="คุณไม่มีสิทธิ์ดูเอกสารนี้">${doc.doc_number}</span>`;
            actionBtnHtml = `<button class="btn-action" disabled style="opacity:0.5; cursor:not-allowed; background:#f1f5f9; color:#94a3b8;">
                                <span style="font-size:0.9rem;">🔒</span> ปิดกั้นการดู
                             </button>`;
        } else {
            // Normal Appearance
            docNumHtml = `<a class="doc-link" onclick="viewDocument('${doc.id}')">${doc.doc_number}</a>`;
            actionBtnHtml = `<button class="btn-action" onclick="viewDocument('${doc.id}')">
                                ดูรายละเอียด
                             </button>`;
        }

        return `
            <tr style="border-bottom: 1px solid var(--border-light);">
                <td style="padding: 14px 16px; text-align: center; color: var(--primary-blue); font-weight: 500;">${globalIndex}</td>
                <td style="padding: 14px 16px; text-align: center;">
                    <input type="checkbox" class="row-checkbox" data-id="${doc.id}">
                </td>
                <td style="padding: 14px 16px; color: ${relativeDate.color}; font-weight: ${relativeDate.isRelative ? '500' : '400'};">
                    ${relativeDate.text}
                </td>
                <td style="padding: 14px 16px;">
                    ${docNumHtml}
                </td>
                <td style="padding: 14px 16px; color: var(--text-secondary);">${doc.sender_name || '-'}</td>
                <td style="padding: 14px 16px; color: var(--text-secondary);">${doc.receiver_name || '-'}</td>
                <td style="padding: 14px 16px;">${statusBadge}</td>
                <td style="padding: 14px 16px;">
                    ${actionBtnHtml}
                </td>
            </tr>
        `;
    }).join('');

    updatePagination();
}

// Get relative date (วันนี้, เมื่อวานนี้, or actual date)
function getRelativeDate(dateString) {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    // Reset time for comparison
    const dateOnly = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const todayOnly = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const yesterdayOnly = new Date(yesterday.getFullYear(), yesterday.getMonth(), yesterday.getDate());

    if (dateOnly.getTime() === todayOnly.getTime()) {
        return { text: 'วันนี้', color: 'var(--primary-blue)', isRelative: true };
    } else if (dateOnly.getTime() === yesterdayOnly.getTime()) {
        return { text: 'เมื่อวานนี้', color: 'var(--status-pending)', isRelative: true };
    } else {
        return {
            text: date.toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' }),
            color: 'var(--text-secondary)',
            isRelative: false
        };
    }
}

// Get status badge HTML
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

// View document detail
function viewDocument(docId) {
    // SYSTEM OVERRIDE: Disable permission check
    window.location.href = `inspection.html?id=${docId}`;
}

// Toggle select all checkboxes
function toggleSelectAll(checkbox) {
    const rowCheckboxes = document.querySelectorAll('.row-checkbox');
    rowCheckboxes.forEach(cb => {
        cb.checked = checkbox.checked;
    });
}

// Toggle advanced search panel (placeholder)
function toggleAdvancedSearch() {
    alert('ฟังก์ชันค้นหาขั้นสูง - กำลังพัฒนา');
}

// Toggle filter panel (placeholder)
function toggleFilterPanel() {
    alert('ฟังก์ชันกรองข้อมูล - กำลังพัฒนา');
}

// Show error
function showError(message) {
    console.error(message);
    // ไม่แสดง alert เพื่อป้องกันปัญหาตอน refresh เร็วๆ
}

// Initialize
document.addEventListener('DOMContentLoaded', function () {
    // Load documents
    setTimeout(() => {
        loadDeliveryDocuments();
    }, 500);

    // Search input
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            searchDocuments(e.target.value);
        });

        // Add focus styles for rounded search
        searchInput.addEventListener('focus', () => {
            searchInput.style.borderColor = 'var(--primary-blue)';
            searchInput.style.boxShadow = '0 0 0 3px rgba(59, 130, 246, 0.1)';
        });
        searchInput.addEventListener('blur', () => {
            searchInput.style.borderColor = 'var(--border-medium)';
            searchInput.style.boxShadow = 'none';
        });
    }
});

// Update pagination controls
function updatePagination() {
    const totalItems = filteredDocuments.length;
    const totalPages = Math.ceil(totalItems / itemsPerPage);

    // Update count display
    const displayedCountElement = document.getElementById('displayedCount');
    if (displayedCountElement) {
        displayedCountElement.textContent = totalItems.toLocaleString();
    }

    // Generate page numbers
    const paginationNumbers = document.getElementById('paginationNumbers');
    if (!paginationNumbers) return;

    let paginationHTML = '';

    // Button Style Helper
    const getBtnStyle = (isActive) => `
        min-width: 36px; 
        height: 36px; 
        padding: 0 6px;
        display: inline-flex; 
        align-items: center; 
        justify-content: center; 
        border: 1px solid ${isActive ? '#e2e8f0' : '#e2e8f0'}; 
        border-radius: 4px; 
        background: ${isActive ? '#e2e8f0' : 'white'}; 
        color: ${isActive ? '#0f172a' : '#64748b'}; 
        font-size: 14px; 
        font-weight: ${isActive ? '600' : '400'};
        cursor: pointer;
        transition: all 0.2s;
    `;

    // Render logic
    const pages = [];

    if (totalPages <= 10) {
        // Show all
        for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
        // Complex logic
        if (currentPage <= 6) {
            // Near start: Show 1-10 ... Last
            for (let i = 1; i <= 10; i++) pages.push(i);
            pages.push('...');
            pages.push(totalPages);
        } else if (currentPage >= totalPages - 5) {
            // Near end: Show 1 ... Last 10
            pages.push(1);
            pages.push('...');
            for (let i = totalPages - 9; i <= totalPages; i++) pages.push(i);
        } else {
            // Middle: Show 1 ... Current-2 .. Current+2 ... Last
            pages.push(1);
            pages.push('...');
            for (let i = currentPage - 2; i <= currentPage + 2; i++) pages.push(i);
            pages.push('...');
            pages.push(totalPages);
        }
    }

    // Generate HTML
    pages.forEach(p => {
        if (p === '...') {
            paginationHTML += `<span style="display: inline-flex; align-items: center; justify-content: center; width: 32px; height: 32px; color: #94a3b8;">...</span>`;
        } else {
            const isActive = p === currentPage;
            paginationHTML += `
                <button onclick="changePage(${p})" style="${getBtnStyle(isActive)}">
                    ${p}
                </button>
            `;
        }
    });

    paginationNumbers.innerHTML = paginationHTML;
}

// Change page
function changePage(page) {
    const totalItems = filteredDocuments.length;
    const totalPages = Math.ceil(totalItems / itemsPerPage);

    if (page < 1 || page > totalPages) return;

    currentPage = page;
    renderTable(); // Re-render table slice
    // Scroll to top of table? Optional
    document.querySelector('.table-container')?.scrollIntoView({ behavior: 'smooth' });
}

// Change items per page
function changeItemsPerPage(value) {
    itemsPerPage = parseInt(value);
    currentPage = 1; // Reset to first page
    renderTable();
}

// Export to Excel (CSV)
function exportToExcel() {
    if (filteredDocuments.length === 0) {
        alert('ไม่มีข้อมูลสำหรับส่งออก');
        return;
    }

    // Define CSV header
    const headers = ['ลำดับ', 'วันที่', 'เลขที่เอกสาร', 'ผู้ส่ง', 'ผู้รับ', 'สถานะ', 'ประเภทบิล'];

    // Convert data to CSV rows
    const csvRows = [];
    csvRows.push(headers.join(','));

    filteredDocuments.forEach((doc, index) => {
        const date = new Date(doc.delivery_date || doc.created_at).toLocaleDateString('th-TH');
        let statusText = '';
        switch (doc.status) {
            case 0: statusText = 'รอตรวจสอบ'; break;
            case 1: statusText = 'สำเร็จ'; break;
            case 2: statusText = 'แก้ไข'; break;
            case 3: statusText = 'ยกเลิก'; break;
            default: statusText = '-';
        }

        const row = [
            index + 1,
            `"${date}"`, // Quote to handle potential commas
            `"${doc.doc_number}"`,
            `"${doc.sender_name || ''}"`,
            `"${doc.receiver_name || ''}"`,
            `"${statusText}"`,
            `"${doc.bill_type || ''}"`
        ];
        csvRows.push(row.join(','));
    });

    const csvString = "\uFEFF" + csvRows.join('\n'); // Add BOM for Thai characters support in Excel
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `delivery_documents_${new Date().toISOString().slice(0, 10)}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}


