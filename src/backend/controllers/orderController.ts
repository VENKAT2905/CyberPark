import { Request, Response, Router } from 'express';
import { OrderService } from '../services/orderService';
import { authenticateJWT } from '../security/authMiddleware';

const router = Router();
router.use(authenticateJWT);

router.post('/', async (req: Request, res: Response) => {
  try {
    const order = await OrderService.createOrder(req.body);
    res.status(201).json(order);
  } catch (error: any) {
    console.error('Error creating order:', error);
    res.status(500).json({ message: error.message });
  }
});

router.post('/:id/pay', async (req: Request, res: Response) => {
  try {
    const orderId = parseInt(req.params.id as string);
    const { paymentMethod } = req.body;
    if (!paymentMethod) {
      res.status(400).json({ message: 'Payment method is required' });
      return;
    }
    const result = await OrderService.payOrder(orderId, paymentMethod);
    res.json(result);
  } catch (error: any) {
    console.error('Error processing payment:', error);
    res.status(400).json({ message: error.message });
  }
});

router.get('/', async (req: Request, res: Response) => {
  try {
    const orders = await OrderService.getOrders();
    res.json(orders);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/payments', async (req: Request, res: Response) => {
  try {
    const p = await OrderService.getPayments();
    res.json(p);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/revenue/daily', async (req: Request, res: Response) => {
  try {
    const days = req.query.days ? parseInt(req.query.days as string) : 7;
    const revenue = await OrderService.getDailyRevenue(days);
    res.json(revenue);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

export const orderController = router;
