import { db } from './src/db';
import { browsingSessions, payments, orders } from './src/db/schema';

async function run() {
  const sessions = await db.select().from(browsingSessions).all();
  console.log("Sessions:", sessions);
  
  const p = await db.select().from(payments).all();
  console.log("Payments:", p);

  const o = await db.select().from(orders).all();
  console.log("Orders:", o);
}
run();
