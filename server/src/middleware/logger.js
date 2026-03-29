function pad(value) {
  return String(value).padStart(2, "0");
}

function formatTimestamp(date) {
  const year = date.getFullYear();
  const month = pad(date.getMonth() + 1);
  const day = pad(date.getDate());
  const hours = pad(date.getHours());
  const minutes = pad(date.getMinutes());
  const seconds = pad(date.getSeconds());

  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
}

export function requestLogger(req, res, next) {
  const startedAt = Date.now();

  res.on("finish", () => {
    const responseTime = Date.now() - startedAt;

    console.log(
      `[${formatTimestamp(new Date())}] ${req.method} ${req.originalUrl} → ${res.statusCode} (${responseTime}ms)`
    );
  });

  next();
}

export default requestLogger;
