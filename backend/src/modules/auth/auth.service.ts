import { prisma } from '../../lib/prisma';
import { ConflictError, UnauthorizedError } from '../../lib/errors';
import { signToken, UserRole } from '../../lib/jwt';
import { hashPassword, verifyPassword } from './password';
import { RegisterInput } from './auth.schemas';

/** The user fields that are safe to send to clients. */
export interface PublicUser {
  id: string;
  name: string;
  email: string;
}

const DUPLICATE_EMAIL_MESSAGE = 'An account with this email already exists';
/** Same message for every login failure, so attackers cannot tell which emails exist. */
const INVALID_CREDENTIALS_MESSAGE = 'Invalid email or password';

/** Emails are compared case-insensitively and without surrounding spaces. */
export function normaliseEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** Prisma error code for a unique-constraint violation. */
function isUniqueConstraintError(err: unknown): boolean {
  return typeof err === 'object' && err !== null && (err as { code?: string }).code === 'P2002';
}

/** Creates a new user with a hashed password and returns its public fields. */
export async function registerUser(input: RegisterInput): Promise<PublicUser> {
  const email = normaliseEmail(input.email);

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new ConflictError(DUPLICATE_EMAIL_MESSAGE);
  }

  const passwordHash = await hashPassword(input.password);

  try {
    return await prisma.user.create({
      data: { name: input.name, email, passwordHash },
      select: { id: true, name: true, email: true },
    });
  } catch (err) {
    // Two sign-ups with the same email at the same moment: the database catches it.
    if (isUniqueConstraintError(err)) {
      throw new ConflictError(DUPLICATE_EMAIL_MESSAGE);
    }
    throw err;
  }
}

export interface LoginResult {
  token: string;
  user: PublicUser & { role: UserRole };
}

/** Checks the credentials and returns a signed token with the user's public fields. */
export async function loginUser(email: string, password: string): Promise<LoginResult> {
  const user = await prisma.user.findUnique({ where: { email: normaliseEmail(email) } });

  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    throw new UnauthorizedError(INVALID_CREDENTIALS_MESSAGE);
  }

  return {
    token: signToken({ sub: user.id, role: user.role }),
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  };
}
