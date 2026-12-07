import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { CatalogSeedService } from '../modules/themes/infrastructure/seed/catalog-seed.service';
import { SeedModule } from './seed.module';

async function main() {
  const app = await NestFactory.createApplicationContext(SeedModule);
  try {
    await app.get(CatalogSeedService).run();
  } finally {
    await app.close();
  }
}

void main().catch(() => {
  console.error('Seed failed. Check the MongoDB connection and seed configuration.');
  process.exitCode = 1;
});
