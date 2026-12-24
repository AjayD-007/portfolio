/* eslint-disable @typescript-eslint/no-require-imports */
// Usage: node scripts/fill-omdb-cache.js
// Fetches details for every movie not yet in src/data/omdb-cache.json, one at a time.
// Commit the cache afterwards so builds don't depend on OMDb.
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env.local'), quiet: true });

const API_KEY = process.env.OMDB_API_KEY?.trim();
const MOVIES_PATH = path.join(__dirname, '../src/data/movies.json');
const CACHE_PATH = path.join(__dirname, '../src/data/omdb-cache.json');
const FIELDS = ['Title', 'Director', 'Writer', 'Type', 'Genre', 'Poster', 'Language'];

async function main() {
  if (!API_KEY) throw new Error('OMDB_API_KEY is missing. Add it to .env.local.');

  const movies = JSON.parse(fs.readFileSync(MOVIES_PATH, 'utf8'));
  const cache = JSON.parse(fs.readFileSync(CACHE_PATH, 'utf8') || '{}');
  const missing = movies.filter((m) => !cache[m.imdbID]);
  const failed = [];

  for (const [i, { imdbID }] of missing.entries()) {
    try {
      const res = await fetch(`https://www.omdbapi.com/?i=${imdbID}&apikey=${API_KEY}`, {
        signal: AbortSignal.timeout(15000),
      });
      const data = await res.json();
      if (data.Response === 'False') throw new Error(data.Error);
      cache[imdbID] = Object.fromEntries(FIELDS.map((f) => [f, data[f]]));
    } catch (error) {
      failed.push(`${imdbID}: ${error.message}`);
    }
    if ((i + 1) % 50 === 0) console.log(`${i + 1}/${missing.length}`);
    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  fs.writeFileSync(CACHE_PATH, JSON.stringify(cache, null, 2), 'utf8');
  console.log(`Cached ${Object.keys(cache).length}/${movies.length}. Failed: ${failed.length}`);
  failed.forEach((f) => console.log(f));
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
