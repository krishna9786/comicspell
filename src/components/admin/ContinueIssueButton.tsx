'use client';

import { useState, useTransition } from 'react';
import { continueIssue } from '@/app/admin/comicspell-secret-admin-9x7q/newsletter-actions';

export default function ContinueIssueButton({ issueId, left }: { issueId: number; left: number }) {
  const [error, setError] = useState('');
  const [pending, startTransition] = useTransition();

  const send = () => {
    setError('');
    startTransition(async () => {
      try {
        const result = await continueIssue(issueId);
        if (result.error) setError(result.error);
      } catch {
        setError('The connection was lost. Please try again.');
      }
    });
  };

  return (
    <div className="flex items-center gap-3">
      {error && (
        <p role="alert" className="text-xs text-red-400">
          {error}
        </p>
      )}
      <button
        type="button"
        onClick={send}
        disabled={pending}
        className="px-4 py-2 text-xs font-bold rounded-xl bg-[#b5ff42] text-black hover:opacity-90 disabled:opacity-50 transition cursor-pointer"
      >
        {pending ? 'Sending…' : `Send to the ${left} left`}
      </button>
    </div>
  );
}
