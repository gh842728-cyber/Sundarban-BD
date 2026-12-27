/**
 * Bulletproof Phone & WhatsApp Formatting for Bangladesh numbers.
 * Handles all formats: '01932-813616', '+8801932813616', '8801932813616', '01932813616'
 * Prevents double '8888...' WhatsApp link errors.
 */

export function normalizeBanglaDigits(input: string): string {
  const banglaDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return (input || '').replace(/[০-৯]/g, (match) => banglaDigits.indexOf(match).toString());
}

export function cleanBdPhoneNumber(rawPhone: string): string {
  if (!rawPhone) return '01932-813616';
  // Convert Bengali digits (০-৯) to ASCII digits (0-9)
  const converted = normalizeBanglaDigits(rawPhone);
  // Remove spaces, hyphens, plus, parentheses
  let digits = converted.replace(/[^0-9]/g, '');

  // Strip international prefix if present
  if (digits.startsWith('880')) {
    digits = digits.slice(2); // starts with 0...
  } else if (digits.startsWith('88') && digits.length >= 12) {
    digits = digits.slice(2);
  }

  // Ensure starts with 0
  if (!digits.startsWith('0') && digits.length === 10) {
    digits = '0' + digits;
  }

  // Format as 01XXX-XXXXXX if 11 digits
  if (digits.length === 11) {
    return `${digits.slice(0, 5)}-${digits.slice(5)}`;
  }

  return digits || '01932-813616';
}

export function getWhatsAppNumberIntl(rawPhone: string): string {
  if (!rawPhone) return '8801932813616';
  const converted = normalizeBanglaDigits(rawPhone);
  let digits = converted.replace(/[^0-9]/g, '');

  if (digits.startsWith('880')) {
    return digits;
  }
  if (digits.startsWith('88') && digits.length >= 12) {
    return digits;
  }
  if (digits.startsWith('0')) {
    digits = digits.slice(1);
  }

  return `880${digits}`;
}

export function buildWhatsAppChatUrl(rawPhone: string, message?: string): string {
  const intlNumber = getWhatsAppNumberIntl(rawPhone);
  const base = `https://wa.me/${intlNumber}`;
  if (message && message.trim()) {
    return `${base}?text=${encodeURIComponent(message.trim())}`;
  }
  return base;
}
