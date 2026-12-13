// Run from backend with node scripts/backfillLeadScores.js after deploying the schema.
import "dotenv/config";
import mongoose from "mongoose";
import VisitorSession from "../src/models/VisitorSession.js";
import { leadModels, refreshScores } from "../src/utils/refreshScores.js";
import { scoreLead } from "../src/utils/leadScore.js";

await mongoose.connect(process.env.MONGO_URI);
try {
  let ids = [];
  for await (const session of VisitorSession.find().select("sessionId").lean().cursor()) {
    ids.push(session.sessionId);
    if (ids.length === 100) {
      await refreshScores(ids);
      ids = [];
    }
  }
  if (ids.length) await refreshScores(ids);
  // Unlinked submissions and leads whose session has already expired.
  for (const Model of leadModels) {
    const cursor = Model.find({ leadScore: null }).select("enquiryType requestType leadSource").lean().cursor();
    for await (const lead of cursor) {
      const kind = lead.leadSource === "SELF" ? undefined : Model.modelName;
      await Model.updateOne({ _id: lead._id, leadScore: null }, { $set: scoreLead({}, false, kind, lead) }, { timestamps: false });
    }
  }
} finally {
  await mongoose.disconnect();
}
