// Shared by the application form and by /api/careers/apply, which enforces the same rules.

export const RESUME_EXTENSIONS = ['pdf', 'doc', 'docx'];

/** Vercel refuses request bodies above 4.5 MB, so this leaves room for the other fields. */
export const MAX_RESUME_SIZE = 4 * 1024 * 1024;

export const MAX_LENGTHS = { name: 100, email: 200, phone: 40, link: 500, message: 3000 };

/** Returns what is wrong with a resume file, or null if it can be sent. */
export function checkResume(file: { name: string; size: number }): string | null {
  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (!RESUME_EXTENSIONS.includes(extension)) return 'Please upload your resume as a PDF, DOC or DOCX file.';
  if (file.size === 0) return 'This file is empty. Please choose another one.';
  if (file.size > MAX_RESUME_SIZE) return 'Your resume must be 4 MB or smaller.';
  return null;
}
