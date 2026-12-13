import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { ConflictError, UnauthorizedError } from '../errors';
import type { UserRepository } from '../repositories/userRepository';
import type { AuthUser, Role, User } from '../types';

const BCRYPT_ROUNDS = 10;
const TOKEN_TTL = '12h';

export interface AuthResult {
  token: string;
  user: User;
}

/** Registration, login and JWT handling. */
export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly jwtSecret: string,
    private readonly now: () => Date = () => new Date(),
  ) {}

  /** Creates a regular user. Nobody can make themselves an admin by registering. */
  async register(input: { name: string; email: string; password: string }): Promise<AuthResult> {
    if (this.users.findByEmail(input.email)) {
      throw new ConflictError('That email is already registered');
    }
    const user = this.users.create({
      name: input.name,
      email: input.email,
      passwordHash: await bcrypt.hash(input.password, BCRYPT_ROUNDS),
      role: 'user',
      createdAt: this.now().toISOString(),
    });
    return { token: this.sign(user.id, user.role), user };
  }

  async login(email: string, password: string): Promise<AuthResult> {
    const found = this.users.findByEmail(email);
    // Same message for an unknown email and a wrong password, so accounts can't be enumerated.
    if (!found || !(await bcrypt.compare(password, found.passwordHash))) {
      throw new UnauthorizedError('Invalid email or password');
    }
    const { passwordHash: _omit, ...user } = found;
    return { token: this.sign(user.id, user.role), user };
  }

  /** Makes sure an admin account exists (used on startup and in tests). */
  async ensureAdmin(name: string, email: string, password: string): Promise<void> {
    const existing = this.users.findByEmail(email);
    if (existing) {
      if (existing.role !== 'admin') this.users.setRole(existing.id, 'admin');
      return;
    }
    this.users.create({
      name,
      email: email.toLowerCase(),
      passwordHash: await bcrypt.hash(password, BCRYPT_ROUNDS),
      role: 'admin',
      createdAt: this.now().toISOString(),
    });
  }

  verifyToken(token: string): AuthUser {
    try {
      const payload = jwt.verify(token, this.jwtSecret) as jwt.JwtPayload & { role: Role };
      return { id: Number(payload.sub), role: payload.role };
    } catch {
      throw new UnauthorizedError('Your session is invalid or has expired');
    }
  }

  private sign(userId: number, role: Role): string {
    return jwt.sign({ role }, this.jwtSecret, { subject: String(userId), expiresIn: TOKEN_TTL });
  }
}
