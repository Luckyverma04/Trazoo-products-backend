import { scoreFilter, openEnquiry, scoreLead } from "../utils/leadScore.js";
import { log } from "../utils/logger.js";
import { enquiryTransitions } from "../models/enquiry.model.js";
import { User } from "../models/user.model.js";

function leadScope(req) {
  return req.user.role === "admin" ? { _id: req.params.id } : { _id: req.params.id, assignedTo: req.user._id };
}

async function validAssignee(id) {
  return typeof id === "string" && /^[a-f0-9]{24}$/i.test(id) && User.exists({ _id: id, role: "associate" });
}

import { saveGuestLead } from "../utils/guestLead.js";
import Enquiry from "../models/enquiry.model.js";
import Product from "../models/product.model.js";
import sendEmail, { getAdminEmail } from "../utils/sendEmail.js";
import {
  getIndicativeUnitPrice,
  getCustomizationCost,
  INDICATIVE_PRICING_DISCLAIMER,
} from "../utils/pricing.js";
import csv from "csv-parser";
import fs from "fs";

const escapeHtml = (value = "") =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

// ================= EMAIL =================
const sendUserEmail = async (email, name, enquiry) => {
  const safeName = escapeHtml(name || "Customer");
  const packageSummaryHtml =
    enquiry?.items?.length > 0
      ? `
        <p><strong>Package Summary (${enquiry.kitQuantity || enquiry.quantity || 0} kits):</strong></p>
        <ul>
          ${enquiry.items
            .map(
              (item) =>
                `<li>${escapeHtml(item.productName)}${item.brandingMethod && item.brandingMethod !== "None" ? ` (${escapeHtml(item.brandingMethod)})` : ""} — Est. ₹${item.lineUnitTotal}/unit</li>`
            )
            .join("")}
        </ul>
        <p><strong>Indicative Estimate:</strong> ₹${Number(enquiry.estimatedPerKit || 0).toLocaleString("en-IN")}/kit · Total Est. ₹${Number(enquiry.estimatedTotal || 0).toLocaleString("en-IN")} + GST</p>
        <p style="font-size:12px;color:#666;"><em>${escapeHtml(INDICATIVE_PRICING_DISCLAIMER)}</em></p>
      `
      : "";

  return sendEmail({
    to: email,
    subject: "Your Corporate Gifting Enquiry Has Been Received — Trazoo Global",
    context: "CUSTOMER_CONFIRMATION",
    meta: { enquiryId: String(enquiry?._id || ""), enquiryType: enquiry?.enquiryType },
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 640px;">
        <h2 style="color:#DF4607;">Thank you, ${safeName}!</h2>
        <p>We have received your corporate gifting requirement. Our sourcing & branding team will reach out within 1 working day.</p>
        ${packageSummaryHtml}
        ${enquiry?.customBrandRequest ? `<p><strong>Custom Brand / Sourcing Request:</strong> ${escapeHtml(enquiry.customBrandRequest)}</p>` : ""}
        <p style="color:#777;">Team Trazoo Global</p>
      </div>
    `,
  });
};
// ================= ADMIN ENQUIRY EMAIL =================
const sendAdminEnquiryEmail = async (enquiry) => {
  const adminRecipient = getAdminEmail();
  const adminUrl = `https://trazooglobal.com/admin/lead/${enquiry._id}`;

  const packageRows =
    enquiry.items && enquiry.items.length > 0
      ? `
        <h3>Selected Gift Package (${enquiry.kitQuantity || enquiry.quantity || "—"} kits)</h3>
        <table style="border-collapse:collapse;width:100%;margin-bottom:12px;">
          <thead>
            <tr style="background:#f5f5f5;">
              <th style="padding:8px;border:1px solid #ddd;text-align:left;">Product</th>
              <th style="padding:8px;border:1px solid #ddd;text-align:left;">Branding</th>
              <th style="padding:8px;border:1px solid #ddd;text-align:right;">Base Est.</th>
              <th style="padding:8px;border:1px solid #ddd;text-align:right;">Branding Est.</th>
              <th style="padding:8px;border:1px solid #ddd;text-align:right;">Line Total</th>
            </tr>
          </thead>
          <tbody>
            ${enquiry.items
              .map(
                (item) => `
                <tr>
                  <td style="padding:8px;border:1px solid #ddd;">${escapeHtml(item.productName)}</td>
                  <td style="padding:8px;border:1px solid #ddd;">${escapeHtml(item.brandingMethod || "None")}</td>
                  <td style="padding:8px;border:1px solid #ddd;text-align:right;">₹${item.indicativeUnitPrice}</td>
                  <td style="padding:8px;border:1px solid #ddd;text-align:right;">₹${item.indicativeBrandingCost}</td>
                  <td style="padding:8px;border:1px solid #ddd;text-align:right;"><strong>₹${item.lineUnitTotal}</strong></td>
                </tr>`
              )
              .join("")}
          </tbody>
        </table>
        <p><strong>Server-Calculated Indicative Estimate:</strong> ₹${Number(enquiry.estimatedPerKit || 0).toLocaleString("en-IN")}/kit · Total ₹${Number(enquiry.estimatedTotal || 0).toLocaleString("en-IN")} + GST</p>
      `
      : "";

  return sendEmail({
    to: adminRecipient,
    replyTo: enquiry.email || undefined,
    subject: `🚨 New ${enquiry.enquiryType === "CUSTOM_SOURCING" ? "Custom Sourcing" : enquiry.enquiryType === "GIFT_PACKAGE" ? "Gift Package" : "Website"} Enquiry - ${enquiry.fullName}`,
    context: "ADMIN_NOTIFICATION",
    meta: { enquiryId: String(enquiry?._id || ""), enquiryType: enquiry?.enquiryType },
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 700px; margin: auto;">

        <h2 style="color:#DF4607;">
          🚨 New Trazoo Enquiry (${escapeHtml(enquiry.enquiryType || "GENERAL")})
        </h2>

        <p>
          A new requirement has been submitted from the website.
        </p>

        <hr />

        <h3>Customer Details</h3>

        <p>
          <strong>Name:</strong> ${escapeHtml(enquiry.fullName)}
        </p>

        <p>
          <strong>Company:</strong> ${escapeHtml(enquiry.company || "Not provided")}
        </p>

        <p>
          <strong>Email:</strong> ${escapeHtml(enquiry.email || "Not provided")}
        </p>

        <p>
          <strong>Phone:</strong> ${escapeHtml(enquiry.phone || "Not provided")}
        </p>

        <p>
          <strong>Delivery City / Location:</strong> ${escapeHtml(enquiry.deliveryCity || enquiry.location || "Not provided")}
        </p>

        <h3>Requirement</h3>

        <p>
          ${escapeHtml(enquiry.requirement || enquiry.lookingFor || "Not provided")}
        </p>

        ${enquiry.occasion ? `<p><strong>Occasion:</strong> ${escapeHtml(enquiry.occasion)}</p>` : ""}

        <p>
          <strong>Quantity:</strong>
          ${enquiry.kitQuantity || enquiry.quantity || "Not provided"}
        </p>

        <p>
          <strong>Required By:</strong>
          ${
            enquiry.neededByDate || enquiry.requiredBy
              ? new Date(enquiry.neededByDate || enquiry.requiredBy).toLocaleDateString("en-IN")
              : "Not provided"
          }
        </p>

        ${enquiry.customBrandRequest ? `<p><strong>Custom Brand / Sourcing Request:</strong> ${escapeHtml(enquiry.customBrandRequest)}</p>` : ""}
        ${enquiry.notes ? `<p><strong>Notes:</strong> ${escapeHtml(enquiry.notes)}</p>` : ""}

        ${packageRows}

        <br />

        <a
          href="${adminUrl}"
          style="
            display:inline-block;
            background:#DF4607;
            color:#ffffff;
            text-decoration:none;
            padding:14px 24px;
            border-radius:6px;
            font-weight:bold;
          "
        >
          View Enquiry
        </a>

        <br /><br />

        <p style="color:#777;font-size:13px;">
          Enquiry ID: ${enquiry._id}
        </p>

      </div>
    `,
  });
};

// ================= WEBSITE ENQUIRY =================
export const createEnquiry = async (req, res) => {
  try {
    const body = req.body || {};
    const resolvedName = String(body.fullName || body.name || "").trim();
    const resolvedPhone = String(body.phone || "").trim();

    if (!resolvedName || !resolvedPhone) {
      return res.status(400).json({
        success: false,
        message: "Name and phone number are required",
      });
    }

    const rawItems = Array.isArray(body.items) ? body.items : [];
    const rawQty = body.kitQuantity ?? body.quantity ?? null;
    const parsedQty =
      rawQty !== null && rawQty !== "" && Number.isFinite(Number(rawQty))
        ? Math.max(1, Math.round(Number(rawQty)))
        : null;

    if (rawItems.length > 0 && (!parsedQty || parsedQty < 1)) {
      return res.status(400).json({
        success: false,
        message: "Valid kitQuantity is required when submitting package items",
      });
    }

    // Recompute indicative pricing server-side from MongoDB (never trust client prices)
    const computedItems = [];
    let estimatedPerKit = null;
    let estimatedTotal = null;

    if (rawItems.length > 0) {
      const productIds = rawItems
        .map((item) => item.productId)
        .filter(Boolean);

      const dbProducts = await Product.find({
        _id: { $in: productIds },
        isActive: true,
      });

      const productMap = new Map(
        dbProducts.map((p) => [String(p._id), p])
      );

      let perKitSum = 0;

      for (const rawItem of rawItems) {
        const product = productMap.get(String(rawItem.productId));
        if (!product) {
          return res.status(400).json({
            success: false,
            message: `Selected product not found or inactive: ${rawItem.productName || rawItem.productId}`,
          });
        }

        const brandingMethod = String(rawItem.brandingMethod || "None").trim();
        const indicativeUnitPrice = getIndicativeUnitPrice(product, parsedQty);
        const indicativeBrandingCost = getCustomizationCost(product, brandingMethod);
        const lineUnitTotal = indicativeUnitPrice + indicativeBrandingCost;

        perKitSum += lineUnitTotal;

        computedItems.push({
          productId: product._id,
          productName: product.name,
          category: product.category,
          brandingMethod,
          indicativeUnitPrice,
          indicativeBrandingCost,
          lineUnitTotal,
        });
      }

      estimatedPerKit = perKitSum;
      estimatedTotal = perKitSum * parsedQty;
    }

    const enquiryType =
      body.enquiryType === "CUSTOM_SOURCING" ||
      (body.customBrandRequest && rawItems.length === 0)
        ? "CUSTOM_SOURCING"
        : rawItems.length > 0
        ? "GIFT_PACKAGE"
        : "GENERAL";

    const resolvedCity = String(body.deliveryCity || body.location || "").trim();
    const resolvedNeededBy = body.neededByDate || body.requiredBy || null;
    const resolvedNotes = String(body.notes || "").trim();
    const resolvedCustomBrand = String(body.customBrandRequest || "").trim();
    const resolvedOccasion = String(body.occasion || "").trim();

    let summaryLookingFor = String(body.lookingFor || "").trim();
    if (!summaryLookingFor) {
      if (enquiryType === "CUSTOM_SOURCING" && rawItems.length === 0) {
        summaryLookingFor = "Custom Brand / Sourcing Request";
      } else if (computedItems.length > 0) {
        summaryLookingFor = `Gift Package (${computedItems.length} items × ${parsedQty} kits)`;
      }
    }

    let summaryRequirement = String(body.requirement || "").trim();
    if (!summaryRequirement) {
      const parts = [];
      if (resolvedOccasion) parts.push(`Occasion: ${resolvedOccasion}`);
      if (computedItems.length > 0) {
        parts.push(
          `Items: ${computedItems
            .map((i) => `${i.productName} [${i.brandingMethod}]`)
            .join(", ")}`
        );
        parts.push(
          `Est. ₹${estimatedPerKit?.toLocaleString("en-IN")}/kit (Total ₹${estimatedTotal?.toLocaleString("en-IN")} + GST)`
        );
      }
      if (resolvedCustomBrand) parts.push(`Custom Brand/Item: ${resolvedCustomBrand}`);
      if (resolvedNotes) parts.push(`Notes: ${resolvedNotes}`);
      summaryRequirement = parts.join(" | ");
    }

    const utm = body.utm && typeof body.utm === "object" ? {
      source: String(body.utm.source || "").trim(),
      medium: String(body.utm.medium || "").trim(),
      campaign: String(body.utm.campaign || "").trim(),
      term: String(body.utm.term || "").trim(),
      content: String(body.utm.content || "").trim(),
    } : {};

    const { record: enquiry, repeated } = await saveGuestLead(Enquiry, req, {
      fullName: resolvedName,
      email: String(body.email || "").trim().toLowerCase(),
      phone: resolvedPhone,
      company: String(body.company || "").trim(),
      location: resolvedCity,
      deliveryCity: resolvedCity,
      enquiryType,
      lookingFor: summaryLookingFor,
      requirement: summaryRequirement,
      quantity: parsedQty,
      kitQuantity: parsedQty,
      occasion: resolvedOccasion,
      customBrandRequest: resolvedCustomBrand,
      neededByDate: resolvedNeededBy || null,
      requiredBy: resolvedNeededBy || null,
      notes: resolvedNotes,
      overallBudget:
        body.overallBudget ||
        (estimatedTotal ? `Est. ₹${estimatedTotal.toLocaleString("en-IN")} + GST` : ""),
      deliveryRequirement: String(body.deliveryRequirement || "").trim(),
      items: computedItems,
      estimatedPerKit,
      estimatedTotal,
      pricingDisclaimer: computedItems.length > 0 ? INDICATIVE_PRICING_DISCLAIMER : "",
      utm,
      leadSource: "WEBSITE",
      status: "PENDING",
      history: [
        {
          action: "ENQUIRY_CREATED",
          comment:
            enquiryType === "GIFT_PACKAGE"
              ? `Submitted Gift Package (${computedItems.length} items, ${parsedQty} kits)`
              : enquiryType === "CUSTOM_SOURCING"
              ? "Submitted Custom Brand / Sourcing request"
              : "Submitted via website",
        },
      ],
    });

    // Response immediately
    res.status(201).json({
      success: true,
      message: "Enquiry submitted successfully",
      enquiryId: enquiry._id,
      enquiryType,
      estimate:
        computedItems.length > 0
          ? {
              kitQuantity: parsedQty,
              estimatedPerKit,
              estimatedTotal,
              items: computedItems,
              disclaimer: INDICATIVE_PRICING_DISCLAIMER,
            }
          : null,
    });
    if (repeated) return;

    if (enquiry.email) {
      sendUserEmail(enquiry.email, enquiry.fullName, enquiry).catch(() =>
        log("warn", "enquiry.confirmation_failed", { requestId: req.id }));
    }
    sendAdminEnquiryEmail(enquiry).catch(() =>
      log("warn", "enquiry.notification_failed", { requestId: req.id }));
  } catch (error) {
    log("error", "create_enquiry_error", { requestId: req.id, type: error.name });

    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};


// ================= ADMIN MANUAL LEAD =================
export const createManualLead = async (req, res) => {
  try {
    const lead = await Enquiry.create({
      ...req.body,
      ...scoreLead(),
      guestSessionId: undefined,
      leadSource: "SELF",
      status: "ACTIVE",
    });

    res.status(201).json({
      success: true,
      message: "Lead created successfully",
      lead,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ================= GET ALL ENQUIRIES (PAGINATED) - 🔥 FIXED VERSION =================
export const getAllEnquiries = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
    const search = req.query.search || "";
    const assigned = req.query.assigned || "";
    const dateFilter = req.query.dateFilter || "";
    const startDate = req.query.startDate || "";
    const endDate = req.query.endDate || "";

    const skip = (page - 1) * limit;
    const query = scoreFilter(req.query);
    if (req.query.temperature === "Priority") Object.assign(query, openEnquiry, { leadSource: { $ne: "SELF" } });

    // 🔍 Search by name, email, phone, company
    if (search) {
      query.$or = [
        { fullName: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { phone: { $regex: search, $options: "i" } },
        { company: { $regex: search, $options: "i" } },
      ];
    }

    // 🔥 Filter by assigned status
    if (assigned === "yes") query.assignedTo = { $ne: null };
    if (assigned === "no") query.assignedTo = null;

    // 📅 Date filtering
    if (dateFilter && dateFilter !== "all") {
      const now = new Date();
      let start, end;

      switch (dateFilter) {
        case "today":
          start = new Date(now.setHours(0, 0, 0, 0));
          end = new Date(now.setHours(23, 59, 59, 999));
          break;
        case "yesterday":
          const yesterday = new Date(now);
          yesterday.setDate(yesterday.getDate() - 1);
          start = new Date(yesterday.setHours(0, 0, 0, 0));
          end = new Date(yesterday.setHours(23, 59, 59, 999));
          break;
        case "7d":
          start = new Date(now);
          start.setDate(start.getDate() - 7);
          start.setHours(0, 0, 0, 0);
          end = new Date(now.setHours(23, 59, 59, 999));
          break;
        case "30d":
          start = new Date(now);
          start.setDate(start.getDate() - 30);
          start.setHours(0, 0, 0, 0);
          end = new Date(now.setHours(23, 59, 59, 999));
          break;
        case "custom":
          if (startDate) start = new Date(startDate);
          if (endDate) {
            end = new Date(endDate);
            end.setHours(23, 59, 59, 999);
          }
          break;
      }

      if (start || end) {
        query.createdAt = {};
        if (start) query.createdAt.$gte = start;
        if (end) query.createdAt.$lte = end;
      }
    }

    const enquiries = await Enquiry.find(query)
      .sort(req.query.temperature ? { leadScore: -1, createdAt: -1, _id: -1 } : { createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("assignedTo", "name email")
      .select("-communications -history")
      .lean();

    const total = await Enquiry.countDocuments(query);

    res.status(200).json({
      success: true,
      enquiries,
      pagination: {
        total,
        page,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ================= GET BY ID =================
export const getEnquiryById = async (req, res) => {
  try {
    const enquiry = await Enquiry.findOne(leadScope(req)).populate("assignedTo", "name email role");
    if (!enquiry) {
      return res.status(404).json({ success: false, message: "Not found" });
    }
    res.status(200).json({ success: true, enquiry });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// ================= ASSOCIATE UPDATE =================
export const updateLeadStatus = async (req, res) => {
  try {
    const { callStatus, subStatus, finalStatus, status, comment } = req.body;

    const lead = await Enquiry.findOne(leadScope(req));
    if (!lead) {
      return res.status(404).json({ success: false, message: "Lead not found" });
    }

    // Validate status transition if status is being updated
    if (status && String(status).trim().toUpperCase() !== lead.status) {
      const normalizedStatus = String(status).trim().toUpperCase();
      const validNext = enquiryTransitions[lead.status] || [];
      
      if (!validNext.includes(normalizedStatus)) {
        return res.status(400).json({
          success: false,
          message: `Invalid status transition from ${lead.status} to ${normalizedStatus}. Allowed: ${validNext.join(", ")}`,
        });
      }
      
      lead.status = normalizedStatus;
    }

    for (const [field, value] of Object.entries({ callStatus, subStatus, finalStatus })) {
      if (value && !Enquiry.schema.path(field).enumValues.includes(value)) {
        return res.status(400).json({ message: `Invalid ${field}` });
      }
    }
    lead.$where = { ...leadScope(req), updatedAt: lead.updatedAt };
    if (callStatus) lead.callStatus = callStatus;
    if (subStatus) lead.subStatus = subStatus;
    if (finalStatus) lead.finalStatus = finalStatus;

    lead.history.push({
      action: "STATUS_UPDATE",
      comment,
      by: req.user?.id || null,
    });

    await lead.save();

    res.status(200).json({
      success: true,
      message: "Lead updated successfully",
      lead,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ================= ADMIN ASSIGN LEAD =================
export const assignLeadToAssociate = async (req, res) => {
  try {
    const { associateId } = req.body;
    if (!await validAssignee(associateId)) return res.status(400).json({ message: "Choose an associate." });

    const lead = await Enquiry.findOne(leadScope(req));
    if (!lead) {
      return res.status(404).json({
        success: false,
        message: "Lead not found",
      });
    }

    if (!["ACTIVE", "PENDING"].includes(lead.status)) {
      return res.status(409).json({ message: "Only pending or active leads can be assigned." });
    }
    lead.assignedTo = associateId;
    lead.status = "ACTIVE";

    lead.history.push({
      action: "LEAD_ASSIGNED",
      comment: "Lead assigned to associate",
      by: req.user?.id || null,
    });

    await lead.save();

    res.status(200).json({
      success: true,
      message: "Lead assigned successfully",
      lead,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ================= GET MY LEADS (TOKEN BASED) =================
export const getMyLeads = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
    const skip = (page - 1) * limit;

    const filter = { assignedTo: req.user._id };
    if (req.query.search) {
      const term = new RegExp(String(req.query.search).trim().slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = ["fullName", "phone", "email", "company", "enquiryType", "requirement"].map(key => ({ [key]: term }));
    }
    if (req.query.linked === "true") filter.guestSessionId = { $exists: true };
    const hotCount = await Enquiry.countDocuments({ ...filter, ...openEnquiry, leadTemperature: "Hot" });
    Object.assign(filter, scoreFilter(req.query));
    if (req.query.temperature === "Priority") filter.$and = [openEnquiry];
    const counts = await Enquiry.aggregate([{ $match: filter }, { $group: { _id: "$finalStatus", count: { $sum: 1 } } }]);
    if (req.query.status && req.query.status !== "ALL") filter.finalStatus = String(req.query.status);
    const leads = await Enquiry.find(filter)
      .sort(req.query.temperature ? { leadScore: -1, createdAt: -1, _id: -1 } : { createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .select("-communications -history")
      .lean();

    const total = await Enquiry.countDocuments(filter);

    res.status(200).json({
      success: true,
      leads,
      hotCount,
      counts: Object.fromEntries(counts.map(item => [item._id, item.count])),
      pagination: {
        total,
        page,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// ================= UPLOAD CSV =================
export const uploadLeadsCSV = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "CSV file is required",
      });
    }

    const leads = [];

    await new Promise((resolve, reject) => {
      fs.createReadStream(req.file.path)
        .pipe(csv())
        .on("data", (row) => {
          const lead = {
            fullName: row.name?.trim() || "",
            phone: row.mobile?.trim() || "",
            email: row.email?.trim().toLowerCase() || "",
            company: row.company?.trim() || "",
            location: row.city?.trim() || row.State?.trim() || "",
            lookingFor: row.category?.trim() || "",
            ...scoreLead(),
            leadSource: "SELF",
            status: "ACTIVE",
          };

          if (lead.fullName || lead.phone) {
            leads.push(lead);
          }
        })
        .on("end", resolve)
        .on("error", reject);
    });

    if (leads.length === 0) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({
        success: false,
        message: "CSV processed but no usable data found",
      });
    }

    // Use ordered: false to continue on individual errors
    const result = await Enquiry.insertMany(leads, { ordered: false });
    
    // Only delete file after successful insert
    fs.unlinkSync(req.file.path);

    res.status(201).json({
      success: true,
      message: "CSV uploaded successfully",
      inserted: result.length,
      requested: leads.length,
    });
  } catch (error) {
    // Clean up temp file on error
    if (req.file?.path && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    log("error", "csv_upload_error", { requestId: req.id, type: error.name });
    
    // Handle bulk write errors (partial failures)
    if (error.name === "BulkWriteError" && error.writeErrors) {
      const failedCount = error.writeErrors.length;
      const successCount = (error.insertedDocs || []).length;
      return res.status(207).json({
        success: false,
        message: `Partial success: ${successCount} inserted, ${failedCount} failed`,
        inserted: successCount,
        failed: failedCount,
        errors: error.writeErrors.map(e => ({ index: e.index, message: e.errmsg })),
      });
    }

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ================= DASHBOARD SUMMARY =================
export const dashboardSummary = async (req, res) => {
  try {
    const total = await Enquiry.countDocuments();

    const pending = await Enquiry.countDocuments({
      assignedTo: null,
      finalStatus: "IN_PROCESS",
    });

    const active = await Enquiry.countDocuments({
      assignedTo: { $ne: null },
      finalStatus: "IN_PROCESS",
    });

    const converted = await Enquiry.countDocuments({
      finalStatus: "CONVERTED",
    });

    const notInterested = await Enquiry.countDocuments({
      finalStatus: "NOT_INTERESTED",
    });

    res.status(200).json({
      success: true,
      summary: {
        total,
        pending,
        active,
        converted,
        notInterested,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ================= ADD COMMUNICATION =================
export const addCommunication = async (req, res) => {
  try {
    const { type, message } = req.body;

    const lead = await Enquiry.findOne(leadScope(req));
    if (!lead) {
      return res.status(404).json({ success: false, message: "Lead not found" });
    }

    lead.communications.push({
      type,
      message,
      sentBy: req.user._id,
    });

    await lead.save();

    res.status(200).json({
      success: true,
      message: "Communication logged successfully",
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ================= GET COMMUNICATION =================
export const getCommunications = async (req, res) => {
  try {
    const lead = await Enquiry.findOne(leadScope(req)).populate(
      "communications.sentBy",
      "name email"
    );

    res.status(200).json({
      success: true,
      communications: lead.communications,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ================= ADMIN BULK ASSIGN LEADS =================
export const assignBulkLeads = async (req, res) => {
  try {
    const { leadIds, associateId } = req.body;

    if (!leadIds || leadIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No leads selected",
      });
    }

    if (!await validAssignee(associateId)) {
      return res.status(400).json({
        success: false,
        message: "Associate is required",
      });
    }

    const result = await Enquiry.updateMany(
      { _id: { $in: leadIds }, status: { $in: ["PENDING", "ACTIVE"] }, assignedTo: null },
      {
        $set: {
          assignedTo: associateId,
          status: "ACTIVE",
        },
        $push: {
          history: {
            action: "BULK_LEAD_ASSIGNED",
            comment: `Bulk assigned ${leadIds.length} leads`,
            by: req.user?._id || null,
          },
        },
      }
    );

    res.status(200).json({
      success: true,
      message: "Leads assigned successfully",
      modifiedCount: result.modifiedCount,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};