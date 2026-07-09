const bcrypt = require('bcryptjs');
const mysql = require('mysql2/promise');
require('dotenv').config();

async function fixAll() {
  const db = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'healthcare_db',
  });

  console.log('🔧 Fixing all passwords and creating test users...\n');

  const adminHash = await bcrypt.hash('Admin@123', 10);
  const patientHash = await bcrypt.hash('Patient@123', 10);

  // Update ALL existing users - activate + set password
  await db.execute("UPDATE users SET is_active=1, email_verified=1, password=? WHERE role IN ('admin','doctor','receptionist','nurse','lab_staff','pharmacist')", [adminHash]);
  await db.execute("UPDATE users SET is_active=1, email_verified=1, password=? WHERE role='patient'", [patientHash]);

  // Check and create test users if missing
  const testUsers = [
    { name:'Test Reception', email:'reception@test.com', role:'receptionist', hash:adminHash },
    { name:'Test Nurse',     email:'nurse@test.com',     role:'nurse',         hash:adminHash },
    { name:'Test Lab Staff', email:'lab@test.com',       role:'lab_staff',     hash:adminHash },
    { name:'Test Pharmacist',email:'pharmacy@test.com',  role:'pharmacist',    hash:adminHash },
    { name:'Test Patient',   email:'patient@test.com',   role:'patient',       hash:patientHash },
  ];

  for (const u of testUsers) {
    const [existing] = await db.execute('SELECT id FROM users WHERE LOWER(email)=LOWER(?)', [u.email]);
    if (existing.length === 0) {
      const [result] = await db.execute(
        'INSERT INTO users (name,email,password,role,is_active,email_verified) VALUES (?,?,?,?,1,1)',
        [u.name, u.email, u.hash, u.role]
      );
      // Create patient profile
      if (u.role === 'patient') {
        const pid = String(result.insertId).padStart(6,'0');
        await db.execute('INSERT IGNORE INTO patients (user_id,patient_code) VALUES (?,?)', [result.insertId, `PAT${pid}`]);
      }
      console.log(`✅ Created: ${u.email} (${u.role})`);
    } else {
      await db.execute('UPDATE users SET password=?,is_active=1,email_verified=1 WHERE id=?', [u.hash, existing[0].id]);
      console.log(`✓  Updated: ${u.email}`);
    }
  }

  // Show all users
  const [users] = await db.execute('SELECT name, email, role, is_active FROM users ORDER BY role');
  console.log('\n📋 ALL USERS:');
  users.forEach(u => {
    const pwd = u.role === 'patient' ? 'Patient@123' : 'Admin@123';
    console.log(`  ${u.role.padEnd(15)} | ${u.email.padEnd(35)} | pwd: ${pwd} | active: ${u.is_active}`);
  });

  console.log('\n✅ ALL DONE! Restart backend: node server.js');
  await db.end();
}

fixAll().catch(console.error);
