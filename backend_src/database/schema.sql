-- =====================================================
-- SMART HEALTHCARE APPOINTMENT & PATIENT MANAGEMENT SYSTEM
-- Complete Database Schema
-- =====================================================

CREATE DATABASE IF NOT EXISTS healthcare_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE healthcare_db;

-- =====================================================
-- TABLE 1: USERS (Central Identity Table)
-- =====================================================
CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role ENUM('admin','doctor','patient','receptionist','nurse','lab_staff','pharmacist') NOT NULL DEFAULT 'patient',
  phone VARCHAR(20),
  gender ENUM('male','female','other'),
  date_of_birth DATE,
  address TEXT,
  profile_image VARCHAR(255),
  is_active TINYINT(1) DEFAULT 1,
  email_verified TINYINT(1) DEFAULT 0,
  reset_token VARCHAR(255),
  reset_token_expires DATETIME,
  last_login DATETIME,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_email (email),
  INDEX idx_role (role),
  INDEX idx_is_active (is_active)
);

-- =====================================================
-- TABLE 2: DEPARTMENTS
-- =====================================================
CREATE TABLE IF NOT EXISTS departments (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  head_doctor_id INT UNSIGNED,
  is_active TINYINT(1) DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- =====================================================
-- TABLE 3: DOCTORS
-- =====================================================
CREATE TABLE IF NOT EXISTS doctors (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL UNIQUE,
  department_id INT UNSIGNED,
  specialization VARCHAR(150),
  qualification VARCHAR(255),
  license_number VARCHAR(100) UNIQUE,
  experience_years INT DEFAULT 0,
  consultation_fee DECIMAL(10,2) DEFAULT 0.00,
  consultation_duration INT DEFAULT 30,
  bio TEXT,
  available_days JSON,
  is_available TINYINT(1) DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL,
  INDEX idx_department (department_id),
  INDEX idx_available (is_available)
);

-- Add FK for head_doctor after doctors table created
ALTER TABLE departments ADD CONSTRAINT fk_head_doctor 
  FOREIGN KEY (head_doctor_id) REFERENCES doctors(id) ON DELETE SET NULL;

-- =====================================================
-- TABLE 4: DOCTOR SCHEDULES
-- =====================================================
CREATE TABLE IF NOT EXISTS doctor_schedules (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  doctor_id INT UNSIGNED NOT NULL,
  day_of_week ENUM('monday','tuesday','wednesday','thursday','friday','saturday','sunday') NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  max_patients INT DEFAULT 20,
  is_active TINYINT(1) DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE CASCADE,
  UNIQUE KEY unique_doctor_day (doctor_id, day_of_week),
  INDEX idx_doctor_schedule (doctor_id, day_of_week)
);

-- =====================================================
-- TABLE 5: PATIENTS
-- =====================================================
CREATE TABLE IF NOT EXISTS patients (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL UNIQUE,
  patient_code VARCHAR(20) UNIQUE,
  blood_group ENUM('A+','A-','B+','B-','AB+','AB-','O+','O-'),
  allergies TEXT,
  chronic_conditions TEXT,
  emergency_contact_name VARCHAR(100),
  emergency_contact_phone VARCHAR(20),
  insurance_provider VARCHAR(100),
  insurance_number VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- =====================================================
-- TABLE 6: APPOINTMENTS
-- =====================================================
CREATE TABLE IF NOT EXISTS appointments (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  appointment_code VARCHAR(20) UNIQUE,
  patient_id INT UNSIGNED NOT NULL,
  doctor_id INT UNSIGNED NOT NULL,
  department_id INT UNSIGNED,
  appointment_date DATE NOT NULL,
  appointment_time TIME NOT NULL,
  appointment_type ENUM('regular','emergency','follow_up','online') DEFAULT 'regular',
  status ENUM('scheduled','confirmed','checked_in','waiting','consultation','laboratory','pharmacy','billing','completed','cancelled','no_show') DEFAULT 'scheduled',
  chief_complaint TEXT,
  notes TEXT,
  cancellation_reason TEXT,
  booked_by INT UNSIGNED,
  check_in_time DATETIME,
  consultation_start DATETIME,
  consultation_end DATETIME,
  estimated_wait_time INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE,
  FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE CASCADE,
  FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL,
  FOREIGN KEY (booked_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_appointment_date (appointment_date),
  INDEX idx_appointment_status (status),
  INDEX idx_patient_appointment (patient_id),
  INDEX idx_doctor_appointment (doctor_id)
);

-- =====================================================
-- TABLE 7: MEDICAL RECORDS
-- =====================================================
CREATE TABLE IF NOT EXISTS medical_records (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  appointment_id INT UNSIGNED NOT NULL,
  patient_id INT UNSIGNED NOT NULL,
  doctor_id INT UNSIGNED NOT NULL,
  symptoms TEXT,
  diagnosis TEXT,
  diagnosis_code VARCHAR(20),
  treatment_plan TEXT,
  notes TEXT,
  follow_up_date DATE,
  record_files JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON DELETE CASCADE,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE,
  FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE CASCADE,
  INDEX idx_patient_records (patient_id),
  INDEX idx_doctor_records (doctor_id)
);

-- =====================================================
-- TABLE 8: MEDICINES
-- =====================================================
CREATE TABLE IF NOT EXISTS medicines (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  generic_name VARCHAR(150),
  category VARCHAR(100),
  manufacturer VARCHAR(150),
  unit VARCHAR(50),
  price DECIMAL(10,2) DEFAULT 0.00,
  stock_quantity INT DEFAULT 0,
  reorder_level INT DEFAULT 10,
  expiry_date DATE,
  description TEXT,
  is_active TINYINT(1) DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_medicine_name (name),
  INDEX idx_medicine_stock (stock_quantity)
);

-- =====================================================
-- TABLE 9: PRESCRIPTIONS
-- =====================================================
CREATE TABLE IF NOT EXISTS prescriptions (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  prescription_code VARCHAR(20) UNIQUE,
  appointment_id INT UNSIGNED NOT NULL,
  patient_id INT UNSIGNED NOT NULL,
  doctor_id INT UNSIGNED NOT NULL,
  notes TEXT,
  status ENUM('pending','dispensed','partially_dispensed','cancelled') DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON DELETE CASCADE,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE,
  FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE CASCADE,
  INDEX idx_prescription_patient (patient_id),
  INDEX idx_prescription_status (status)
);

-- =====================================================
-- TABLE 10: PRESCRIPTION ITEMS
-- =====================================================
CREATE TABLE IF NOT EXISTS prescription_items (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  prescription_id INT UNSIGNED NOT NULL,
  medicine_id INT UNSIGNED NOT NULL,
  dosage VARCHAR(100),
  frequency VARCHAR(100),
  duration VARCHAR(100),
  instructions TEXT,
  quantity INT DEFAULT 1,
  dispensed_quantity INT DEFAULT 0,
  is_dispensed TINYINT(1) DEFAULT 0,
  FOREIGN KEY (prescription_id) REFERENCES prescriptions(id) ON DELETE CASCADE,
  FOREIGN KEY (medicine_id) REFERENCES medicines(id) ON DELETE CASCADE
);

-- =====================================================
-- TABLE 11: LAB TESTS
-- =====================================================
CREATE TABLE IF NOT EXISTS lab_tests (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  description TEXT,
  normal_range VARCHAR(255),
  unit VARCHAR(50),
  price DECIMAL(10,2) DEFAULT 0.00,
  category VARCHAR(100),
  is_active TINYINT(1) DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =====================================================
-- TABLE 12: LAB ORDERS
-- =====================================================
CREATE TABLE IF NOT EXISTS lab_orders (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_code VARCHAR(20) UNIQUE,
  appointment_id INT UNSIGNED NOT NULL,
  patient_id INT UNSIGNED NOT NULL,
  doctor_id INT UNSIGNED NOT NULL,
  lab_staff_id INT UNSIGNED,
  status ENUM('pending','in_progress','completed','cancelled') DEFAULT 'pending',
  priority ENUM('normal','urgent','stat') DEFAULT 'normal',
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON DELETE CASCADE,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE,
  FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE CASCADE,
  FOREIGN KEY (lab_staff_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_lab_order_status (status),
  INDEX idx_lab_order_patient (patient_id)
);

-- =====================================================
-- TABLE 13: LAB RESULTS
-- =====================================================
CREATE TABLE IF NOT EXISTS lab_results (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  lab_order_id INT UNSIGNED NOT NULL,
  lab_test_id INT UNSIGNED NOT NULL,
  result_value TEXT,
  result_unit VARCHAR(50),
  normal_range VARCHAR(255),
  status ENUM('normal','abnormal','critical') DEFAULT 'normal',
  remarks TEXT,
  result_file VARCHAR(255),
  tested_by INT UNSIGNED,
  tested_at DATETIME,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (lab_order_id) REFERENCES lab_orders(id) ON DELETE CASCADE,
  FOREIGN KEY (lab_test_id) REFERENCES lab_tests(id) ON DELETE CASCADE,
  FOREIGN KEY (tested_by) REFERENCES users(id) ON DELETE SET NULL
);

-- =====================================================
-- TABLE 14: PATIENT VITALS
-- =====================================================
CREATE TABLE IF NOT EXISTS patient_vitals (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  appointment_id INT UNSIGNED NOT NULL,
  patient_id INT UNSIGNED NOT NULL,
  recorded_by INT UNSIGNED,
  temperature DECIMAL(5,2),
  blood_pressure_systolic INT,
  blood_pressure_diastolic INT,
  pulse_rate INT,
  respiratory_rate INT,
  oxygen_saturation DECIMAL(5,2),
  weight DECIMAL(6,2),
  height DECIMAL(6,2),
  bmi DECIMAL(5,2),
  notes TEXT,
  recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON DELETE CASCADE,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE,
  FOREIGN KEY (recorded_by) REFERENCES users(id) ON DELETE SET NULL
);

-- =====================================================
-- TABLE 15: INVOICES
-- =====================================================
CREATE TABLE IF NOT EXISTS invoices (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  invoice_code VARCHAR(20) UNIQUE,
  appointment_id INT UNSIGNED NOT NULL,
  patient_id INT UNSIGNED NOT NULL,
  consultation_fee DECIMAL(10,2) DEFAULT 0.00,
  lab_fee DECIMAL(10,2) DEFAULT 0.00,
  medicine_fee DECIMAL(10,2) DEFAULT 0.00,
  other_charges DECIMAL(10,2) DEFAULT 0.00,
  discount DECIMAL(10,2) DEFAULT 0.00,
  tax DECIMAL(10,2) DEFAULT 0.00,
  total_amount DECIMAL(10,2) DEFAULT 0.00,
  paid_amount DECIMAL(10,2) DEFAULT 0.00,
  balance DECIMAL(10,2) DEFAULT 0.00,
  payment_status ENUM('pending','partial','paid','refunded','cancelled') DEFAULT 'pending',
  payment_method ENUM('cash','card','insurance','online','bank_transfer'),
  insurance_provider VARCHAR(100),
  insurance_claim_number VARCHAR(100),
  notes TEXT,
  invoice_file VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON DELETE CASCADE,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE,
  INDEX idx_invoice_status (payment_status),
  INDEX idx_invoice_patient (patient_id)
);

-- =====================================================
-- TABLE 16: PAYMENTS
-- =====================================================
CREATE TABLE IF NOT EXISTS payments (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  invoice_id INT UNSIGNED NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  payment_method ENUM('cash','card','insurance','online','bank_transfer') NOT NULL,
  transaction_id VARCHAR(255),
  payment_date DATETIME DEFAULT CURRENT_TIMESTAMP,
  received_by INT UNSIGNED,
  notes TEXT,
  FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE,
  FOREIGN KEY (received_by) REFERENCES users(id) ON DELETE SET NULL
);

-- =====================================================
-- TABLE 17: NOTIFICATIONS
-- =====================================================
CREATE TABLE IF NOT EXISTS notifications (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  type ENUM('appointment_reminder','appointment_cancelled','appointment_confirmed','emergency','low_stock','lab_result','billing','schedule_change','general') DEFAULT 'general',
  is_read TINYINT(1) DEFAULT 0,
  related_id INT UNSIGNED,
  related_type VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_notification_user (user_id),
  INDEX idx_notification_read (is_read)
);

-- =====================================================
-- TABLE 18: AUDIT LOGS
-- =====================================================
CREATE TABLE IF NOT EXISTS audit_logs (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED,
  action VARCHAR(100) NOT NULL,
  table_name VARCHAR(100),
  record_id INT UNSIGNED,
  old_values JSON,
  new_values JSON,
  ip_address VARCHAR(45),
  user_agent TEXT,
  status ENUM('success','failed') DEFAULT 'success',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_audit_user (user_id),
  INDEX idx_audit_action (action),
  INDEX idx_audit_created (created_at)
);

-- =====================================================
-- TABLE 19: STAFF (Receptionist, Nurse, etc.)
-- =====================================================
CREATE TABLE IF NOT EXISTS staff (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL UNIQUE,
  department_id INT UNSIGNED,
  employee_id VARCHAR(50) UNIQUE,
  designation VARCHAR(100),
  shift ENUM('morning','afternoon','evening','night') DEFAULT 'morning',
  join_date DATE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL
);

-- =====================================================
-- TABLE 20: SYSTEM SETTINGS
-- =====================================================
CREATE TABLE IF NOT EXISTS system_settings (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  setting_key VARCHAR(100) NOT NULL UNIQUE,
  setting_value TEXT,
  description TEXT,
  updated_by INT UNSIGNED,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL
);

-- =====================================================
-- SEED DATA
-- =====================================================

-- Departments
INSERT INTO departments (name, description) VALUES
('General Medicine', 'General outpatient consultations'),
('Cardiology', 'Heart and cardiovascular diseases'),
('Pediatrics', 'Child healthcare'),
('Orthopedics', 'Bone and joint conditions'),
('Dermatology', 'Skin conditions'),
('Neurology', 'Brain and nervous system'),
('Gynecology', 'Women health'),
('Ophthalmology', 'Eye care'),
('ENT', 'Ear, Nose and Throat'),
('Laboratory', 'Medical laboratory services'),
('Pharmacy', 'Medicine dispensing');

-- Lab Tests
INSERT INTO lab_tests (name, description, normal_range, unit, price, category) VALUES
('Complete Blood Count', 'CBC test', 'See report', 'cells/mcL', 500.00, 'Hematology'),
('Blood Sugar Fasting', 'Fasting glucose', '70-100', 'mg/dL', 200.00, 'Biochemistry'),
('Blood Sugar PP', 'Post-prandial glucose', '<140', 'mg/dL', 200.00, 'Biochemistry'),
('HbA1c', 'Glycated hemoglobin', '<5.7%', '%', 800.00, 'Biochemistry'),
('Lipid Profile', 'Cholesterol panel', 'See report', 'mg/dL', 1000.00, 'Biochemistry'),
('Liver Function Test', 'LFT', 'See report', 'U/L', 1200.00, 'Biochemistry'),
('Kidney Function Test', 'KFT/RFT', 'See report', 'mg/dL', 1000.00, 'Biochemistry'),
('Thyroid Profile', 'TSH, T3, T4', 'See report', 'mIU/L', 1500.00, 'Endocrinology'),
('Urine Routine', 'Urinalysis', 'Normal', 'N/A', 300.00, 'Urinalysis'),
('ECG', 'Electrocardiogram', 'Normal sinus rhythm', 'N/A', 500.00, 'Cardiology');

-- Medicines
INSERT INTO medicines (name, generic_name, category, unit, price, stock_quantity, reorder_level) VALUES
('Paracetamol 500mg', 'Acetaminophen', 'Analgesic', 'Tablet', 2.50, 500, 50),
('Amoxicillin 500mg', 'Amoxicillin', 'Antibiotic', 'Capsule', 8.00, 200, 30),
('Ibuprofen 400mg', 'Ibuprofen', 'NSAID', 'Tablet', 5.00, 300, 40),
('Metformin 500mg', 'Metformin HCl', 'Antidiabetic', 'Tablet', 4.00, 400, 50),
('Atorvastatin 10mg', 'Atorvastatin', 'Statin', 'Tablet', 12.00, 150, 20),
('Omeprazole 20mg', 'Omeprazole', 'PPI', 'Capsule', 6.00, 250, 30),
('Amlodipine 5mg', 'Amlodipine', 'CCB', 'Tablet', 7.00, 200, 25),
('Cetirizine 10mg', 'Cetirizine', 'Antihistamine', 'Tablet', 3.00, 350, 40),
('Azithromycin 500mg', 'Azithromycin', 'Antibiotic', 'Tablet', 25.00, 100, 20),
('Pantoprazole 40mg', 'Pantoprazole', 'PPI', 'Tablet', 8.00, 180, 25);

-- Default System Settings
INSERT INTO system_settings (setting_key, setting_value, description) VALUES
('clinic_name', 'SmartCare Medical Center', 'Name of the clinic'),
('clinic_address', '123 Health Street, Medical City', 'Clinic address'),
('clinic_phone', '+1-555-0100', 'Clinic contact number'),
('clinic_email', 'info@smartcare.com', 'Clinic email'),
('appointment_duration', '30', 'Default appointment duration in minutes'),
('max_appointments_per_day', '50', 'Maximum appointments per doctor per day'),
('waiting_time_threshold', '30', 'Alert threshold for long waiting time in minutes'),
('low_stock_threshold', '10', 'Alert when medicine stock below this level'),
('invoice_prefix', 'INV', 'Invoice number prefix'),
('appointment_prefix', 'APT', 'Appointment number prefix');

-- Default Admin User (password: Admin@123)
INSERT INTO users (name, email, password, role, phone, is_active, email_verified) VALUES
('System Administrator', 'admin@healthcare.com', '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewKr2a3B/kj3G2Oi', 'admin', '+1-555-0001', 1, 1);
