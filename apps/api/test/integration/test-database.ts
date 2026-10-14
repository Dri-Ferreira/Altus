import 'dotenv/config';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../src/infrastructure/database/prisma/prisma.service';

const TEST_DATABASE_NAME = 'altus_test';

function parseDatabaseUrl(rawUrl: string): URL {
  try {
    return new URL(rawUrl);
  } catch {
    throw new Error('TEST_DATABASE_URL must be a valid database URL');
  }
}

function getDatabaseName(url: URL): string {
  return url.pathname.replace(/^\//, '');
}

function assertSafeTestDatabaseUrl(rawUrl: string): URL {
  const url = parseDatabaseUrl(rawUrl);

  if (getDatabaseName(url) !== TEST_DATABASE_NAME) {
    throw new Error('TEST_DATABASE_URL must point to database altus_test');
  }

  const developmentDatabaseUrlValue = process.env.DATABASE_URL;

  if (developmentDatabaseUrlValue !== undefined) {
    const developmentDatabaseUrl = parseDatabaseUrl(
      developmentDatabaseUrlValue,
    );

    if (
      developmentDatabaseUrl.hostname === url.hostname &&
      developmentDatabaseUrl.port === url.port &&
      developmentDatabaseUrl.pathname === url.pathname
    ) {
      throw new Error(
        'DATABASE_URL must not point to the same database as TEST_DATABASE_URL',
      );
    }
  }

  return url;
}

async function assertConnectedToTestDatabase(
  prismaService: PrismaService,
): Promise<void> {
  const result = await prismaService.$queryRaw<
    Array<{
      current_database: string;
    }>
  >`SELECT current_database() AS current_database`;

  if (result[0]?.current_database !== TEST_DATABASE_NAME) {
    throw new Error(
      'Refusing to run integration tests: connected database must be altus_test',
    );
  }
}

export function createTestPrismaService(): PrismaService {
  const testDatabaseUrl = process.env.TEST_DATABASE_URL;

  if (testDatabaseUrl === undefined) {
    throw new Error('TEST_DATABASE_URL is required');
  }

  assertSafeTestDatabaseUrl(testDatabaseUrl);

  return new PrismaService(
    new ConfigService({
      DATABASE_URL: testDatabaseUrl,
    }),
  );
}

export async function connectTestDatabase(
  prismaService: PrismaService,
): Promise<void> {
  await prismaService.$connect();

  try {
    await assertConnectedToTestDatabase(prismaService);
  } catch (error) {
    await prismaService.$disconnect();
    throw error;
  }
}

export async function disconnectTestDatabase(
  prismaService: PrismaService,
): Promise<void> {
  await prismaService.$disconnect();
}

export async function cleanupTestDatabase(
  prismaService: PrismaService,
): Promise<void> {
  await assertConnectedToTestDatabase(prismaService);

  await prismaService.sessionRefreshToken.deleteMany();
  await prismaService.session.deleteMany();
  await prismaService.workspaceMembership.deleteMany();
  await prismaService.workspace.deleteMany();
  await prismaService.user.deleteMany();
}
