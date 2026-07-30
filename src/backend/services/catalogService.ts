import { db } from '../../db';
import { services } from '../../db/schema';
import { eq } from 'drizzle-orm';

export class CatalogService {
  static async getAllServices() {
    return await db.select().from(services).all();
  }

  static async getActiveServices() {
    return await db.select().from(services).where(eq(services.isActive, true)).all();
  }

  static async createService(data: { name: string, type: string, price: number }) {
    const result = await db.insert(services).values(data).returning();
    return result[0];
  }

  static async updateService(id: number, data: { name?: string, type?: string, price?: number, isActive?: boolean }) {
    const result = await db.update(services).set(data).where(eq(services.id, id)).returning();
    return result[0];
  }

  static async deleteService(id: number) {
    const result = await db.delete(services).where(eq(services.id, id)).returning();
    return result[0];
  }

  static async seedServices() {
    const existing = await db.select().from(services).all();
    if (existing.length === 0) {
      const initialServices = [
        { name: 'BW Print', type: 'PRINT', price: 3 },
        { name: 'Color Print', type: 'PRINT', price: 20 },
        { name: 'WhatsApp Print', type: 'DOCUMENT', price: 10 },
        { name: 'Email Print', type: 'DOCUMENT', price: 10 },
        { name: 'Scanning', type: 'SCAN', price: 20 },
        { name: 'Passport Photos (8)', type: 'PHOTO', price: 50 },
        { name: 'PVC Card', type: 'DOCUMENT', price: 100 },
        { name: 'Spiral Binding', type: 'DOCUMENT', price: 30 },
      ];
      await db.insert(services).values(initialServices);
      console.log('Seeded initial direct services');
    }
  }
}
