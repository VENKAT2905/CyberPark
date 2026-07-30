import { Request, Response, Router } from 'express';
import { CatalogService } from '../services/catalogService';
import { authenticateJWT } from '../security/authMiddleware';

const router = Router();

router.use(authenticateJWT); // Protect all catalog routes

router.get('/', async (req: Request, res: Response) => {
  try {
    const activeOnly = req.query.active === 'true';
    const allServices = activeOnly 
        ? await CatalogService.getActiveServices()
        : await CatalogService.getAllServices();
    res.json(allServices);
  } catch (error) {
    console.error('Error fetching services:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

router.post('/', async (req: Request, res: Response) => {
  try {
    const { name, type, price } = req.body;
    if (!name || !type || price === undefined) {
       res.status(400).json({ message: 'Name, type, and price are required' });
       return;
    }
    const newService = await CatalogService.createService({ name, type, price });
    res.status(201).json(newService);
  } catch (error) {
    console.error('Error creating service:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

router.put('/:id', async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string);
    const updated = await CatalogService.updateService(id, req.body);
    res.json(updated);
  } catch (error) {
    console.error('Error updating service:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string);
    await CatalogService.deleteService(id);
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting service:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

export const catalogController = router;
