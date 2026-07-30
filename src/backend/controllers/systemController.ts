import { Request, Response, Router } from 'express';
import { SystemService } from '../services/systemService';
import { authenticateJWT } from '../security/authMiddleware';

const router = Router();

router.use(authenticateJWT); // Protect all system routes

router.get('/', async (req: Request, res: Response) => {
  try {
    const allSystems = await SystemService.getAllSystems();
    res.json(allSystems);
  } catch (error) {
    console.error('Error fetching systems:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

router.post('/', async (req: Request, res: Response) => {
  try {
    const { name } = req.body;
    if (!name) {
       res.status(400).json({ message: 'System name is required' });
       return;
    }
    const newSystem = await SystemService.createSystem(name);
    res.status(201).json(newSystem);
  } catch (error) {
    console.error('Error creating system:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string);
    await SystemService.deleteSystem(id);
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting system:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

export const systemController = router;
