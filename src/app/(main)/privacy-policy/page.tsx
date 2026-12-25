import type { Metadata } from 'next';
import Link from 'next/link';
import { ContactLink, LegalList, LegalPage, LegalSection, Term } from '@/components/LegalPage';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'What information Comicspell collects, and how it is used and protected.',
};

export default function PrivacyPolicyPage() {
  return (
    <LegalPage title="Privacy Policy" updated="December 25, 2026">
      <div className="space-y-4">
        <p>
          This policy explains what personal data comicspell.com collects, why, who receives it and
          what you can do about it. Comicspell (&quot;we&quot;) is a small project that
          currently earns no money, and is responsible for this data. For any question or request, write to <ContactLink />.
        </p>
        <p>
          You can read the site without an account. We show no advertising, use no advertising
          trackers and do not sell your data.
        </p>
      </div>

      <LegalSection title="1. When you visit the site">
        <p>
          Our hosting company, Vercel, receives your IP address, your browser type, the page you
          asked for and the time. It needs these to deliver the page and to block attacks.
        </p>
        <p>
          Some pictures load from other companies: stock photos from Unsplash, and drawn avatars
          from DiceBear for commenters without a picture. Your browser then sends those companies
          your IP address. The avatar request also contains the commenter&apos;s public name. Articles
          can contain pictures from other websites, which then receive your IP address too.
        </p>
      </LegalSection>

      <LegalSection title="2. Counting article views">
        <p>
          If you accept it in the cookie banner, a cookie gives your browser a random number. We store
          that number with the articles you open and the time, so each reader counts once per article.
          It does not contain your name or email address. Without your consent, visits by guests are
          not counted.
        </p>
        <p>
          If you are signed in, we use your account number for the same count. The{' '}
          <Link href="/cookies" className="text-[#b5ff42] hover:underline">
            Cookie Policy
          </Link>{' '}
          lists every cookie and how to change your choice.
        </p>
      </LegalSection>

      <LegalSection title="3. When you have an account">
        <LegalList>
          <li>
            <Term>Account:</Term> your name, email address, picture and sign-in details. Clerk runs
            our sign-in and stores these. If you sign in with Google, Google sends your name, email
            address and picture to Clerk. Clerk also records your sign-ins, with IP address and
            device, to protect accounts.
          </li>
          <li>
            <Term>Public profile:</Term> the name, bio, pictures, contact email and Instagram link you
            add to your profile page, and who you follow. Everyone can see these.
          </li>
          <li>
            <Term>Comments, reactions and articles:</Term> your comments and published articles appear
            publicly with your name and picture. We also store your likes, saved articles and comment
            reactions. Your saved articles are shown only to you.
          </li>
          <li>
            <Term>Article check:</Term> when you send an article for review, an automatic check looks
            for copied text, broken rules and missing parts, and gives a score. It searches Wikipedia
            for some of the article&apos;s sentences, without your name. An article with a high score
            can go live automatically, and one with a lower score comes back to you with suggestions.
            The check can be wrong. You can always ask for a person to decide by writing to{' '}
            <ContactLink />. We store the result with the article.
          </li>
          <li>
            <Term>Images you upload:</Term> these are stored with Vercel. Anyone who has an
            image&apos;s address can open it.
          </li>
          <li>
            <Term>Welcome email:</Term> we send one email when you join, and record that it was sent.
          </li>
        </LegalList>
      </LegalSection>

      <LegalSection title="4. Newsletter">
        <p>
          If you sign up, we store your email address and the topics you chose, and use them to send
          you a welcome email and the newsletter. Our team also gets an email about each new
          subscriber. You can stop at any time with the unsubscribe link in our newsletter emails, or
          by writing to <ContactLink />. We then remove you from the list. We also keep a record of
          which issues were sent to you, and delete it when you unsubscribe.
        </p>
      </LegalSection>

      <LegalSection title="5. Job applications">
        <p>
          When you apply for a role, you send us your name, email address, resume and, if you add
          them, your phone number, a link and a message. The website does not store these. It emails
          them to our team&apos;s inbox, and we use them only to decide on your application. To stop
          abuse, the site keeps your IP address in memory for a short time after you apply.
        </p>
      </LegalSection>

      <LegalSection title="6. When you contact us">
        <p>
          The contact form sends your name, email address and message through Web3Forms to our inbox.
          We use them only to answer you.
        </p>
      </LegalSection>

      <LegalSection title="7. Why we are allowed to use your data">
        <p>Under the EU General Data Protection Regulation (GDPR), we rely on:</p>
        <LegalList>
          <li>
            <Term>Your consent</Term> (Art. 6(1)(a)) for the view-count cookie and the newsletter. You
            can withdraw it at any time. That does not affect what happened before.
          </li>
          <li>
            <Term>A contract with you, or steps before one</Term> (Art. 6(1)(b)) for your account,
            your profile, what you publish, the check of articles you send and job applications.
          </li>
          <li>
            <Term>Our legitimate interests</Term> (Art. 6(1)(f)) in running a safe and working site,
            answering messages, welcoming new members and knowing how often articles are read by
            members, and in quoting public posts about the topic of an article.
          </li>
        </LegalList>
      </LegalSection>

      <LegalSection title="8. Who receives your data">
        <p>These companies process data for us:</p>
        <LegalList>
          <li>
            <Term>Vercel</Term> hosts the website and uploaded images.
          </li>
          <li>
            <Term>Neon</Term> hosts our database, in the United States.
          </li>
          <li>
            <Term>Clerk</Term> runs accounts and sign-in.
          </li>
          <li>
            <Term>Resend</Term> sends our emails, including job applications to our inbox.
          </li>
          <li>
            <Term>Web3Forms</Term> delivers the contact form. It operates from India.
          </li>
          <li>
            <Term>Cloudflare</Term> forwards emails sent to our address, and checks for bots at
            sign-up.
          </li>
          <li>
            <Term>Google</Term> provides our email inbox (Gmail), and sign-in with Google if you
            choose it.
          </li>
        </LegalList>
        <p>
          Unsplash and DiceBear receive the data described in section 1. We also share data when the
          law requires it.
        </p>
        <p>
          Your data is therefore processed outside the European Union, mainly in the United States.
          Clerk and Resend are certified under the EU-U.S. Data Privacy Framework. Write to us if you
          want to know which safeguards apply to another company.
        </p>
      </LegalSection>

      <LegalSection title="9. How long we keep it">
        <LegalList>
          <li>
            <Term>Account, profile and comments:</Term> until you ask us to delete them.
          </li>
          <li>
            <Term>Newsletter:</Term> until you unsubscribe.
          </li>
          <li>
            <Term>Article views:</Term> as long as the article is on the site. The cookie itself lasts
            up to one year.
          </li>
          <li>
            <Term>Job applications:</Term> in our inbox for up to six months after we decide, unless
            you agree to longer.
          </li>
          <li>
            <Term>Contact messages:</Term> in our inbox until your question is settled. Web3Forms
            keeps its copy for up to three years by default.
          </li>
          <li>
            <Term>Sent emails:</Term> Resend keeps a copy under its own retention rules.
          </li>
        </LegalList>
        <p>We keep data longer only where the law requires it.</p>
      </LegalSection>

      <LegalSection title="10. Your rights">
        <p>
          You can ask us for a copy of your data, and ask us to correct it, delete it, limit its use
          or hand it over in a common file format. You can object to uses based on our legitimate
          interests. Write to <ContactLink /> and we will answer within one month.
        </p>
        <p>
          Articles can show screenshots of public posts on X or Reddit, with the username and a link
          to the post. If one of them is yours and you do not want it here, write to the same address
          and we will remove it.
        </p>
        <p>
          You can also complain to a data protection authority, for example the one where you live.
        </p>
      </LegalSection>

      <LegalSection title="11. Children">
        <p>
          Comicspell is not meant for children under 13. If you think a child has given us personal
          data, write to us and we will delete it.
        </p>
      </LegalSection>

      <LegalSection title="12. Changes">
        <p>
          We update this page when the site changes how it uses data. The date at the top shows the
          latest version.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
