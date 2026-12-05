# ตั้งค่าตารางอันดับ (Google Sheets) — ทำครั้งเดียว ~5 นาที

คะแนนของทุกคนจะถูกเก็บใน Google Sheet ของคุณเอง แล้วเว็บดึงมาโชว์เป็นอันดับ

## 1. สร้างชีท
1. ไปที่ https://sheets.new (สร้าง Google Sheet ใหม่) ตั้งชื่อ เช่น `Exit Exam Leaderboard`

## 2. ใส่สคริปต์
1. เมนู **Extensions (ส่วนขยาย) → Apps Script**
2. ลบโค้ดเดิมทั้งหมดในไฟล์ `Code.gs`
3. คัดลอกโค้ดทั้งหมดจากไฟล์ `apps-script/Code.gs` ในโฟลเดอร์นี้ไปวาง แล้วกด 💾 Save

## 3. Deploy เป็นเว็บแอป
1. ปุ่มขวาบน **Deploy → New deployment**
2. กดรูปเฟือง ⚙ ข้าง "Select type" → เลือก **Web app**
3. ตั้งค่า
   - **Execute as:** Me (อีเมลของคุณ)
   - **Who has access:** **Anyone**
4. กด **Deploy** → กด **Authorize access** → เลือกบัญชี Google
   - ถ้าขึ้น "Google hasn't verified this app" ให้กด **Advanced → Go to … (unsafe)** → **Allow**
     (เป็นสคริปต์ของคุณเอง สิทธิ์ที่ขอคือแก้ไขชีทนี้)
5. คัดลอก **Web app URL** (ลงท้ายด้วย `/exec`)

## 4. ใส่ลิงก์ในเว็บ
เปิดไฟล์ `config.js` แล้ววางลิงก์:
```js
window.LEADERBOARD_URL = 'https://script.google.com/macros/s/xxxxxxxx/exec';
```
แล้วอัปโหลด `config.js` (และ `index.html`) ขึ้น GitHub อีกครั้ง

## หมายเหตุ
- ดูคะแนนทั้งหมดได้ในชีทแท็บ `scores` ลบแถวที่ไม่ต้องการได้ (อันดับอัปเดตภายใน ~1 นาที)
- อันดับ "สอบเต็ม" นับเฉพาะชุด 100 ข้อที่ใช้โหมดเฉลยตอนส่ง และต้องใช้เวลาเฉลี่ยอย่างน้อย 2 วินาที/ข้อ
- ถ้าแก้โค้ดสคริปต์ทีหลัง ต้อง **Deploy → Manage deployments → ✏ Edit → Version: New version → Deploy** ลิงก์เดิมจึงจะใช้โค้ดใหม่
