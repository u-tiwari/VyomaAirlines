-- Migration 003: Add password reset tokens table
-- Description: Creates password_reset_tokens table for password recovery flow
-- Requirements: 4.1, 4.2, 4.4, 4.5

-- ============================================================================
-- PASSWORD_RESET_TOKENS TABLE
-- ============================================================================
CREATE TABLE password_reset_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  token VARCHAR(255) UNIQUE NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  used BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX idx_password_reset_tokens_token ON password_reset_tokens(token);
CREATE INDEX idx_password_reset_tokens_user ON password_reset_tokens(user_id);
CREATE INDEX idx_password_reset_tokens_expiry ON password_reset_tokens(expires_at);

-- Display success message
SELECT 'Migration 003: Password reset tokens table created successfully!' AS status;
