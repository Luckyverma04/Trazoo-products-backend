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
