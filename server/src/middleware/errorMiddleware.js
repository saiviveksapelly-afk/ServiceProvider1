export const notFoundMiddleware = (req, _res, next) => {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
};

export const errorMiddleware = (error, _req, res, _next) => {
  if (res.headersSent) return;

  if (error.name === 'MulterError') {
    const tooLarge = error.code === 'LIMIT_FILE_SIZE';
    return res.status(tooLarge ? 413 : 400).json({
      success: false,
      message: tooLarge ? 'File exceeds the 5 MB size limit.' : 'Invalid file upload.',
    });
  }

  const isInvalidJson = error instanceof SyntaxError && Object.hasOwn(error, 'body');
  const statusCode = error.statusCode || error.status || (error.name === 'ValidationError' ? 400 : 500);
  const message = statusCode >= 500
    ? 'An unexpected server error occurred.'
    : isInvalidJson
      ? 'Request body contains invalid JSON.'
      : error.message;
  const response = { success: false, message };

  if (error.name === 'ValidationError') {
    response.errors = Object.values(error.errors).map(({ path, message: detail }) => ({
      field: path,
      message: detail,
    }));
  }

  res.status(statusCode).json(response);
};
