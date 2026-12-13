import { scoreLead } from "./leadScore.js";
import { updateScores } from "./refreshScores.js";
import { createHash } from "node:crypto";
import VisitorSession from "../models/VisitorSession.js";

const validId = value => typeof value === "string" && /^[a-zA-Z0-9_-]{8,100}$/.test(value);

// Keep distinct briefs while making retries of the same guest submission idempotent.
export async function saveGuestLead(Model, req, fields) {
  const guest = req.body?.guestSession;
  const email = typeof fields.email === "string" ? fields.email.trim().toLowerCase() : "";
  if (req.user || req.headers.authorization || !email || !validId(guest?.sessionId) || !validId(guest?.visitorId)) {
    return { record: await Model.create({ ...fields, ...scoreLead({}, false, Model.modelName, fields) }), repeated: false };
  }
  const { sessionId, visitorId } = guest;
  const filter = { sessionId, visitorId };
  // Reserve the pair before writing the lead. Never attach it to another visitor.
  try {
    await VisitorSession.updateOne(filter, { $setOnInsert: filter }, { upsert: true });
  } catch (error) {
    if (error.code !== 11000 || !await VisitorSession.exists(filter)) throw error;
  }
  const normalized = { ...fields, email };
  const id = createHash("sha256").update(JSON.stringify([Model.modelName, sessionId, visitorId, normalized])).digest("hex").slice(0, 24);
  let record;
  let repeated = false;
  try {
    record = await Model.create({ ...normalized, ...scoreLead({}, false, Model.modelName, fields), _id: id, guestSessionId: sessionId });
  } catch (error) {
    if (error.code !== 11000) throw error;
    record = await Model.findOne({ _id: id, guestSessionId: sessionId, email });
    if (!record) throw error;
    repeated = true;
  }
  const update = {
    $inc: { activityRevision: 1 },
    $addToSet: { leadEmails: email, submissions: { kind: Model.modelName, recordId: record._id, email } },
    $set: { updatedAt: new Date() },
  };
  try {
    await VisitorSession.updateOne(filter, update, { upsert: true });
  } catch (error) {
    if (error.code !== 11000) throw error;
    const retry = await VisitorSession.updateOne(filter, update);
    if (!retry.matchedCount) throw error;
  }
  await updateScores([sessionId]);
  return { record, repeated };
}
