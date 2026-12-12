import { prisma } from '../../src/lib/prisma';
import { signToken, UserRole } from '../../src/lib/jwt';
import { hashPassword } from '../../src/modules/auth/password';

let counter = 0;

/** Creates a user directly in the database and returns it with a valid token. */
export async function createUserWithToken(role: UserRole = 'USER') {
  counter += 1;
  const user = await prisma.user.create({
    data: {
      name: `${role === 'ADMIN' ? 'Admin' : 'User'} ${counter}`,
      email: `${role.toLowerCase()}${counter}@example.com`,
      passwordHash: await hashPassword('secret123'),
      role,
    },
  });

  return { user, token: signToken({ sub: user.id, role: user.role }) };
}
