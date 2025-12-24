// Enhanced movie routes for TMDB trending and top-rated
import express from 'express';
import { request } from 'undici';

const router = express.Router();
const TMDB_URL = 'https://api.themoviedb.org/3';

const fetchTMDB = async (path, params = {}) => {
  const url = new URL(`${TMDB_URL}${path}`);
  url.searchParams.append('api_key', process.env.TMDB_API_KEY);
  url.searchParams.append('include_adult', 'false');
  Object.entries(params).forEach(([k, v]) => url.searchParams.append(k, v));
  const { body } = await request(url);
  return await body.json();
};

const transform = (m) => ({
  id: m.id.toString(),
  title: m.title || m.name,
  poster_path: m.poster_path ? `https://image.tmdb.org/t/p/w500${m.poster_path}` : null,
  release_date: m.release_date || m.first_air_date,
  vote_average: m.vote_average || 0,
  overview: m.overview || ''
});

router.get('/trending', async (req, res) => {
  try {
    const data = await fetchTMDB('/trending/movie/week', { language: 'en-US' });
    res.json({ results: (data.results || []).slice(0, 20).map(transform) });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch trending' });
  }
});

router.get('/top-rated', async (req, res) => {
  try {
    const data = await fetchTMDB('/movie/top_rated', { language: 'en-US', page: 1 });
    res.json({ results: (data.results || []).slice(0, 20).map(transform) });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch top rated' });
  }
});

router.get('/now-playing', async (req, res) => {
  try {
    const data = await fetchTMDB('/movie/now_playing', { language: 'en-US', page: 1 });
    res.json({ results: (data.results || []).slice(0, 20).map(transform) });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch now playing' });
  }
});

export default router;
