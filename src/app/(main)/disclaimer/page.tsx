// src/app/disclaimer/page.tsx
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Disclaimer',
  description: 'The terms on which Comicspell publishes its articles, reviews and opinions.',
};

// NOTE: The 'export default' is mandatory for Next.js App Router pages.
export default function DisclaimerPage() {
  return (
    <div className="max-w-4xl mx-auto px-6 py-16 text-zinc-300 space-y-12 leading-relaxed">
      
      {/* Header Section */}
      <header className="space-y-4">
        <span className="text-xs uppercase tracking-widest text-[#b5ff42] font-bold">
          Legal
        </span>
        <h1 className="text-5xl md:text-6xl font-black text-white tracking-tight">
          Disclaimer
        </h1>
        <p className="text-lg text-zinc-400 pt-2">
          Last Updated: December 25, 2026
        </p>
      </header>

      <section className="space-y-6 text-zinc-400 border-t border-zinc-800 pt-12">
        <h2 className="text-2xl font-bold text-white">
          Introduction
        </h2>
        <p>
          The information provided by Comicspell (&quot;we,&quot; &quot;our,&quot; or &quot;us&quot;) on comicspell.com 
          (the &quot;Site&quot;) and our services is for general informational purposes only. 
          All information on the Site and our services is provided in good faith, however, 
          we make no representation or warranty of any kind, express or implied, regarding 
          the accuracy, adequacy, validity, reliability, availability, or completeness of 
          any information on the Site or our services.
        </p>
        <p className="font-semibold text-zinc-100">
          You use the information on the Site at your own risk. As far as the law allows, 
          we are not liable for loss or damage that results from relying on it.
        </p>
      </section>

      {/* Content Sections */}
      <section className="space-y-10">
        <div className="space-y-4">
          <h2 className="text-2xl font-bold text-white border-l-4 border-[#b5ff42] pl-4">
            External Links Disclaimer
          </h2>
          <p>
            The Site contains links to other websites. We do not control those websites and 
            are not responsible for what they show. If a link leads to something unlawful, 
            tell us and we will remove it.
          </p>
        </div>

        <div className="space-y-4">
          <h2 className="text-2xl font-bold text-white border-l-4 border-[#b5ff42] pl-4">
            Errors and Omissions Disclaimer
          </h2>
          <p>
            While we have made every attempt to ensure that the information contained 
            in this site has been obtained from reliable sources, Comicspell is not 
            responsible for any errors or omissions, or for the results obtained from 
            the use of this information. All information in this site is provided &quot;as is&quot;, 
            with no guarantee of completeness, accuracy, timeliness or of the results 
            obtained from the use of this information, and without warranty of any kind, 
            express or implied, including, but not limited to warranties of performance, 
            merchantability and fitness for a particular purpose.
          </p>
        </div>

        <div className="space-y-4">
          <h2 className="text-2xl font-bold text-white border-l-4 border-[#b5ff42] pl-4">
            Pictures and Copyright
          </h2>
          <p>
            Our articles discuss comics, films, series and anime. Characters, titles, logos 
            and official artwork belong to their respective owners. We are an independent site 
            and are not connected to or endorsed by them.
          </p>
          <p>
            Some pictures may be used for news, review and comment, as far as copyright law 
            allows it. We credit the studio, publisher or artist where we know it. A credit 
            does not mean that they gave permission.
          </p>
          <p>
            If you object to a picture, email{' '}
            <a href="mailto:contact@comicspell.com" className="text-[#b5ff42] hover:underline">
              contact@comicspell.com
            </a>{' '}
            and tell us which one. We will then remove it, replace it or correct its credit. Our{' '}
            <a href="/dmca" className="text-[#b5ff42] hover:underline">
              DMCA Policy
            </a>{' '}
            has the details.
          </p>
        </div>

        <div className="space-y-4">
          <h2 className="text-2xl font-bold text-white border-l-4 border-[#b5ff42] pl-4">
            Changes and Amendments
          </h2>
          <p>
            We reserve the right to modify this Disclaimer or its terms relating to the 
            Website and Services at any time, effective upon posting of an updated version 
            of this Disclaimer on the Website. When we do, we will revise the updated 
            date at the top of this page.
          </p>
        </div>

        <div className="space-y-4">
          <h2 className="text-2xl font-bold text-white border-l-4 border-[#b5ff42] pl-4">
            Acceptance of This Disclaimer
          </h2>
          <p>
            You acknowledge that you have read this Disclaimer and agree to all its terms 
            and conditions. By accessing and using the Website and Services you agree to 
            be bound by this Disclaimer. If you do not agree to abide by the terms of 
            this Disclaimer, you are not authorized to access or use the Website and 
            Services.
          </p>
        </div>

        <div className="space-y-4">
          <h2 className="text-2xl font-bold text-white border-l-4 border-[#b5ff42] pl-4">
            Contact Us
          </h2>
          <p>
            If you have any questions about this Disclaimer, please contact us at{' '}
            <a href="mailto:contact@comicspell.com" className="text-[#b5ff42] hover:underline">
              contact@comicspell.com
            </a>.
          </p>
        </div>
      </section>

    </div>
  );
}