import { scoreLead, scoreFilter } from "../src/utils/leadScore.js";
import { refreshScores, leadModels } from "../src/utils/refreshScores.js";
import enquiryRouter from "../src/routes/enquiry.route.js";
import Enquiry from "../src/models/enquiry.model.js";
import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import jwt from "jsonwebtoken";
import axios from "axios";
import { requestContext, limitFootprints } from "../src/middleware/request.js";
import { protect } from "../src/middleware/auth.middleware.js";
import { isAssociate } from "../src/middleware/admin.middleware.js";
import { ingestFootprint } from "../src/controllers/adminDashboard.controller.js";
import { forgotPassword } from "../src/controllers/user.controller.js";
import { User } from "../src/models/user.model.js";
import VisitorSession from "../src/models/VisitorSession.js";
import { getIndicativeUnitPrice, getCustomizationCost, kitLinePrice } from "../src/utils/pricing.js";
import { saveGuestLead } from "../src/utils/guestLead.js";
import { enquiryTransitions } from "../src/models/enquiry.model.js";

function response() {
  return {
    status(code) { this.code = code; return this; },
    json(body) { this.body = body; return this; },
  };
}

test("tier prices respect quantity breaks without changing the source", () => {
  const product = { pricingTiers: [{ minQty: 50, indicativeUnitPrice: 70 }, { minQty: 10, indicativeUnitPrice: 90 }],
    customizationMethods: [{ method: "Laser", indicativeCostPerUnit: 8 }] };
  assert.equal(getIndicativeUnitPrice(product, 20), 90);
  assert.equal(getIndicativeUnitPrice(product, 50), 70);
  assert.equal(getCustomizationCost(product, "LASER"), 8);
  assert.equal(getCustomizationCost(product, "none"), 0);
  assert.equal(kitLinePrice(product, 50).total, 78);
  assert.equal(kitLinePrice(product, 50, { brandingType: "none" }).total, 70);
  assert.equal(product.pricingTiers[0].minQty, 50);
  assert.equal(getIndicativeUnitPrice({ unitPrice: 12 }, 10), 12);
});

test("staff access excludes customers and cancelled leads are terminal", () => {
  for (const role of ["admin", "associate", "customer"]) {
    const res = response();
    isAssociate({ user: { role } }, res, () => { res.code = 200; });
    assert.equal(res.code, role === "customer" ? 403 : 200);
  }
  assert.deepEqual(enquiryTransitions.CANCELLED, []);
});

test("HTTP auth and footprint limits include correlation IDs", async t => {
  process.env.JWT_SECRET = "local-test-only";
  const app = express();
  app.use(requestContext);
  app.get("/private", protect, (_, res) => res.end());
  app.post("/events", limitFootprints, express.json({limit: "48kb"}), ingestFootprint);
  const server = app.listen(0, "127.0.0.1");
  await new Promise(resolve => server.once("listening", resolve));
  t.after(() => server.close());
  const base = `http://127.0.0.1:${server.address().port}`;
  for (const [token, code] of [["bad", "TOKEN_INVALID"], [jwt.sign({}, process.env.JWT_SECRET, { expiresIn: -1 }), "TOKEN_EXPIRED"]]) {
    const res = await fetch(base + "/private", { headers: { Authorization: "Bearer " + token } });
    const body = await res.json();
    assert.equal(res.status, 401);
    assert.equal(body.code, code);
    assert.equal(body.requestId, res.headers.get("x-request-id"));
  }
  const headers = { "Content-Type": "application/json" };
  const post = body => fetch(base + "/events", { method: "POST", headers, body: JSON.stringify(body) });
  assert.equal((await post(Array(21).fill({}))).status, 400);
  headers.Authorization = "Bearer test";
  assert.equal((await (await post([{}])).json()).ignored, true);
});

test("concurrent retries link one guest record and skip signed-in linking", async t => {
  t.mock.method(VisitorSession, "find", () => ({ select: () => ({ lean: async () => [] }) }));
  const records = new Map();
  const links = new Set();
  t.mock.method(VisitorSession, "updateOne", async (_, change) => {
    if (change.$addToSet) links.add(JSON.stringify(change.$addToSet));
    return { matchedCount: 1 };
  });
  const model = {
    modelName: "Enquiry",
    async create(row) {
      if (records.has(row._id)) throw Object.assign(new Error(), { code: 11000 });
      records.set(row._id, row);
      return row;
    },
    async findOne(filter) { return records.get(filter._id); },
  };
  const req = { headers: {}, body: { guestSession: { sessionId: "session123", visitorId: "visitor123" } } };
  const fields = { email: "Guest@example.org", requirement: "Kit" };
  const results = await Promise.all([saveGuestLead(model, req, fields), saveGuestLead(model, req, fields)]);
  assert.equal(results.filter(item => item.repeated).length, 1);
  assert.equal(links.size, 1);
  req.user = { role: "customer" };
  const signed = await saveGuestLead(model, req, fields);
  assert.equal(signed.record.guestSessionId, undefined);
  assert.equal(links.size, 1);
});

test("failed delivery revokes only its token and returns the same neutral receipt", async t => {
  process.env.BREVO_API_KEY = "test";
  process.env.BREVO_SENDER_EMAIL = "test@example.org";
  delete process.env.EMAIL_USER;
  delete process.env.EMAIL_PASS;
  const user = new User({ email: "guest@example.org" });
  t.mock.method(user, "save", async () => {});
  t.mock.method(User, "findOne", async ({ email }) => email === user.email ? user : null);
  const update = t.mock.method(User, "updateOne", async () => ({}));
  t.mock.method(axios, "post", async () => { throw new Error("fixture failure"); });
  const known = response();
  const unknown = response();
  await forgotPassword({ body: { email: user.email } }, known);
  await forgotPassword({ body: { email: "unknown@example.org" } }, unknown);
  assert.deepEqual(known.body, unknown.body);
  assert.equal(known.body.success, undefined);
  assert.equal(update.mock.calls[0].arguments[0].resetPasswordToken, user.resetPasswordToken);
});

test("associate HTTP routes scope reads to the authenticated assignee", async t => {
  process.env.JWT_SECRET = "local-test-only";
  const id = "aaaabbbbccccddddeeeeffff";
  const leadId = "111122223333444455556666";
  let role = "associate";
  t.mock.method(User, "findById", () => ({ select: async () => ({ _id: id, role }) }));
  const query = t.mock.method(Enquiry, "findOne", () => ({ populate: async () => null }));
  const app = express();
  app.use(requestContext);
  app.use("/api/enquiry", enquiryRouter);
  const server = app.listen(0, "127.0.0.1");
  await new Promise(resolve => server.once("listening", resolve));
  t.after(() => server.close());
  const base = `http://127.0.0.1:${server.address().port}/api/enquiry`;
  const headers = { Authorization: "Bearer " + jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "1h" }) };
  assert.equal((await fetch(base, { headers })).status, 403);
  assert.equal((await fetch(base + "/" + leadId, { headers })).status, 404);
  assert.deepEqual(query.mock.calls[0].arguments[0], { _id: leadId, assignedTo: id });
  role = "customer";
  assert.equal((await fetch(base + "/my/leads", { headers })).status, 403);
});

test("lead bands, capped scores and duplicate signals are deterministic", () => {
  assert.equal(scoreLead().leadTemperature, "Cold");
  assert.equal(scoreLead({}, false, "ProposalRequest").leadTemperature, "Warm");
  assert.equal(scoreLead({}, false, "KitEnquiry", { requestType: "customization" }).leadScore, 40);
  const session = {
    pagesVisited: [{ route: "/products", enteredAt: new Date(1) }, { route: "/products?q=kit", enteredAt: new Date(1800001) }],
    productsTouched: Array.from({ length: 5 }, (_, productId) => ({ productId: String(productId), interactionTypes: ["PRODUCT_CLICK"] })),
    submissions: [{ kind: "Enquiry" }], totalTimeSeconds: 120,
  };
  const result = scoreLead(session);
  assert.equal(result.leadScore, 78);
  assert.equal(result.leadTemperature, "Hot");
  assert.ok(result.leadReasons.includes("Repeat visitor (+10)"));
  session.productsTouched.push(session.productsTouched[0]);
  session.submissions.push(session.submissions[0]);
  assert.deepEqual(scoreLead(session), result);
  assert.equal(scoreLead(session, true, "ProposalRequest").leadScore, 100);
  assert.deepEqual(scoreFilter({ temperature: "Priority" }), { leadTemperature: "Hot" });
  assert.deepEqual(scoreFilter({ temperature: { $ne: "Cold" } }), {});
});

test("session refresh updates all linked lead types without changing timestamps", async t => {
  const session = { _id: "s", sessionId: "sid", visitorId: "vid", createdAt: new Date(2000), activityRevision: 2,
    submissions: leadModels.map(Model => ({ kind: Model.modelName })) };
  const query = rows => ({ select: () => ({ lean: async () => rows }) });
  t.mock.method(VisitorSession, "find", () => query([session]));
  t.mock.method(VisitorSession, "aggregate", async () => [{ _id: "vid", first: new Date(1) }]);
  const writes = [];
  t.mock.method(VisitorSession, "bulkWrite", async rows => writes.push(...rows));
  for (const Model of leadModels) {
    t.mock.method(Model, "find", () => query([{ _id: Model.modelName, guestSessionId: "sid" }]));
    t.mock.method(Model, "bulkWrite", async rows => writes.push(...rows));
  }
  await refreshScores(["sid"]);
  assert.equal(writes.length, 4);
  for (const { updateOne } of writes) {
    assert.equal(updateOne.update.$set.leadScore, 85);
    assert.equal(updateOne.update.$set.scoreRevision, 2);
    if (updateOne.filter._id !== "s") assert.equal(updateOne.timestamps, false);
  }
});
