import { db } from '../../db';
import { orders, orderItems, payments } from '../../db/schema';
import { eq } from 'drizzle-orm';

interface OrderItemPayload {
  serviceId: number;
  quantity: number;
  price: number;
  subtotal: number;
}

export class OrderService {
  static async createOrder(data: {
    type: string;
    sessionId?: number;
    totalAmount: number;
    discountAmount: number;
    finalAmount: number;
    items?: OrderItemPayload[];
  }) {
    // Start transaction to insert order and items
    return await db.transaction(async (tx) => {
      const result = await tx.insert(orders).values({
        type: data.type,
        sessionId: data.sessionId,
        totalAmount: data.totalAmount,
        discountAmount: data.discountAmount,
        finalAmount: data.finalAmount,
        status: 'PENDING'
      }).returning();
      
      const order = result[0];

      if (data.items && data.items.length > 0) {
        const orderItemsToInsert = data.items.map(item => ({
          orderId: order.id,
          serviceId: item.serviceId,
          quantity: item.quantity,
          price: item.price,
          subtotal: item.subtotal
        }));
        await tx.insert(orderItems).values(orderItemsToInsert);
      }
      
      return order;
    });
  }

  static async payOrder(orderId: number, paymentMethod: string) {
    return await db.transaction(async (tx) => {
      const order = await tx.select().from(orders).where(eq(orders.id, orderId)).get();
      if (!order) throw new Error("Order not found");
      if (order.status === 'PAID') throw new Error("Order already paid");

      // Generate invoice number
      const prefix = paymentMethod === 'UPI' ? 'UPI' : 'CSH';
      const timestamp = new Date().getTime().toString().slice(-6);
      const invoiceNumber = `INV-${prefix}-${timestamp}-${orderId}`;

      const paymentResult = await tx.insert(payments).values({
        orderId,
        amount: order.finalAmount,
        method: paymentMethod,
        invoiceNumber
      }).returning();

      await tx.update(orders).set({ status: 'PAID' }).where(eq(orders.id, orderId));

      return {
        order: { ...order, status: 'PAID' },
        payment: paymentResult[0]
      };
    });
  }

  static async getOrders() {
    return await db.select().from(orders).all();
  }

  static async getPayments() {
    return await db.select().from(payments).all();
  }

  static async getDailyRevenue(days: number = 7) {
    const allPayments = await db.select().from(payments).all();
    const revenueByDate: Record<string, number> = {};
    
    // Initialize last 'days' days with 0
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      revenueByDate[dateStr] = 0;
    }

    // Add up payments
    for (const p of allPayments) {
      if (!p.paymentDate) continue;
      // SQLite returns paymentDate like '2026-07-29 13:37:47' or '2026-07-29T13:37:47'
      // Try to parse just the date part safely
      let dateStr = '';
      if (p.paymentDate.includes('T')) {
        dateStr = p.paymentDate.split('T')[0];
      } else if (p.paymentDate.includes(' ')) {
        dateStr = p.paymentDate.split(' ')[0];
      } else {
        dateStr = p.paymentDate;
      }
      
      if (revenueByDate[dateStr] !== undefined) {
        revenueByDate[dateStr] += p.amount;
      }
    }

    return Object.entries(revenueByDate).map(([date, revenue]) => ({
      date,
      revenue
    }));
  }
}
