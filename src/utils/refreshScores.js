import VisitorSession from "../models/VisitorSession.js";
import Enquiry from "../models/enquiry.model.js";
import KitEnquiry from "../models/KitEnquiry.model.js";
import ProposalRequest from "../models/proposalRequest.model.js";
import { scoreLead } from "./leadScore.js";
import { log } from "./logger.js";

export const leadModels = [Enquiry, KitEnquiry, ProposalRequest];

// Recompute bounded session summaries on writes. No event joins on CRM reads.
export async function refreshScores(ids) {
  const sessions = await VisitorSession.find({ sessionId: { $in: ids } })
    .select("sessionId visitorId activityRevision createdAt intentActions pagesVisited productsTouched totalTimeSeconds submissions").lean();
  if (!sessions.length) return;
  const firstVisits = await VisitorSession.aggregate([
    { $match: { visitorId: { $in: sessions.map(s => s.visitorId) } } },
    { $group: { _id: "$visitorId", first: { $min: "$createdAt" } } },
  ]);
  const first = new Map(firstVisits.map(v => [v._id, v.first]));
  const byId = new Map(sessions.map(s => [s.sessionId, s]));
  const score = (s, model, brief) => ({
    ...scoreLead(s, first.get(s.visitorId) < s.createdAt, model, brief),
    scoreRevision: s.activityRevision || 0,
  });
  await VisitorSession.bulkWrite(sessions.map(s => ({ updateOne: {
    filter: { _id: s._id, activityRevision: s.activityRevision ?? null },
    update: { $set: score(s) },
  } })));
  const linked = sessions.filter(s => s.submissions?.length).map(s => s.sessionId);
  if (!linked.length) return;
  await Promise.all(leadModels.map(async Model => {
    const leads = await Model.find({ guestSessionId: { $in: linked } }).select("guestSessionId requestType enquiryType").lean();
    if (!leads.length) return;
    await Model.bulkWrite(leads.map(lead => {
      const fields = score(byId.get(lead.guestSessionId), Model.modelName, lead);
      return { updateOne: {
        filter: { _id: lead._id, $or: [{ scoreRevision: null }, { scoreRevision: { $lte: fields.scoreRevision } }] },
        update: { $set: fields }, timestamps: false,
      } };
    }));
  }));
}

export async function updateScores(ids) {
  try { await refreshScores(ids); }
  catch (error) { log("error", "lead.score_refresh_failed", { type: error.name }); }
}
