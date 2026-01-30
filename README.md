# 🏭 ระบบส่งมอบสินค้าโรงงาน (Factory Delivery System)

ระบบจัดการเอกสารส่งมอบสินค้าสำหรับโรงงาน พร้อมระบบตรวจสอบและสร้างบิลแก้ไข (RE) และบิลสินค้าเสียหาย (TE)

---

## 📁 โครงสร้างโปรเจค

```
TEST/
├── index.html                  # หน้าแรก Dashboard
├── login.html                  # หน้า Login
├── delivery.html               # หน้ารายการเอกสารส่งมอบ
├── create-document.html        # หน้าสร้างเอกสารใหม่
├── inspection.html             # หน้าตรวจสอบเอกสาร
├── database_setup.sql          # SQL Script สำหรับตั้งค่า Supabase
├── css/
│   ├── zort-theme.css         # Theme หลักของระบบ
│   ├── components.css         # Components ต่างๆ
│   ├── responsive.css         # Responsive Design
│   └── inspection_styles.css  # Styles สำหรับหน้า Inspection
├── js/
│   ├── config.js              # ⚙️ การตั้งค่า Supabase (ต้องแก้ไข!)
│   ├── auth.js                # ระบบ Authentication
│   ├── dashboard.js           # Logic หน้า Dashboard
│   ├── delivery.js            # Logic หน้ารายการเอกสาร
│   ├── create-document.js     # Logic สร้างเอกสาร
│   ├── inspection.js          # Logic หน้าตรวจสอบ
│   ├── inspection_approval.js # Logic การอนุมัติ/สร้าง RE/TE
│   └── inspection_functions.js # Functions เสริมสำหรับ Inspection
└── README.md                   # ไฟล์นี้
```

---

## 🚀 วิธีการติดตั้งและใช้งาน

### ขั้นตอนที่ 1: ตั้งค่า Supabase Database

1. **สร้าง Project ใหม่ใน Supabase**
   - ไปที่ [https://supabase.com](https://supabase.com)
   - คลิก "New Project"
   - ตั้งชื่อและรหัสผ่าน Database
   - เลือก Region: `Southeast Asia (Singapore)`

2. **รัน SQL Script**
   - เปิด Supabase Dashboard → SQL Editor
   - Copy เนื้อหาทั้งหมดจากไฟล์ `database_setup.sql`
   - Paste และกด "Run"
   - รอจนกว่าจะเสร็จ (ประมาณ 10-30 วินาที)

3. **สร้างผู้ใช้งานทดสอบ**
   - ไปที่ Authentication → Users
   - คลิก "Add user"
   - Email: `test@example.com`
   - Password: `Test1234!`
   - เช็ค "Auto Confirm User"
   - คลิก "Create user"

### ขั้นตอนที่ 2: ตั้งค่าโค้ด

1. **แก้ไขไฟล์ `js/config.js`**
   
   เปิดไฟล์ `js/config.js` แล้วแก้ไข:

   ```javascript
   // Supabase Configuration
   const SUPABASE_URL = 'https://YOUR-PROJECT-ID.supabase.co'; // ← แทนที่ตรงนี้
   const SUPABASE_ANON_KEY = 'eyJhbGc...'; // ← แทนที่ตรงนี้
   ```

   **หา API Keys ได้ที่**:
   - Supabase Dashboard → Settings → API
   - Copy `Project URL` → ใส่ใน `SUPABASE_URL`
   - Copy `anon public` key → ใส่ใน `SUPABASE_ANON_KEY`

2. **บันทึกไฟล์**

### ขั้นตอนที่ 3: เปิดใช้งาน

1. **เปิดไฟล์ `login.html` ในเบราว์เซอร์**
   - Double-click ที่ `login.html`
   - หรือใช้ Live Server ใน VS Code

2. **ล็อกอิน**
   - Email: `test@example.com`
   - Password: `Test1234!`

3. **เริ่มใช้งาน!** 🎉

---

## 📖 คู่มือการใช้งาน

### 1. สร้างเอกสารส่งมอบสินค้า (DL)

1. คลิกที่ **"สร้างเอกสาร"** ในหน้า Dashboard
2. กรอกข้อมูล:
   - ชื่อผู้ส่ง
   - ชื่อผู้รับ
   - วันที่ส่งมอบ
3. เพิ่มรายการสินค้า:
   - ชื่อสินค้า
   - จำนวน
   - หน่วย
4. คลิก **"บันทึกเอกสาร"**

### 2. ตรวจสอบเอกสาร (Inspection)

1. ไปที่ **"ตรวจสอบรายการ"**
2. เลือกเอกสารที่ต้องการตรวจสอบ (Status = รอตรวจสอบ)
3. กรอกผลการตรวจสอบแต่ละรายการ:
   - **✅ ผ่าน**: จำนวนที่ผ่านการตรวจสอบ
   - **🔄 แก้ไข**: จำนวนที่ต้องส่งแก้ไข
   - **❌ เสียหาย**: จำนวนที่เสียหาย
   - **สาเหตุ**: ระบุเหตุผล (ถ้ามีการแก้ไขหรือเสียหาย)
4. คลิก **"ยืนยันการตรวจสอบ"**

### 3. ระบบจะสร้างบิลอัตโนมัติ

- **บิล RE (Correction)**: ถ้ามีสินค้าที่ต้องแก้ไข
  - เลขที่: `RE01-DL-xxxxxxx`
  - Status: แก้ไข (2)
  
- **บิล TE (Damaged)**: ถ้ามีสินค้าเสียหาย
  - เลขที่: `TE-DL-xxxxxxx`
  - Status: ยกเลิก/เสียหาย (3)

---

## 🗄️ โครงสร้าง Database

### ตารางหลัก

#### `delivery_documents` - เอกสารส่งมอบ
| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | รหัสเอกสาร (Primary Key) |
| `doc_number` | TEXT | เลขที่เอกสาร (เช่น DL-20260101) |
| `sender_name` | TEXT | ชื่อผู้ส่ง |
| `receiver_name` | TEXT | ชื่อผู้รับ |
| `status` | INT4 | สถานะ (0=รอตรวจ, 1=สำเร็จ, 2=แก้ไข, 3=เสียหาย) |
| `bill_type` | TEXT | ประเภทบิล (DL, RE, TE) |
| `re_level` | INT4 | ระดับการแก้ไข (0-5) |
| `created_by` | UUID | ผู้สร้างเอกสาร |

#### `delivery_items` - รายการสินค้า
| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | รหัสรายการ (Primary Key) |
| `document_id` | UUID | รหัสเอกสาร (Foreign Key) |
| `product_name` | TEXT | ชื่อสินค้า |
| `quantity` | INT4 | จำนวนที่ส่ง |
| `passed_quantity` | INT4 | จำนวนที่ผ่าน |
| `correction_quantity` | INT4 | จำนวนที่ต้องแก้ไข |
| `damaged_quantity` | INT4 | จำนวนที่เสียหาย |

---

## 🎨 Features

- ✅ **ระบบ Authentication** - Login/Logout ด้วย Supabase Auth
- ✅ **Dashboard** - แสดงสถิติและข้อมูลภาพรวม
- ✅ **สร้างเอกสาร DL** - สร้างเอกสารส่งมอบสินค้า
- ✅ **ตรวจสอบเอกสาร** - ตรวจสอบและแบ่งประเภทสินค้า (ผ่าน/แก้ไข/เสียหาย)
- ✅ **สร้างบิล RE อัตโนมัติ** - สร้างบิลแก้ไขเมื่อมีสินค้าที่ต้องแก้ไข (รองรับ RE01-RE05)
- ✅ **สร้างบิล TE อัตโนมัติ** - สร้างบิลสินค้าเสียหาย
- ✅ **Glassmorphism UI** - ดีไซน์สวยงามทันสมัย
- ✅ **Responsive Design** - รองรับทุกขนาดหน้าจอ
- ✅ **Row Level Security** - ความปลอดภัยระดับแถว

---

## 🔧 การแก้ไขปัญหาที่พบบ่อย

### ปัญหา: กดยืนยันไม่ได้ / Error "created_by column not found"

**วิธีแก้**:
1. ตรวจสอบว่ารัน `database_setup.sql` แล้วหรือยัง
2. ตรวจสอบว่าตาราง `delivery_documents` มีคอลัมน์ `created_by` หรือไม่
3. ถ้าไม่มี ให้รันคำสั่งนี้ใน SQL Editor:
   ```sql
   ALTER TABLE public.delivery_documents 
   ADD COLUMN IF NOT EXISTS created_by UUID DEFAULT auth.uid();
   ```

### ปัญหา: ล็อกอินไม่ได้

**วิธีแก้**:
1. ตรวจสอบว่า `SUPABASE_URL` และ `SUPABASE_ANON_KEY` ถูกต้อง
2. เปิด Console (F12) ดู Error
3. ตรวจสอบว่าสร้าง User ใน Supabase แล้ว
4. ตรวจสอบว่า Email Authentication เปิดใช้งานแล้ว (Authentication → Providers → Email)

### ปัญหา: ไม่เห็นข้อมูล / Access Denied

**วิธีแก้**:
1. ตรวจสอบ RLS Policies ว่าถูกต้อง
2. ลอง Disable RLS ชั่วคราวเพื่อทดสอบ:
   ```sql
   ALTER TABLE public.delivery_documents DISABLE ROW LEVEL SECURITY;
   ```
3. ถ้าแสดงข้อมูลได้ = ปัญหาอยู่ที่ RLS Policy
4. แก้ไข Policy หรือรัน `database_setup.sql` ใหม่

---

## 📚 เอกสารเพิ่มเติม

- [Supabase Documentation](https://supabase.com/docs)
- [Supabase Auth Guide](https://supabase.com/docs/guides/auth)
- [Row Level Security](https://supabase.com/docs/guides/auth/row-level-security)

---

## 🔐 ความปลอดภัย

- ✅ ใช้ Row Level Security (RLS) ป้องกันการเข้าถึงข้อมูลโดยไม่ได้รับอนุญาต
- ✅ Authentication ด้วย Supabase Auth
- ✅ API Keys แยกระหว่าง `anon` (สำหรับ Frontend) และ `service_role` (สำหรับ Backend)
- ⚠️ **อย่าแชร์ `service_role` key ให้ใคร!**
- ⚠️ **อย่า commit `config.js` ที่มี API Keys ขึ้น Git!**

---

## 📝 License

MIT License - ใช้งานได้อย่างอิสระ

---

## 👨‍💻 ผู้พัฒนา

สร้างโดย Antigravity AI  
วันที่: 2026-01-26

---

## 🆘 ต้องการความช่วยเหลือ?

หากมีปัญหาหรือข้อสงสัย:
1. ตรวจสอบ Console ใน Browser (กด F12)
2. ดู Logs ใน Supabase Dashboard → Logs
3. อ่านเอกสารใน `supabase_setup_guide.md`

---

**Happy Coding! 🚀**
