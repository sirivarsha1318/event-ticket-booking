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
