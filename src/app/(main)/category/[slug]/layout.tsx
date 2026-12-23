import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { findCategory } from '@/lib/categories';

type Props = { children: React.ReactNode; params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Omit<Props, 'children'>): Promise<Metadata> {
  const { slug } = await params;
  const category = findCategory(slug);
  if (!category) return {};
  return {
    title: category.title,
    description: category.description,
    alternates: { canonical: `/category/${slug}` },
  };
}

export default async function CategoryLayout({ children, params }: Props) {
  const { slug } = await params;
  if (!findCategory(slug)) notFound();
  return children;
}
