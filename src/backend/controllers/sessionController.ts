import { Request, Response, Router } from 'express';
import { SessionService } from '../services/sessionService';
import { authenticateJWT } from '../security/authMiddleware';

const router = Router();
router.use(authenticateJWT);

router.get('/active', async (req: Request, res: Response) => {
  try {
    const activeSessions = await SessionService.getActiveSessions();
    res.json(activeSessions);
  } catch (error) {
    console.error('Error fetching sessions:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

router.get('/closed', async (req: Request, res: Response) => {
  try {
    const closedSessions = await SessionService.getClosedSessions();
    res.json(closedSessions);
  } catch (error) {
    console.error('Error fetching closed sessions:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

router.post('/start', async (req: Request, res: Response) => {
  try {
    const { systemId, customerName, prepaidMinutes } = req.body;
    if (!systemId) {
      res.status(400).json({ message: 'systemId is required' });
      return;
    }
    const session = await SessionService.startSession(systemId, customerName, prepaidMinutes);
    res.status(201).json(session);
  } catch (error: any) {
    console.error('Error starting session:', error);
    res.status(400).json({ message: error.message });
  }
});

router.post('/:id/prints', async (req: Request, res: Response) => {
  try {
    const sessionId = parseInt(req.params.id as string);
    const { bwPrintCount, colorPrintCount } = req.body;
    const session = await SessionService.updatePrints(sessionId, bwPrintCount, colorPrintCount);
    res.json(session);
  } catch (error: any) {
    console.error('Error updating prints:', error);
    res.status(400).json({ message: error.message });
  }
});

router.post('/:id/transfer', async (req: Request, res: Response) => {
  try {
    const sessionId = parseInt(req.params.id as string);
    const { targetSystemId } = req.body;
    if (!targetSystemId) {
      res.status(400).json({ message: 'targetSystemId is required' });
      return;
    }
    const session = await SessionService.transferSession(sessionId, targetSystemId);
    res.json(session);
  } catch (error: any) {
    console.error('Error transferring session:', error);
    res.status(400).json({ message: error.message });
  }
});

router.get('/:id/preview-bill', async (req: Request, res: Response) => {
  try {
    const sessionId = parseInt(req.params.id as string);
    const session = await SessionService.previewBill(sessionId);
    res.json(session);
  } catch (error: any) {
    console.error('Error previewing bill:', error);
    res.status(400).json({ message: error.message });
  }
});

router.post('/:id/end', async (req: Request, res: Response) => {
  try {
    const sessionId = parseInt(req.params.id as string);
    const session = await SessionService.endSession(sessionId);
    res.json(session);
  } catch (error: any) {
    console.error('Error ending session:', error);
    res.status(400).json({ message: error.message });
  }
});

export const sessionController = router;
