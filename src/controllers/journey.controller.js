import { scoreFilter } from "../utils/leadScore.js";
import Enquiry from "../models/enquiry.model.js";
import KitEnquiry from "../models/KitEnquiry.model.js";
import VisitorSession from "../models/VisitorSession.js";
import FootprintEvent from "../models/FootprintEvent.js";

const literal = value => new RegExp(String(value).trim().slice(0, 160).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
const pageNumber = value => Math.min(1000000, Math.max(1, parseInt(value, 10) || 1));

export async function listJourneys(req, res, next) {
  try {
    const { search, email, session, product, path, status, range, from, to, action, minSeconds } = req.query;
    const filter = scoreFilter(req.query);
    const days = { "7d": 7, "30d": 30, "90d": 90, "1y": 365 }[range];
    const start = from ? new Date(from) : days ? new Date(Date.now() - days * 86400000) : null;
    const end = to ? new Date(to) : null;
    if ((start && !Number.isFinite(+start)) || (end && !Number.isFinite(+end)) || (start && end && start > end)) {
      return res.status(400).json({ message: "Choose a valid date range." });
    }
    if (start || end) filter.updatedAt = { ...(start && { $gte: start }), ...(end && { $lt: new Date(+end + 86400000) }) };
    if (email) filter.leadEmails = literal(email);
    if (session) filter.sessionId = literal(session);
    if (status === "linked" || status === "anonymous") filter["leadEmails.0"] = { $exists: status === "linked" };
    if (status === "active" || status === "ended") filter.isActive = status === "active";
    if (Number(minSeconds) > 0) filter.totalTimeSeconds = { $gte: Number(minSeconds) };
    const pipeline = [{ $match: filter }, { $sort: { updatedAt: -1, _id: -1 } }];
    // Search the event collection as well as the bounded session summaries.
    const tests = [];
    if (product) tests.push(["productName", product, "productsTouched.productName"]);
    if (path) tests.push(["route", path, "pagesVisited.route"]);
    if (action && action !== "NONE") tests.push(["eventType", action, "productsTouched.interactionTypes"]);
    if (action === "NONE") pipeline.push({ $match: { "productsTouched.0": { $exists: false } } });
    if (search) tests.push(["any", search, null]);
    for (const [field, value, summary] of tests) {
      const regex = literal(value);
      const any = field === "any";
      const fields = any ? ["route", "productName", "eventType"] : [field];
      const summaryFields = any ? ["sessionId", "visitorId", "leadEmails", "pagesVisited.route", "productsTouched.productName", "productsTouched.interactionTypes"] : [summary];
      pipeline.push(
        { $lookup: { from: FootprintEvent.collection.name, let: { sid: "$sessionId", vid: "$visitorId" },
          pipeline: [{ $match: { $expr: { $and: [{ $eq: ["$sessionId", "$$sid"] }, { $eq: ["$visitorId", "$$vid"] }] }, $or: fields.map(key => ({ [key]: regex })) } }, { $limit: 1 }, { $project: { _id: 1 } }], as: "eventMatch" } },
        { $match: { $or: [...summaryFields.map(key => ({ [key]: regex })), { "eventMatch.0": { $exists: true } }] } }
      );
    }
    if (req.query.leadStatus) {
      const status = String(req.query.leadStatus).trim().toUpperCase();
      for (const [model, alias] of [[Enquiry, "websiteLead"], [KitEnquiry, "kitLead"]]) {
        pipeline.push({ $lookup: {
          from: model.collection.name,
          localField: "submissions.recordId",
          foreignField: "_id",
          pipeline: [{ $match: { status } }, { $project: { status: 1 } }, { $limit: 1 }],
          as: alias,
        } });
      }
      pipeline.push({ $match: { $or: [{ "websiteLead.status": status }, { "kitLead.status": status }] } });
    }
    const page = pageNumber(req.query.page);
    pipeline.push({ $facet: {
      rows: [{ $skip: (page - 1) * 10 }, { $limit: 10 }, { $project: { leadScore: 1, leadTemperature: 1, leadReasons: 1, sessionId: 1, leadEmails: 1, updatedAt: 1, isActive: 1, totalTimeSeconds: 1 } }],
      counts: [{ $count: "total" }],
    } });
    const [result] = await VisitorSession.aggregate(pipeline).allowDiskUse(true).option({ maxTimeMS: 15000 });
    res.json({ rows: result.rows, total: result.counts[0]?.total || 0, page });
  } catch (error) { next(error); }
}

export async function getJourney(req, res, next) {
  try {
    const session = await VisitorSession.findOne({ sessionId: req.params.id })
      .select("leadScore leadTemperature leadReasons sessionId visitorId leadEmails submissions startTime updatedAt totalTimeSeconds pagesVisited productsTouched").lean();
    if (!session) return res.status(404).json({ message: "Visit no longer available." });
    const page = pageNumber(req.query.page);
    const events = await FootprintEvent.find({ sessionId: session.sessionId, visitorId: session.visitorId }).sort({ createdAt: 1, _id: 1 })
      .skip((page - 1) * 50).limit(51).select("createdAt eventType route productName timeSpentSeconds").lean();
    res.json({ session, events: events.slice(0, 50), hasMore: events.length > 50 });
  } catch (error) { next(error); }
}
