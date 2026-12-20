import { hashPassword, comparePassword } from '../../src/services/auth.service';

describe('Auth Service - Password Hashing', () => {
  describe('hashPassword', () => {
    it('should hash a password successfully', async () => {
      const password = 'TestPassword123!';
      const hash = await hashPassword(password);
      
      expect(hash).toBeDefined();
      expect(hash).not.toBe(password);
      expect(hash.length).toBeGreaterThan(0);
    });

    it('should generate different hashes for the same password', async () => {
      const password = 'TestPassword123!';
      const hash1 = await hashPassword(password);
      const hash2 = await hashPassword(password);
      
      expect(hash1).not.toBe(hash2);
    });

    it('should hash passwords with bcrypt format', async () => {
      const password = 'TestPassword123!';
      const hash = await hashPassword(password);
      
      // bcrypt hashes start with $2a$, $2b$, or $2y$ followed by cost factor
      expect(hash).toMatch(/^\$2[aby]\$\d{2}\$/);
    });

    it('should use cost factor 10', async () => {
      const password = 'TestPassword123!';
      const hash = await hashPassword(password);
      
      // Extract cost factor from hash (format: $2b$10$...)
      const costFactor = hash.split('$')[2];
      expect(costFactor).toBe('10');
    });

    it('should handle empty password', async () => {
      const password = '';
      const hash = await hashPassword(password);
      
      expect(hash).toBeDefined();
      expect(hash.length).toBeGreaterThan(0);
    });

    it('should handle very long passwords', async () => {
      const password = 'a'.repeat(100) + 'A1!';
      const hash = await hashPassword(password);
      
      expect(hash).toBeDefined();
      expect(hash.length).toBeGreaterThan(0);
    });

    it('should handle special characters in password', async () => {
      const password = '!@#$%^&*()_+-=[]{}|;:,.<>?';
      const hash = await hashPassword(password);
      
      expect(hash).toBeDefined();
      expect(hash.length).toBeGreaterThan(0);
    });

    it('should handle unicode characters in password', async () => {
      const password = 'Test密码123!';
      const hash = await hashPassword(password);
      
      expect(hash).toBeDefined();
      expect(hash.length).toBeGreaterThan(0);
    });
  });

  describe('comparePassword', () => {
    it('should return true for matching password and hash', async () => {
      const password = 'TestPassword123!';
      const hash = await hashPassword(password);
      
      const result = await comparePassword(password, hash);
      expect(result).toBe(true);
    });

    it('should return false for non-matching password', async () => {
      const password = 'TestPassword123!';
      const wrongPassword = 'WrongPassword123!';
      const hash = await hashPassword(password);
      
      const result = await comparePassword(wrongPassword, hash);
      expect(result).toBe(false);
    });

    it('should be case-sensitive', async () => {
      const password = 'TestPassword123!';
      const hash = await hashPassword(password);
      
      const result = await comparePassword('testpassword123!', hash);
      expect(result).toBe(false);
    });

    it('should return false for empty password against valid hash', async () => {
      const password = 'TestPassword123!';
      const hash = await hashPassword(password);
      
      const result = await comparePassword('', hash);
      expect(result).toBe(false);
    });

    it('should handle empty password hash comparison', async () => {
      const password = '';
      const hash = await hashPassword(password);
      
      const result = await comparePassword('', hash);
      expect(result).toBe(true);
    });

    it('should return false for invalid hash format', async () => {
      const password = 'TestPassword123!';
      const invalidHash = 'not-a-valid-hash';
      
      // bcrypt returns false for invalid hash format instead of throwing
      const result = await comparePassword(password, invalidHash);
      expect(result).toBe(false);
    });

    it('should handle special characters correctly', async () => {
      const password = '!@#$%^&*()_+-=[]{}|;:,.<>?';
      const hash = await hashPassword(password);
      
      const result = await comparePassword(password, hash);
      expect(result).toBe(true);
    });

    it('should handle unicode characters correctly', async () => {
      const password = 'Test密码123!';
      const hash = await hashPassword(password);
      
      const result = await comparePassword(password, hash);
      expect(result).toBe(true);
    });

    it('should return false for slightly different passwords', async () => {
      const password = 'TestPassword123!';
      const hash = await hashPassword(password);
      
      // Test with extra character
      expect(await comparePassword('TestPassword123!a', hash)).toBe(false);
      
      // Test with missing character
      expect(await comparePassword('TestPassword123', hash)).toBe(false);
      
      // Test with different character
      expect(await comparePassword('TestPassword124!', hash)).toBe(false);
    });
  });

  describe('Integration - Hash and Compare', () => {
    it('should work correctly for multiple passwords', async () => {
      const passwords = [
        'Password1!',
        'AnotherPass2@',
        'SecurePass3#',
        'StrongPass4$',
        'ComplexPass5%'
      ];

      for (const password of passwords) {
        const hash = await hashPassword(password);
        const isValid = await comparePassword(password, hash);
        expect(isValid).toBe(true);
      }
    });

    it('should not match password with wrong hash', async () => {
      const password1 = 'Password1!';
      const password2 = 'Password2!';
      
      const hash1 = await hashPassword(password1);
      const hash2 = await hashPassword(password2);
      
      expect(await comparePassword(password1, hash2)).toBe(false);
      expect(await comparePassword(password2, hash1)).toBe(false);
    });

    it('should handle concurrent hashing operations', async () => {
      const passwords = Array.from({ length: 10 }, (_, i) => `Password${i}!`);
      
      const hashPromises = passwords.map(pwd => hashPassword(pwd));
      const hashes = await Promise.all(hashPromises);
      
      expect(hashes).toHaveLength(10);
      expect(new Set(hashes).size).toBe(10); // All hashes should be unique
      
      // Verify all hashes are valid
      for (let i = 0; i < passwords.length; i++) {
        const isValid = await comparePassword(passwords[i], hashes[i]);
        expect(isValid).toBe(true);
      }
    });
  });
});

describe('Auth Service - JWT Token Management', () => {
  describe('generateToken', () => {
    it('should generate a valid JWT token', () => {
      const { generateToken } = require('../../src/services/auth.service');
      const payload = {
        userId: '123e4567-e89b-12d3-a456-426614174000',
        email: 'test@example.com',
        role: 'user'
      };

      const token = generateToken(payload);
      
      expect(token).toBeDefined();
      expect(typeof token).toBe('string');
      expect(token.split('.')).toHaveLength(3); // JWT has 3 parts
    });

    it('should include correct payload in token', () => {
      const { generateToken, verifyToken } = require('../../src/services/auth.service');
      const payload = {
        userId: '123e4567-e89b-12d3-a456-426614174000',
        email: 'test@example.com',
        role: 'user'
      };

      const token = generateToken(payload);
      const decoded = verifyToken(token);
      
      expect(decoded.userId).toBe(payload.userId);
      expect(decoded.email).toBe(payload.email);
      expect(decoded.role).toBe(payload.role);
    });

    it('should set 1-hour expiration', () => {
      const { generateToken, verifyToken } = require('../../src/services/auth.service');
      const payload = {
        userId: '123e4567-e89b-12d3-a456-426614174000',
        email: 'test@example.com',
        role: 'user'
      };

      const token = generateToken(payload);
      const decoded = verifyToken(token);
      
      expect(decoded.exp).toBeDefined();
      expect(decoded.iat).toBeDefined();
      
      // Expiration should be approximately 1 hour (3600 seconds) from issued time
      const expirationDuration = decoded.exp - decoded.iat;
      expect(expirationDuration).toBe(3600);
    });

    it('should generate valid tokens consistently', () => {
      const { generateToken, verifyToken } = require('../../src/services/auth.service');
      const payload = {
        userId: '123e4567-e89b-12d3-a456-426614174000',
        email: 'test@example.com',
        role: 'user'
      };

      // Generate multiple tokens and verify they all work
      const token1 = generateToken(payload);
      const token2 = generateToken(payload);
      
      const decoded1 = verifyToken(token1);
      const decoded2 = verifyToken(token2);
      
      expect(decoded1.userId).toBe(payload.userId);
      expect(decoded2.userId).toBe(payload.userId);
    });
  });

  describe('verifyToken', () => {
    it('should verify a valid token', () => {
      const { generateToken, verifyToken } = require('../../src/services/auth.service');
      const payload = {
        userId: '123e4567-e89b-12d3-a456-426614174000',
        email: 'test@example.com',
        role: 'user'
      };

      const token = generateToken(payload);
      const decoded = verifyToken(token);
      
      expect(decoded).toBeDefined();
      expect(decoded.userId).toBe(payload.userId);
    });

    it('should throw error for invalid token', () => {
      const { verifyToken } = require('../../src/services/auth.service');
      const invalidToken = 'invalid.token.here';
      
      expect(() => verifyToken(invalidToken)).toThrow();
    });

    it('should throw error for malformed token', () => {
      const { verifyToken } = require('../../src/services/auth.service');
      const malformedToken = 'not-a-jwt-token';
      
      expect(() => verifyToken(malformedToken)).toThrow();
    });

    it('should throw error for tampered token', () => {
      const { generateToken, verifyToken } = require('../../src/services/auth.service');
      const payload = {
        userId: '123e4567-e89b-12d3-a456-426614174000',
        email: 'test@example.com',
        role: 'user'
      };

      const token = generateToken(payload);
      // Tamper with the token by changing a character
      const tamperedToken = token.slice(0, -5) + 'xxxxx';
      
      expect(() => verifyToken(tamperedToken)).toThrow();
    });
  });

  describe('Integration - Token Generation and Verification', () => {
    it('should handle complete token lifecycle', () => {
      const { generateToken, verifyToken } = require('../../src/services/auth.service');
      const payload = {
        userId: '123e4567-e89b-12d3-a456-426614174000',
        email: 'test@example.com',
        role: 'user'
      };

      // Generate token
      const token = generateToken(payload);
      expect(token).toBeDefined();

      // Verify token
      const decoded = verifyToken(token);
      expect(decoded.userId).toBe(payload.userId);
      expect(decoded.email).toBe(payload.email);
      expect(decoded.role).toBe(payload.role);
    });

    it('should handle multiple users with different roles', () => {
      const { generateToken, verifyToken } = require('../../src/services/auth.service');
      const users = [
        { userId: '111', email: 'user1@example.com', role: 'user' },
        { userId: '222', email: 'admin@example.com', role: 'admin' },
        { userId: '333', email: 'user2@example.com', role: 'user' }
      ];

      for (const user of users) {
        const token = generateToken(user);
        const decoded = verifyToken(token);
        
        expect(decoded.userId).toBe(user.userId);
        expect(decoded.email).toBe(user.email);
        expect(decoded.role).toBe(user.role);
      }
    });
  });
});
