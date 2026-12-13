import { z } from 'zod';
import { EVENT_CATEGORIES } from '../types';
import { ValidationError } from '../errors';

/** Accepts any string Date can parse and normalises it to an ISO-8601 UTC string. */
const isoDateTime = z
  .string({ error: 'date is required' })
  .refine((value) => !Number.isNaN(Date.parse(value)), { message: 'date must be a valid date and time' })
  .transform((value) => new Date(value).toISOString());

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

export const eventSchema = z.object({
  code: requiredText('code', 40).transform((code) => code.toUpperCase()),
  name: requiredText('name'),
  venue: requiredText('venue'),
  category: z.enum(EVENT_CATEGORIES, { error: `category must be one of: ${EVENT_CATEGORIES.join(', ')}` }),
  description: z.string().trim().max(2000).default(''),
  date: isoDateTime,
  price: z
    .number({ error: 'price must be a number' })
    .nonnegative('price cannot be negative')
    .transform((price) => Math.round(price * 100) / 100),
  seatsAvailable: z
    .number({ error: 'seatsAvailable must be a number' })
    .int('seatsAvailable must be a whole number')
    .nonnegative('seatsAvailable cannot be negative'),
});

/** For updates every field is optional, and no defaults are filled in. */
export const eventUpdateSchema = eventSchema.extend({ description: z.string().trim().max(2000) }).partial();

/** Parses input against a schema, turning the first problem into a readable 400 error. */
export function parse<T extends z.ZodType>(schema: T, input: unknown): z.output<T> {
  const result = schema.safeParse(input ?? {});
  if (!result.success) {
    const issue = result.error.issues[0];
    throw new ValidationError(issue.message);
  }
  return result.data;
}

/** Parses a numeric route id such as /events/:id. */
export function parseId(raw: string, label = 'id'): number {
  const id = Number(raw);
  if (!Number.isInteger(id) || id < 1) throw new ValidationError(`${label} must be a positive whole number`);
  return id;
}
