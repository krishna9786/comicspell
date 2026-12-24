// src/app/terms-of-service/page.tsx
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Terms of Service',
  description: 'The terms that apply when you use Comicspell.',
};

export default function TermsOfServicePage() {
  return (
    <div className="max-w-4xl mx-auto px-6 py-16 text-zinc-300 space-y-12 leading-relaxed">
      
      {/* Header Section */}
      <header className="space-y-4">
        <span className="text-xs uppercase tracking-widest text-[#b5ff42] font-bold">
          Legal
        </span>
        <h1 className="text-5xl md:text-6xl font-black text-white tracking-tight">
          Terms of Service
        </h1>
        <p className="text-lg text-zinc-400 pt-2">
          Last Updated: December 24, 2026
        </p>
      </header>

      <section className="space-y-6 text-zinc-400 border-t border-zinc-800 pt-12">
        <p>
          Welcome to Comicspell (&quot;we,&quot; &quot;our,&quot; or &quot;us&quot;). These Terms of Service (&quot;Terms,&quot; 
          &quot;Agreement&quot;) govern your use of our website located at comicspell.com (the 
          &quot;Site&quot;) and our services (collectively, the &quot;Service&quot;).
        </p>
        <p>
          Please read these Terms carefully before using our Service. By accessing or 
          using the Service, you agree to be bound by these Terms. If you disagree with 
          any part of the terms, you may not access the Service.
        </p>
        <p className="font-semibold text-zinc-100">
          1. Use of the Service
        </p>
        <ul className="list-disc list-inside pl-2 space-y-2 text-zinc-400">
          <li>
            <strong className="text-zinc-100">Eligibility:</strong> You must be at least 13 
            years of age to use the Service. By using the Service, you represent and 
            warrant that you have the right, authority, and capacity to enter into this 
            Agreement and to abide by all of these Terms.
          </li>
          <li>
            <strong className="text-zinc-100">User Accounts:</strong> To access certain 
            features of the Service, you may be required to create an account. You are 
            responsible for maintaining the confidentiality of your account password and 
            for all activities that occur under your account.
          </li>
          <li>
            <strong className="text-zinc-100">Prohibited Conduct:</strong> You agree not to 
            use the Service for any unlawful or prohibited activities, including but not 
            limited to violating intellectual property rights, transmitting spam, or 
            engaging in any conduct that disrupts or interferes with the Service.
          </li>
        </ul>
      </section>

      {/* Policy Content Sections */}
      <section className="space-y-10">
        <div className="space-y-4">
          <h2 className="text-2xl font-bold text-white border-l-4 border-[#b5ff42] pl-4">
            2. Intellectual Property Rights
          </h2>
          <p>
            The website, its design, the Comicspell name and logos, and our own texts and 
            pictures belong to us or are used with permission. Writers and commenters keep 
            the rights to what they create. Comic, film, series and anime characters, titles 
            and artwork belong to their respective owners. Comicspell is not connected to them.
          </p>
          <p>
            You may read, link to and share our pages for personal use. Please ask us before 
            you copy or republish our texts, pictures or logos in any other way.
          </p>
        </div>

        <div className="space-y-4">
          <h2 className="text-2xl font-bold text-white border-l-4 border-[#b5ff42] pl-4">
            3. User Contributions
          </h2>
          <p>
            You can submit articles, comments, reactions, profile details and pictures 
            (&quot;Contributions&quot;). They stay yours. Published articles, comments and profiles 
            can be seen by everyone. Only submit what you created yourself or are allowed to use.
          </p>
          <p>
            By submitting Contributions, you allow us to store, edit for format and length, 
            publish and share them on Comicspell and its social media pages and newsletter, 
            free of charge and worldwide. We do not sell them. You can ask us to delete your 
            Contributions at any time, and this permission then ends. We may refuse or remove 
            Contributions that break these Terms or the law.
          </p>
        </div>

        <div className="space-y-4">
          <h2 className="text-2xl font-bold text-white border-l-4 border-[#b5ff42] pl-4">
            4. Limitation of Liability
          </h2>
          <p>
            Comicspell is a free, non-commercial website. We provide it as it is and cannot 
            promise that it is always available or free of mistakes. As far as the law allows, 
            we are not liable for damage that results from using it. This does not limit 
            liability that the law does not allow us to limit, such as for intent, gross 
            negligence or injury, or your rights as a consumer.
          </p>
        </div>

        <div className="space-y-4">
          <h2 className="text-2xl font-bold text-white border-l-4 border-[#b5ff42] pl-4">
            5. Changes to Terms
          </h2>
          <p>
            We reserve the right, at our sole discretion, to modify or replace these Terms 
            at any time. If a revision is material we will try to provide at least 30 days&apos; 
            notice prior to any new terms taking effect. What constitutes a material change 
            will be determined at our sole discretion.
          </p>
          <p>
            By continuing to access or use our Service after those revisions become effective, 
            you agree to be bound by the revised terms. If you do not agree to the new terms, 
            please stop using the Service.
          </p>
        </div>

        <div className="space-y-4">
          <h2 className="text-2xl font-bold text-white border-l-4 border-[#b5ff42] pl-4">
            6. Contact Us
          </h2>
          <p>
            If you have any questions about these Terms, please contact us at{' '}
            <a href="mailto:contact@comicspell.com" className="text-[#b5ff42] hover:underline">
              contact@comicspell.com
            </a>.
          </p>
        </div>
      </section>

    </div>
  );
}