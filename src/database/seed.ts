import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';

async function main() {
  const app = await NestFactory.createApplicationContext(AppModule);
  await app.close();
}

void main().catch(() => {
  console.error('Seed failed. Check the MongoDB connection and seed configuration.');
  process.exitCode = 1;
});
