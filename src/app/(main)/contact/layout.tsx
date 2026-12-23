import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Contact Us',
  description: 'Send Comicspell a message, share a theory, report a bug or ask to collaborate.',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
