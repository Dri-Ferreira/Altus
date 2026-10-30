import { type INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import type { Server } from 'node:http';
import { PrismaService } from '../../../src/infrastructure/database/prisma/prisma.service';
import { AuthenticationModule } from '../../../src/modules/platform/authentication/authentication.module';

// Each application owns fresh in-memory throttling storage, with real limits.
export async function createAuthHttpApplication(
  prismaService: PrismaService,
): Promise<INestApplication<Server>> {
  const module = await Test.createTestingModule({
    imports: [
      ConfigModule.forRoot({
        isGlobal: true,
        ignoreEnvFile: true,
        skipProcessEnv: true,
        load: [() => ({ AUTH_COOKIE_SECURE: 'false' })],
      }),
      AuthenticationModule,
    ],
  })
    // This is the real, safely connected altus_test instance, not a mock.
    .overrideProvider(PrismaService)
    .useValue(prismaService)
    .compile();

  const app = module.createNestApplication<INestApplication<Server>>();
  app.use(cookieParser());
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.setGlobalPrefix('api/v1');
  app.enableCors({ credentials: true, origin: ['http://localhost:5173'] });
  await app.init();
  return app;
}
