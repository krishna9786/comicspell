import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'About Us',
  description: 'Who we are and why we write about Marvel, DC, anime, movies, series and K-dramas.',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
