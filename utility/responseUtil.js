exports.createResponse = (res, statusCode, data, message) => {
  res.status(statusCode).json({
    data,
    message,
    status: statusCode,
  });
};