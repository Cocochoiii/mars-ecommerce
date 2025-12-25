// Test setup file
import dotenv from 'dotenv';

// Load test environment variables
dotenv.config({ path: '.env.test' });

// Set test environment
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-key-for-testing-only';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-key-for-testing';

// Increase timeout for async operations
jest.setTimeout(30000);

// Global teardown
afterAll(async () => {
  // Clean up any open handles
  await new Promise((resolve) => setTimeout(resolve, 500));
});
