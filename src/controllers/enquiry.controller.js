import Enquiry from "../models/enquiry.model.js";
import Product from "../models/product.model.js";
import sendEmail, { ADMIN_EMAIL } from "../utils/sendEmail.js";
import {
  getIndicativeUnitPrice,
  getCustomizationCost,
  INDICATIVE_PRICING_DISCLAIMER,
} from "../utils/pricing.js";
import csv from "csv-parser";
import fs from "fs";

// ================= EMAIL =================
const sendUserEmail = async (email, name, enquiry) => {
  const packageSummaryHtml =
    enquiry?.items?.length > 0
      ? `
        <p><strong>Package Summary (${enquiry.kitQuantity || enquiry.quantity || 0} kits):</strong></p>
        <ul>
          ${enquiry.items
            .map(
              (item) =>
                `<li>${item.productName}${item.brandingMethod && item.brandingMethod !== "None" ? ` (${item.brandingMethod})` : ""} — Est. ₹${item.lineUnitTotal}/unit</li>`
            )
            .join("")}
        </ul>
        <p><strong>Indicative Estimate:</strong> ₹${Number(enquiry.estimatedPerKit || 0).toLocaleString("en-IN")}/kit · Total Est. ₹${Number(enquiry.estimatedTotal || 0).toLocaleString("en-IN")} + GST</p>
        <p style="font-size:12px;color:#666;"><em>${INDICATIVE_PRICING_DISCLAIMER}</em></p>
      `
      : "";

  await sendEmail({
    to: email,
    subject: "Your Corporate Gifting Enquiry Has Been Received — Trazoo Global",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 640px;">
        <h2 style="color:#DF4607;">Thank you, ${name}!</h2>
        <p>We have received your corporate gifting requirement. Our sourcing & branding team will reach out within 1 working day.</p>
        ${packageSummaryHtml}
        ${enquiry?.customBrandRequest ? `<p><strong>Custom Brand / Sourcing Request:</strong> ${enquiry.customBrandRequest}</p>` : ""}
        <p style="color:#777;">Team Trazoo Global</p>
      </div>
    `,
  });
};
// ================= ADMIN ENQUIRY EMAIL =================
const sendAdminEnquiryEmail = async (enquiry) => {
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
                  <td style="padding:8px;border:1px solid #ddd;">${item.productName}</td>
                  <td style="padding:8px;border:1px solid #ddd;">${item.brandingMethod || "None"}</td>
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

  await sendEmail({
    to: ADMIN_EMAIL,
    replyTo: enquiry.email || undefined,
    subject: `🚨 New ${enquiry.enquiryType === "CUSTOM_SOURCING" ? "Custom Sourcing" : enquiry.enquiryType === "GIFT_PACKAGE" ? "Gift Package" : "Website"} Enquiry - ${enquiry.fullName}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 700px; margin: auto;">

        <h2 style="color:#DF4607;">
          🚨 New Trazoo Enquiry (${enquiry.enquiryType || "GENERAL"})
        </h2>

        <p>
          A new requirement has been submitted from the website.
        </p>

        <hr />

        <h3>Customer Details</h3>

        <p>
          <strong>Name:</strong> ${enquiry.fullName}
        </p>

        <p>
          <strong>Company:</strong> ${enquiry.company || "Not provided"}
        </p>

        <p>
          <strong>Email:</strong> ${enquiry.email || "Not provided"}
        </p>

        <p>
          <strong>Phone:</strong> ${enquiry.phone || "Not provided"}
        </p>

        <p>
          <strong>Delivery City / Location:</strong> ${enquiry.deliveryCity || enquiry.location || "Not provided"}
        </p>

        <h3>Requirement</h3>

        <p>
          ${enquiry.requirement || enquiry.lookingFor || "Not provided"}
        </p>

        ${enquiry.occasion ? `<p><strong>Occasion:</strong> ${enquiry.occasion}</p>` : ""}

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

        ${enquiry.customBrandRequest ? `<p><strong>Custom Brand / Sourcing Request:</strong> ${enquiry.customBrandRequest}</p>` : ""}
        ${enquiry.notes ? `<p><strong>Notes:</strong> ${enquiry.notes}</p>` : ""}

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

    const enquiry = await Enquiry.create({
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

    // Customer confirmation email
    if (enquiry.email) {
      sendUserEmail(enquiry.email, enquiry.fullName, enquiry)
        .catch((err) =>
          console.error("Customer email failed:", err.message)
        );
    }

    // Admin notification email
    sendAdminEnquiryEmail(enquiry)
      .catch((err) =>
        console.error("Admin enquiry email failed:", err.message)
      );

  } catch (error) {
    console.error("Create enquiry error:", error);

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
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const search = req.query.search || "";
    const assigned = req.query.assigned || "";

    const skip = (page - 1) * limit;
    const query = {};

    // 🔍 Search by name, email, phone, company
    if (search) {
      query.$or = [
        { fullName: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { phone: { $regex: search, $options: "i" } },
        { company: { $regex: search, $options: "i" } },
      ];
    }

    // 🔥 THIS IS THE MAIN FIX - Filter by assigned status
    if (assigned === "yes") query.assignedTo = { $ne: null };
    if (assigned === "no") query.assignedTo = null;

    const enquiries = await Enquiry.find(query)
      .sort({ createdAt: -1 })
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
    const enquiry = await Enquiry.findById(req.params.id).populate("assignedTo", "name email role");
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
    const { callStatus, subStatus, finalStatus, comment } = req.body;

    const lead = await Enquiry.findById(req.params.id);
    if (!lead) {
      return res.status(404).json({ success: false, message: "Lead not found" });
    }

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

    const lead = await Enquiry.findById(req.params.id);
    if (!lead) {
      return res.status(404).json({
        success: false,
        message: "Lead not found",
      });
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
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const leads = await Enquiry.find({ assignedTo: req.user._id })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .select("-communications -history")
      .lean();

    const total = await Enquiry.countDocuments({ assignedTo: req.user._id });

    res.status(200).json({
      success: true,
      leads,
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
          leadSource: "SELF",
          status: "ACTIVE",
        };

        if (lead.fullName || lead.phone) {
          leads.push(lead);
        }
      })
      .on("end", async () => {
        if (leads.length === 0) {
          fs.unlinkSync(req.file.path);
          return res.status(400).json({
            success: false,
            message: "CSV processed but no usable data found",
          });
        }

        await Enquiry.insertMany(leads, { ordered: false });
        fs.unlinkSync(req.file.path);

        res.status(201).json({
          success: true,
          message: "CSV uploaded successfully",
          inserted: leads.length,
        });
      });
  } catch (error) {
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

    const lead = await Enquiry.findById(req.params.id);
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
    const lead = await Enquiry.findById(req.params.id).populate(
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

    if (!associateId) {
      return res.status(400).json({
        success: false,
        message: "Associate is required",
      });
    }

    const result = await Enquiry.updateMany(
      { _id: { $in: leadIds } },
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