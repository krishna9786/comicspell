import { NextResponse } from 'next/server';
import { getJob, type Job } from '@/lib/jobs';
import { checkResume, MAX_LENGTHS } from '@/lib/job-application';

const APPLICATIONS_EMAIL = 'contact@comicspell.com';

const MAX_PER_HOUR = 5;
const HOUR_MS = 60 * 60 * 1000;
const recent = new Map<string, number[]>();

// Slows down a script that floods the inbox. Each server instance counts on its own.
function isRateLimited(ip: string) {
  const now = Date.now();
  if (recent.size > 1000) recent.clear();
  const times = (recent.get(ip) ?? []).filter((time) => now - time < HOUR_MS);
  if (times.length >= MAX_PER_HOUR) return true;
  recent.set(ip, [...times, now]);
  return false;
}

// The first bytes of a PDF, a DOCX (zip) and a DOC file.
const SIGNATURES = ['25504446', '504b0304', 'd0cf11e0'];

function badRequest(error: string) {
  return NextResponse.json({ error }, { status: 400 });
}

interface Application {
  job: Job;
  name: string;
  email: string;
  phone: string;
  link: string;
  message: string;
  resume: { filename: string; content: string };
}

async function sendEmail(from: string, to: string, application: Application) {
  const { job, name, email, phone, link, message, resume } = application;
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
    },
    body: JSON.stringify({
      from,
      to: [to],
      reply_to: email,
      subject: `New application: ${job.title} (${job.id}) from ${name}`,
      text: [
        `${name} has applied for a job on comicspell.com.`,
        '',
        `Job: ${job.title}`,
        `Job ID: ${job.id}`,
        `Name: ${name}`,
        `Email: ${email}`,
        `Phone: ${phone || 'Not given'}`,
        `Portfolio or profile: ${link || 'Not given'}`,
        '',
        'Message:',
        message || 'Not given',
        '',
        `The resume is attached: ${resume.filename}`,
        'Reply to this email to answer the applicant.',
      ].join('\n'),
      attachments: [resume],
    }),
    signal: AbortSignal.timeout(20_000),
  });
  if (res.ok) return true;
  console.error('Application email refused:', res.status, (await res.text()).slice(0, 300));
  return false;
}

export async function POST(request: Request) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return badRequest('Could not read the application. Please try again.');
  }

  const text = (key: string) => String(form.get(key) ?? '').trim();

  // People never see this field, so only bots fill it in.
  if (text('website')) return NextResponse.json({ success: true });

  const job = getJob(text('job'));
  if (!job) return badRequest('This job is no longer open.');

  const name = text('name').replace(/\s+/g, ' ');
  const email = text('email');
  const phone = text('phone').replace(/\s+/g, ' ');
  const link = text('link');
  const message = text('message');

  if (!name) return badRequest('Please enter your name.');
  if (!/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(email)) {
    return badRequest('Please enter a valid email address.');
  }
  if (link && !/^https?:\/\/\S+$/i.test(link)) {
    return badRequest('Please enter a full link that starts with https://');
  }
  const values = { name, email, phone, link, message };
  for (const key of Object.keys(values) as (keyof typeof values)[]) {
    if (values[key].length > MAX_LENGTHS[key]) return badRequest(`Your ${key} is too long.`);
  }

  const file = form.get('resume');
  if (!(file instanceof File)) return badRequest('Please upload your resume.');
  const fileError = checkResume(file);
  if (fileError) return badRequest(fileError);
  const bytes = Buffer.from(await file.arrayBuffer());
  if (!SIGNATURES.includes(bytes.subarray(0, 4).toString('hex'))) {
    return badRequest('This file does not look like a PDF or Word document. Please choose another one.');
  }

  const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'unknown';
  if (isRateLimited(ip)) {
    return NextResponse.json(
      { error: 'You have sent several applications in a short time. Please try again in an hour.' },
      { status: 429 }
    );
  }

  const application: Application = {
    job,
    ...values,
    resume: {
      filename: file.name.replace(/[^\p{L}\p{N}._ -]+/gu, '_').slice(-120),
      content: bytes.toString('base64'),
    },
  };

  try {
    // Resend refuses this address until comicspell.com is verified there. Until then the
    // application goes to the account owner, the only address Resend allows.
    const sent =
      (await sendEmail('Comicspell Careers <careers@comicspell.com>', APPLICATIONS_EMAIL, application)) ||
      (await sendEmail(
        'Comicspell Careers <onboarding@resend.dev>',
        process.env.NOTIFY_EMAIL || 'krishna97inbox@gmail.com',
        application
      ));
    if (sent) return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Application email failed:', error);
  }
  return NextResponse.json(
    { error: 'We could not send your application. Please try again in a few minutes.' },
    { status: 502 }
  );
}
