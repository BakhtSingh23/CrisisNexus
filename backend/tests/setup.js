/**
 * Jest Setup File
 * Configure test environment before tests run
 */

// Set test environment
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-key-do-not-use-in-production';
process.env.JWT_EXPIRE = '7d';
process.env.PORT = 5001;

// Suppress console logs during tests (optional)
// Uncomment to reduce test output verbosity
// global.console = {
//   log: jest.fn(),
//   error: jest.fn(),
//   warn: jest.fn(),
//   info: jest.fn(),
//   debug: jest.fn(),
// };

// Set longer timeout for database operations
jest.setTimeout(30000);

// Global test setup
beforeAll(() => {
  console.log('\n');
});

// Global test teardown
afterAll(() => {
  console.log('\n');
});
