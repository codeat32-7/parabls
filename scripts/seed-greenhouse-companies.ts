/**
 * Seed companies table with Greenhouse board tokens from data/greenhouse-board-tokens.json.
 * Run from project root: npm run seed:greenhouse
 * Requires .env.local with NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_SECRET_KEY).
 */

import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

// Load .env.local before reading env (run from project root)
dotenv.config({ path: path.join(process.cwd(), '.env.local') });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;

if (!url || !serviceRoleKey) {
  console.error(
    'Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_SECRET_KEY). Set them in .env.local.'
  );
  process.exit(1);
}

const supabase = createClient(url, serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});

function slugFromToken(token: string): string {
  return `greenhouse-${token.toLowerCase().replace(/[^a-z0-9-]/g, '-')}`;
}

async function main() {
  const dataPath = path.join(process.cwd(), 'data', 'greenhouse-board-tokens.json');
  const raw = fs.readFileSync(dataPath, 'utf-8');
  const tokens: string[] = JSON.parse(raw);
  if (!Array.isArray(tokens) || tokens.length === 0) {
    console.error('No tokens found in data/greenhouse-board-tokens.json');
    process.exit(1);
  }

  let inserted = 0;
  let skipped = 0;

  for (const boardToken of tokens) {
    const token = String(boardToken).trim();
    if (!token) continue;

    const { data: existing } = await supabase
      .from('companies')
      .select('id')
      .eq('ats_type', 'greenhouse')
      .eq('ats_identifier', token)
      .maybeSingle();

    if (existing) {
      skipped += 1;
      continue;
    }

    const slug = slugFromToken(token);
    const { error } = await supabase.from('companies').insert({
      name: token,
      slug,
      ats_type: 'greenhouse',
      ats_identifier: token,
      career_page_url: `https://boards.greenhouse.io/${token}`,
      added_by: 'curated',
    });

    if (error) {
      console.error(`Failed to insert ${token}:`, error.message);
      continue;
    }
    inserted += 1;
  }

  console.log(`Seed complete: ${inserted} inserted, ${skipped} already present.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
