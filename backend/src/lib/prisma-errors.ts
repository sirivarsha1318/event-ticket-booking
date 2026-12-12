/** Prisma error code for a unique-constraint violation. */
const UNIQUE_CONSTRAINT_VIOLATION = 'P2002';

/** True when a database write failed because a unique value already exists. */
export function isUniqueConstraintError(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    (err as { code?: string }).code === UNIQUE_CONSTRAINT_VIOLATION
  );
}
