import { z } from 'zod';

/** A string field that must be present and not just spaces (value is trimmed). */
export const requiredText = (label: string) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(1, `${label} is required`);

/** A number field with separate messages for "missing" and "not a number". */
export const requiredNumber = (label: string) =>
  z.number({
    error: (issue) =>
      issue.input === undefined ? `${label} is required` : `${label} must be a number`,
  });
