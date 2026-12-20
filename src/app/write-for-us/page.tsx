import { currentUser } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import WriteForUsSubmitWrapper from '@/components/WriteForUsSubmitWrapper';

export default async function WriteForUsPage() {
  const user = await currentUser();
  if (!user) {
    redirect('/sign-in?redirect_url=%2Fwrite-for-us');
  }

  const authorName =
    user.fullName ||
    [user.firstName, user.lastName].filter(Boolean).join(' ') ||
    user.primaryEmailAddress?.emailAddress ||
    'Writer';

  return <WriteForUsSubmitWrapper authorName={authorName} />;
}
