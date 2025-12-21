import rateLimit from 'express-rate-limit';

export const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: 'Too many requests from this IP, please try again later.'
});

export const validateApiKey = (req, res, next) => {
  const apiKey = process.env.OMDB_API_KEY;
  if (!apiKey || apiKey === 'your_omdb_api_key_here') {
    console.warn('OMDB_API_KEY not configured — movie routes will use sample data fallback.');
    // allow requests to proceed so frontend can still function with sample data
    req.omdbApiKeyConfigured = false;
    return next();
  }
  req.omdbApiKeyConfigured = true;
  next();
};

export const errorHandler = (err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
};
