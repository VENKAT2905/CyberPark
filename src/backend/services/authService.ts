import { db } from '../../db';
import { users } from '../../db/schema';
import { eq } from 'drizzle-orm';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'cyberpark_super_secret_jwt_key';

export class AuthService {
  static async userExists(username: string): Promise<boolean> {
    const user = await db.select().from(users).where(eq(users.username, username)).get();
    return !!user;
  }

  static async resetPassword(username: string, newPassword: string): Promise<boolean> {
    const user = await db.select().from(users).where(eq(users.username, username)).get();
    if (!user) return false;

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await db.update(users).set({ password: hashedPassword }).where(eq(users.username, username)).run();
    return true;
  }
  /**
   * Validates credentials and returns a JWT if successful
   */
  static async login(username: string, password: string):Promise<{ token: string, user: { id: number, username: string, role: string } } | null> {
    const user = await db.select().from(users).where(eq(users.username, username)).get();
    
    if (!user) {
      return null;
    }

    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      return null;
    }

    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role }, 
      JWT_SECRET, 
      { expiresIn: '24h' }
    );

    return {
      token,
      user: {
        id: user.id,
        username: user.username,
        role: user.role
      }
    };
  }

  static async hasUsers(): Promise<boolean> {
    const allUsers = await db.select().from(users).all();
    return allUsers.length > 0;
  }

  static async setupAdmin(username: string, password: string): Promise<boolean> {
    const hasUsers = await this.hasUsers();
    if (hasUsers) return false;
    
    const hashedPassword = await bcrypt.hash(password, 10);
    await db.insert(users).values({
      username,
      password: hashedPassword,
      role: 'OWNER'
    });
    return true;
  }
}
