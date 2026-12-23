import { neon, type NeonQueryFunction } from '@neondatabase/serverless';

let client: NeonQueryFunction<false, false> | undefined;

// Connects on first use, so a build without DATABASE_URL still succeeds.
export function sql(strings: TemplateStringsArray, ...values: unknown[]) {
  if (!client) {
    if (!process.env.DATABASE_URL) {
      throw new Error('DATABASE_URL is not set. See .env.example.');
    }
    client = neon(process.env.DATABASE_URL);
  }
  return client(strings, ...values);
}
