import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

// Common Audit Fields
const timestamps = {
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: text('updated_at').default(sql`CURRENT_TIMESTAMP`).notNull(),
};

// Phase 1: Database Design (Normalized Schema)

export const users = sqliteTable('users', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  username: text('username').notNull().unique(),
  password: text('password').notNull(),
  role: text('role').notNull().default('OWNER'),
  ...timestamps
});

export const systems = sqliteTable('systems', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull().unique(), // SYS-01, SYS-02...
  status: text('status').notNull().default('AVAILABLE'), // 'AVAILABLE' | 'OCCUPIED'
  ipAddress: text('ip_address').notNull().default('192.168.1.x'),
  port: text('port').notNull().default('8080'),
  ...timestamps
});

export const settings = sqliteTable('settings', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  key: text('key').notNull().unique(), // e.g., 'browsing_30m_price', 'discount_threshold'
  value: text('value').notNull(),
  description: text('description'),
  ...timestamps
});

export const services = sqliteTable('services', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(), // 'BW Print', 'Scanning', etc.
  type: text('type').notNull(), // 'PRINT' | 'SCAN' | 'DOCUMENT'
  price: real('price').notNull(),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  ...timestamps
});

export const browsingSessions = sqliteTable('browsing_sessions', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  systemId: integer('system_id').references(() => systems.id).notNull(),
  customerName: text('customer_name'),
  prepaidMinutes: integer('prepaid_minutes'),
  startTime: text('start_time').notNull(), // ISO Date String
  endTime: text('end_time'),
  status: text('status').notNull().default('RUNNING'), // 'RUNNING' | 'PAUSED' | 'COMPLETED'
  bwPrintCount: integer('bw_print_count').notNull().default(0),
  colorPrintCount: integer('color_print_count').notNull().default(0),
  browsingCharge: real('browsing_charge').notNull().default(0),
  printCharge: real('print_charge').notNull().default(0),
  totalCharge: real('total_charge').notNull().default(0),
  ...timestamps
});

export const orders = sqliteTable('orders', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  type: text('type').notNull(), // 'BROWSING' | 'DIRECT_SERVICE'
  sessionId: integer('session_id').references(() => browsingSessions.id),
  totalAmount: real('total_amount').notNull(),
  discountAmount: real('discount_amount').notNull().default(0),
  finalAmount: real('final_amount').notNull(),
  status: text('status').notNull().default('PENDING'), // 'PENDING' | 'PAID'
  ...timestamps
});

export const orderItems = sqliteTable('order_items', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  orderId: integer('order_id').references(() => orders.id).notNull(),
  serviceId: integer('service_id').references(() => services.id).notNull(),
  quantity: integer('quantity').notNull(),
  price: real('price').notNull(), // price at the time of order
  subtotal: real('subtotal').notNull(),
  ...timestamps
});

export const payments = sqliteTable('payments', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  orderId: integer('order_id').references(() => orders.id).notNull(),
  amount: real('amount').notNull(),
  method: text('method').notNull(), // 'CASH' | 'UPI'
  invoiceNumber: text('invoice_number').notNull().unique(),
  paymentDate: text('payment_date').default(sql`CURRENT_TIMESTAMP`).notNull(),
  ...timestamps
});

export const eventLogs = sqliteTable('event_logs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  type: text('type').notNull(), // 'INFO' | 'WARNING' | 'ERROR'
  message: text('message').notNull(),
  ...timestamps
});
