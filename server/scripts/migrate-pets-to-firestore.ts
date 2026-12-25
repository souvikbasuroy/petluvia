import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import FirebaseService from '../src/services/firebase.service';

interface LocalPetRecord {
  id: string | number;
  [field: string]: unknown;
}

async function main(): Promise<void> {
  const sourcePath = join(process.cwd(), 'data', 'pets.json');
  const records = JSON.parse(await readFile(sourcePath, 'utf8')) as LocalPetRecord[];
  if (!Array.isArray(records)) throw new Error('Local pets file must contain an array');

  const ids = records.map(record => String(record.id ?? '').trim());
  if (ids.some(id => !id) || new Set(ids).size !== ids.length) {
    throw new Error('Every local pet record must have a unique, non-empty ID');
  }

  const database = FirebaseService.getInstance().getFirestore();
  try {
    const collection = database.collection('pets');
    let created = 0;
    let alreadyPresent = 0;
    for (const [index, record] of records.entries()) {
      try {
        await collection.doc(ids[index]).create({ ...record, id: ids[index] });
        created++;
      } catch (error) {
        if (error && typeof error === 'object' && 'code' in error && (error.code === 6 || error.code === 'already-exists')) {
          alreadyPresent++;
        } else {
          throw error;
        }
      }
    }

    const stored = await collection.get();
    const storedIds = new Set(stored.docs.map(document => document.id));
    const missing = ids.filter(id => !storedIds.has(id));
    if (missing.length) throw new Error(`Migration verification failed for ${missing.length} pet record(s)`);

    console.log(`Pet migration verified: ${created} created, ${alreadyPresent} already present, ${records.length} source records.`);
  } finally {
    await database.terminate();
  }
}

main().catch(error => {
  console.error('Pet migration failed:', error instanceof Error ? error.message : 'unknown error');
  process.exitCode = 1;
});
