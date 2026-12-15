import { Transform } from 'class-transformer';

/** Trim surrounding whitespace on string inputs (non-strings pass through to validation). */
export const Trim = () =>
  Transform(({ value }) => (typeof value === 'string' ? value.trim() : value));

/** Trim + lowercase, used for e-mail addresses so lookups are case-insensitive. */
export const NormalizeEmail = () =>
  Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value));

/**
 * At least 8 chars with an upper-case letter, a lower-case letter and a digit.
 * Kept in sync with the frontend password rules.
 */
export const STRONG_PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,72}$/;
export const STRONG_PASSWORD_MESSAGE =
  'Password must be 8-72 characters and include upper-case, lower-case and a number';

/** Letters, spaces and common name punctuation only. */
export const PERSON_NAME_REGEX = /^[\p{L}][\p{L} .'-]{1,99}$/u;
export const PERSON_NAME_MESSAGE =
  'Name must be 2-100 characters and contain only letters, spaces, dots, hyphens or apostrophes';

/** University registration number: 4-20 letters/digits/hyphens. */
export const REGISTRATION_ID_REGEX = /^[A-Za-z0-9-]{4,20}$/;

/** Phone numbers such as 0300-1234567 or +92 300 1234567. */
export const PHONE_REGEX = /^\+?[0-9][0-9\s-]{6,18}$/;

/** Image data URLs we are willing to store and later render in an <img>. */
export const SAFE_IMAGE_DATA_URL_REGEX =
  /^data:image\/(png|jpe?g|gif|webp);base64,[A-Za-z0-9+/=\s]+$/i;
