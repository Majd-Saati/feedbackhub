import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import {
  settingDefinitions,
  SettingKey,
  SettingValue,
} from './setting-definitions';

@Injectable()
export class SettingsService {
  constructor(private readonly prisma: PrismaService) {}

  async get<K extends SettingKey>(key: K): Promise<SettingValue<K>> {
    const { defaultValue, isValid } = settingDefinitions[key];
    const stored = await this.prisma.appSetting.findUnique({ where: { key } });
    if (!stored) return defaultValue;

    // Falling back to the default could silently open registration.
    if (!isValid(stored.value)) {
      throw new Error(`The stored value of setting "${key}" is invalid.`);
    }
    return stored.value;
  }
}
