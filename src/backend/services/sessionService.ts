import { db } from '../../db';
import { browsingSessions, systems, eventLogs } from '../../db/schema';
import { eq, and, isNull, desc } from 'drizzle-orm';
import { SettingsService } from './settingsService';

export class SessionService {
  static async startSession(systemId: number, customerName?: string, prepaidMinutes?: number) {
    // Check if system is available
    const system = await db.select().from(systems).where(eq(systems.id, systemId)).get();
    if (!system || system.status !== 'AVAILABLE') {
      throw new Error('System is not available');
    }

    // Update system status
    await db.update(systems).set({ status: 'OCCUPIED' }).where(eq(systems.id, systemId));

    // Create session
    const startTime = new Date().toISOString();
    const result = await db.insert(browsingSessions).values({
      systemId,
      customerName,
      prepaidMinutes,
      startTime,
      status: 'RUNNING'
    }).returning();
    
    // Log event
    let msg = `Session started on ${system.name} for ${customerName || 'Walk-in Customer'}`;
    if (prepaidMinutes) {
      msg += ` (${prepaidMinutes} mins)`;
    }
    
    await db.insert(eventLogs).values({
      type: 'INFO',
      message: msg
    });

    return result[0];
  }

  static async getActiveSessions() {
    return await db.select().from(browsingSessions).where(eq(browsingSessions.status, 'RUNNING')).all();
  }
  
  static async getClosedSessions() {
    return await db.select().from(browsingSessions)
      .where(eq(browsingSessions.status, 'COMPLETED'))
      .orderBy(desc(browsingSessions.endTime))
      .limit(50)
      .all();
  }

  static async updatePrints(sessionId: number, bwPrintCount: number, colorPrintCount: number) {
    const session = await db.select().from(browsingSessions).where(eq(browsingSessions.id, sessionId)).get();
    if (!session || session.status !== 'RUNNING') {
      throw new Error('Session not found or not running');
    }

    const bwSetting = await SettingsService.getSetting('bw_print_rate');
    const colorSetting = await SettingsService.getSetting('color_print_rate');
    
    const bwRate = bwSetting ? parseFloat(bwSetting.value) : 3;
    const colorRate = colorSetting ? parseFloat(colorSetting.value) : 20;

    const printCharge = (bwPrintCount * bwRate) + (colorPrintCount * colorRate);

    const result = await db.update(browsingSessions).set({
      bwPrintCount,
      colorPrintCount,
      printCharge
    }).where(eq(browsingSessions.id, sessionId)).returning();
    
    return result[0];
  }

  static async transferSession(sessionId: number, targetSystemId: number) {
    const session = await db.select().from(browsingSessions).where(eq(browsingSessions.id, sessionId)).get();
    if (!session || session.status !== 'RUNNING') {
      throw new Error('Session not found or not running');
    }

    const targetSystem = await db.select().from(systems).where(eq(systems.id, targetSystemId)).get();
    if (!targetSystem || targetSystem.status !== 'AVAILABLE') {
      throw new Error('Target system is not available');
    }

    const sourceSystemId = session.systemId;

    // Update the session's systemId
    await db.update(browsingSessions).set({
      systemId: targetSystemId
    }).where(eq(browsingSessions.id, sessionId));

    // Update systems' statuses
    await db.update(systems).set({ status: 'AVAILABLE' }).where(eq(systems.id, sourceSystemId));
    await db.update(systems).set({ status: 'OCCUPIED' }).where(eq(systems.id, targetSystemId));

    const sourceSystem = await db.select().from(systems).where(eq(systems.id, sourceSystemId)).get();

    // Log event
    await db.insert(eventLogs).values({
      type: 'INFO',
      message: `Session transferred from ${sourceSystem?.name} to ${targetSystem.name}`
    });

    return session;
  }

  static async previewBill(sessionId: number) {
    const session = await db.select().from(browsingSessions).where(eq(browsingSessions.id, sessionId)).get();
    if (!session || session.status !== 'RUNNING') {
      throw new Error('Session not found or already ended');
    }

    const endTime = new Date().toISOString();
    const start = new Date(session.startTime).getTime();
    const end = new Date(endTime).getTime();
    const minutes = Math.max(0, Math.ceil((end - start) / 60000));

    const rateSetting = await SettingsService.getSetting('browsing_rate_per_hour');
    const minSetting = await SettingsService.getSetting('min_browsing_charge');
    
    const ratePerHour = rateSetting ? parseFloat(rateSetting.value) : 40;
    const minCharge = minSetting ? parseFloat(minSetting.value) : 10;
    
    const blocks = Math.max(1, Math.ceil((minutes - 5) / 30));
    const calculatedCharge = blocks * (ratePerHour / 2);
    const browsingCharge = Math.max(minCharge, Math.ceil(calculatedCharge));
    
    const totalCharge = browsingCharge + session.printCharge;

    return {
      ...session,
      endTime,
      browsingCharge,
      totalCharge
    };
  }

  static async endSession(sessionId: number) {
    const session = await db.select().from(browsingSessions).where(eq(browsingSessions.id, sessionId)).get();
    if (!session || session.status !== 'RUNNING') {
      throw new Error('Session not found or already ended');
    }

    const endTime = new Date().toISOString();
    const start = new Date(session.startTime).getTime();
    const end = new Date(endTime).getTime();
    const minutes = Math.ceil((end - start) / 60000);

    const rateSetting = await SettingsService.getSetting('browsing_rate_per_hour');
    const minSetting = await SettingsService.getSetting('min_browsing_charge');
    
    const ratePerHour = rateSetting ? parseFloat(rateSetting.value) : 40;
    const minCharge = minSetting ? parseFloat(minSetting.value) : 10;
    
    const blocks = Math.max(1, Math.ceil((minutes - 5) / 30));
    const calculatedCharge = blocks * (ratePerHour / 2);
    const browsingCharge = Math.max(minCharge, Math.ceil(calculatedCharge));
    
    const totalCharge = browsingCharge + session.printCharge;

    const result = await db.update(browsingSessions).set({
      endTime,
      status: 'COMPLETED',
      browsingCharge,
      totalCharge
    }).where(eq(browsingSessions.id, sessionId)).returning();

    // Free the system
    await db.update(systems).set({ status: 'AVAILABLE' }).where(eq(systems.id, session.systemId));

    // Log event
    const system = await db.select().from(systems).where(eq(systems.id, session.systemId)).get();
    await db.insert(eventLogs).values({
      type: 'INFO',
      message: `Session ended on ${system?.name}. Total Charge: ${(await SettingsService.getSetting('currency_symbol'))?.value || '₹'}${totalCharge.toFixed(2)}`
    });

    return result[0];
  }
}
