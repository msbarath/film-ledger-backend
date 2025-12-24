// Movie routes for OMDB and TMDB API integration
import express from 'express';
import { request } from 'undici';
import fs from 'fs';
import path from 'path';

const router = express.Router();
const OMDB_URL = 'https://www.omdbapi.com';
const TMDB_URL = 'https://api.themoviedb.org/3';

const sampleFile = path.join(process.cwd(), 'backend', 'data', 'sample_movies.json');
let sampleMovies = [];
try {
  const raw = fs.readFileSync(sampleFile, 'utf-8');
  sampleMovies = JSON.parse(raw);
} catch (e) {
  sampleMovies = [];
}

const fetchOMDb = async (params) => {
  const url = new URL(OMDB_URL);
  url.searchParams.append('apikey', process.env.OMDB_API_KEY || '');
  Object.entries(params).forEach(([key, value]) => url.searchParams.append(key, value));
  const { body } = await request(url);
  return await body.json();
};

const fetchTMDB = async (pathSuffix, params = {}) => {
  const url = new URL(`${TMDB_URL}${pathSuffix}`);
  url.searchParams.append('api_key', process.env.TMDB_API_KEY || '');
  url.searchParams.append('include_adult', 'false');
  Object.entries(params).forEach(([key, value]) => url.searchParams.append(key, value));
  const { body } = await request(url);
  return await body.json();
};

const transformOMDbMovie = (movie) => ({
  id: movie.imdbID || movie.id,
  title: movie.Title || movie.title,
  poster_path: movie.Poster && movie.Poster !== 'N/A' ? movie.Poster : movie.poster_path || null,
  release_date: movie.Year || movie.release_date,
  vote_average: movie.imdbRating ? (movie.imdbRating !== 'N/A' ? parseFloat(movie.imdbRating) : 0) : movie.vote_average || 0,
  overview: movie.Plot || movie.overview || ''
});

const transformTMDBMovie = (movie) => ({
  id: movie.id.toString(),
  title: movie.title || movie.name,
  poster_path: movie.poster_path ? `https://image.tmdb.org/t/p/w500${movie.poster_path}` : movie.poster_path || null,
  release_date: movie.release_date || movie.first_air_date,
  vote_average: movie.vote_average || 0,
  overview: movie.overview || ''
});

router.get('/search', async (req, res) => {
  try {
    const { query } = req.query;
    if (!query) return res.status(400).json({ error: 'Query required' });

    if (process.env.TMDB_API_KEY) {
      const data = await fetchTMDB('/search/movie', { query, page: 1 });
      const results = (data.results || []).slice(0, 20).map(transformTMDBMovie);
      return res.json({ results });
    }

    if (process.env.OMDB_API_KEY && process.env.OMDB_API_KEY !== 'your_omdb_api_key_here') {
      const data = await fetchOMDb({ s: query, type: 'movie' });
      if (data.Response === 'False' || !data.Search) return res.json({ results: [] });
      const detailedMovies = await Promise.all(
        data.Search.slice(0, 12).map(async (movie) => {
          const details = await fetchOMDb({ i: movie.imdbID });
          return transformOMDbMovie(details);
        })
      );
      return res.json({ results: detailedMovies });
    }

    const matches = sampleMovies.filter((m) => m.title.toLowerCase().includes(query.toLowerCase()));
    return res.json({ results: matches.slice(0, 12) });
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({ error: 'Search failed' });
  }
});

router.get('/popular', async (req, res) => {
  try {
    if (process.env.TMDB_API_KEY) {
      const data = await fetchTMDB('/movie/popular', { language: 'en-US', page: 1 });
      const results = (data.results || []).slice(0, 20).map(transformTMDBMovie);
      return res.json({ results });
    }

    if (process.env.OMDB_API_KEY && process.env.OMDB_API_KEY !== 'your_omdb_api_key_here') {
      const searches = ['Batman', 'Superman', 'Avengers', 'Spider', 'Iron Man', 'Star Wars'];
      const allMovies = [];
      for (const term of searches) {
        const data = await fetchOMDb({ s: term, type: 'movie' });
        if (data.Response === 'True' && data.Search) {
          const movie = data.Search[0];
          const details = await fetchOMDb({ i: movie.imdbID });
          allMovies.push(transformOMDbMovie(details));
        }
      }
      return res.json({ results: allMovies });
    }

    return res.json({ results: sampleMovies.slice(0, 12) });
  } catch (error) {
    console.error('Popular error:', error);
    res.status(500).json({ error: 'Failed to fetch popular' });
  }
});

router.get('/details/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (process.env.TMDB_API_KEY) {
      const data = await fetchTMDB(`/movie/${id}`, { language: 'en-US' });
      if (!data || data.status_code === 34) return res.status(404).json({ error: 'Not found' });
      return res.json(transformTMDBMovie(data));
    }

    if (process.env.OMDB_API_KEY && process.env.OMDB_API_KEY !== 'your_omdb_api_key_here') {
      const data = await fetchOMDb({ i: id, plot: 'full' });
      if (data.Response === 'False') return res.status(404).json({ error: 'Not found' });
      return res.json(transformOMDbMovie(data));
    }

    const found = sampleMovies.find((m) => m.id === id || m.id === id.toString());
    if (!found) return res.status(404).json({ error: 'Not found' });
    return res.json(found);
  } catch (error) {
    console.error('Details error:', error);
    res.status(500).json({ error: 'Failed to fetch details' });
  }
});

export default router;

