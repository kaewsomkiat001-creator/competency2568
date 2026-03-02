const nodemailer = require("nodemailer");

/**
 * สร้าง SMTP transporter จาก environment variables
 * ถ้าไม่ได้ตั้งค่า SMTP_HOST จะ return null (ไม่ส่งอีเมล)
 */
function createTransporter() {
    const host = process.env.SMTP_HOST;
    if (!host) return null;

    return nodemailer.createTransport({
        host,
        port: Number(process.env.SMTP_PORT) || 587,
        secure: Number(process.env.SMTP_PORT) === 465,
        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
        },
    });
}

/**
 * ส่งอีเมลผลการประเมินไปยังผู้ถูกประเมิน
 * @param {string} toEmail          - อีเมลผู้ถูกประเมิน
 * @param {string} evaluateeName    - ชื่อผู้ถูกประเมิน
 * @param {string} evaluatorName    - ชื่อผู้ประเมิน
 * @param {string} periodName       - ชื่อรอบการประเมิน
 * @param {Array}  results          - [{ indicator_name, topic_title, score, max_score, indicator_type, value_yes_no }]
 */
async function sendResultEmail(toEmail, evaluateeName, evaluatorName, periodName, results) {
    const transporter = createTransporter();

    if (!transporter) {
        console.warn("⚠️  SMTP ไม่ได้ตั้งค่า — ข้ามการส่งอีเมลผลประเมิน");
        console.log("📧  จะส่งไปที่:", toEmail);
        console.log("📋  จำนวนตัวชี้วัด:", results.length);
        return;
    }

    // จัดกลุ่มตาม topic
    const grouped = {};
    for (const r of results) {
        if (!grouped[r.topic_title]) grouped[r.topic_title] = [];
        grouped[r.topic_title].push(r);
    }

    // สร้าง HTML table
    let tableRows = "";
    for (const [topic, items] of Object.entries(grouped)) {
        tableRows += `<tr style="background:#f0f4ff;"><td colspan="3" style="padding:10px;font-weight:bold;border:1px solid #ddd;">📂 ${topic}</td></tr>`;
        for (const item of items) {
            const scoreDisplay =
                item.indicator_type === "yes_no"
                    ? (item.value_yes_no ? "✅ ใช่" : "❌ ไม่ใช่")
                    : `${item.score ?? "-"} / ${item.max_score}`;

            tableRows += `
        <tr>
          <td style="padding:8px 10px;border:1px solid #ddd;">${item.indicator_name}</td>
          <td style="padding:8px 10px;border:1px solid #ddd;text-align:center;">${scoreDisplay}</td>
          <td style="padding:8px 10px;border:1px solid #ddd;">${item.notes || "-"}</td>
        </tr>`;
        }
    }

    const html = `
  <div style="font-family:'Sarabun','Segoe UI',sans-serif;max-width:650px;margin:auto;">
    <div style="background:linear-gradient(135deg,#667eea 0%,#764ba2 100%);padding:24px;border-radius:12px 12px 0 0;">
      <h2 style="color:#fff;margin:0;">📊 ผลการประเมินสมรรถนะ</h2>
    </div>
    <div style="background:#fff;padding:24px;border:1px solid #e2e8f0;border-top:none;border-radius:0 0 12px 12px;">
      <p>เรียน <strong>${evaluateeName}</strong>,</p>
      <p>ผู้ประเมิน <strong>${evaluatorName}</strong> ได้ยืนยันผลการประเมินสำหรับรอบ <strong>${periodName}</strong> เรียบร้อยแล้ว</p>

      <table style="width:100%;border-collapse:collapse;margin:16px 0;">
        <thead>
          <tr style="background:#667eea;color:#fff;">
            <th style="padding:10px;text-align:left;border:1px solid #ddd;">ตัวชี้วัด</th>
            <th style="padding:10px;text-align:center;border:1px solid #ddd;">คะแนน</th>
            <th style="padding:10px;text-align:left;border:1px solid #ddd;">หมายเหตุ</th>
          </tr>
        </thead>
        <tbody>
          ${tableRows}
        </tbody>
      </table>

      <p style="color:#64748b;font-size:13px;">อีเมลนี้ส่งโดยอัตโนมัติจากระบบประเมินสมรรถนะ กรุณาอย่าตอบกลับอีเมลนี้</p>
    </div>
  </div>`;

    const from = process.env.SMTP_FROM || process.env.SMTP_USER;

    await transporter.sendMail({
        from,
        to: toEmail,
        subject: `📊 ผลการประเมินสมรรถนะ — รอบ ${periodName}`,
        html,
    });

    console.log("✅  ส่งอีเมลผลประเมินไปยัง", toEmail, "เรียบร้อย");
}

module.exports = { sendResultEmail };
