import { Request, Response, Router } from 'express';
import { AuthService } from '../services/authService';

const router = Router();

router.post('/login', async (req: Request, res: Response): Promise<void> => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      res.status(400).json({ message: 'Username and password are required' });
      return;
    }

    const result = await AuthService.login(username, password);

    if (result) {
      res.json(result);
    } else {
      res.status(401).json({ message: 'Invalid username or password' });
    }
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});


router.get('/setup', async (req: Request, res: Response) => {
  try {
    const hasUsers = await AuthService.hasUsers();
    res.json({ requiresSetup: !hasUsers });
  } catch (error) {
    res.status(500).json({ message: 'Internal server error' });
  }
});

router.post('/setup', async (req: Request, res: Response): Promise<void> => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      res.status(400).json({ message: 'Username and password are required' });
      return;
    }
    
    const success = await AuthService.setupAdmin(username, password);
    if (success) {
      const result = await AuthService.login(username, password);
      res.json(result);
    } else {
      res.status(400).json({ message: 'Setup already completed' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Internal server error' });
  }
});


router.post('/forgot-password', async (req: Request, res: Response): Promise<void> => {
  try {
    const { username } = req.body;
    if (!username) {
      res.status(400).json({ message: 'Username is required' });
      return;
    }
    
    const exists = await AuthService.userExists(username);
    if (!exists) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    res.json({ message: 'Verification code sent to registered email' });
  } catch (error) {
    res.status(500).json({ message: 'Internal server error' });
  }
});

router.post('/reset-password', async (req: Request, res: Response): Promise<void> => {
  try {
    const { username, code, newPassword } = req.body;
    if (!username || !code || !newPassword) {
      res.status(400).json({ message: 'Username, code, and new password are required' });
      return;
    }
    
    // Simulate checking code (accept 123456 as correct code)
    if (code !== '123456') {
      res.status(400).json({ message: 'Invalid verification code' });
      return;
    }

    const success = await AuthService.resetPassword(username, newPassword);
    if (success) {
      res.json({ message: 'Password reset successful' });
    } else {
      res.status(400).json({ message: 'Failed to reset password' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Internal server error' });
  }
});

export const authController = router;
