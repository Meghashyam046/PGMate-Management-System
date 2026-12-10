import AppError from './AppError.js';

const DISPOSABLE_EMAIL_DOMAINS = new Set([
  'mailinator.com',
  'tempmail.com',
  'temp-mail.org',
  'temp-mail.io',
  '10minutemail.com',
  '10minutemail.net',
  'guerrillamail.com',
  'guerrillamail.org',
  'guerrillamail.net',
  'yopmail.com',
  'yopmail.fr',
  'throwawaymail.com',
  'fakeinbox.com',
  'trashmail.com',
  'trashmail.net',
  'sharklasers.com',
  'getnada.com',
  'nada.email',
  'dispostable.com',
  'maildrop.cc',
  'mintemail.com',
  'mytemp.email',
  'emailondeck.com',
  'mohmal.com',
  'burnermail.io',
  'tempail.com',
  'dropmail.me',
  'mailnesia.com',
  'spamgourmet.com',
  'mailcatch.com',
  'tempr.email',
  'discard.email',
  'getairmail.com',
  'moakt.com',
  'anonbox.net',
]);

export const ensureString = (
  value: unknown,
  field: string,
  options: { min?: number; max?: number; pattern?: RegExp; patternMsg?: string } = {}
): string => {
  if (typeof value !== 'string') {
    throw new AppError(`${field} must be a valid text string`, 400);
  }
  const trimmed = value.trim();
  if (!trimmed) {
    throw new AppError(`${field} is required`, 400);
  }
  if (options.min !== undefined && trimmed.length < options.min) {
    throw new AppError(`${field} must be at least ${options.min} characters`, 400);
  }
  if (options.max !== undefined && trimmed.length > options.max) {
    throw new AppError(`${field} cannot exceed ${options.max} characters`, 400);
  }
  if (options.pattern && !options.pattern.test(trimmed)) {
    throw new AppError(options.patternMsg || `${field} has an invalid format`, 400);
  }
  return trimmed;
};

export const ensureValidNonTempEmail = (value: unknown): string => {
  const email = ensureString(value, 'Email', {
    max: 120,
    pattern: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
    patternMsg: 'Please enter a valid email address (e.g., name@domain.com)',
  }).toLowerCase();

  const domain = email.split('@')[1] || '';
  if (DISPOSABLE_EMAIL_DOMAINS.has(domain)) {
    throw new AppError(
      'Temporary or disposable email addresses are not allowed. Please use a permanent email.',
      400
    );
  }

  return email;
};

export const ensureStrongPassword = (value: unknown): string => {
  if (typeof value !== 'string') {
    throw new AppError('Password must be a valid string', 400);
  }
  if (value.length < 8 || value.length > 128) {
    throw new AppError('Password must be between 8 and 128 characters', 400);
  }
  if (!/[A-Z]/.test(value)) {
    throw new AppError('Password must contain at least one uppercase letter (A-Z)', 400);
  }
  if (!/[a-z]/.test(value)) {
    throw new AppError('Password must contain at least one lowercase letter (a-z)', 400);
  }
  if (!/[0-9]/.test(value)) {
    throw new AppError('Password must contain at least one number (0-9)', 400);
  }
  if (!/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?~`]/.test(value)) {
    throw new AppError('Password must contain at least one special character/symbol (e.g. @, #, $, !)', 400);
  }
  return value;
};

export const ensureSafeImageUrl = (value: unknown): string => {
  const raw = ensureString(value, 'Photo image', { min: 5, max: 1_500_000 });
  const isLocalAsset = raw.startsWith('/src/assets/images/');
  const isSafeDataImage = /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(raw);
  let isSafeHttps = false;
  if (raw.startsWith('https://')) {
    try {
      const parsed = new URL(raw);
      isSafeHttps = parsed.protocol === 'https:';
    } catch {
      isSafeHttps = false;
    }
  }
  if (!isLocalAsset && !isSafeDataImage && !isSafeHttps) {
    throw new AppError(
      'Invalid image format. Upload a PNG/JPG/WebP image or provide an HTTPS image URL.',
      400
    );
  }
  return raw;
};

export const ensureNumber = (
  value: unknown,
  field: string,
  options: { min?: number; max?: number; integer?: boolean } = {}
): number => {
  if (typeof value === 'object' || value === null || value === undefined || value === '') {
    throw new AppError(`${field} must be a valid number`, 400);
  }
  const num = Number(value);
  if (!Number.isFinite(num)) {
    throw new AppError(`${field} must be a valid number`, 400);
  }
  if (options.integer && !Number.isInteger(num)) {
    throw new AppError(`${field} must be a whole number`, 400);
  }
  if (options.min !== undefined && num < options.min) {
    throw new AppError(`${field} cannot be less than ${options.min}`, 400);
  }
  if (options.max !== undefined && num > options.max) {
    throw new AppError(`${field} cannot exceed ${options.max}`, 400);
  }
  return num;
};

export const ensureEnum = <T extends string>(
  value: unknown,
  allowed: readonly T[],
  field: string
): T => {
  if (typeof value !== 'string' || !allowed.includes(value as T)) {
    throw new AppError(`${field} must be one of: ${allowed.join(', ')}`, 400);
  }
  return value as T;
};
