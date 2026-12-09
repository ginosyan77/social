// Tests run against the running site: start it first with `pnpm dev`.
export default {
    testEnvironment: 'node',
    globalSetup: '<rootDir>/tests/global-setup.mjs',
    transform: {},
    testMatch: ['<rootDir>/tests/**/*.test.mjs'],
    moduleFileExtensions: ['mjs', 'js', 'json'],
    testTimeout: 60000,
    verbose: true,
}
