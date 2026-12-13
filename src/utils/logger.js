const levels = ["debug", "info", "warn", "error"];
export function log(level, event, details = {}) {
  const minimum = process.env.LOG_LEVEL || (process.env.NODE_ENV === "production" ? "warn" : "info");
  if (levels.indexOf(level) < levels.indexOf(minimum)) return;
  console[level](JSON.stringify({ time: new Date().toISOString(), level, event, ...details }));
}
