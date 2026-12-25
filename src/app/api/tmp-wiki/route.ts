export const dynamic = 'force-dynamic';
// Temporary, removed before merging: shows whether Wikipedia answers from Vercel.
export async function GET() {
  const out = [];
  for (const phrase of [
    'is a character appearing in american comic books published by marvel comics',
    'doctor doom is certain he is the only adult in the room',
    'they are in order of publication and only one of them asks',
  ]) {
    const q = new URLSearchParams({ action: 'query', list: 'search', srsearch: `"${phrase}"`, srlimit: '1', format: 'json' });
    const res = await fetch(`https://en.wikipedia.org/w/api.php?${q}`, {
      headers: { 'User-Agent': 'article-check/1.0' }, cache: 'no-store',
    });
    out.push({ status: res.status, retry: res.headers.get('retry-after'), body: (await res.text()).slice(0, 400) });
  }
  return Response.json(out);
}
