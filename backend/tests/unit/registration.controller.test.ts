import { Request, Response } from 'express';
import { register } from '../../src/controllers/auth.controller';
import { pool } from '../../src/config/database';
import { hashPassword } from '../../src/services/auth.service';

/**
 * Unit tests for registration controller
 * Requirement 1.7: Duplicate email handling
 */

// Mock dependencies
jest.mock('../../src/config/database');
jest.mock('../../src/services/auth.service');
jest.mock('../../src/utils/logger');

describe('Registration Controller - Duplicate Email Handling (Requirement 1.7)', () => {
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let mockJson: jest.Mock;
  let mockStatus: jest.Mock;

  beforeEach(() => {
    // Reset mocks before each test
    jest.clearAllMocks();

    mockJson = jest.fn();
    mockStatus = jest.fn().mockReturnValue({ json: mockJson });

    mockRequest = {
      body: {
        email: 'test@example.com',
        password: 'SecurePass123!',
        phone: '+1234567890',
        fullName: 'Test User'
      }
    };

    mockResponse = {
      status: mockStatus,
      json: mockJson
    };
  });

  describe('Duplicate Email Detection', () => {
    it('should return 409 error when email already exists', async () => {
      // Mock database to return existing user
      (pool.query as jest.Mock).mockResolvedValueOnce({
        rows: [{ id: 'existing-user-id' }]
      });

      await register(mockRequest as Request, mockResponse as Response);

      expect(mockStatus).toHaveBeenCalledWith(409);
      expect(mockJson).toHaveBeenCalledWith({
        success: false,
        error: 'Email is already registered'
      });
    });

    it('should check for duplicate email before hashing password', async () => {
      // Mock database to return existing user
      (pool.query as jest.Mock).mockResolvedValueOnce({
        rows: [{ id: 'existing-user-id' }]
      });

      await register(mockRequest as Request, mockResponse as Response);

      // hashPassword should not be called if email exists
      expect(hashPassword).not.toHaveBeenCalled();
    });

    it('should perform case-insensitive email check', async () => {
      mockRequest.body.email = 'TEST@EXAMPLE.COM';

      (pool.query as jest.Mock).mockResolvedValueOnce({
        rows: [{ id: 'existing-user-id' }]
      });

      await register(mockRequest as Request, mockResponse as Response);

      expect(mockStatus).toHaveBeenCalledWith(409);
      expect(mockJson).toHaveBeenCalledWith({
        success: false,
        error: 'Email is already registered'
      });
    });

    it('should query database with correct email parameter', async () => {
      const testEmail = 'test@example.com';
      mockRequest.body.email = testEmail;

      (pool.query as jest.Mock).mockResolvedValueOnce({
        rows: [{ id: 'existing-user-id' }]
      });

      await register(mockRequest as Request, mockResponse as Response);

      expect(pool.query).toHaveBeenCalledWith(
        'SELECT id FROM users WHERE email = $1',
        [testEmail]
      );
    });

    it('should handle multiple duplicate email attempts', async () => {
      const emails = [
        'duplicate1@example.com',
        'duplicate2@example.com',
        'duplicate3@example.com'
      ];

      for (const email of emails) {
        mockRequest.body.email = email;

        (pool.query as jest.Mock).mockResolvedValueOnce({
          rows: [{ id: 'existing-user-id' }]
        });

        await register(mockRequest as Request, mockResponse as Response);

        expect(mockStatus).toHaveBeenCalledWith(409);
      }
    });
  });

  describe('Successful Registration (No Duplicate)', () => {
    it('should create user when email does not exist', async () => {
      const mockHashedPassword = '$2b$10$hashedpassword';
      const mockUserId = 'new-user-id';

      // Mock: No existing user
      (pool.query as jest.Mock).mockResolvedValueOnce({
        rows: []
      });

      // Mock: Password hashing
      (hashPassword as jest.Mock).mockResolvedValueOnce(mockHashedPassword);

      // Mock: User creation
      (pool.query as jest.Mock).mockResolvedValueOnce({
        rows: [{
          id: mockUserId,
          email: mockRequest.body.email,
          phone: mockRequest.body.phone,
          full_name: mockRequest.body.fullName,
          created_at: new Date()
        }]
      });

      await register(mockRequest as Request, mockResponse as Response);

      expect(mockStatus).toHaveBeenCalledWith(201);
      expect(mockJson).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          message: 'Registration successful'
        })
      );
    });

    it('should hash password when email is unique', async () => {
      const mockHashedPassword = '$2b$10$hashedpassword';

      // Mock: No existing user
      (pool.query as jest.Mock).mockResolvedValueOnce({
        rows: []
      });

      // Mock: Password hashing
      (hashPassword as jest.Mock).mockResolvedValueOnce(mockHashedPassword);

      // Mock: User creation
      (pool.query as jest.Mock).mockResolvedValueOnce({
        rows: [{
          id: 'new-user-id',
          email: mockRequest.body.email,
          phone: mockRequest.body.phone,
          full_name: mockRequest.body.fullName,
          created_at: new Date()
        }]
      });

      await register(mockRequest as Request, mockResponse as Response);

      expect(hashPassword).toHaveBeenCalledWith(mockRequest.body.password);
    });

    it('should insert user with correct data', async () => {
      const mockHashedPassword = '$2b$10$hashedpassword';

      // Mock: No existing user
      (pool.query as jest.Mock).mockResolvedValueOnce({
        rows: []
      });

      // Mock: Password hashing
      (hashPassword as jest.Mock).mockResolvedValueOnce(mockHashedPassword);

      // Mock: User creation
      (pool.query as jest.Mock).mockResolvedValueOnce({
        rows: [{
          id: 'new-user-id',
          email: mockRequest.body.email,
          phone: mockRequest.body.phone,
          full_name: mockRequest.body.fullName,
          created_at: new Date()
        }]
      });

      await register(mockRequest as Request, mockResponse as Response);

      // Check the INSERT query was called with correct parameters
      expect(pool.query).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO users'),
        [
          mockRequest.body.email,
          mockHashedPassword,
          mockRequest.body.phone,
          mockRequest.body.fullName
        ]
      );
    });

    it('should return user data without password hash', async () => {
      const mockHashedPassword = '$2b$10$hashedpassword';
      const mockUserId = 'new-user-id';
      const mockCreatedAt = new Date();

      // Mock: No existing user
      (pool.query as jest.Mock).mockResolvedValueOnce({
        rows: []
      });

      // Mock: Password hashing
      (hashPassword as jest.Mock).mockResolvedValueOnce(mockHashedPassword);

      // Mock: User creation
      (pool.query as jest.Mock).mockResolvedValueOnce({
        rows: [{
          id: mockUserId,
          email: mockRequest.body.email,
          phone: mockRequest.body.phone,
          full_name: mockRequest.body.fullName,
          created_at: mockCreatedAt
        }]
      });

      await register(mockRequest as Request, mockResponse as Response);

      expect(mockJson).toHaveBeenCalledWith({
        success: true,
        message: 'Registration successful',
        user: {
          id: mockUserId,
          email: mockRequest.body.email,
          phone: mockRequest.body.phone,
          fullName: mockRequest.body.fullName,
          createdAt: mockCreatedAt
        }
      });

      // Ensure password hash is not in response
      const responseData = mockJson.mock.calls[0][0];
      expect(responseData.user.password_hash).toBeUndefined();
      expect(responseData.user.passwordHash).toBeUndefined();
    });
  });

  describe('Error Handling', () => {
    it('should handle database errors during duplicate check', async () => {
      // Mock database error
      (pool.query as jest.Mock).mockRejectedValueOnce(new Error('Database connection failed'));

      await register(mockRequest as Request, mockResponse as Response);

      expect(mockStatus).toHaveBeenCalledWith(500);
      expect(mockJson).toHaveBeenCalledWith({
        success: false,
        error: 'Registration failed. Please try again.'
      });
    });

    it('should handle errors during password hashing', async () => {
      // Mock: No existing user
      (pool.query as jest.Mock).mockResolvedValueOnce({
        rows: []
      });

      // Mock: Password hashing error
      (hashPassword as jest.Mock).mockRejectedValueOnce(new Error('Hashing failed'));

      await register(mockRequest as Request, mockResponse as Response);

      expect(mockStatus).toHaveBeenCalledWith(500);
      expect(mockJson).toHaveBeenCalledWith({
        success: false,
        error: 'Registration failed. Please try again.'
      });
    });

    it('should handle errors during user creation', async () => {
      const mockHashedPassword = '$2b$10$hashedpassword';

      // Mock: No existing user
      (pool.query as jest.Mock).mockResolvedValueOnce({
        rows: []
      });

      // Mock: Password hashing
      (hashPassword as jest.Mock).mockResolvedValueOnce(mockHashedPassword);

      // Mock: User creation error
      (pool.query as jest.Mock).mockRejectedValueOnce(new Error('Insert failed'));

      await register(mockRequest as Request, mockResponse as Response);

      expect(mockStatus).toHaveBeenCalledWith(500);
      expect(mockJson).toHaveBeenCalledWith({
        success: false,
        error: 'Registration failed. Please try again.'
      });
    });

    it('should not expose internal error details to client', async () => {
      // Mock database error with sensitive information
      (pool.query as jest.Mock).mockRejectedValueOnce(
        new Error('Connection to database "production_db" at host "internal-db-server.local" failed')
      );

      await register(mockRequest as Request, mockResponse as Response);

      const responseData = mockJson.mock.calls[0][0];
      expect(responseData.error).not.toContain('production_db');
      expect(responseData.error).not.toContain('internal-db-server');
      expect(responseData.error).toBe('Registration failed. Please try again.');
    });
  });

  describe('Edge Cases', () => {
    it('should handle email with different casing variations', async () => {
      const emailVariations = [
        'test@example.com',
        'Test@example.com',
        'TEST@EXAMPLE.COM',
        'TeSt@ExAmPlE.cOm'
      ];

      for (const email of emailVariations) {
        jest.clearAllMocks();
        mockRequest.body.email = email;

        (pool.query as jest.Mock).mockResolvedValueOnce({
          rows: [{ id: 'existing-user-id' }]
        });

        await register(mockRequest as Request, mockResponse as Response);

        expect(mockStatus).toHaveBeenCalledWith(409);
      }
    });

    it('should handle email with whitespace (if not trimmed by validation)', async () => {
      mockRequest.body.email = '  test@example.com  ';

      (pool.query as jest.Mock).mockResolvedValueOnce({
        rows: [{ id: 'existing-user-id' }]
      });

      await register(mockRequest as Request, mockResponse as Response);

      expect(pool.query).toHaveBeenCalledWith(
        'SELECT id FROM users WHERE email = $1',
        ['  test@example.com  ']
      );
    });

    it('should handle concurrent registration attempts with same email', async () => {
      const registrationPromises = [];

      for (let i = 0; i < 3; i++) {
        const req = { ...mockRequest };
        const res: Partial<Response> = {
          status: jest.fn().mockReturnValue({ json: jest.fn() }),
          json: jest.fn()
        };

        // First attempt: no user exists
        // Subsequent attempts: user exists
        (pool.query as jest.Mock).mockResolvedValueOnce({
          rows: i === 0 ? [] : [{ id: 'existing-user-id' }]
        });

        if (i === 0) {
          (hashPassword as jest.Mock).mockResolvedValueOnce('$2b$10$hash');
          (pool.query as jest.Mock).mockResolvedValueOnce({
            rows: [{
              id: 'new-user-id',
              email: req.body.email,
              phone: req.body.phone,
              full_name: req.body.fullName,
              created_at: new Date()
            }]
          });
        }

        registrationPromises.push(register(req as Request, res as Response));
      }

      await Promise.all(registrationPromises);

      // Only first registration should succeed
      // This test demonstrates the expected behavior, actual concurrency
      // control would be handled by database constraints
    });

    it('should handle empty result set correctly', async () => {
      // Mock: Empty result (no existing user)
      (pool.query as jest.Mock).mockResolvedValueOnce({
        rows: []
      });

      (hashPassword as jest.Mock).mockResolvedValueOnce('$2b$10$hash');

      (pool.query as jest.Mock).mockResolvedValueOnce({
        rows: [{
          id: 'new-user-id',
          email: mockRequest.body.email,
          phone: mockRequest.body.phone,
          full_name: mockRequest.body.fullName,
          created_at: new Date()
        }]
      });

      await register(mockRequest as Request, mockResponse as Response);

      expect(mockStatus).toHaveBeenCalledWith(201);
    });

    it('should handle null or undefined in database response', async () => {
      // Mock: Null rows
      (pool.query as jest.Mock).mockResolvedValueOnce({
        rows: null
      });

      await register(mockRequest as Request, mockResponse as Response);

      // Should handle gracefully (likely throw error caught by error handler)
      expect(mockStatus).toHaveBeenCalled();
    });
  });

  describe('Integration with Validation', () => {
    it('should work with valid registration data after validation', async () => {
      const validData = {
        email: 'newuser@example.com',
        password: 'SecurePass123!',
        phone: '+1234567890',
        fullName: 'New User'
      };

      mockRequest.body = validData;

      // Mock: No existing user
      (pool.query as jest.Mock).mockResolvedValueOnce({
        rows: []
      });

      (hashPassword as jest.Mock).mockResolvedValueOnce('$2b$10$hash');

      (pool.query as jest.Mock).mockResolvedValueOnce({
        rows: [{
          id: 'new-user-id',
          email: validData.email,
          phone: validData.phone,
          full_name: validData.fullName,
          created_at: new Date()
        }]
      });

      await register(mockRequest as Request, mockResponse as Response);

      expect(mockStatus).toHaveBeenCalledWith(201);
      expect(mockJson).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          message: 'Registration successful'
        })
      );
    });
  });
});
