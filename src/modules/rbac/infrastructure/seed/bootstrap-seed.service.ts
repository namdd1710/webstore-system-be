import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectConnection } from '@nestjs/mongoose';
import { hash } from 'bcrypt';
import { isEmail } from 'class-validator';
import { Connection } from 'mongoose';
import { randomBytes } from 'node:crypto';
import { seed } from '../../application/seed';
import { MongooseSeedStore } from './mongoose-seed.store';
import { PERMISSION_SEED } from './permissions.seed';

@Injectable()
export class BootstrapSeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger(BootstrapSeedService.name);

  constructor(
    @InjectConnection() private readonly connection: Connection,
    private readonly config: ConfigService,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    await this.run();
  }

  async run() {
    const email = this.config
      .get<string>('SEED_ADMIN_EMAIL', 'admin@webstore.local')
      .trim()
      .toLowerCase();
    const name = this.config.get<string>('SEED_ADMIN_NAME', 'Super Admin').trim();
    const configuredPassword = this.config.get<string>('SEED_ADMIN_PASSWORD');
    const password = configuredPassword || randomBytes(24).toString('base64url');
    if (!isEmail(email) || !name || name.length > 100)
      throw new Error('Invalid SEED_ADMIN_EMAIL or SEED_ADMIN_NAME');
    if (password.length < 12 || Buffer.byteLength(password, 'utf8') > 72) {
      throw new Error(
        'SEED_ADMIN_PASSWORD must contain at least 12 characters and at most 72 UTF-8 bytes',
      );
    }
    const store = new MongooseSeedStore(this.connection);
    await store.ensureIndexes();
    const result = await seed(store, PERMISSION_SEED, {
      email,
      name,
      password,
      hashPassword: (value) => hash(value, 12),
    });
    if (result.adminCreated) {
      this.logger.log(`Created super admin: ${email}`);
      if (!configuredPassword)
        this.logger.warn(`Generated seed admin password (shown once): ${password}`);
    }
    return result;
  }
}
