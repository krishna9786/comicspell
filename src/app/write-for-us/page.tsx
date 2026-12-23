import { currentUser } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import { accountName } from '@/lib/profiles';
import WriteForUsSubmitWrapper from '@/components/WriteForUsSubmitWrapper';

export default async function WriteForUsPage() {
  const user = await currentUser();
  if (!user) {
    redirect('/sign-in?redirect_url=%2Fwrite-for-us');
  }

  const authorName = accountName(user) || 'Writer';

  return <WriteForUsSubmitWrapper authorName={authorName} />;
}
