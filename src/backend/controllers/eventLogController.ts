import { Request, Response, Router } from 'express';
import { db } from '../../db';
import { eventLogs } from '../../db/schema';
import { desc } from 'drizzle-orm';
import { authenticateJWT } from '../security/authMiddleware';

const router = Router();
router.use(authenticateJWT);

router.get('/', async (req: Request, res: Response) => {
  try {
    const logs = await db.select().from(eventLogs).orderBy(desc(eventLogs.createdAt)).limit(100).all();
    res.json(logs);
  } catch (error) {
    console.error('Error fetching event logs:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

export const eventLogController = router;
