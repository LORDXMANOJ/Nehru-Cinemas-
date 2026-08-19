const CONFIG = require('../config');
const { sendJson } = require('../middleware/security');

function handleGetMovies(req, res) {
  return sendJson(res, 200, { movies: CONFIG.MOVIES });
}

module.exports = { handleGetMovies };
