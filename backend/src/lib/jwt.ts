import jwt from 'jsonwebtoken';

export type UserRole = 'USER' | 'ADMIN';

export interface TokenPayload {
  sub: string; // user id
  role: UserRole;
}

const TOKEN_LIFETIME = '1d';

function getSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not set');
  }
  return secret;
}

/** Creates a signed token that identifies the user and their role. */
export function signToken(payload: TokenPayload): string {
  return jwt.sign({ role: payload.role }, getSecret(), {
    subject: payload.sub,
    expiresIn: TOKEN_LIFETIME,
  });
}

/**
 * Verifies the signature and expiry of a token and returns its payload.
 * Throws if the token is malformed, forged or expired.
 */
export function verifyToken(token: string): TokenPayload {
  const decoded = jwt.verify(token, getSecret());

  if (typeof decoded === 'string' || !decoded.sub) {
    throw new Error('Unexpected token payload');
  }

  return { sub: decoded.sub, role: decoded.role as UserRole };
}
