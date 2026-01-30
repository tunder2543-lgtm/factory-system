// ========================================
// Create Document Functions
// ========================================

let items = [];
let employees = [];
let employeesList = []; // For item rows
let isManualReceiver = false;

// Auto-generate document number from Supabase
async function generateDocNumber() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const prefix = `DL-${year}${month}`;

    if (!supabaseClient) {
        return `${prefix}01`;
    }

    try {
        // Get all documents with same year-month prefix
        const { data, error } = await supabaseClient
            .from('delivery_documents')
            .select('doc_number')
            .like('doc_number', `${prefix}%`)
            .order('doc_number', { ascending: false })
            .limit(1);

        if (error) throw error;

        if (data && data.length > 0) {
            // Extract number from last document
            const lastDoc = data[0].doc_number;
            const lastNumber = parseInt(lastDoc.replace(prefix, ''));
            const nextNumber = String(lastNumber + 1).padStart(2, '0');
            return `${prefix}${nextNumber}`;
        } else {
            // First document of the month
            return `${prefix}01`;
        }
    } catch (error) {
        console.error('Error generating doc number:', error);
        return `${prefix}01`;
    }
}

// Load employees for receiver dropdown
async function loadEmployees() {
    if (!supabaseClient) return;

    try {
        const { data, error } = await supabaseClient
            .from(SUPABASE_CONFIG.tableName)
            .select('id, Em_name, role') // Added role
            .order('Em_name');

        if (error) throw error;

        employees = data || [];
        renderReceiverDropdown();
    } catch (error) {
        console.error('Error loading employees:', error);
    }
}

// Load employees from employees table for item rows
async function loadEmployeesForItems() {
    if (!supabaseClient) return;

    try {
        const { data, error } = await supabaseClient
            .from('employees')
            .select('id, employee_name, employee_code, department, position')
            .eq('status', 'active')
            .order('employee_name');

        if (error) throw error;

        employeesList = data || [];
        console.log('Loaded employees for items:', employeesList.length);
    } catch (error) {
        console.error('Error loading employees for items:', error);
        employeesList = [];
    }
}

// Render receiver dropdown
function renderReceiverDropdown() {
    const optionsList = document.getElementById('optionsList');
    if (!optionsList) return;

    // Store original employees for filtering
    window.allEmployees = employees;

    renderOptions(employees);

    // Add search listener
    document.getElementById('receiverSearch').addEventListener('input', function (e) {
        const query = e.target.value.toLowerCase();
        const filtered = window.allEmployees.filter(emp =>
            emp.Em_name.toLowerCase().includes(query) ||
            (emp.role && emp.role.toLowerCase().includes(query))
        );
        renderOptions(filtered);
    });

    // Check click outside
    document.addEventListener('click', function (e) {
        const container = document.getElementById('customReceiverSelect');
        if (container && !container.contains(e.target)) {
            document.getElementById('selectOptions').classList.remove('show');
            document.getElementById('selectTrigger').classList.remove('active');
        }
    });
}

// Render options list
function renderOptions(list) {
    const optionsList = document.getElementById('optionsList');

    if (list.length === 0) {
        optionsList.innerHTML = '<div class="no-results">ไม่พบรายชื่อ</div>';
        return;
    }

    // Helper for Avatar Color based on name
    const getAvatarColor = (name) => {
        const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];
        let hash = 0;
        for (let i = 0; i < name.length; i++) {
            hash = name.charCodeAt(i) + ((hash << 5) - hash);
        }
        return colors[Math.abs(hash) % colors.length];
    };

    optionsList.innerHTML = list.map(emp => {
        const firstLetter = emp.Em_name.charAt(0).toUpperCase();
        const bgColor = getAvatarColor(emp.Em_name);

        return `
            <div class="option-item" onclick="selectReceiver('${emp.Em_name}')">
                <div class="avatar-mini" style="background: ${bgColor}">${firstLetter}</div>
                <div class="option-info">
                    <span class="option-name">${emp.Em_name}</span>
                    <span class="option-role">${emp.role || 'พนักงาน'}</span>
                </div>
            </div>
        `;
    }).join('');
}

// Toggle dropdown
function toggleDropdown() {
    const options = document.getElementById('selectOptions');
    const trigger = document.getElementById('selectTrigger');
    options.classList.toggle('show');
    trigger.classList.toggle('active');

    if (options.classList.contains('show')) {
        document.getElementById('receiverSearch').focus();
    }
}

// Select receiver
function selectReceiver(name) {
    document.getElementById('selectedReceiver').textContent = name;
    document.getElementById('selectedReceiver').style.color = 'var(--text-primary)';
    document.getElementById('receiverSelect').value = name;

    toggleDropdown();

    // Highlight selected
    document.querySelectorAll('.option-item').forEach(item => {
        if (item.textContent.trim() === name) {
            item.classList.add('selected');
        } else {
            item.classList.remove('selected');
        }
    });
}

// Toggle manual receiver input
function toggleManualReceiver() {
    isManualReceiver = !isManualReceiver;

    const selectDiv = document.getElementById('receiverSelectDiv');
    const inputDiv = document.getElementById('receiverInputDiv');
    const toggleBtn = document.getElementById('toggleReceiverBtn');

    if (isManualReceiver) {
        selectDiv.style.display = 'none';
        inputDiv.style.display = 'block';
        toggleBtn.innerHTML = '📋';
        toggleBtn.title = 'เลือกจากรายชื่อ';

        // Clear selection
        document.getElementById('selectedReceiver').textContent = 'เลือกผู้รับ...';
        document.getElementById('selectedReceiver').style.color = 'var(--text-secondary)';
        document.getElementById('receiverSelect').value = '';

    } else {
        // Clear manual input
        document.getElementById('receiverInput').value = '';
        selectDiv.style.display = 'block';
        inputDiv.style.display = 'none';
        toggleBtn.innerHTML = '✏️';
        toggleBtn.title = 'พิมพ์เอง';
    }
}

// Generate employee dropdown options HTML
function getEmployeeOptions() {
    if (!employeesList || employeesList.length === 0) {
        return '<option value="">ไม่มีข้อมูลพนักงาน</option>';
    }

    let options = '<option value="">-- เลือกพนักงาน --</option>';
    employeesList.forEach(emp => {
        options += `<option value="${emp.employee_name}">${emp.employee_name} (${emp.employee_code})</option>`;
    });
    return options;
}

// Add new row to table
function addNewRow() {
    const tbody = document.getElementById('itemsTableBody');
    const rowId = 'row-' + Date.now();

    const tr = document.createElement('tr');
    tr.id = rowId;
    tr.className = 'item-row';
    tr.innerHTML = `
        <td style="text-align: center; padding: 8px;">
            <button type="button" class="btn-select-product" onclick="alert('ฟีเจอร์เลือกสินค้ากำลังพัฒนา')" 
                    style="background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%); color: white; border: none; padding: 6px 12px; border-radius: 6px; cursor: pointer; font-weight: 600; box-shadow: 0 2px 4px rgba(79, 172, 254, 0.2); transition: all 0.2s; font-size: 0.85rem;">
                เลือก
            </button>
        </td>
        <td style="padding: 8px;">
            <input type="text" class="form-input product-name" placeholder="ชื่อสินค้า" style="margin: 0; width: 100%;">
        </td>
        <td style="padding: 8px;">
            <input type="number" class="form-input product-qty" placeholder="0" min="1" oninput="updateRowTotal(this)" style="margin: 0; text-align: center; width: 100%;">
        </td>
        <td style="padding: 8px;">
            <input type="text" class="form-input product-unit" placeholder="หน่วย" oninput="updateRowTotal(this)" style="margin: 0; width: 100%;">
        </td>
        <td style="padding: 8px;">
            <select class="form-select employee-select" style="margin: 0; width: 100%; font-size: 0.85rem;">
                ${getEmployeeOptions()}
            </select>
        </td>
        <td style="padding: 8px; text-align: center;">
            <span class="row-total" style="font-weight: 600; color: var(--primary-blue);">-</span>
        </td>
        <td style="text-align: center; padding: 8px;">
            <button type="button" class="btn-remove" onclick="removeRow(this)">
                ×
            </button>
        </td>
    `;

    tbody.appendChild(tr);

    // Animate
    tr.style.opacity = '0';
    tr.style.transform = 'translateY(10px)';
    tr.style.transition = 'all 0.3s ease';
    setTimeout(() => {
        tr.style.opacity = '1';
        tr.style.transform = 'translateY(0)';
    }, 10);
}

// Update row total
function updateRowTotal(input) {
    const row = input.closest('tr');
    const qty = row.querySelector('.product-qty').value;
    const unit = row.querySelector('.product-unit').value;
    const totalSpan = row.querySelector('.row-total');

    if (qty && parseInt(qty) > 0) {
        totalSpan.textContent = `${qty} ${unit}`;
    } else {
        totalSpan.textContent = '-';
    }
}

// Remove row
function removeRow(btn) {
    const row = btn.closest('tr');

    // Don't remove if it's the only row, just clear it
    const tbody = document.getElementById('itemsTableBody');
    if (tbody.children.length <= 1) {
        row.querySelector('.product-name').value = '';
        row.querySelector('.product-qty').value = '';
        row.querySelector('.product-unit').value = '';
        row.querySelector('.employee-select').selectedIndex = 0;
        row.querySelector('.row-total').textContent = '-';
        return;
    }

    row.style.opacity = '0';
    row.style.transform = 'translateX(20px)';
    setTimeout(() => row.remove(), 200);
}

// Get receiver name
function getReceiverName() {
    if (isManualReceiver) {
        return document.getElementById('receiverInput').value.trim();
    } else {
        return document.getElementById('receiverSelect').value;
    }
}

// Submit form
async function submitDocument(e) {
    e.preventDefault();

    // Collect items from table
    const rows = document.querySelectorAll('.item-row');
    const itemsToSave = [];

    rows.forEach((row, index) => {
        const name = row.querySelector('.product-name').value.trim();
        const qty = parseInt(row.querySelector('.product-qty').value);
        const unit = row.querySelector('.product-unit').value.trim();
        const employee = row.querySelector('.employee-select').value;

        if (name && qty > 0) {
            itemsToSave.push({
                product_name: name,
                quantity: qty,
                unit: unit || 'ชิ้น',
                employee_name: employee || null
            });
        }
    });

    if (itemsToSave.length === 0) {
        alert('กรุณาเพิ่มรายการสินค้าอย่างน้อย 1 รายการ');
        return;
    }

    const docNumber = document.getElementById('docNumber').value.trim();
    const deliveryDate = document.getElementById('deliveryDate').value;
    const senderName = document.getElementById('senderName').value.trim();
    const receiverName = getReceiverName();
    const additionalNote = document.getElementById('additionalNote').value.trim();

    if (!docNumber || !deliveryDate || !senderName || !receiverName) {
        alert('กรุณากรอกข้อมูลให้ครบถ้วน');
        return;
    }

    if (!supabaseClient) {
        alert('ไม่สามารถเชื่อมต่อฐานข้อมูลได้');
        return;
    }

    try {
        // Get current user
        const session = getSession();
        if (!session || !session.user) {
            alert('กรุณาเข้าสู่ระบบใหม่');
            window.location.href = 'login.html';
            return;
        }

        // Create document
        const { data: doc, error: docError } = await supabaseClient
            .from('delivery_documents')
            .insert([{
                doc_number: docNumber,
                delivery_date: deliveryDate,
                sender_name: senderName,
                receiver_name: receiverName,
                additional_note: additionalNote || null,
                status: 0, // Pending
                created_by: session.user.id,
                bill_type: 'DL',
                re_level: 0
            }])
            .select()
            .single();

        if (docError) throw docError;

        // Create items
        const itemsToInsert = itemsToSave.map((item, index) => ({
            document_id: doc.id,
            product_name: item.product_name,
            quantity: item.quantity,
            unit: item.unit,
            employee_name: item.employee_name,
            item_order: index + 1,
            passed_quantity: 0,
            correction_quantity: 0,
            damaged_quantity: 0,
            item_status: 'pending'
        }));

        const { error: itemsError } = await supabaseClient
            .from('delivery_items')
            .insert(itemsToInsert);

        if (itemsError) throw itemsError;

        alert('สร้างเอกสารสำเร็จ!');
        window.location.href = 'delivery.html';

    } catch (error) {
        console.error('Error creating document:', error);
        alert('เกิดข้อผิดพลาด: ' + error.message);
    }
}

// Initialize
document.addEventListener('DOMContentLoaded', async function () {
    // Set today's date
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('deliveryDate').value = today;

    // Get current user and set as sender
    const session = getSession();
    if (session && session.user) {
        document.getElementById('senderName').value = session.user.Em_name || 'ผู้ใช้งาน';
    }

    // Generate doc number
    const docNum = await generateDocNumber();
    document.getElementById('docNumber').value = docNum;

    // Load employees for receiver dropdown
    await loadEmployees();

    // Load employees for item rows
    await loadEmployeesForItems();

    // Add first row
    addNewRow();

    // Form submit
    document.getElementById('createDocForm').addEventListener('submit', submitDocument);
});
