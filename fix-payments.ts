import { db } from './src/db';
import { browsingSessions, orders, payments } from './src/db/schema';
import { eq, isNull } from 'drizzle-orm';

async function fix() {
  const allSessions = await db.select().from(browsingSessions).where(eq(browsingSessions.status, 'COMPLETED')).all();
  
  for (const session of allSessions) {
    const order = await db.select().from(orders).where(eq(orders.sessionId, session.id)).get();
    if (!order) {
      console.log(`Fixing session ${session.id} with charge ${session.totalCharge}`);
      const oResult = await db.insert(orders).values({
        type: 'BROWSING',
        sessionId: session.id,
        totalAmount: session.totalCharge,
        discountAmount: 0,
        finalAmount: session.totalCharge,
        status: 'PAID'
      }).returning();
      
      const newOrder = oResult[0];
      const timestamp = new Date().getTime().toString().slice(-6);
      await db.insert(payments).values({
        orderId: newOrder.id,
        amount: newOrder.finalAmount,
        method: 'CASH',
        invoiceNumber: `INV-CSH-${timestamp}-${newOrder.id}`,
      });
    }
  }
}
fix().then(() => console.log('Fixed!')).catch(console.error);
