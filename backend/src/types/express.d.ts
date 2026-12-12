import { UserRole } from '../lib/jwt';

/** The signed-in user, attached to the request by requireAuth. */
export interface AuthUser {
  id: string;
  role: UserRole;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}
