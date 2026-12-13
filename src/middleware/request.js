import { randomUUID } from "node:crypto";
import { STATUS_CODES } from "node:http";
import { log } from "../utils/logger.js";

export function requestContext(req, res, next) {
  req.id = randomUUID();
  res.set("X-Request-ID", req.id);
  const json = res.json.bind(res);
  res.json = body => {
    if (res.statusCode < 400) return json(body);
    const status = res.statusCode;
    const code = body?.code || `HTTP_${status}`;
    if (status >= 500) log("error", "request.failed", { requestId: req.id, code, status });
    const safe = status >= 500 && !body?.code ? {} : body;
    return json({ ...safe, success: false, code, message: safe?.message || STATUS_CODES[status], requestId: req.id });
  };
  next();
}

const buckets = new Map();
export function limitFootprints(req, res, next) {
  const now = Date.now();
  const key = req.ip;
  let entry = buckets.get(key);
  if (!entry || entry.until <= now) {
    if (buckets.size >= 10000) {
      for (const [ip, bucket] of buckets) if (bucket.until <= now) buckets.delete(ip);
      if (buckets.size >= 10000) return res.status(429).json({ code: "RATE_LIMIT" });
    }
    entry = { count: 0, until: now + 60000 };
    buckets.set(key, entry);
  }
  if (++entry.count > 120) {
    res.set("Retry-After", String(Math.ceil((entry.until - now) / 1000)));
    return res.status(429).json({ code: "RATE_LIMIT" });
  }
  if (!req.is(["application/json", "text/plain"])) return res.status(415).json({ code: "INVALID_CONTENT_TYPE" });
  next();
}
