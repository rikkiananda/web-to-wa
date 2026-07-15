-- =============================================
-- Seed default admin account
-- Username: admin
-- Password: admin123 (CHANGE THIS IMMEDIATELY!)
-- =============================================

INSERT INTO users (username, password_hash, full_name, role) VALUES 
('admin', '$2a$10$YourHashedPasswordHere', 'Administrator', 'admin');

-- Note: The password hash above is a placeholder.
-- Run the following Node.js script to generate a proper hash:
-- node -e "require('bcryptjs').hash('admin123', 10).then(h => console.log(h))"
