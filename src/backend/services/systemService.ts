import { db } from '../../db';
import { systems } from '../../db/schema';
import { eq } from 'drizzle-orm';

export class SystemService {
  static async getAllSystems() {
    return await db.select().from(systems).all();
  }

  static async createSystem(name: string) {
    const result = await db.insert(systems).values({ name }).returning();
    return result[0];
  }

  static async updateSystemStatus(id: number, status: 'AVAILABLE' | 'OCCUPIED') {
    const result = await db
      .update(systems)
      .set({ status })
      .where(eq(systems.id, id))
      .returning();
    return result[0];
  }

  static async deleteSystem(id: number) {
    const result = await db.delete(systems).where(eq(systems.id, id)).returning();
    return result[0];
  }

  static async seedSystems() {
    const existing = await db.select().from(systems).all();
    if (existing.length === 0) {
      const initialSystems = Array.from({ length: 6 }, (_, i) => ({
        name: `TERMINAL-${i + 1}`,
        status: 'AVAILABLE' as const,
        ipAddress: `192.168.1.${100 + i}`,
        port: '8080'
      }));
      await db.insert(systems).values(initialSystems);
      console.log('Seeded 6 initial terminals');
    }
  }
}
