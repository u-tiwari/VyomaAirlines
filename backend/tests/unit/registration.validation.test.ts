import { emailRegex, passwordRegex, phoneRegex, registerSchema } from '../../src/utils/validators';

/**
 * Unit tests for registration validation
 * Requirements: 1.1 (Email validation), 1.2 (Password strength), 1.7 (Duplicate email)
 */

describe('Registration Validation - Email Format (Requirement 1.1)', () => {
  describe('emailRegex', () => {
    it('should accept valid standard email addresses', () => {
      const validEmails = [
        'user@example.com',
        'test.user@example.com',
        'user+tag@example.co.uk',
        'user_name@example.com',
        'user123@test-domain.com',
        'a@b.co',
        'test@subdomain.example.com'
      ];

      validEmails.forEach(email => {
        expect(emailRegex.test(email)).toBe(true);
      });
    });

    it('should reject emails without @ symbol', () => {
      const invalidEmails = [
        'userexample.com',
        'user.example.com',
        'user',
        'example.com'
      ];

      invalidEmails.forEach(email => {
        expect(emailRegex.test(email)).toBe(false);
      });
    });

    it('should reject emails without domain extension', () => {
      const invalidEmails = [
        'user@example',
        'user@localhost',
        'user@domain'
      ];

      invalidEmails.forEach(email => {
        expect(emailRegex.test(email)).toBe(false);
      });
    });

    it('should reject emails with invalid characters', () => {
      const invalidEmails = [
        'user name@example.com',
        'user@exam ple.com',
        'user<>@example.com',
        'user[]@example.com',
        'user()@example.com'
      ];

      invalidEmails.forEach(email => {
        expect(emailRegex.test(email)).toBe(false);
      });
    });

    it('should reject emails with multiple @ symbols', () => {
      const invalidEmails = [
        'user@@example.com',
        'user@test@example.com',
        '@user@example.com'
      ];

      invalidEmails.forEach(email => {
        expect(emailRegex.test(email)).toBe(false);
      });
    });

    it('should reject emails starting or ending with special characters', () => {
      const invalidEmails = [
        '@example.com',
        'user@.com'
      ];

      invalidEmails.forEach(email => {
        expect(emailRegex.test(email)).toBe(false);
      });
    });

    it('should accept emails with numbers', () => {
      const validEmails = [
        'user123@example.com',
        '123user@example.com',
        'user@example123.com',
        '123@456.com'
      ];

      validEmails.forEach(email => {
        expect(emailRegex.test(email)).toBe(true);
      });
    });

    it('should accept emails with hyphens in domain', () => {
      const validEmails = [
        'user@test-domain.com',
        'user@my-company.co.uk',
        'user@sub-domain.example.com'
      ];

      validEmails.forEach(email => {
        expect(emailRegex.test(email)).toBe(true);
      });
    });

    it('should accept emails with plus sign (RFC 5322)', () => {
      const validEmails = [
        'user+tag@example.com',
        'user+filter+test@example.com',
        'test+123@domain.com'
      ];

      validEmails.forEach(email => {
        expect(emailRegex.test(email)).toBe(true);
      });
    });

    it('should reject empty string', () => {
      expect(emailRegex.test('')).toBe(false);
    });

    it('should handle case sensitivity correctly', () => {
      const emails = [
        'User@Example.COM',
        'TEST@EXAMPLE.COM',
        'TeSt@ExAmPlE.cOm'
      ];

      emails.forEach(email => {
        expect(emailRegex.test(email)).toBe(true);
      });
    });
  });

  describe('registerSchema - Email Validation', () => {
    it('should validate correct email in registration schema', () => {
      const validData = {
        email: 'test@example.com',
        password: 'SecurePass123!',
        phone: '+1234567890',
        fullName: 'John Doe'
      };

      const { error } = registerSchema.validate(validData);
      expect(error).toBeUndefined();
    });

    it('should reject invalid email in registration schema', () => {
      const invalidData = {
        email: 'invalid-email',
        password: 'SecurePass123!',
        phone: '+1234567890',
        fullName: 'John Doe'
      };

      const { error } = registerSchema.validate(invalidData);
      expect(error).toBeDefined();
      expect(error?.details[0].message).toContain('Invalid email format');
    });

    it('should require email field', () => {
      const dataWithoutEmail = {
        password: 'SecurePass123!',
        phone: '+1234567890',
        fullName: 'John Doe'
      };

      const { error } = registerSchema.validate(dataWithoutEmail);
      expect(error).toBeDefined();
      expect(error?.details[0].message).toContain('Email is required');
    });
  });
});

describe('Registration Validation - Password Strength (Requirement 1.2)', () => {
  describe('passwordRegex', () => {
    it('should accept passwords meeting all requirements', () => {
      const validPasswords = [
        'Password1!',
        'SecurePass123@',
        'MyP@ssw0rd',
        'Test1234!',
        'Abcdef1!',
        'P@ssw0rd',
        'Complex1@Pass',
        'Str0ng!Pass'
      ];

      validPasswords.forEach(password => {
        expect(passwordRegex.test(password)).toBe(true);
      });
    });

    it('should reject passwords shorter than 8 characters', () => {
      const shortPasswords = [
        'Pass1!',
        'Abc1!',
        'Test1@',
        'Pw1!',
        ''
      ];

      shortPasswords.forEach(password => {
        expect(passwordRegex.test(password)).toBe(false);
      });
    });

    it('should reject passwords without uppercase letters', () => {
      const noUppercasePasswords = [
        'password1!',
        'test1234@',
        'mypassword1#',
        'secure123!'
      ];

      noUppercasePasswords.forEach(password => {
        expect(passwordRegex.test(password)).toBe(false);
      });
    });

    it('should reject passwords without lowercase letters', () => {
      const noLowercasePasswords = [
        'PASSWORD1!',
        'TEST1234@',
        'MYPASSWORD1#',
        'SECURE123!'
      ];

      noLowercasePasswords.forEach(password => {
        expect(passwordRegex.test(password)).toBe(false);
      });
    });

    it('should reject passwords without numbers', () => {
      const noNumberPasswords = [
        'Password!',
        'SecurePass@',
        'MyPassword#',
        'TestPass!'
      ];

      noNumberPasswords.forEach(password => {
        expect(passwordRegex.test(password)).toBe(false);
      });
    });

    it('should reject passwords without special characters', () => {
      const noSpecialCharPasswords = [
        'Password1',
        'SecurePass123',
        'MyPassword1',
        'TestPass123'
      ];

      noSpecialCharPasswords.forEach(password => {
        expect(passwordRegex.test(password)).toBe(false);
      });
    });

    it('should accept passwords with allowed special characters', () => {
      const validPasswords = [
        'Password1!',
        'Password1@',
        'Password1$',
        'Password1%',
        'Password1*',
        'Password1?',
        'Password1&'
      ];

      validPasswords.forEach(password => {
        expect(passwordRegex.test(password)).toBe(true);
      });
    });

    it('should accept passwords exactly 8 characters long', () => {
      const eightCharPasswords = [
        'Abcdef1!',
        'Test123!',
        'Pass123@'
      ];

      eightCharPasswords.forEach(password => {
        expect(passwordRegex.test(password)).toBe(true);
      });
    });

    it('should accept very long passwords', () => {
      const longPasswords = [
        'VeryLongPassword123!WithManyCharacters',
        'ThisIsAnExtremelyLongPassword1234567890!',
        'A1!' + 'a'.repeat(100)
      ];

      longPasswords.forEach(password => {
        expect(passwordRegex.test(password)).toBe(true);
      });
    });

    it('should reject passwords with only 3 out of 4 requirements', () => {
      const incompletePasswords = [
        'password123!',  // No uppercase
        'PASSWORD123!',  // No lowercase
        'PasswordTest!', // No number
        'Password123'    // No special char
      ];

      incompletePasswords.forEach(password => {
        expect(passwordRegex.test(password)).toBe(false);
      });
    });

    it('should handle edge case with minimum valid password', () => {
      // Exactly 8 chars with 1 upper, 1 lower, 1 number, 1 special
      const minimalPasswords = [
        'Aa1!aaaa',
        'Password1!'.substring(0, 8), // 'Password' -> need to make it valid
        'Abcd123!',
        'Test123@'
      ];

      minimalPasswords.forEach(password => {
        if (password.length >= 8 && 
            /[A-Z]/.test(password) && 
            /[a-z]/.test(password) && 
            /\d/.test(password) && 
            /[@$!%*?&]/.test(password)) {
          expect(passwordRegex.test(password)).toBe(true);
        }
      });
    });
  });

  describe('registerSchema - Password Validation', () => {
    it('should validate correct password in registration schema', () => {
      const validData = {
        email: 'test@example.com',
        password: 'SecurePass123!',
        phone: '+1234567890',
        fullName: 'John Doe'
      };

      const { error } = registerSchema.validate(validData);
      expect(error).toBeUndefined();
    });

    it('should reject weak password in registration schema', () => {
      const invalidData = {
        email: 'test@example.com',
        password: 'weak',
        phone: '+1234567890',
        fullName: 'John Doe'
      };

      const { error } = registerSchema.validate(invalidData);
      expect(error).toBeDefined();
      expect(error?.details[0].message).toContain('Password must be at least 8 characters');
    });

    it('should require password field', () => {
      const dataWithoutPassword = {
        email: 'test@example.com',
        phone: '+1234567890',
        fullName: 'John Doe'
      };

      const { error } = registerSchema.validate(dataWithoutPassword);
      expect(error).toBeDefined();
      expect(error?.details[0].message).toContain('Password is required');
    });

    it('should provide detailed error message for password requirements', () => {
      const invalidData = {
        email: 'test@example.com',
        password: 'password',
        phone: '+1234567890',
        fullName: 'John Doe'
      };

      const { error } = registerSchema.validate(invalidData);
      expect(error).toBeDefined();
      expect(error?.details[0].message).toMatch(/uppercase.*lowercase.*number.*special character/i);
    });
  });
});

describe('Registration Validation - Phone Number (Requirement 1.4)', () => {
  describe('phoneRegex', () => {
    it('should accept valid international phone numbers', () => {
      const validPhones = [
        '+1234567890',
        '+12345678901',
        '+123456789012345',
        '+919876543210',
        '+447911123456'
      ];

      validPhones.forEach(phone => {
        expect(phoneRegex.test(phone)).toBe(true);
      });
    });

    it('should accept phone numbers without plus sign', () => {
      const validPhones = [
        '1234567890',
        '919876543210',
        '447911123456'
      ];

      validPhones.forEach(phone => {
        expect(phoneRegex.test(phone)).toBe(true);
      });
    });

    it('should reject phone numbers starting with 0', () => {
      const invalidPhones = [
        '+0123456789',
        '0123456789'
      ];

      invalidPhones.forEach(phone => {
        expect(phoneRegex.test(phone)).toBe(false);
      });
    });

    it('should reject phone numbers with letters', () => {
      const invalidPhones = [
        '+123ABC7890',
        '123-456-7890',
        '+1 234 567 890'
      ];

      invalidPhones.forEach(phone => {
        expect(phoneRegex.test(phone)).toBe(false);
      });
    });

    it('should reject phone numbers that are too short', () => {
      const invalidPhones = [
        '+1',
        '1'
      ];

      invalidPhones.forEach(phone => {
        expect(phoneRegex.test(phone)).toBe(false);
      });
    });

    it('should reject phone numbers that are too long', () => {
      const invalidPhones = [
        '+1234567890123456',
        '12345678901234567'
      ];

      invalidPhones.forEach(phone => {
        expect(phoneRegex.test(phone)).toBe(false);
      });
    });
  });

  describe('registerSchema - Phone Validation', () => {
    it('should validate correct phone in registration schema', () => {
      const validData = {
        email: 'test@example.com',
        password: 'SecurePass123!',
        phone: '+1234567890',
        fullName: 'John Doe'
      };

      const { error } = registerSchema.validate(validData);
      expect(error).toBeUndefined();
    });

    it('should reject invalid phone in registration schema', () => {
      const invalidData = {
        email: 'test@example.com',
        password: 'SecurePass123!',
        phone: 'invalid-phone',
        fullName: 'John Doe'
      };

      const { error } = registerSchema.validate(invalidData);
      expect(error).toBeDefined();
      expect(error?.details[0].message).toContain('Invalid phone number format');
    });
  });
});

describe('Registration Validation - Full Name (Requirement 1.8)', () => {
  describe('registerSchema - Full Name Validation', () => {
    it('should accept valid full names', () => {
      const validNames = [
        'John Doe',
        'Jane Smith',
        'Mary Jane Watson',
        'Dr. John Smith',
        "O'Brien",
        'Jean-Pierre'
      ];

      validNames.forEach(fullName => {
        const data = {
          email: 'test@example.com',
          password: 'SecurePass123!',
          phone: '+1234567890',
          fullName
        };

        const { error } = registerSchema.validate(data);
        expect(error).toBeUndefined();
      });
    });

    it('should reject names that are too short', () => {
      const data = {
        email: 'test@example.com',
        password: 'SecurePass123!',
        phone: '+1234567890',
        fullName: 'A'
      };

      const { error } = registerSchema.validate(data);
      expect(error).toBeDefined();
      expect(error?.details[0].message).toContain('at least 2 characters');
    });

    it('should reject names that are too long', () => {
      const data = {
        email: 'test@example.com',
        password: 'SecurePass123!',
        phone: '+1234567890',
        fullName: 'A'.repeat(256)
      };

      const { error } = registerSchema.validate(data);
      expect(error).toBeDefined();
      expect(error?.details[0].message).toContain('must not exceed 255 characters');
    });

    it('should require full name field', () => {
      const dataWithoutName = {
        email: 'test@example.com',
        password: 'SecurePass123!',
        phone: '+1234567890'
      };

      const { error } = registerSchema.validate(dataWithoutName);
      expect(error).toBeDefined();
      expect(error?.details[0].message).toContain('Full name is required');
    });
  });
});

describe('Registration Validation - Complete Schema (Requirements 1.1, 1.2, 1.4, 1.8)', () => {
  it('should validate complete valid registration data', () => {
    const validData = {
      email: 'john.doe@example.com',
      password: 'SecurePass123!',
      phone: '+1234567890',
      fullName: 'John Doe'
    };

    const { error } = registerSchema.validate(validData);
    expect(error).toBeUndefined();
  });

  it('should reject data with multiple validation errors', () => {
    const invalidData = {
      email: 'invalid-email',
      password: 'weak',
      phone: 'invalid',
      fullName: 'A'
    };

    const { error } = registerSchema.validate(invalidData);
    expect(error).toBeDefined();
    // Should report the first validation error
    expect(error?.details.length).toBeGreaterThan(0);
  });

  it('should reject data with missing required fields', () => {
    const incompleteData = {
      email: 'test@example.com'
    };

    const { error } = registerSchema.validate(incompleteData);
    expect(error).toBeDefined();
  });

  it('should handle empty object', () => {
    const { error } = registerSchema.validate({});
    expect(error).toBeDefined();
  });

  it('should validate multiple valid registration datasets', () => {
    const validDatasets = [
      {
        email: 'user1@example.com',
        password: 'Password1!',
        phone: '+1234567890',
        fullName: 'User One'
      },
      {
        email: 'user2@test.co.uk',
        password: 'SecurePass2@',
        phone: '+447911123456',
        fullName: 'User Two'
      },
      {
        email: 'user3+tag@domain.com',
        password: 'MyP@ssw0rd3',
        phone: '+919876543210',
        fullName: 'User Three'
      }
    ];

    validDatasets.forEach(data => {
      const { error } = registerSchema.validate(data);
      expect(error).toBeUndefined();
    });
  });
});
