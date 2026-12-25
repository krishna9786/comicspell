/** A date such as 24/12/2026. The same on the server and for readers in any time zone. */
export function formatDate(date: string | Date | null | undefined, options?: Intl.DateTimeFormatOptions) {
  if (!date) return '';
  return new Date(date).toLocaleDateString('en-GB', { timeZone: 'UTC', ...options });
}
