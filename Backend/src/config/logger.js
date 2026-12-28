/** Minimal structured logger: one JSON line per event, easy to ship later. */
const env = require("./env");

function write(level, message, extra = {}) {
  const line = JSON.stringify({
    level,
    time: new Date().toISOString(),
    env: env.NODE_ENV,
    message,
    ...extra,
  });
  if (level === "error") console.error(line);
  else console.log(line);
}

module.exports = {
  info: (message, extra) => write("info", message, extra),
  warn: (message, extra) => write("warn", message, extra),
  error: (message, extra) => write("error", message, extra),
};
