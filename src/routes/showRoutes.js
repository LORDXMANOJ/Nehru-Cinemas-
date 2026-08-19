const dbManager = require('../db');
const { sendJson } = require('../middleware/security');

function handleGetShows(req, res, url) {
  const date = url.searchParams.get('date') || dbManager.isoDate();
  const movieId = url.searchParams.get('movieId');

  let shows = dbManager.db.shows.filter(s => s.date === date);
  if (movieId) {
    shows = shows.filter(s => s.movieId === movieId);
  }

  return sendJson(res, 200, { date, shows });
}

function handleGetSeats(req, res, url) {
  const showId = url.searchParams.get('showId');
  const show = dbManager.indexes.showsById.get(showId);

  if (!show) {
    return sendJson(res, 404, { error: 'Show not found.' });
  }

  const rawSeats = dbManager.db.seats[showId] || [];
  const seats = rawSeats.map(s => ({
    id: s.id,
    row: s.row,
    number: s.number,
    status: s.status
  }));

  return sendJson(res, 200, { show, seats });
}

module.exports = {
  handleGetShows,
  handleGetSeats
};
