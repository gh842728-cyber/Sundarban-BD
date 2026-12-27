export const DEFAULT_BRAND_SHARE_URL = 'https://tinyurl.com/Sundarbanbd';

export function getActiveBrandShareUrl(customDomainUrl?: string): string {
  const raw = String(customDomainUrl || '').trim().replace(/\/+$/, '');
  if (raw) {
    const withProto = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    if (/^https?:\/\/[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(withProto)) {
      return withProto;
    }
  }
  return DEFAULT_BRAND_SHARE_URL;
}
