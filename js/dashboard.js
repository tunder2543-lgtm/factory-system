// ========================================
// Dashboard Functions
// ========================================

// Initialize dashboard
document.addEventListener('DOMContentLoaded', function() {
    updateDateTime();
    
    // Test database connection first
    testDatabaseConnection();
    
    // Load dashboard data after testing
    setTimeout(() => {
        loadDashboardData();
    }, 1000);
    
    // Update time every minute
    setInterval(updateDateTime, 60000);
    
    // Auto refresh dashboard every 5 minutes
    setInterval(loadDashboardData, 300000);
});

// Test database connection
async function testDatabaseConnection() {
    try {
        console.log('Testing database connection...');
        const { data, error, count } = await supabaseClient
            .from('delivery_documents')
            .select('id', { count: 'exact', head: true });
        
        if (error) {
            console.error('Database connection error:', error);
            showError('ไม่สามารถเชื่อมต่อฐานข้อมูล: ' + error.message);
        } else {
            console.log('Database connection successful!');
            console.log('Total records in delivery_documents:', count);
            
            if (count === 0) {
                console.warn('No data found in delivery_documents table');
                showError('ไม่มีข้อมูลในตาราง delivery_documents กรุณาเพิ่มข้อมูลเพื่อแสดง Dashboard');
            }
        }
    } catch (error) {
        console.error('Database test failed:', error);
        showError('เกิดการเชื่อมต่อฐานข้อมูล: ' + error.message);
    }
}

// Update current date and time
function updateDateTime() {
    const now = new Date();
    const dateOptions = { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' };
    const timeOptions = { hour: '2-digit', minute: '2-digit' };
    
    document.getElementById('currentDate').textContent = now.toLocaleDateString('th-TH', dateOptions);
    document.getElementById('lastUpdate').textContent = now.toLocaleTimeString('th-TH', timeOptions);
}

// Load dashboard data
async function loadDashboardData() {
    try {
        showLoading();
        console.log('Starting to load dashboard data...');
        
        // Load all data in parallel
        const [
            dailyStats,
            monthlyStats,
            yearlyStats,
            productStats,
            correctionRate,
            defectRate,
            timeStats,
            billCounts
        ] = await Promise.all([
            getDailyStats(),
            getMonthlyStats(),
            getYearlyStats(),
            getProductStatistics(),
            getCorrectionRate(),
            getDefectRate(),
            getTimeStatistics(),
            getBillCounts()
        ]);
        
        console.log('All data loaded:', { dailyStats, monthlyStats, yearlyStats, productStats, correctionRate, defectRate, timeStats, billCounts });
        
        // Update UI
        updateDailyStats(dailyStats);
        updateMonthlyStats(monthlyStats);
        updateYearlyStats(yearlyStats);
        updateProductStats(productStats);
        updateRateStats(correctionRate, defectRate, billCounts);
        updateTimeStats(timeStats);
        
        hideLoading();
        
    } catch (error) {
        console.error('Error loading dashboard data:', error);
        showError('ไม่สามารถโหลดข้อมูล Dashboard ได้: ' + error.message);
        hideLoading();
    }
}

// Get daily statistics
async function getDailyStats() {
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    try {
        // Get today's orders
        const { data: todayOrders, error: todayError } = await supabaseClient
            .from('delivery_documents')
            .select('*')
            .gte('created_at', today.toISOString().split('T')[0])
            .lte('created_at', today.toISOString().split('T')[0] + 'T23:59:59');
        
        // Get yesterday's orders for comparison
        const { data: yesterdayOrders, error: yesterdayError } = await supabaseClient
            .from('delivery_documents')
            .select('*')
            .gte('created_at', yesterday.toISOString().split('T')[0])
            .lte('created_at', yesterday.toISOString().split('T')[0] + 'T23:59:59');
        
        const todayCount = todayOrders?.length || 0;
        const yesterdayCount = yesterdayOrders?.length || 0;
        const change = yesterdayCount > 0 ? ((todayCount - yesterdayCount) / yesterdayCount * 100).toFixed(1) : 0;
        
        return {
            count: todayCount,
            change: parseFloat(change),
            isPositive: change >= 0
        };
    } catch (error) {
        console.error('Error getting daily stats:', error);
        return { count: 0, change: 0, isPositive: true };
    }
}

// Get monthly statistics
async function getMonthlyStats() {
    const now = new Date();
    const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    
    try {
        const { data: thisMonthOrders, error: thisMonthError } = await supabaseClient
            .from('delivery_documents')
            .select('*')
            .gte('created_at', thisMonth.toISOString().split('T')[0]);
        
        const { data: lastMonthOrders, error: lastMonthError } = await supabaseClient
            .from('delivery_documents')
            .select('*')
            .gte('created_at', lastMonth.toISOString().split('T')[0])
            .lt('created_at', thisMonth.toISOString().split('T')[0]);
        
        const thisMonthCount = thisMonthOrders?.length || 0;
        const lastMonthCount = lastMonthOrders?.length || 0;
        const change = lastMonthCount > 0 ? ((thisMonthCount - lastMonthCount) / lastMonthCount * 100).toFixed(1) : 0;
        
        return {
            count: thisMonthCount,
            change: parseFloat(change),
            isPositive: change >= 0
        };
    } catch (error) {
        console.error('Error getting monthly stats:', error);
        return { count: 0, change: 0, isPositive: true };
    }
}

// Get yearly statistics
async function getYearlyStats() {
    const thisYear = new Date().getFullYear();
    const lastYear = thisYear - 1;
    
    try {
        const { data: thisYearOrders, error: thisYearError } = await supabaseClient
            .from('delivery_documents')
            .select('*')
            .gte('created_at', `${thisYear}-01-01`)
            .lte('created_at', `${thisYear}-12-31`);
        
        const { data: lastYearOrders, error: lastYearError } = await supabaseClient
            .from('delivery_documents')
            .select('*')
            .gte('created_at', `${lastYear}-01-01`)
            .lte('created_at', `${lastYear}-12-31`);
        
        const thisYearCount = thisYearOrders?.length || 0;
        const lastYearCount = lastYearOrders?.length || 0;
        const change = lastYearCount > 0 ? ((thisYearCount - lastYearCount) / lastYearCount * 100).toFixed(1) : 0;
        
        return {
            count: thisYearCount,
            change: parseFloat(change),
            isPositive: change >= 0
        };
    } catch (error) {
        console.error('Error getting yearly stats:', error);
        return { count: 0, change: 0, isPositive: true };
    }
}

// Get product statistics
async function getProductStatistics() {
    try {
        // Get all deliveries with product info
        const { data: deliveries, error } = await supabaseClient
            .from('delivery_documents')
            .select('*');
        
        if (error) {
            console.error('Supabase error in product stats:', error);
            throw error;
        }
        
        console.log('Total deliveries for product stats:', deliveries?.length || 0);
        
        // Count products
        const productCounts = {};
        const defectCounts = {};
        const correctionCounts = {};
        
        deliveries.forEach(delivery => {
            // Count shipments
            if (delivery.product_name) {
                productCounts[delivery.product_name] = (productCounts[delivery.product_name] || 0) + 1;
            }
            
            // Count defects
            if (delivery.status === 3) { // status 3 = cancelled/damaged
                defectCounts[delivery.product_name] = (defectCounts[delivery.product_name] || 0) + 1;
            }
            
            // Count corrections
            if (delivery.status === 2) { // status 2 = RE (correction)
                correctionCounts[delivery.product_name] = (correctionCounts[delivery.product_name] || 0) + 1;
            }
        });
        
        console.log('Product counts:', productCounts);
        console.log('Defect counts:', defectCounts);
        console.log('Correction counts:', correctionCounts);
        
        // Find most/least shipped
        const sortedProducts = Object.entries(productCounts).sort((a, b) => b[1] - a[1]);
        const mostShipped = sortedProducts[0] || ['-', 0];
        const leastShipped = sortedProducts[sortedProducts.length - 1] || ['-', 0];
        
        // Find most defective
        const sortedDefects = Object.entries(defectCounts).sort((a, b) => b[1] - a[1]);
        const mostDefective = sortedDefects[0] || ['-', 0];
        
        // Find most corrected
        const sortedCorrections = Object.entries(correctionCounts).sort((a, b) => b[1] - a[1]);
        const mostCorrected = sortedCorrections[0] || ['-', 0];
        
        return {
            mostShipped: { name: mostShipped[0], count: mostShipped[1] },
            leastShipped: { name: leastShipped[0], count: leastShipped[1] },
            mostDefective: { name: mostDefective[0], count: mostDefective[1] },
            mostCorrected: { name: mostCorrected[0], count: mostCorrected[1] }
        };
    } catch (error) {
        console.error('Error getting product stats:', error);
        return {
            mostShipped: { name: '-', count: 0 },
            leastShipped: { name: '-', count: 0 },
            mostDefective: { name: '-', count: 0 },
            mostCorrected: { name: '-', count: 0 }
        };
    }
}

// Get correction rate
async function getCorrectionRate() {
    try {
        const { data: deliveries, error } = await supabaseClient
            .from('delivery_documents')
            .select('*');
        
        if (error) throw error;
        
        const totalOrders = deliveries?.length || 0;
        const correctedOrders = deliveries?.filter(d => d.status === 2).length || 0; // status 2 = RE
        const rate = totalOrders > 0 ? (correctedOrders / totalOrders * 100).toFixed(1) : 0;
        
        return parseFloat(rate);
    } catch (error) {
        console.error('Error getting correction rate:', error);
        return 0;
    }
}

// Get defect rate
async function getDefectRate() {
    try {
        const { data: deliveries, error } = await supabaseClient
            .from('delivery_documents')
            .select('*');
        
        if (error) throw error;
        
        const totalOrders = deliveries?.length || 0;
        const defectiveOrders = deliveries?.filter(d => d.status === 3).length || 0; // status 3 = cancelled/damaged
        const rate = totalOrders > 0 ? (defectiveOrders / totalOrders * 100).toFixed(1) : 0;
        
        return parseFloat(rate);
    } catch (error) {
        console.error('Error getting defect rate:', error);
        return 0;
    }
}

// Get bill counts (TE and RE)
async function getBillCounts() {
    try {
        const { data: deliveries, error } = await supabaseClient
            .from('delivery_documents')
            .select('*');
        
        if (error) {
            console.error('Supabase error:', error);
            throw error;
        }
        
        console.log('Total deliveries found:', deliveries?.length || 0);
        
        const totalOrders = deliveries?.length || 0;
        const teOrders = deliveries?.filter(d => d.bill_type === 'TE' || d.doc_number?.startsWith('TE')).length || 0;
        const reOrders = deliveries?.filter(d => d.bill_type === 'RE' || d.doc_number?.startsWith('RE')).length || 0;
        
        console.log('Bill counts - TE:', teOrders, 'RE:', reOrders);
        
        return {
            teCount: teOrders,
            reCount: reOrders,
            totalOrders: totalOrders
        };
    } catch (error) {
        console.error('Error getting bill counts:', error);
        return {
            teCount: 0,
            reCount: 0,
            totalOrders: 0
        };
    }
}

// Get time statistics
async function getTimeStatistics() {
    try {
        const { data: deliveries, error } = await supabaseClient
            .from('delivery_documents')
            .select('created_at, updated_at, status');
        
        if (error) throw error;
        
        let deliveryTimes = [];
        let correctionTimes = [];
        
        deliveries.forEach(delivery => {
            // Calculate delivery time (created to completed)
            if (delivery.created_at && delivery.status === 1) { // status 1 = completed
                const created = new Date(delivery.created_at);
                const updated = new Date(delivery.updated_at || delivery.created_at);
                const days = Math.ceil((updated - created) / (1000 * 60 * 60 * 24));
                deliveryTimes.push(days);
            }
            
            // Calculate correction time for RE bills
            if (delivery.status === 2 && delivery.updated_at) { // status 2 = RE
                const created = new Date(delivery.created_at);
                const updated = new Date(delivery.updated_at);
                const days = Math.ceil((updated - created) / (1000 * 60 * 60 * 24));
                correctionTimes.push(days);
            }
        });
        
        const avgDeliveryTime = deliveryTimes.length > 0 
            ? (deliveryTimes.reduce((a, b) => a + b, 0) / deliveryTimes.length).toFixed(1)
            : 0;
        
        const avgCorrectionTime = correctionTimes.length > 0
            ? (correctionTimes.reduce((a, b) => a + b, 0) / correctionTimes.length).toFixed(1)
            : 0;
        
        return {
            avgDeliveryTime: parseFloat(avgDeliveryTime),
            avgCorrectionTime: parseFloat(avgCorrectionTime)
        };
    } catch (error) {
        console.error('Error getting time stats:', error);
        return {
            avgDeliveryTime: 0,
            avgCorrectionTime: 0
        };
    }
}

// Update UI functions
function updateDailyStats(stats) {
    document.getElementById('dailyCount').textContent = stats.count.toLocaleString('th-TH');
    const changeEl = document.getElementById('dailyChange');
    changeEl.className = `stat-change ${stats.isPositive ? 'positive' : 'negative'}`;
    changeEl.innerHTML = `
        <span>${stats.isPositive ? '↑' : '↓'}</span>
        <span>${Math.abs(stats.change)}%</span>
    `;
}

function updateMonthlyStats(stats) {
    document.getElementById('monthlyCount').textContent = stats.count.toLocaleString('th-TH');
    const changeEl = document.getElementById('monthlyChange');
    changeEl.className = `stat-change ${stats.isPositive ? 'positive' : 'negative'}`;
    changeEl.innerHTML = `
        <span>${stats.isPositive ? '↑' : '↓'}</span>
        <span>${Math.abs(stats.change)}%</span>
    `;
}

function updateYearlyStats(stats) {
    document.getElementById('yearlyCount').textContent = stats.count.toLocaleString('th-TH');
    const changeEl = document.getElementById('yearlyChange');
    changeEl.className = `stat-change ${stats.isPositive ? 'positive' : 'negative'}`;
    changeEl.innerHTML = `
        <span>${stats.isPositive ? '↑' : '↓'}</span>
        <span>${Math.abs(stats.change)}%</span>
    `;
}

function updateProductStats(stats) {
    document.getElementById('mostShipped').textContent = stats.mostShipped.name;
    document.getElementById('mostShippedDetail').textContent = `${stats.mostShipped.count.toLocaleString('th-TH')} ครั้ง`;
    
    document.getElementById('leastShipped').textContent = stats.leastShipped.name;
    document.getElementById('leastShippedDetail').textContent = `${stats.leastShipped.count.toLocaleString('th-TH')} ครั้ง`;
    
    document.getElementById('mostDefective').textContent = stats.mostDefective.name;
    const defectPercent = stats.mostDefective.count > 0 ? (stats.mostDefective.count * 100 / stats.mostShipped.count).toFixed(1) : 0;
    document.getElementById('mostDefectiveDetail').textContent = `${stats.mostDefective.count.toLocaleString('th-TH')} ครั้ง (${defectPercent}%)`;
    
    document.getElementById('mostCorrected').textContent = stats.mostCorrected.name;
    document.getElementById('mostCorrectedDetail').textContent = `${stats.mostCorrected.count.toLocaleString('th-TH')} ครั้ง`;
}

function updateRateStats(correctionRate, defectRate, billCounts) {
    console.log('Updating rate stats:', { correctionRate, defectRate, billCounts }); // Debug log
    
    document.getElementById('correctionRate').textContent = `${correctionRate}%`;
    document.getElementById('defectRate').textContent = `${defectRate}%`;
    document.getElementById('teCount').textContent = billCounts.teCount.toLocaleString('th-TH');
    document.getElementById('reCount').textContent = billCounts.reCount.toLocaleString('th-TH');
    
    console.log('Updated RE count to:', billCounts.reCount); // Debug log
}

function updateTimeStats(stats) {
    document.getElementById('avgDeliveryTime').textContent = `${stats.avgDeliveryTime} วัน`;
    document.getElementById('avgCorrectionTime').textContent = `${stats.avgCorrectionTime} วัน`;
}

// UI Helper functions
function showLoading() {
    // You can add loading indicators here if needed
    console.log('Loading dashboard data...');
}

function hideLoading() {
    console.log('Dashboard data loaded');
}

function showError(message) {
    const errorEl = document.getElementById('errorMessage');
    errorEl.textContent = message;
    errorEl.style.display = 'block';
    
    // Auto hide after 5 seconds
    setTimeout(() => {
        errorEl.style.display = 'none';
    }, 5000);
}
