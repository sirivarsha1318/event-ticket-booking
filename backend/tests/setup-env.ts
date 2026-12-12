import 'dotenv/config';

/**
 * Runs before every test file: points the app at the test database
 * so tests never touch real data.
 */
if (!process.env.TEST_DATABASE_URL) {
  throw new Error('TEST_DATABASE_URL must be set in backend/.env to run tests');
}
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
