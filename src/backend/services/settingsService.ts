import { db } from '../../db';
import { settings } from '../../db/schema';
import { eq } from 'drizzle-orm';

export class SettingsService {
  static async getAllSettings() {
    return await db.select().from(settings).all();
  }

  static async getSetting(key: string) {
    return await db.select().from(settings).where(eq(settings.key, key)).get();
  }

  static async upsertSetting(key: string, value: string, description?: string) {
    const existing = await this.getSetting(key);
    if (existing) {
      return await db.update(settings)
        .set({ value, description })
        .where(eq(settings.key, key))
        .returning();
    } else {
      return await db.insert(settings)
        .values({ key, value, description })
        .returning();
    }
  }

  static async seedSettings() {
    const existing = await db.select().from(settings).all();
    if (existing.length === 0) {
      const defaultSettings = [
        { key: 'browsing_rate_per_hour', value: '20', description: 'Hourly rate for PC browsing' },
        { key: 'min_browsing_charge', value: '10', description: 'Minimum charge for any browsing session' },
        { key: 'cafe_name', value: 'CyberPark', description: 'Name of the cyber cafe' },
        { key: 'currency_symbol', value: '₹', description: 'Business Currency Symbol' }
      ];
      await db.insert(settings).values(defaultSettings);
      console.log('Seeded default settings');
    }
  }
}
