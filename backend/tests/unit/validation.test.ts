import { validate, registerInputSchema, loginInputSchema } from '../../src/services/ValidationService';
import { ValidationError } from '../../src/utils/errors';

describe('ValidationService', () => {
  describe('registerInputSchema', () => {
    it('should validate a correct registration input', () => {
      const validInput = {
        email: 'test@example.com',
        password: 'Test@123456',
        firstName: 'John',
        lastName: 'Doe',
      };

      const result = validate(registerInputSchema, validInput);
      expect(result).toEqual(validInput);
    });

    it('should reject invalid email', () => {
      const invalidInput = {
        email: 'invalid-email',
        password: 'Test@123456',
        firstName: 'John',
        lastName: 'Doe',
      };

      expect(() => validate(registerInputSchema, invalidInput)).toThrow(ValidationError);
    });

    it('should reject weak password', () => {
      const invalidInput = {
        email: 'test@example.com',
        password: 'weak',
        firstName: 'John',
        lastName: 'Doe',
      };

      expect(() => validate(registerInputSchema, invalidInput)).toThrow(ValidationError);
    });

    it('should reject missing required fields', () => {
      const invalidInput = {
        email: 'test@example.com',
      };

      expect(() => validate(registerInputSchema, invalidInput)).toThrow(ValidationError);
    });
  });

  describe('loginInputSchema', () => {
    it('should validate a correct login input', () => {
      const validInput = {
        email: 'test@example.com',
        password: 'anypassword',
      };

      const result = validate(loginInputSchema, validInput);
      expect(result).toEqual(validInput);
    });

    it('should reject invalid email', () => {
      const invalidInput = {
        email: 'not-an-email',
        password: 'password',
      };

      expect(() => validate(loginInputSchema, invalidInput)).toThrow(ValidationError);
    });

    it('should reject empty password', () => {
      const invalidInput = {
        email: 'test@example.com',
        password: '',
      };

      expect(() => validate(loginInputSchema, invalidInput)).toThrow(ValidationError);
    });
  });
});

describe('Error Classes', () => {
  it('should create ValidationError with correct properties', () => {
    const errors = { email: 'Invalid email', password: 'Too short' };
    const error = new ValidationError(errors);

    expect(error.message).toBe('Validation failed');
    expect(error.statusCode).toBe(400);
    expect(error.code).toBe('VALIDATION_ERROR');
    expect(error.errors).toEqual(errors);
  });
});
