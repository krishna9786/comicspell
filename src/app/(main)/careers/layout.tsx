import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Careers',
  description: 'Open writing, editing, creative and engineering roles at Comicspell.',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
