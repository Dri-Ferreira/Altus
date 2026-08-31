import 'dotenv/config';
import { defineConfig } from 'prisma/config';

const TEST_DATABASE_NAME = 'altus_test';

function parseDatabaseUrl(rawUrl: string): URL {
  try {
    return new URL(rawUrl);
  } catch {
    throw new Error('TEST_DATABASE_URL must be a valid database URL');
  }
}

function getDatabaseName(url: URL): string {
  const databaseName = url.pathname.replace(/^\//, '');

  if (databaseName.length === 0) {
    throw new Error('TEST_DATABASE_URL must include a database name');
  }

  return databaseName;
}

function assertSafeTestDatabaseUrls(testDatabaseUrl: URL): void {
  if (getDatabaseName(testDatabaseUrl) !== TEST_DATABASE_NAME) {
    throw new Error('TEST_DATABASE_URL must point to database altus_test');
  }

  const developmentDatabaseUrlValue = process.env.DATABASE_URL;

  if (developmentDatabaseUrlValue === undefined) {
    return;
  }

  const developmentDatabaseUrl = parseDatabaseUrl(developmentDatabaseUrlValue);

  if (
    developmentDatabaseUrl.hostname === testDatabaseUrl.hostname &&
    developmentDatabaseUrl.port === testDatabaseUrl.port &&
    developmentDatabaseUrl.pathname === testDatabaseUrl.pathname
  ) {
    throw new Error(
      'DATABASE_URL must not point to the same database as TEST_DATABASE_URL',
    );
  }
}

const testDatabaseUrlValue = process.env.TEST_DATABASE_URL;

if (testDatabaseUrlValue === undefined) {
  throw new Error('TEST_DATABASE_URL is required');
}

const testDatabaseUrl = parseDatabaseUrl(testDatabaseUrlValue);

assertSafeTestDatabaseUrls(testDatabaseUrl);

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url: testDatabaseUrl.toString(),
  },
});
