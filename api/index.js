const { app, prepare } = require('../server/src/app');

// Vercel serverless entry point. Keeps the Express app mounted at its normal
// /api routes and seeds the SQLite database once per warm instance.
module.exports = async (req, res) => {
  await prepare();
  return app(req, res);
};
