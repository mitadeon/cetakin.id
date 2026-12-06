-- Cetakin — database MySQL untuk XAMPP / phpMyAdmin
-- Cara pakai: phpMyAdmin > tab Import > pilih file ini > Go
-- Akun: admin@cetakin.id / admin123 (admin), mahasiswa@cetakin.id / demo1234 (mahasiswa)

CREATE DATABASE IF NOT EXISTS `cetakin` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `cetakin`;

CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    name VARCHAR(80) NOT NULL,
    email VARCHAR(120) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    role ENUM('user','admin') NOT NULL DEFAULT 'user',
    password_hash VARCHAR(255) NOT NULL,
    created_at DATETIME NOT NULL,
    UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS orders (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    code VARCHAR(12) NOT NULL,
    user_id VARCHAR(36) NOT NULL,
    user_name VARCHAR(80) NOT NULL,
    user_phone VARCHAR(20) NOT NULL,
    status VARCHAR(30) NOT NULL,
    payment_method ENUM('ONLINE','COD') NOT NULL,
    payment_status ENUM('UNPAID','PAID') NOT NULL DEFAULT 'UNPAID',
    file_name VARCHAR(255) NOT NULL,
    file_stored VARCHAR(80) NOT NULL,
    file_size INT NOT NULL,
    paper_size VARCHAR(10) NOT NULL,
    paper_type VARCHAR(20) NOT NULL,
    print_mode VARCHAR(30) NOT NULL,
    finishing VARCHAR(30) NOT NULL,
    copies INT NOT NULL,
    pages INT NOT NULL,
    delivery_method VARCHAR(30) NOT NULL,
    address TEXT NULL,
    notes TEXT NULL,
    subtotal INT NOT NULL,
    finishing_price INT NOT NULL,
    delivery_price INT NOT NULL,
    total INT NOT NULL,
    created_at DATETIME NOT NULL,
    updated_at DATETIME NOT NULL,
    UNIQUE KEY uq_orders_code (code),
    KEY idx_orders_user_created (user_id, created_at),
    KEY idx_orders_status (status),
    CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS order_history (
    id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    order_id VARCHAR(36) NOT NULL,
    status VARCHAR(30) NOT NULL,
    at DATETIME NOT NULL,
    KEY idx_history_order (order_id, at),
    CONSTRAINT fk_history_order FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO users (id, name, email, phone, role, password_hash, created_at) VALUES
  ('seed-admin-cetakin', 'Admin Cetakin', 'admin@cetakin.id', '6281234567890', 'admin', '$2b$12$VjdA3S.R8CaQqjIND1kG1OS3XPwkkbC7NwbERrlgcg0dw2Y.dsNJS', '2026-11-09 13:07:57'),
  ('seed-demo-mahasiswa', 'Mahasiswa Demo', 'mahasiswa@cetakin.id', '6289876543210', 'user', '$2b$12$xWzdfYtkFCJp279oMyp7N.sXaqSCvrYdwNPd8j.dheG/3Qtij1SSi', '2026-11-09 13:07:57');
