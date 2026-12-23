import 'server-only';
import { auth, clerkClient } from '@clerk/nextjs/server';

const CACHE_MS = 60_000;
const cache = new Map<string, { email: string | null; expires: number }>();

function adminEmails() {
  return (process.env.ADMIN_EMAILS || 'krishna97inbox@gmail.com')
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

// Looking the user up is a network call to Clerk, so remember the answer briefly.
async function getPrimaryEmail(userId: string) {
  const cached = cache.get(userId);
  if (cached && cached.expires > Date.now()) return cached.email;

  const client = await clerkClient();
  const user = await client.users.getUser(userId);
  const primary = user.emailAddresses.find((e) => e.id === user.primaryEmailAddressId);
  const email =
    primary?.verification?.status === 'verified' ? primary.emailAddress.toLowerCase() : null;

  if (cache.size > 500) cache.clear();
  cache.set(userId, { email, expires: Date.now() + CACHE_MS });
  return email;
}

/** Whether an account is the admin's. An account that no longer exists isn't. */
export async function isAdmin(userId: string) {
  try {
    const email = await getPrimaryEmail(userId);
    return Boolean(email && adminEmails().includes(email));
  } catch (error) {
    if ((error as { status?: number }).status === 404) return false;
    throw error;
  }
}

let adminIds: { ids: string[]; expires: number } | undefined;

/** The accounts that can open the admin page. */
export async function getAdminIds() {
  if (adminIds && adminIds.expires > Date.now()) return adminIds.ids;

  const emails = adminEmails();
  const client = await clerkClient();
  const users = await client.users.getUserList({ emailAddress: emails });
  const ids = users.data
    .filter((user) => {
      const primary = user.emailAddresses.find((e) => e.id === user.primaryEmailAddressId);
      return (
        primary?.verification?.status === 'verified' &&
        emails.includes(primary.emailAddress.toLowerCase())
      );
    })
    .map((user) => user.id);

  adminIds = { ids, expires: Date.now() + CACHE_MS };
  return ids;
}

/** The signed-in admin, or null for everyone else. */
export async function getAdmin() {
  const { userId } = await auth();
  if (!userId) return null;
  const email = await getPrimaryEmail(userId);
  return email && adminEmails().includes(email) ? { userId, email } : null;
}

/** For Server Actions, which can be called without rendering the admin page. */
export async function requireAdmin() {
  const admin = await getAdmin();
  if (!admin) throw new Error('Unauthorized');
  return admin;
}
