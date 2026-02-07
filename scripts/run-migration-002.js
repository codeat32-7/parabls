#!/usr/bin/env node
/**
 * Run migration 002 (password_set_by_user) against your Supabase database.
 *
 * How to give this script (or Cursor) access:
 * 1. In Supabase Dashboard: Project Settings → Database → Connection string → URI
 * 2. Copy the URI (includes your DB password)
 * 3. In your project root, create or edit .env.local and add:
 *    DATABASE_URL="postgresql://postgres.[ref]:[YOUR-PASSWORD]@aws-0-[region].pooler.supabase.com:6543/postgres"
 *    (Use the Transaction pooler URI; port 6543 for pooler or 5432 for direct.)
 * 4. Install deps once: npm install pg dotenv --save-dev
 * 5. Run: node scripts/run-migration-002.js
 *
 * Or run the same SQL manually in Supabase Dashboard → SQL Editor.
 */

const path = require('path');
const fs = require('fs');

// Load .env.local so DATABASE_URL is available
try {
  const dotenv = require('dotenv');
  const envPath = path.resolve(process.cwd(), '.env.local');
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath });
  } else {
    dotenv.config(); // fallback to .env
  }
} catch (e) {
  console.warn('dotenv not found; ensure DATABASE_URL is in environment.');
}

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  console.error(
    'Missing DATABASE_URL. Add it to .env.local (see Supabase Dashboard → Project Settings → Database → Connection string → URI).'
  );
  process.exit(1);
}

const { Client } = require('pg');

const SQL = `
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS password_set_by_user BOOLEAN DEFAULT false;

COMMENT ON COLUMN profiles.password_set_by_user IS 'True after user sets password via reset-password flow; false for new accounts using temp password';
`;

async function main() {
  const client = new Client({ connectionString: DATABASE_URL });
  try {
    await client.connect();
    await client.query(SQL);
    console.log('Migration 002 applied: profiles.password_set_by_user added.');
  } catch (err) {
    console.error('Migration failed:', err.message);
    process.exit(1);
  } finally {
    await client.end();
  }
}

main();
