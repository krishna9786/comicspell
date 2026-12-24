import type { Metadata } from 'next';
import CookieSettingsButton from '@/components/CookieSettingsButton';
import { ContactLink, LegalList, LegalPage, LegalSection, Term } from '@/components/LegalPage';

export const metadata: Metadata = {
  title: 'Cookie Policy',
  description: 'Every cookie Comicspell uses, and how you can control them.',
};

const NEEDED = [
  {
    name: 'cs_consent',
    from: 'Comicspell',
    purpose: 'Remembers your choice in the cookie banner.',
    lasts: '6 months',
  },
  {
    name: '__client, __session, __client_uat and other names starting with __clerk or clerk_',
    from: 'Clerk, our sign-in service',
    purpose: 'Keep you signed in and protect your account.',
    lasts: 'Up to 400 days',
  },
  {
    name: '__cf_bm, _cfuvid',
    from: 'Cloudflare, for Clerk',
    purpose: 'Tell people from bots on the sign-in service.',
    lasts: '30 minutes, or until you close the browser',
  },
];

const OPTIONAL = [
  {
    name: 'cs_visitor',
    from: 'Comicspell',
    purpose: 'A random number, so each reader counts once per article.',
    lasts: '1 year',
  },
];

function CookieTable({ caption, rows }: { caption: string; rows: typeof NEEDED }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-zinc-800">
      <table className="w-full min-w-[36rem] text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-zinc-900 text-zinc-100">
          <tr>
            <th scope="col" className="p-4">Cookie</th>
            <th scope="col" className="p-4">Set by</th>
            <th scope="col" className="p-4">What it does</th>
            <th scope="col" className="p-4">Lasts</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-800">
          {rows.map((row) => (
            <tr key={row.name} className="align-top">
              <th scope="row" className="w-1/4 p-4 font-medium text-zinc-100">{row.name}</th>
              <td className="p-4">{row.from}</td>
              <td className="p-4">{row.purpose}</td>
              <td className="p-4">{row.lasts}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function CookiesPolicyPage() {
  return (
    <LegalPage title="Cookie Policy" updated="December 24, 2026">
      <p>
        Cookies are small files a website saves in your browser. Comicspell uses one optional cookie
        and a few that the site needs. There are no advertising cookies and no outside analytics
        services.
      </p>

      <LegalSection title="Your choice">
        <p>
          You can accept or decline the optional cookie, and change your mind at any time. The site
          works the same either way. If you decline, we delete the cookie.
        </p>
        <CookieSettingsButton className="cursor-pointer rounded-lg border border-zinc-500 bg-zinc-900 px-4 py-2.5 text-sm font-bold text-white transition hover:border-[#b5ff42] hover:text-[#b5ff42]" />
      </LegalSection>

      <LegalSection title="Optional cookie">
        <p>Set only after you accept it in the cookie banner.</p>
        <CookieTable caption="Optional cookie" rows={OPTIONAL} />
      </LegalSection>

      <LegalSection title="Cookies the site needs">
        <p>These are always on, because signing in and security depend on them.</p>
        <CookieTable caption="Cookies the site needs" rows={NEEDED} />
      </LegalSection>

      <LegalSection title="Other storage in your browser">
        <LegalList>
          <li>
            <Term>Article preview:</Term> when a writer opens a preview, the draft is saved in their
            browser until they clear it or preview another one.
          </li>
          <li>
            <Term>Welcome email:</Term> a note in the open tab stops the site from asking for your
            welcome email twice.
          </li>
          <li>
            <Term>Sign-in:</Term> Clerk can keep technical sign-in details in your browser.
          </li>
        </LegalList>
      </LegalSection>

      <LegalSection title="Videos in article previews">
        <p>
          If a writer adds a YouTube or Vimeo video and previews the article, the video loads from
          that company, which can set its own cookies. Readers of published articles do not load these
          players.
        </p>
      </LegalSection>

      <LegalSection title="Questions">
        <p>
          Write to <ContactLink />. You can also block or delete cookies in your browser&apos;s
          settings, but blocking the needed ones stops sign-in from working.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
