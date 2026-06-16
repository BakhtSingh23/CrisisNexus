module.exports = {
  testEnvironment: 'node',
  verbose: true,
  collectCoverageFrom: [
    'controllers/**/*.js',
    'models/**/*.js',
    'routes/**/*.js',
    'middleware/**/*.js',
    'db.js',
    'server.js',
    '!**/node_modules/**'
  ],
  coverageThreshold: {
    global: {
      branches: 25,
      functions: 40,
      lines: 45,
      statements: 45
    }
  },
  testMatch: ['**/tests/**/*.test.js'],
  setupFilesAfterEnv: ['<rootDir>/tests/setup.js'],
  testTimeout: 30000,
  detectOpenHandles: true,
  maxWorkers: 1,
  forceExit: true
};
