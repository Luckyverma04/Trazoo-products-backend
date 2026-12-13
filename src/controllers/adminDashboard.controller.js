import { updateScores } from "../utils/refreshScores.js";
import { openEnquiry, openKit } from "../utils/leadScore.js";
import { log } from "../utils/logger.js";
import mongoose from "mongoose";
import Enquiry from "../models/enquiry.model.js";
import KitEnquiry from "../models/KitEnquiry.model.js";
import ProposalRequest from "../models/proposalRequest.model.js";
import Product from "../models/product.model.js";
import FootprintEvent from "../models/FootprintEvent.js";
import VisitorSession from "../models/VisitorSession.js";

/* ================================================
   HELPERS
   ================================================ */
const getDateFilter = (range = "30d") => {
  const now = new Date();
  let startDate;

  switch (range) {
    case "7d":
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      break;
    case "30d":
      startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      break;
    case "90d":
      startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
      break;
    case "1y":
      startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
      break;
    case "all":
    default:
      startDate = null;
      break;
  }

  return startDate ? { createdAt: { $gte: startDate } } : {};
};

const VALID_EVENT_TYPES = new Set([
  "PAGE_VIEW",
  "PAGE_EXIT",
  "PRODUCT_VIEW",
  "PRODUCT_CLICK",
  "CUSTOMIZER_OPEN",
  "ADD_TO_PACKAGE",
]);

const PRODUCT_EVENT_TYPES = new Set([
  "PRODUCT_VIEW",
  "PRODUCT_CLICK",
  "CUSTOMIZER_OPEN",
  "ADD_TO_PACKAGE",
]);

const toValidObjectId = (value) => {
  if (!value) return null;
  const str = String(value).trim();
  return mongoose.Types.ObjectId.isValid(str) ? str : null;
};

/* ================================================
   PUBLIC: Footprint Ingestion (JSON + sendBeacon)
   ================================================ */
export const ingestFootprint = async (req, res) => {
  try {
    if (req.user || req.headers.authorization) {
      return res.status(202).json({ success: true, ignored: true });
    }

    let rawBody = req.body;
    if (typeof rawBody === "string") {
      try {
        rawBody = JSON.parse(rawBody);
      } catch {
        return res.status(400).json({ success: false, message: "Invalid JSON payload" });
      }
    }

    const events = Array.isArray(rawBody) ? rawBody : rawBody ? [rawBody] : [];

    if (events.some(event => event?.isInternal === true || event?.isLoggedIn === true || event?.userId)) {
      return res.status(202).json({ success: true, ignored: true });
    }
    if (events.length > 20 || events.some(event => !event || typeof event !== "object" ||
      Array.isArray(event) || Buffer.byteLength(JSON.stringify(event)) > 8192 ||
      ![event.sessionId, event.visitorId].every(id => typeof id === "string" && /^[a-zA-Z0-9_-]{8,100}$/.test(id)) ||
      typeof event.route !== "string" || !VALID_EVENT_TYPES.has(event.eventType))) {
      return res.status(400).json({ code: "INVALID_BATCH", message: "Invalid footprint batch." });
    }
    if (events.length === 0) {
      return res.status(400).json({ success: false, message: "No events provided" });
    }

    // Also check for explicit isInternal flag in body
    if (rawBody && typeof rawBody === "object" && rawBody.isInternal === true) {
      return res.status(202).json({ success: true, ignored: true, message: "Internal flag set - footprints not tracked" });
    }

    const now = new Date();
    const enrichedEvents = events
      .slice(0, 50)
      .map((event) => {
        if (!event || typeof event !== "object") return null;

        const sessionId = String(event.sessionId || "").trim();
        const visitorId = String(event.visitorId || "").trim();
        const route = String(event.route || "").trim();
        const eventType = String(event.eventType || "").trim();

        if (!sessionId || !visitorId || !route || /^\/(?:admin|associate|reset-password)(?:[/?#]|$)/i.test(route) || !VALID_EVENT_TYPES.has(eventType)) {
          return null;
        }

        const timeSpent = Math.max(
          0,
          Math.min(86400, Math.round(Number(event.timeSpentSeconds) || 0))
        );

        const validProductId = toValidObjectId(event.productId);
        const extraMeta =
          event.metadata && typeof event.metadata === "object" ? { ...event.metadata } : {};
        if (!validProductId && event.productId) {
          extraMeta.presetId = String(event.productId);
        }

        return {
          sessionId,
          visitorId,
          route: route.slice(0, 300),
          pagePath: String(event.pagePath || route).slice(0, 300),
          referrer: String(event.referrer || "").slice(0, 500),
          timeSpentSeconds: timeSpent,
          eventType,
          productId: validProductId,
          productName: String(event.productName || "").trim().slice(0, 200),
          category: String(event.category || "").trim().slice(0, 120),
          metadata: extraMeta,
          device:
            event.device && typeof event.device === "object"
              ? {
                  userAgent: String(event.device.userAgent || req.headers["user-agent"] || "").slice(0, 300),
                  platform: String(event.device.platform || "").slice(0, 80),
                  viewport: String(event.device.viewport || "").slice(0, 40),
                  language: String(event.device.language || "").slice(0, 40),
                }
              : {
                  userAgent: String(req.headers["user-agent"] || "").slice(0, 300),
                  platform: "",
                  viewport: "",
                  language: "",
                },
          createdAt: Number.isFinite(Date.parse(event.occurredAt)) ? new Date(Math.min(now.getTime(), Date.parse(event.occurredAt))) : now,
        };
      })
      .filter(Boolean);

    if (enrichedEvents.length === 0) {
      return res.status(400).json({ success: false, message: "No valid events" });
    }

    await FootprintEvent.insertMany(enrichedEvents, { ordered: false });

    const sessionUpdates = Object.create(null);

    for (const event of enrichedEvents) {
      if (!sessionUpdates[event.sessionId]) {
        sessionUpdates[event.sessionId] = {
          sessionId: event.sessionId,
          visitorId: event.visitorId,
          device: event.device,
          referrer: event.referrer,
          pagesVisited: [],
          productsTouched: [],
          intentActions: new Set(),
          totalTimeIncrement: 0,
          hasExit: false,
        };
      }

      const session = sessionUpdates[event.sessionId];

      if (event.eventType === "PAGE_VIEW" || event.eventType === "PAGE_EXIT") {
        if (event.eventType === "PAGE_EXIT") {
          session.hasExit = true;
          session.totalTimeIncrement += event.timeSpentSeconds;
        }

        const existingPage = session.pagesVisited.find((p) => p.route === event.route);
        if (existingPage && event.eventType === "PAGE_EXIT") {
          existingPage.exitedAt = event.createdAt;
          existingPage.timeSpentSeconds = event.timeSpentSeconds;
        } else {
          session.pagesVisited.push({
            route: event.route,
            pagePath: event.pagePath,
            enteredAt: event.createdAt,
            exitedAt: event.eventType === "PAGE_EXIT" ? event.createdAt : null,
            timeSpentSeconds: event.timeSpentSeconds,
          });
        }
      }

      if (PRODUCT_EVENT_TYPES.has(event.eventType)) session.intentActions.add(event.eventType);
      if (PRODUCT_EVENT_TYPES.has(event.eventType) && (event.productId || event.productName)) {
        const touchKey = event.productId ? String(event.productId) : `name:${event.productName}`;
        let productTouch = session.productsTouched.find((p) => p._key === touchKey);

        if (!productTouch) {
          productTouch = {
            _key: touchKey,
            productId: event.productId || undefined,
            productName: event.productName,
            category: event.category,
            interactionTypes: [],
            firstInteractionAt: event.createdAt,
            lastInteractionAt: event.createdAt,
            interactionCount: 0,
          };
          session.productsTouched.push(productTouch);
        }

        if (!productTouch.interactionTypes.includes(event.eventType)) {
          productTouch.interactionTypes.push(event.eventType);
        }
        productTouch.lastInteractionAt = event.createdAt;
        productTouch.interactionCount += 1;
      }
    }

    const bulkOps = Object.values(sessionUpdates).map((session) => {
      const cleanedProducts = session.productsTouched.map((entry) => ({
        ...(entry.productId ? { productId: entry.productId } : {}),
        productName: entry.productName,
        category: entry.category,
        interactionTypes: entry.interactionTypes,
        firstInteractionAt: entry.firstInteractionAt,
        lastInteractionAt: entry.lastInteractionAt,
        interactionCount: entry.interactionCount,
      }));

      const pushFields = {};
      if (session.pagesVisited.length > 0) {
        pushFields.pagesVisited = { $each: session.pagesVisited, $slice: -60 };
      }
      if (cleanedProducts.length > 0) {
        pushFields.productsTouched = { $each: cleanedProducts, $slice: -60 };
      }

      const updateDoc = {
        $inc: { activityRevision: 1 },
        $set: {
          visitorId: session.visitorId,
          device: session.device,
          referrer: session.referrer,
          updatedAt: now,
          isActive: !session.hasExit,
          ...(session.hasExit ? { endTime: now } : {}),
        },
        $setOnInsert: {
          startTime: now,
          createdAt: now,
        },
      };

      if (session.intentActions.size) updateDoc.$addToSet = { intentActions: { $each: [...session.intentActions] } };
      if (session.totalTimeIncrement > 0) {
        updateDoc.$inc.totalTimeSeconds = session.totalTimeIncrement;
      }
      if (Object.keys(pushFields).length > 0) {
        updateDoc.$push = pushFields;
      }

      return {
        updateOne: {
          filter: { sessionId: session.sessionId, visitorId: session.visitorId },
          update: updateDoc,
          upsert: true,
        },
      };
    });

    if (bulkOps.length > 0) {
      await VisitorSession.bulkWrite(bulkOps);
      await updateScores(Object.keys(sessionUpdates));
    }

    res.status(201).json({ success: true, received: enrichedEvents.length });
  } catch (error) {
    log("error", "footprint_ingestion_error", { requestId: req.id, type: error.name });
    res.status(503).json({ code: "INGEST_UNAVAILABLE" });
  }
};

/* ================================================
   INTERNAL: Purge footprints for admin/associate
   ================================================ */
export const purgeInternalFootprints = async (req, res) => {
  try {
    // req.user is set by protect middleware
    const userRole = req.user?.role;
    if (userRole !== "admin" && userRole !== "associate") {
      return res.status(403).json({ success: false, message: "Forbidden - admin/associate only" });
    }

    const { sessionId, visitorId } = req.body || {};

    if (!sessionId && !visitorId) {
      return res.status(400).json({ success: false, message: "sessionId or visitorId required" });
    }

    const orConditions = [];
    if (sessionId) orConditions.push({ sessionId: String(sessionId).trim() });
    if (visitorId) orConditions.push({ visitorId: String(visitorId).trim() });

    const query = { $or: orConditions };

    const [eventsDeleted, sessionsDeleted] = await Promise.all([
      FootprintEvent.deleteMany(query),
      VisitorSession.deleteMany(query),
    ]);

    res.json({
      success: true,
      message: "Internal footprints purged",
      deleted: {
        events: eventsDeleted.deletedCount,
        sessions: sessionsDeleted.deletedCount,
      },
    });
  } catch (error) {
    log("error", "purge_internal_footprints_error", { requestId: req.id, type: error.name });
    res.status(500).json({ success: false, message: error.message });
  }
};

/* ================================================
   ADMIN: Dashboard Overview (Unified CRM)
   ================================================ */
export const getDashboardOverview = async (req, res) => {
  try {
    const range = req.query.range || "30d";
    const dateFilter = getDateFilter(range);

    const [
      hotEnquiries, hotKits, hotProposals,
      totalEnquiries,
      totalKitEnquiries,
      totalProposals,
      totalProducts,
      recentEnquiries,
      recentKitEnquiries,
      recentProposals,
      statusBreakdown,
      kitStatusBreakdown,
      enquiryTypeBreakdown,
      enquiryTrend,
      productCategoryBreakdown,
    ] = await Promise.all([
      Enquiry.countDocuments({ ...openEnquiry, leadTemperature: "Hot", leadSource: { $ne: "SELF" } }),
      KitEnquiry.countDocuments({ ...openKit, leadTemperature: "Hot" }),
      ProposalRequest.countDocuments({ leadTemperature: "Hot" }),
      Enquiry.countDocuments({ ...dateFilter, leadSource: { $ne: "SELF" } }),
      KitEnquiry.countDocuments(dateFilter),
      ProposalRequest.countDocuments(dateFilter),
      Product.countDocuments({ isActive: true }),
      Enquiry.find({ ...dateFilter, leadSource: { $ne: "SELF" } })
        .sort({ createdAt: -1 })
        .limit(6)
        .select("fullName email phone company enquiryType kitQuantity estimatedTotal status createdAt assignedTo leadScore leadTemperature leadReasons")
        .populate("assignedTo", "name email")
        .lean(),
      KitEnquiry.find(dateFilter)
        .sort({ createdAt: -1 })
        .limit(6)
        .select("name email phone requestType customizationType quantity perKitPrice totalPrice status createdAt leadScore leadTemperature leadReasons")
        .lean(),
      ProposalRequest.find(dateFilter)
        .sort({ createdAt: -1 })
        .limit(6)
        .select("name email phone company programme qty deadline createdAt leadScore leadTemperature leadReasons")
        .lean(),
      Enquiry.aggregate([
        { $match: { ...dateFilter, leadSource: { $ne: "SELF" } } },
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
      KitEnquiry.aggregate([
        { $match: dateFilter },
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
      Enquiry.aggregate([
        { $match: { ...dateFilter, leadSource: { $ne: "SELF" } } },
        { $group: { _id: { $ifNull: ["$enquiryType", "GENERAL"] }, count: { $sum: 1 } } },
      ]),
      Enquiry.aggregate([
        { $match: { ...dateFilter, leadSource: { $ne: "SELF" } } },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
        { $limit: 30 },
      ]),
      Product.aggregate([
        { $match: { isActive: true } },
        { $group: { _id: "$category", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
    ]);

    res.json({
      success: true,
      data: {
        hotLeads: { enquiries: hotEnquiries, kits: hotKits, proposals: hotProposals },
        kpis: {
          totalEnquiries,
          totalKitEnquiries,
          totalProposals,
          totalProducts,
        },
        recentActivity: {
          enquiries: recentEnquiries,
          kitEnquiries: recentKitEnquiries,
          proposals: recentProposals,
        },
        charts: {
          statusBreakdown,
          kitStatusBreakdown,
          enquiryTypeBreakdown,
          enquiryTrend,
          productCategoryBreakdown,
        },
      },
    });
  } catch (error) {
    log("error", "dashboard_overview_error", { requestId: req.id, type: error.name });
    res.status(500).json({ success: false, message: error.message });
  }
};

/* ================================================
   ADMIN: Footprints Analytics
   ================================================ */
export const getFootprintsAnalytics = async (req, res) => {
  try {
    const range = req.query.range || "30d";
    const dateFilter = getDateFilter(range);

    const buildProductAggregation = (eventType, metricKey) =>
      FootprintEvent.aggregate([
        {
          $match: {
            ...dateFilter,
            eventType,
            $or: [{ productId: { $ne: null } }, { productName: { $ne: "" } }],
          },
        },
        {
          $group: {
            _id: { $ifNull: ["$productId", "$productName"] },
            productId: { $first: "$productId" },
            productName: { $first: "$productName" },
            category: { $first: "$category" },
            [metricKey]: { $sum: 1 },
            uniqueSessions: { $addToSet: "$sessionId" },
          },
        },
        {
          $project: {
            productId: 1,
            productName: 1,
            category: 1,
            [metricKey]: 1,
            uniqueSessions: { $size: "$uniqueSessions" },
          },
        },
        { $sort: { [metricKey]: -1 } },
        { $limit: 20 },
      ]);

    const [
      totalEvents,
      uniqueSessions,
      uniqueVisitors,
      avgTimePerPage,
      topPages,
      eventTypeBreakdown,
      topViewedProducts,
      topClickedProducts,
      topCustomizedProducts,
      topAddedToPackageProducts,
      recentSessions,
      eventsOverTime,
      sessionsOverTime,
    ] = await Promise.all([
      FootprintEvent.countDocuments(dateFilter),
      FootprintEvent.aggregate([{ $match: dateFilter }, { $group: { _id: "$sessionId" } }, { $count: "count" }]).allowDiskUse(true).then(rows => rows[0]?.count || 0),
      FootprintEvent.aggregate([{ $match: dateFilter }, { $group: { _id: "$visitorId" } }, { $count: "count" }]).allowDiskUse(true).then(rows => rows[0]?.count || 0),

      FootprintEvent.aggregate([
        {
          $match: {
            ...dateFilter,
            eventType: { $in: ["PAGE_VIEW", "PAGE_EXIT"] },
            timeSpentSeconds: { $gt: 0 },
          },
        },
        {
          $group: {
            _id: "$route",
            avgTime: { $avg: "$timeSpentSeconds" },
            count: { $sum: 1 },
          },
        },
        { $sort: { avgTime: -1 } },
        { $limit: 20 },
      ]),

      FootprintEvent.aggregate([
        { $match: { ...dateFilter, eventType: "PAGE_VIEW" } },
        {
          $group: {
            _id: "$route",
            views: { $sum: 1 },
            uniqueSessions: { $addToSet: "$sessionId" },
          },
        },
        {
          $project: {
            route: "$_id",
            views: 1,
            uniqueSessions: { $size: "$uniqueSessions" },
          },
        },
        { $sort: { views: -1 } },
        { $limit: 20 },
      ]),

      FootprintEvent.aggregate([
        { $match: dateFilter },
        { $group: { _id: "$eventType", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),

      buildProductAggregation("PRODUCT_VIEW", "views"),
      buildProductAggregation("PRODUCT_CLICK", "clicks"),
      buildProductAggregation("CUSTOMIZER_OPEN", "opens"),
      buildProductAggregation("ADD_TO_PACKAGE", "adds"),

      VisitorSession.find(dateFilter)
        .sort({ updatedAt: -1, createdAt: -1 })
        .limit(10)
        .select(
          "sessionId visitorId device referrer pagesVisited productsTouched createdAt updatedAt endTime isActive totalTimeSeconds"
        )
        .lean(),

      FootprintEvent.aggregate([
        { $match: dateFilter },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
        { $limit: 30 },
      ]),

      VisitorSession.aggregate([
        { $match: dateFilter },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
        { $limit: 30 },
      ]),
    ]);

    res.json({
      success: true,
      data: {
        overview: {
          totalEvents,
          uniqueSessions,
          uniqueVisitors,
          avgTimePerPage: avgTimePerPage.map((p) => ({
            route: p._id,
            avgTimeSeconds: Math.round(p.avgTime),
            views: p.count,
          })),
        },
        topPages: topPages.map((p) => ({
          route: p.route,
          views: p.views,
          uniqueSessions: p.uniqueSessions,
        })),
        eventTypeBreakdown: eventTypeBreakdown.map((e) => ({
          eventType: e._id,
          count: e.count,
        })),
        topProducts: {
          viewed: topViewedProducts,
          clicked: topClickedProducts,
          customized: topCustomizedProducts,
          addedToPackage: topAddedToPackageProducts,
        },
        recentSessions: recentSessions.map((s) => ({
          sessionId: s.sessionId,
          visitorId: s.visitorId,
          device: s.device,
          referrer: s.referrer,
          pagesVisited: Array.isArray(s.pagesVisited) ? s.pagesVisited : [],
          productsTouched: Array.isArray(s.productsTouched) ? s.productsTouched : [],
          createdAt: s.createdAt,
          updatedAt: s.updatedAt,
          endTime: s.endTime,
          isActive: s.isActive,
          totalTimeSeconds: s.totalTimeSeconds || 0,
        })),
        charts: {
          eventsOverTime: eventsOverTime.map((e) => ({ date: e._id, count: e.count })),
          sessionsOverTime: sessionsOverTime.map((s) => ({ date: s._id, count: s.count })),
        },
      },
    });
  } catch (error) {
    log("error", "footprints_analytics_error", { requestId: req.id, type: error.name });
    res.status(500).json({ success: false, message: error.message });
  }
};
