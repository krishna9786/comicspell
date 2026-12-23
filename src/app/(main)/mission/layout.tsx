import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Our Mission & Vision',
  description: 'What Comicspell is building for fans of comics, anime, film and series.',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
