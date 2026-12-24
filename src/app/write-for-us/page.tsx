import type { Metadata } from 'next';
import { currentUser } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import { getAdmin } from '@/lib/admin';
import { getWriterProfile } from '@/lib/profiles';
import WriteForUsSubmitWrapper from '@/components/WriteForUsSubmitWrapper';

export const metadata: Metadata = { title: 'Write for us' };

export default async function WriteForUsPage() {
  const user = await currentUser();
  if (!user) {
    redirect('/sign-in?redirect_url=%2Fwrite-for-us');
  }

  const [writer, admin] = await Promise.all([getWriterProfile(user), getAdmin()]);
  return <WriteForUsSubmitWrapper writer={writer} canPublish={Boolean(admin)} />;
}
