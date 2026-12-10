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

export const validateNonTempEmail = (rawEmail: string): string | null => {
  const email = rawEmail.trim().toLowerCase();
  if (!email) {
    return 'Email address is required.';
  }
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  if (!emailRegex.test(email)) {
    return 'Please enter a valid email address (for example, name@gmail.com).';
  }
  const domain = email.split('@')[1] || '';
  if (DISPOSABLE_EMAIL_DOMAINS.has(domain)) {
    return 'Temporary or disposable email addresses are blocked. Please use a permanent email.';
  }
  return null;
};

export interface PasswordStrength {
  minLength: boolean;
  hasUpper: boolean;
  hasLower: boolean;
  hasNumber: boolean;
  hasSymbol: boolean;
  isValid: boolean;
}

export const checkPasswordRules = (password: string): PasswordStrength => {
  const minLength = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSymbol = /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?~`]/.test(password);

  return {
    minLength,
    hasUpper,
    hasLower,
    hasNumber,
    hasSymbol,
    isValid: minLength && hasUpper && hasLower && hasNumber && hasSymbol,
  };
};
