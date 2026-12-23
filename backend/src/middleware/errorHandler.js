export function routeNotFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.path}` });
}

// Express recognises an error handler by its four parameters.
export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Request body is not valid JSON' });
  }
  if (error.type === 'entity.too.large') {
    return res.status(413).json({ message: 'Request body is too large' });
  }
  // Other faults in the request itself, such as a malformed URL.
  if (error.status >= 400 && error.status < 500) {
    return res.status(error.status).json({ message: 'Bad request' });
  }

  // Details go to the log only: they can reveal how the database is set up.
  console.error(`${req.method} ${req.path} failed:`, error);
  return res.status(500).json({ message: 'Something went wrong on the server. Please try again.' });
}
