/* eslint-disable @typescript-eslint/no-require-imports */
// Usage: node scripts/add-movie.js "Inception"
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env.local'), quiet: true });

const API_KEY = process.env.OMDB_API_KEY?.trim();
const title = process.argv.slice(2).join(' ');

if (!title) {
  console.error("Please provide a movie title. Example: node scripts/add-movie.js 'Inception'");
  process.exit(1);
}
if (!API_KEY) {
  console.error('OMDB_API_KEY is missing. Add it to .env.local.');
  process.exit(1);
}

async function addMovie() {
  const response = await fetch(`https://www.omdbapi.com/?apikey=${API_KEY}&t=${encodeURIComponent(title)}`);
  const data = await response.json();
  if (data.Response === 'False') throw new Error(data.Error);

  const filePath = path.join(__dirname, '../src/data/movies.json');
  const movies = JSON.parse(fs.readFileSync(filePath, 'utf8'));

  if (movies.some((m) => m.imdbID === data.imdbID)) {
    console.log(`"${data.Title}" is already in the library.`);
    return;
  }

  movies.unshift({
    imdbID: data.imdbID,
    rating: 0,
    review: '',
    dateCompleted: new Date().toISOString().split('T')[0],
    status: 'watched',
  });
  fs.writeFileSync(filePath, JSON.stringify(movies, null, 2), 'utf8');
  console.log(`Added "${data.Title}" to src/data/movies.json.`);
}

addMovie().catch((error) => {
  console.error('Error:', error.message);
  process.exit(1);
});
