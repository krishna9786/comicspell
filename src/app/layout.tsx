import type { Metadata } from 'next';
import './globals.css';
import { ClerkProvider } from '@clerk/nextjs';
import CookieBanner from '@/components/CookieBanner';
import WelcomeEmail from '@/components/WelcomeEmail';
import { SITE_DESCRIPTION, SITE_URL } from '@/lib/site';

const TITLE = 'Comicspell: Marvel, DC, Anime, Movies & K-Drama';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: TITLE, template: '%s | Comicspell' },
  description: SITE_DESCRIPTION,
  openGraph: { type: 'website', siteName: 'Comicspell' },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ClerkProvider
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
      signInFallbackRedirectUrl="/"
      signUpFallbackRedirectUrl="/"
    >
      <html lang="en" suppressHydrationWarning>
        <body
          className="min-h-screen bg-black text-white antialiased flex flex-col overflow-x-hidden"
          suppressHydrationWarning
        >
          {children}
          <CookieBanner />
          <WelcomeEmail />
        </body>
      </html>
    </ClerkProvider>
  );
}
