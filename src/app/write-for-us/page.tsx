import type { Metadata } from 'next';
import { currentUser } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import { getAdmin } from '@/lib/admin';
import { getOwnDraft } from '@/lib/drafts';
import { getWriterProfile } from '@/lib/profiles';
import WriteForUsSubmitWrapper from '@/components/WriteForUsSubmitWrapper';

export const metadata: Metadata = { title: 'Write for us' };

export default async function WriteForUsPage({
  searchParams,
}: {
  searchParams: Promise<{ draft?: string }>;
}) {
  const { draft: draftId } = await searchParams;
  const user = await currentUser();
  if (!user) {
    redirect('/sign-in?redirect_url=%2Fwrite-for-us');
  }

  const [writer, admin, draft] = await Promise.all([
    getWriterProfile(user),
    getAdmin(),
    draftId ? getOwnDraft(user.id, Number(draftId)) : null,
  ]);
  // Sent in the meantime, or not theirs: the list shows what they can open.
  if (draftId && !draft) redirect('/write-for-us/my-articles');

  return (
    <WriteForUsSubmitWrapper
      key={draft?.id ?? 'new'}
      writer={writer}
      canPublish={Boolean(admin)}
      draft={draft}
    />
  );
}
