const bcrypt = require('bcryptjs');
const mysql = require('mysql2/promise');
require('dotenv').config();

async function fixPasswords() {
  const db = await mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  });

  const hash = await bcrypt.hash('Admin@123', 10);
  console.log('New hash:', hash);

  await db.execute(
    "UPDATE users SET password = ? WHERE role IN ('patient', 'doctor')",
    [hash]
  );

  console.log('✅ All patient & doctor passwords updated to Admin@123');
  
  // Verify
  const [rows] = await db.execute("SELECT email, role FROM users WHERE role IN ('patient','doctor')");
  console.log('Updated users:', rows);
  
  await db.end();
}

fixPasswords().catch(console.error);