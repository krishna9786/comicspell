import { SITE_URL } from '@/lib/site';

export function unsubscribeUrl(token: string) {
  return `${SITE_URL}/unsubscribe?token=${token}`;
}

/** Makes mail apps show their own Unsubscribe button, which POSTs to this address. */
export function unsubscribeHeaders(token: string) {
  return {
    'List-Unsubscribe': `<${SITE_URL}/api/newsletter/unsubscribe?token=${token}>`,
    'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
  };
}
