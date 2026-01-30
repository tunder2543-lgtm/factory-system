// Products Management JavaScript
document.addEventListener('DOMContentLoaded', function () {
    // 1. Initialize UI Components
    initTabs();
    initViewSwitcher();
    initSearch();

    // 2. Fetch Real Data from Supabase
    fetchProducts();
});

// Global state for filtering
window.allProducts = [];

// Fetch Products from Supabase
async function fetchProducts() {
    try {
        // Show loading state
        const tbody = document.getElementById('productsTableBody');
        tbody.innerHTML = '<tr><td colspan="10" class="text-center" style="padding: 20px;">กำลังโหลดข้อมูล...</td></tr>';

        // Check if supabaseClient is available
        if (!supabaseClient) {
            throw new Error('Supabase client not initialized');
        }

        const { data, error } = await supabaseClient
            .from('products')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) throw error;

        // Map DB fields to UI structure
        // Note: DB schema has product_code, product_name, category, is_active
        // Added columns: buy_price, sell_price, stock_qty
        window.allProducts = data.map(p => ({
            id: p.id,
            sku: p.product_code || '-',
            name: p.product_name || '-',
            category: p.category || '-',
            buy: p.buy_price || 0,
            sell: p.sell_price || 0,
            stock: p.stock_qty || 0,
            ready: p.stock_qty || 0, // Assuming ready = stock initialy
            mp: [0, 0, 0], // Default inactive marketplace status
            is_active: p.is_active
        }));

        renderProducts(window.allProducts);

    } catch (err) {
        console.error('Error fetching products:', err);
        const tbody = document.getElementById('productsTableBody');
        tbody.innerHTML = `<tr><td colspan="10" class="text-center" style="color: red; padding: 20px;">เกิดข้อผิดพลาด: ${err.message}</td></tr>`;
    }
}

// Tab Switching & Filtering
function initTabs() {
    const tabs = document.querySelectorAll('.tab-btn');
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');

            const category = tab.innerText;

            if (!window.allProducts) return;

            if (category === 'ทั้งหมด') {
                renderProducts(window.allProducts);
            } else if (category === 'เปิดใช้งาน') {
                const filtered = window.allProducts.filter(p => p.is_active);
                renderProducts(filtered);
            } else if (category === 'ปิดใช้งาน') {
                const filtered = window.allProducts.filter(p => !p.is_active);
                renderProducts(filtered);
            }
        });
    });
}

// View Switcher (List vs Grid) placeholder
function initViewSwitcher() {
    const viewBtns = document.querySelectorAll('.view-btn');
    viewBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            viewBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            // Logic for switching view (future implementation)
        });
    });
}

// Search Logic
function initSearch() {
    const searchInput = document.querySelector('.search-input');
    if (!searchInput) return;

    searchInput.addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase();
        if (!window.allProducts) return;

        const filtered = window.allProducts.filter(p =>
            (p.name && p.name.toLowerCase().includes(query)) ||
            (p.sku && p.sku.toLowerCase().includes(query))
        );
        renderProducts(filtered);
    });
}

// Dynamic Table Rendering
function renderProducts(data) {
    const tbody = document.getElementById('productsTableBody');
    const emptyState = document.getElementById('emptyState');
    const totalCountEl = document.querySelector('.header-subtitle span:first-child');

    // Clear loading or existing
    if (tbody) tbody.innerHTML = '';

    if (!data || data.length === 0) {
        if (emptyState) emptyState.style.display = 'block';
        if (totalCountEl) totalCountEl.innerText = 'จำนวน 0 รายการ';
        return;
    }

    if (emptyState) emptyState.style.display = 'none';
    if (totalCountEl) totalCountEl.innerText = `จำนวน ${data.length} รายการ`;

    if (tbody) {
        tbody.innerHTML = data.map((p, index) => `
            <tr>
                <td class="text-center">${index + 1}</td>
                <td class="text-center"><input type="checkbox"></td>
                <td>${p.sku}</td>
                <td>
                    <div class="product-info-cell">
                        <div class="product-thumb">🖼️</div>
                        <div class="product-details">
                            <span class="product-name">${p.name}</span>
                            <span class="product-category">หมวดหมู่: ${p.category}</span>
                        </div>
                    </div>
                </td>
                <td class="text-right">${p.buy.toLocaleString()}</td>
                <td class="text-right">${p.sell.toLocaleString()}</td>
                <td class="text-center">
                    <span class="stock-value ${p.stock < 1 ? 'low' : ''}">${p.stock}</span>
                </td>
                <td class="text-center">
                    <span class="stock-value ${p.ready < 1 ? 'low' : ''}">${p.ready}</span>
                </td>
                <td class="text-center">
                    <div class="mp-status">
                        ${Array.isArray(p.mp) ? p.mp.map(active => `<div class="mp-dot ${active ? 'active' : ''}"></div>`).join('') : ''}
                    </div>
                </td>
                <td class="text-center">
                    <div class="more-actions-container">
                        <button class="more-actions-btn" onclick="toggleRowMenu('${p.id}')">⋮</button>
                    </div>
                </td>
            </tr>
        `).join('');
    }
}

// Helper for UI Menu
function toggleRowMenu(id) {
    console.log('Action for product:', id);
    // Future: Show dropdown menu
}
