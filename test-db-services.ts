import { db } from './src/db'; import { services } from './src/db/schema'; async function run() { const s = await db.select().from(services).all(); console.log(s); } run();
