import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import type { Prisma } from '../generated/prisma/client';
import { settingDefinitions } from './setting-definitions';
import type {
  SettingKey,
  SettingValue,
  SettingValues,
} from './setting-definitions';

@Injectable()
export class SettingsService {
  constructor(private readonly prisma: PrismaService) {}

  async get<K extends SettingKey>(key: K): Promise<SettingValue<K>> {
    const values = await this.getMany([key]);
    return values[key];
  }

  /** Reads several settings with one query. */
  async getMany<K extends SettingKey>(
    keys: K[],
    client: Prisma.TransactionClient = this.prisma,
  ): Promise<SettingValues<K>> {
    const rows = await client.appSetting.findMany({
      where: { key: { in: keys } },
      select: { key: true, value: true },
    });
    const stored = new Map<string, unknown>(
      rows.map(({ key, value }) => [key, value]),
    );
    return Object.fromEntries(
      keys.map((key) => [
        key,
        stored.has(key)
          ? parseStoredValue(key, stored.get(key))
          : settingDefinitions[key].defaultValue,
      ]),
    ) as SettingValues<K>;
  }
}

/** Falling back to the default could silently open registration. */
function parseStoredValue(key: SettingKey, value: unknown): unknown {
  if (!settingDefinitions[key].isValid(value)) {
    throw new Error(`The stored value of setting "${key}" is invalid.`);
  }
  return value;
}
