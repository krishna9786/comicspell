const NEW_FOR_MS = 24 * 60 * 60 * 1000;

/** Whether an account was only just created. Only new members get the welcome email. */
export function isNewMember(createdAt: Date | number | null | undefined) {
  return !!createdAt && Date.now() - new Date(createdAt).getTime() < NEW_FOR_MS;
}
