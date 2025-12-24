// Journal routes for movie reviews and stats
import express from 'express';

const router = express.Router();
const journals = new Map();
const stats = new Map();

router.post('/journal', (req, res) => {
  const { email, movieId, rating, review, mood, watchDate } = req.body;
  
  if (!journals.has(email)) {
    journals.set(email, []);
  }
  
  const entry = {
    id: Date.now(),
    movieId,
    rating,
    review,
    mood,
    watchDate: watchDate || new Date().toISOString(),
    createdAt: new Date().toISOString()
  };
  
  journals.get(email).push(entry);
  updateStats(email);
  
  res.json({ message: 'Journal entry added', entry });
});

router.get('/journal/:email', (req, res) => {
  const entries = journals.get(req.params.email) || [];
  res.json({ entries });
});

router.get('/stats/:email', (req, res) => {
  const userStats = stats.get(req.params.email) || {
    totalWatched: 0,
    avgRating: 0,
    favoriteGenre: null,
    watchStreak: 0,
    badges: []
  };
  res.json(userStats);
});

const updateStats = (email) => {
  const entries = journals.get(email) || [];
  const totalWatched = entries.length;
  const avgRating = entries.reduce((sum, e) => sum + (e.rating || 0), 0) / totalWatched || 0;
  
  const badges = [];
  if (totalWatched >= 10) badges.push({ name: 'Movie Buff', icon: '🎬' });
  if (totalWatched >= 50) badges.push({ name: 'Cinephile', icon: '🏆' });
  if (totalWatched >= 100) badges.push({ name: 'Film Master', icon: '👑' });
  
  stats.set(email, {
    totalWatched,
    avgRating: avgRating.toFixed(1),
    watchStreak: calculateStreak(entries),
    badges
  });
};

const calculateStreak = (entries) => {
  if (entries.length === 0) return 0;
  
  const dates = entries.map(e => new Date(e.watchDate).toDateString()).sort();
  let streak = 1;
  let maxStreak = 1;
  
  for (let i = 1; i < dates.length; i++) {
    const diff = (new Date(dates[i]) - new Date(dates[i - 1])) / (1000 * 60 * 60 * 24);
    if (diff === 1) {
      streak++;
      maxStreak = Math.max(maxStreak, streak);
    } else if (diff > 1) {
      streak = 1;
    }
  }
  
  return maxStreak;
};

export default router;
