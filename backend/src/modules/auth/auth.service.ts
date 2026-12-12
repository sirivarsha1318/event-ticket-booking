import { prisma } from '../../lib/prisma';
import { hashPassword } from './password';

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

/** The user fields that are safe to send to clients. */
export interface PublicUser {
  id: string;
  name: string;
  email: string;
}

/** Creates a new user with a hashed password and returns its public fields. */
export async function registerUser(input: RegisterInput): Promise<PublicUser> {
  const passwordHash = await hashPassword(input.password);

  return prisma.user.create({
    data: { name: input.name, email: input.email, passwordHash },
    select: { id: true, name: true, email: true },
  });
}
