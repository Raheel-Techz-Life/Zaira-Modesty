import 'server-only';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

/** Migrations the dashboard offers to copy when the database is behind. Order matters. */
const PENDING = ['20261212000000_accounts_hampers_delivery.sql', '20261213000000_profile_birthday_gender.sql', '20261214000000_no_negative_amounts.sql', '20261215000000_abaya_sizes.sql'];

export async function getPendingMigrationSql() {
  try {
    const parts = await Promise.all(PENDING.map((file) => readFile(path.join(process.cwd(), 'supabase', 'migrations', file), 'utf8')));
    return parts.map((sql, i) => `-- ${PENDING[i]}\n${sql.trim()}\n`).join('\n');
  } catch {
    return '';
  }
}

/** Direct link to a new query in this project's Supabase SQL editor. */
export function supabaseSqlEditorUrl() {
  try {
    const ref = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').hostname.split('.')[0];
    return ref ? `https://supabase.com/dashboard/project/${ref}/sql/new` : 'https://supabase.com/dashboard';
  } catch {
    return 'https://supabase.com/dashboard';
  }
}
