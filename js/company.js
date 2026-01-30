// ========================================
// Company Settings Functions
// ========================================

let companyData = null;

// Show section (switch menu)
function showSection(sectionId) {
    // Update active menu item
    document.querySelectorAll('.company-menu-item').forEach(item => {
        item.classList.remove('active');
    });
    event.target.classList.add('active');

    // For now, only company-info is implemented or handled here
    if (sectionId !== 'company-info') {
        alert('ฟีเจอร์นี้กำลังพัฒนา');
    }
}

// Handle logo upload
async function handleLogoUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    if (!supabaseClient) {
        alert('ไม่สามารถเชื่อมต่อระบบได้');
        return;
    }

    try {
        // Preview image immediately
        const reader = new FileReader();
        reader.onload = function (e) {
            const preview = document.getElementById('logoPreview');
            preview.innerHTML = `<img src="${e.target.result}" alt="Company Logo">`;
        };
        reader.readAsDataURL(file);

        // Upload to Supabase Storage (using 'img_EM' bucket, or specific 'company_assets' if configured)
        // We reuse 'img_EM' as per current setup, preventing creating new buckets if not needed.
        // File name: company_logo_{timestamp}.ext
        const fileExt = file.name.split('.').pop();
        const fileName = `company_logo_${Date.now()}.${fileExt}`;

        const { data, error } = await supabaseClient
            .storage
            .from('img_EM')
            .upload(fileName, file, {
                cacheControl: '3600',
                upsert: true
            });

        if (error) throw error;

        // Get Public URL
        const { data: { publicUrl } } = supabaseClient
            .storage
            .from('img_EM')
            .getPublicUrl(fileName);

        // Update local state
        if (!companyData) companyData = {};
        companyData.logo_url = publicUrl;

        console.log('Logo uploaded:', publicUrl);

    } catch (error) {
        console.error('Error uploading logo:', error);
        alert('อัปโหลดรูปภาพไม่สำเร็จ: ' + error.message);
    }
}

// Load company info from database
async function loadCompanyInfo() {
    if (!supabaseClient) {
        console.warn('Supabase not initialized');
        return;
    }

    try {
        // Fetch from company_settings table (Get the first record)
        const { data, error } = await supabaseClient
            .from('company_settings')
            .select('*')
            .limit(1)
            .maybeSingle();

        if (error) throw error;

        companyData = data || {}; // If empty, initialize as empty object

        // Populate form
        populateForm(companyData);

        console.log('Company info loaded:', companyData);

    } catch (error) {
        console.error('Error loading company info:', error);
    }
}

// Populate form with data
function populateForm(data) {
    if (!data) return;

    // Helper to safely set value
    const setVal = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.value = val || '';
    };

    setVal('companyName', data.company_name);
    setVal('taxId', data.tax_id);
    setVal('branchName', data.branch_name);
    setVal('branchCode', data.branch_code);
    setVal('address', data.address);
    setVal('receiptAddress', data.receipt_address);

    setVal('companyNameEn', data.company_name_en);
    setVal('branchNameEn', data.branch_name_en);
    setVal('addressEn', data.address_en);
    setVal('receiptAddressEn', data.receipt_address_en);

    setVal('phone', data.phone);
    setVal('email', data.email);
    setVal('fax', data.fax);
    setVal('website', data.website);

    // Load logo if exists
    if (data.logo_url) {
        const preview = document.getElementById('logoPreview');
        if (preview) {
            preview.innerHTML = `<img src="${data.logo_url}" alt="Company Logo">`;
        }
    }
}

// Save company info
async function saveCompanyInfo() {
    if (!supabaseClient) {
        console.warn('Supabase not initialized');
        return;
    }

    // Gather form data
    const formData = {
        company_name: document.getElementById('companyName').value.trim(),
        tax_id: document.getElementById('taxId').value.trim(),
        branch_name: document.getElementById('branchName').value.trim(),
        branch_code: document.getElementById('branchCode').value.trim(),
        address: document.getElementById('address').value.trim(),
        receipt_address: document.getElementById('receiptAddress').value.trim(),
        company_name_en: document.getElementById('companyNameEn').value.trim(),
        branch_name_en: document.getElementById('branchNameEn').value.trim(),
        address_en: document.getElementById('addressEn').value.trim(),
        receipt_address_en: document.getElementById('receiptAddressEn').value.trim(),
        phone: document.getElementById('phone').value.trim(),
        email: document.getElementById('email').value.trim(),
        fax: document.getElementById('fax').value.trim(),
        website: document.getElementById('website').value.trim()
    };

    // Include logo_url if it exists in state
    if (companyData && companyData.logo_url) {
        formData.logo_url = companyData.logo_url;
    }

    try {
        let result;

        // Upsert Logic:
        // If we have an ID, we update. If not, we insert.
        // Actually, since this is a single settings row, checking for ID or just always picking the first row works.
        // For robustness, if companyData.id exists, update it. Else insert new.

        if (companyData && companyData.id) {
            // Update existing
            const { data, error } = await supabaseClient
                .from('company_settings')
                .update(formData)
                .eq('id', companyData.id)
                .select()
                .single();

            if (error) throw error;
            result = data;
        } else {
            // Insert new (First time setup)
            const { data, error } = await supabaseClient
                .from('company_settings')
                .insert([formData])
                .select()
                .single();

            if (error) throw error;
            result = data;
        }

        // Update local state
        companyData = result;

        console.log('Company info saved:', result);
        alert('บันทึกข้อมูลบริษัทเรียบร้อยแล้ว');

    } catch (error) {
        console.error('Error saving company info:', error);
        alert('ไม่สามารถบันทึกข้อมูลได้: ' + (error.message || 'Unknown error'));
        // Tip: You might need to run the SQL script to create the table first!
    }
}

// Initialize on load
document.addEventListener('DOMContentLoaded', function () {
    setTimeout(() => {
        loadCompanyInfo();
    }, 500);
});
