import { z } from 'zod';

/** A string field that must be present and not just spaces. */
const requiredText = (label: string) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(1, `${label} is required`);

/** Rules for POST /api/auth/register. */
export const registerSchema = z.object({
  name: requiredText('Name'),
  email: requiredText('Email').email('Please enter a valid email address'),
  password: z
    .string({ error: 'Password is required' })
    .min(1, 'Password is required')
    .min(8, 'Password must be at least 8 characters'),
});

export type RegisterInput = z.infer<typeof registerSchema>;
