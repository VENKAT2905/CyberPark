import { Request, Response, Router } from 'express';
import { SettingsService } from '../services/settingsService';
import { authenticateJWT } from '../security/authMiddleware';

const router = Router();
router.use(authenticateJWT);

router.get('/', async (req: Request, res: Response) => {

  try {
    const data = await SettingsService.getAllSettings();
    res.json(data);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/', async (req: Request, res: Response) => {
  try {
    const { key, value, description } = req.body;
    const result = await SettingsService.upsertSetting(key, value, description);
    res.json(result);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

export const settingsController = router;
