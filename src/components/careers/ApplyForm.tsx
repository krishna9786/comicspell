'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import type { Job } from '@/lib/jobs';
import { checkResume, MAX_LENGTHS, RESUME_EXTENSIONS } from '@/lib/job-application';

const fieldClass =
  'mt-2 w-full rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-[#b5ff42] focus:outline-none';
const labelClass = 'block text-sm font-medium text-zinc-200';

function Required() {
  return (
    <span aria-hidden="true" className="text-red-400">
      {' '}
      *
    </span>
  );
}

export default function ApplyForm({ job }: { job: Pick<Job, 'id' | 'slug' | 'title'> }) {
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [resume, setResume] = useState<File | null>(null);
  const [resumeError, setResumeError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const chooseResume = (file: File | null) => {
    const problem = file && checkResume(file);
    setResumeError(problem);
    setResume(problem ? null : file);
    // Lets the same file be chosen again after it was refused or removed.
    if (fileInput.current) fileInput.current.value = '';
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (status === 'sending') return;
    if (!resume) {
      setResumeError((current) => current ?? 'Please upload your resume.');
      fileInput.current?.focus();
      return;
    }

    const formData = new FormData(e.currentTarget);
    formData.set('job', job.slug);
    formData.set('resume', resume);
    setStatus('sending');
    setError(null);

    try {
      const res = await fetch('/api/careers/apply', { method: 'POST', body: formData });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not send. Please try again.');
      setStatus('sent');
      window.scrollTo({ top: 0 });
    } catch (err) {
      setError(
        err instanceof TypeError
          ? 'Network error while sending. Please check your connection and try again.'
          : (err as Error).message
      );
      setStatus('idle');
    }
  };

  if (status === 'sent') {
    return (
      <div role="status" className="space-y-3">
        <h2 className="text-2xl font-bold text-white">Application sent</h2>
        <p className="text-zinc-300">
          Thank you for applying for {job.title} (Job ID {job.id}). Our team will contact you by
          email if your profile is a match.
        </p>
        <Link href="/careers" className="inline-block pt-2 text-sm font-semibold text-[#b5ff42] hover:underline">
          See all open roles
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-white">Your application</h2>
        <p className="mt-1 text-sm text-zinc-400">Fields marked with * are required.</p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <label className={labelClass}>
          Full name
          <Required />
          <input name="name" required maxLength={MAX_LENGTHS.name} autoComplete="name" className={fieldClass} />
        </label>
        <label className={labelClass}>
          Email
          <Required />
          <input
            name="email"
            type="email"
            required
            maxLength={MAX_LENGTHS.email}
            autoComplete="email"
            className={fieldClass}
          />
        </label>
        <label className={labelClass}>
          Phone
          <input name="phone" type="tel" maxLength={MAX_LENGTHS.phone} autoComplete="tel" className={fieldClass} />
        </label>
        <label className={labelClass}>
          Portfolio or LinkedIn
          <input name="link" type="url" maxLength={MAX_LENGTHS.link} placeholder="https://" className={fieldClass} />
        </label>
      </div>

      <div>
        <label htmlFor="resume" className={labelClass}>
          Resume
          <Required />
        </label>
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            chooseResume(e.dataTransfer.files[0] ?? null);
          }}
          className="relative mt-2 rounded-lg border border-dashed border-zinc-600 bg-zinc-900 p-6 text-center focus-within:border-[#b5ff42] hover:border-zinc-400"
        >
          {/* Covers the box, so a click anywhere in it opens the file picker. */}
          <input
            ref={fileInput}
            id="resume"
            type="file"
            accept={RESUME_EXTENSIONS.map((extension) => `.${extension}`).join(',')}
            onChange={(e) => {
              if (e.target.files?.length) chooseResume(e.target.files[0]);
            }}
            aria-describedby="resume-help"
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
          <p className="break-words text-sm font-semibold text-white">
            {resume ? resume.name : 'Upload your resume'}
          </p>
          <p id="resume-help" className="mt-1 text-xs text-zinc-400">
            {resume ? 'Click to choose a different file' : 'PDF, DOC or DOCX, up to 4 MB'}
          </p>
        </div>
        {resumeError && (
          <p role="alert" className="mt-2 text-sm text-red-400">
            {resumeError}
          </p>
        )}
      </div>

      <label className={labelClass}>
        Why Comicspell?
        <textarea name="message" rows={5} maxLength={MAX_LENGTHS.message} className={`${fieldClass} resize-y`} />
      </label>

      {/* Hidden from people. A filled-in value marks a bot. */}
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />

      <p className="text-xs leading-relaxed text-zinc-400">
        We use these details only to review your application. See our{' '}
        <Link href="/privacy-policy" className="text-zinc-200 underline hover:text-[#b5ff42]">
          privacy policy
        </Link>
        .
      </p>

      {error && (
        <p role="alert" className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={status === 'sending'}
        className="w-full cursor-pointer rounded-lg bg-[#b5ff42] px-8 py-3 text-sm font-bold text-black transition-opacity hover:opacity-90 disabled:opacity-60 sm:w-auto"
      >
        {status === 'sending' ? 'Sending...' : 'Submit application'}
      </button>
    </form>
  );
}
