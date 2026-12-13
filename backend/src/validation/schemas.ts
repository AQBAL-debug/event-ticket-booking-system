import { z } from 'zod';
import { ValidationError } from '../errors';

const requiredText = (field: string, max = 200) =>
  z
    .string({ error: `${field} is required` })
    .trim()
    .min(1, `${field} is required`)
    .max(max, `${field} must be at most ${max} characters`);

export const registerSchema = z.object({
  name: requiredText('name', 100),
  email: z.email({ error: 'email must be a valid email address' }).trim().toLowerCase(),
  password: z
    .string({ error: 'password is required' })
    .min(6, 'password must be at least 6 characters')
    .max(100, 'password must be at most 100 characters'),
});

export const loginSchema = z.object({
  email: z.string({ error: 'email is required' }).trim().toLowerCase(),
  password: z.string({ error: 'password is required' }),
});

/** Parses input against a schema, turning the first problem into a readable 400 error. */
export function parse<T extends z.ZodType>(schema: T, input: unknown): z.output<T> {
  const result = schema.safeParse(input ?? {});
  if (!result.success) {
    const issue = result.error.issues[0];
    throw new ValidationError(issue.message);
  }
  return result.data;
}
