import { scoreFilter, openKit } from "../utils/leadScore.js";
import mongoose from "mongoose";
import { log } from "../utils/logger.js";
import { getIndicativeUnitPrice, getCustomizationCost, kitLinePrice } from "../utils/pricing.js";
import { saveGuestLead } from "../utils/guestLead.js";
import KitEnquiry from "../models/KitEnquiry.model.js";
import Product from "../models/product.model.js";
import sendEmail, { ADMIN_EMAIL } from "../utils/sendEmail.js";

/* ================================================
   CREATE KIT ENQUIRY  —  POST /kit-enquiry
================================================ */
export const createKitEnquiry = async (req, res) => {
  try {
    const { name, email, phone, budget, quantity, selectedProducts, brandLogo } = req.body;

    if (!budget || !quantity || !Array.isArray(selectedProducts) || !selectedProducts.length ||
        selectedProducts.some(item => !mongoose.isObjectIdOrHexString(item?.productId))) {
      return res.status(400).json({ message: "Budget, quantity and product selection are required" });
    }
    if (!Number.isSafeInteger(Number(quantity)) || quantity < 20) {
      return res.status(400).json({ message: "Minimum order quantity is 20 units" });
    }

    let perKitPrice = 0;
    const productDetails = [];

    for (const item of selectedProducts) {
      const product = await Product.findOne({ _id: item.productId, isActive: true });
      if (!product) {
        return res.status(404).json({ message: "One or more selected products not found" });
      }
      const { unitPrice, brandingPrice, minimum, total } = kitLinePrice(product, quantity, item);
      if (quantity < minimum) {
        return res.status(400).json({ message: `${product.name} requires minimum order of ${minimum}` });
      }
      perKitPrice += total;
      productDetails.push({ name: product.name, unitPrice, brandingPrice });
    }

    const totalPrice = perKitPrice * quantity;

    const { record: enquiry, repeated } = await saveGuestLead(KitEnquiry, req, {
      name,
      email,
      phone,
      budget,
      quantity,
      selectedProducts: selectedProducts.map((item, i) => ({ ...item, price: productDetails[i].unitPrice + productDetails[i].brandingPrice })),
      brandLogo,
      perKitPrice,
      totalPrice,
      gstApplicable: true,
      requestType: "kit",
      status: "NEW",
      history: [{ action: "Enquiry created", comment: "Submitted via kit builder" }],
    });

    // ── Build product rows for email ──
    const productRows = productDetails.map((p) => `
      <tr>
        <td style="padding:8px;border:1px solid #ddd">${p.name}</td>
        <td style="padding:8px;border:1px solid #ddd;text-align:center">₹${p.unitPrice}</td>
        <td style="padding:8px;border:1px solid #ddd;text-align:center">₹${p.brandingPrice}</td>
      </tr>
    `).join("");

    // ── Admin Notification Email (background — a mail failure must not fail the enquiry) ──
    if (!repeated) sendEmail({
      to: ADMIN_EMAIL,
      replyTo: email || undefined,
      subject: `🚀 New Kit Enquiry — ${name}`,
      html: `
        <h2 style="color:#e65c00;font-family:sans-serif">New Gift Kit Enquiry Received</h2>
        <table style="border-collapse:collapse;width:100%;font-family:sans-serif">
          <tr><td style="padding:8px;border:1px solid #ddd"><b>Name</b></td><td style="padding:8px;border:1px solid #ddd">${name}</td></tr>
          <tr><td style="padding:8px;border:1px solid #ddd"><b>Email</b></td><td style="padding:8px;border:1px solid #ddd">${email}</td></tr>
          <tr><td style="padding:8px;border:1px solid #ddd"><b>Phone</b></td><td style="padding:8px;border:1px solid #ddd">${phone}</td></tr>
          <tr><td style="padding:8px;border:1px solid #ddd"><b>Budget</b></td><td style="padding:8px;border:1px solid #ddd">₹${budget}</td></tr>
          <tr><td style="padding:8px;border:1px solid #ddd"><b>Quantity</b></td><td style="padding:8px;border:1px solid #ddd">${quantity} units</td></tr>
          <tr><td style="padding:8px;border:1px solid #ddd"><b>Per Kit Price</b></td><td style="padding:8px;border:1px solid #ddd">₹${perKitPrice}</td></tr>
          <tr><td style="padding:8px;border:1px solid #ddd"><b>Total Price</b></td><td style="padding:8px;border:1px solid #ddd">₹${totalPrice} + GST</td></tr>
        </table>

        <h3 style="font-family:sans-serif;margin-top:20px">Selected Products</h3>
        <table style="border-collapse:collapse;width:100%;font-family:sans-serif">
          <tr style="background:#f5f5f5">
            <th style="padding:8px;border:1px solid #ddd;text-align:left">Product</th>
            <th style="padding:8px;border:1px solid #ddd">Unit Price</th>
            <th style="padding:8px;border:1px solid #ddd">Branding Price</th>
          </tr>
          ${productRows}
        </table>

        <p style="font-family:sans-serif;margin-top:20px;color:#888">Enquiry ID: ${enquiry._id}</p>
      `,
    }).catch(() => {});

    // ── Customer Confirmation Email ──
    if (email && !repeated) sendEmail({
      to: email,
      subject: `🎁 Your Gift Kit Enquiry Received — Trazoo`,
      html: `
        <h2 style="color:#e65c00;font-family:sans-serif">Thank you, ${name}!</h2>
        <p style="font-family:sans-serif">Your custom gift kit enquiry has been received successfully.</p>

        <table style="border-collapse:collapse;width:100%;font-family:sans-serif">
          <tr><td style="padding:8px;border:1px solid #ddd"><b>Quantity</b></td><td style="padding:8px;border:1px solid #ddd">${quantity} units</td></tr>
          <tr><td style="padding:8px;border:1px solid #ddd"><b>Per Kit Price</b></td><td style="padding:8px;border:1px solid #ddd">₹${perKitPrice}</td></tr>
          <tr><td style="padding:8px;border:1px solid #ddd"><b>Total Price</b></td><td style="padding:8px;border:1px solid #ddd">₹${totalPrice} + GST</td></tr>
        </table>

        <h3 style="font-family:sans-serif;margin-top:20px">Your Selected Products</h3>
        <table style="border-collapse:collapse;width:100%;font-family:sans-serif">
          <tr style="background:#f5f5f5">
            <th style="padding:8px;border:1px solid #ddd;text-align:left">Product</th>
            <th style="padding:8px;border:1px solid #ddd">Unit Price</th>
            <th style="padding:8px;border:1px solid #ddd">Branding Price</th>
          </tr>
          ${productRows}
        </table>

        <p style="font-family:sans-serif;margin-top:16px">Our team will contact you within <b>24 hours</b>.</p>
        <br/>
        <p style="font-family:sans-serif;color:#888">Team Trazoo Global</p>
      `,
    }).catch(() => {});

    res.status(201).json({
      success: true,
      message: "Your gift kit enquiry has been submitted successfully",
      enquiryId: enquiry._id,
      pricing: {
        perKitPrice,
        totalPrice,
        note: "GST will be applicable separately",
      },
    });
  } catch (error) {
    log("error", "kit_enquiry_error", { requestId: req.id, type: error.name });
    res.status(500).json({ message: "Something went wrong" });
  }
};

/* ================================================
   CREATE CUSTOMIZATION ENQUIRY  —  POST /kit-enquiry/customization
   NEW — no budget/pricing step. User picks ONE product, says what kind
   of customization they want, optionally attaches a logo (URL, already
   uploaded the same way brandLogo is on the kit-builder) and/or a
   reference image, plus free-text notes.
================================================ */
export const createCustomizationEnquiry = async (req, res) => {
  try {
    const {
      name,
      email,
      phone,
      productId,
      category,
      quantity,
      customizationType,
      notes,
      needsLogo,
      brandLogo,
      referenceImage,
    } = req.body;

    if (!name || !phone) {
      return res.status(400).json({ message: "Name and phone are required" });
    }
    if (!productId) {
      return res.status(400).json({ message: "Please select a product to customize" });
    }
    if (!customizationType) {
      return res.status(400).json({ message: "Please specify the type of customization required" });
    }
    if (needsLogo && !brandLogo) {
      return res.status(400).json({ message: "Please upload your logo" });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: "Selected product not found" });
    }

    const { record: enquiry, repeated } = await saveGuestLead(KitEnquiry, req, {
      name,
      email,
      phone,
      quantity: quantity || undefined,
      selectedProducts: [
        {
          productId: product._id,
          category: category || product.category,
          price: getIndicativeUnitPrice(product, quantity || 1) + getCustomizationCost(product, customizationType),
        },
      ],
      customizationType,
      notes,
      needsLogo: !!needsLogo,
      brandLogo,
      referenceImage,
      requestType: "customization",
      status: "NEW",
      history: [{ action: "Enquiry created", comment: "Submitted via customization page" }],
    });

    // ── Admin Notification Email (background — a mail failure must not fail the enquiry) ──
    if (!repeated) sendEmail({
      to: ADMIN_EMAIL,
      replyTo: email || undefined,
      subject: `🎨 New Customization Request — ${name}`,
      html: `
        <h2 style="color:#e65c00;font-family:sans-serif">New Customization Request</h2>
        <table style="border-collapse:collapse;width:100%;font-family:sans-serif">
          <tr><td style="padding:8px;border:1px solid #ddd"><b>Name</b></td><td style="padding:8px;border:1px solid #ddd">${name}</td></tr>
          <tr><td style="padding:8px;border:1px solid #ddd"><b>Email</b></td><td style="padding:8px;border:1px solid #ddd">${email || "Not provided"}</td></tr>
          <tr><td style="padding:8px;border:1px solid #ddd"><b>Phone</b></td><td style="padding:8px;border:1px solid #ddd">${phone}</td></tr>
          <tr><td style="padding:8px;border:1px solid #ddd"><b>Product</b></td><td style="padding:8px;border:1px solid #ddd">${product.name}</td></tr>
          <tr><td style="padding:8px;border:1px solid #ddd"><b>Customization Type</b></td><td style="padding:8px;border:1px solid #ddd">${customizationType}</td></tr>
          <tr><td style="padding:8px;border:1px solid #ddd"><b>Needs Logo</b></td><td style="padding:8px;border:1px solid #ddd">${needsLogo ? "Yes" : "No"}</td></tr>
          <tr><td style="padding:8px;border:1px solid #ddd"><b>Notes</b></td><td style="padding:8px;border:1px solid #ddd">${notes || "—"}</td></tr>
        </table>
        <p style="font-family:sans-serif;margin-top:20px;color:#888">Enquiry ID: ${enquiry._id}</p>
      `,
    }).catch(() => {});

    // ── Customer Confirmation Email (skip if no email given) ──
    if (email) {
      if (!repeated) sendEmail({
        to: email,
        subject: `Your Customization Request Received — Trazoo`,
        html: `
          <h2 style="color:#e65c00;font-family:sans-serif">Thank you, ${name}!</h2>
          <p style="font-family:sans-serif">We've received your request to customize <b>${product.name}</b>.</p>
          <p style="font-family:sans-serif">Our team will review it and contact you within <b>24 hours</b> with a quote.</p>
          <br/>
          <p style="font-family:sans-serif;color:#888">Team Trazoo Global</p>
        `,
      }).catch(() => {});
    }

    res.status(201).json({
      success: true,
      message: "Your customization request has been submitted successfully",
      enquiryId: enquiry._id,
    });
  } catch (error) {
    log("error", "customization_enquiry_error", { requestId: req.id, type: error.name });
    res.status(500).json({ message: error.message || "Something went wrong" });
  }
};

/* ================================================
   GET ALL KIT ENQUIRIES  —  GET /kit-enquiry
   Supports pagination, search, and filtering
================================================ */
export const getAllKitEnquiries = async (req, res) => {
  try {
    const { 
      requestType, 
      page = 1, 
      limit = 20, 
      search = "",
      status = "",
      dateFilter = "",
      startDate = "",
      endDate = ""
    } = req.query;
    
    const query = scoreFilter(req.query);
    if (requestType) query.requestType = requestType;
    if (status) query.status = status.toUpperCase();
    if (req.query.temperature === "Priority") query.$and = [openKit];
    
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { phone: { $regex: search, $options: "i" } },
      ];
    }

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

    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const [enquiries, total] = await Promise.all([
      KitEnquiry.find(query)
        .populate("selectedProducts.productId")
        .sort(req.query.temperature ? { leadScore: -1, createdAt: -1, _id: -1 } : { createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      KitEnquiry.countDocuments(query)
    ]);

    res.json({
      success: true,
      enquiries,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/* ================================================
   GET SINGLE KIT ENQUIRY  —  GET /kit-enquiry/:id
================================================ */
export const getKitEnquiryById = async (req, res) => {
  try {
    const enquiry = await KitEnquiry.findById(req.params.id)
      .populate("selectedProducts.productId");

    if (!enquiry) {
      return res.status(404).json({ success: false, message: "Enquiry not found" });
    }

    res.json({ success: true, enquiry });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/* ================================================
   UPDATE STATUS  —  PATCH /kit-enquiry/:id/status
================================================ */
export const updateKitEnquiryStatus = async (req, res) => {
  try {
    const { status } = req.body;

    if (!status) {
      return res.status(400).json({ message: "status is required" });
    }

    // Normalize to uppercase for validation
    const normalizedStatus = String(status).trim().toUpperCase();
    const allowedStatuses = KitEnquiry.schema.path("status").enumValues;

    if (!allowedStatuses.includes(normalizedStatus)) {
      return res.status(400).json({ message: `Invalid status: ${status}` });
    }

    const enquiry = await KitEnquiry.findById(req.params.id);
    if (!enquiry) {
      return res.status(404).json({ message: "Enquiry not found" });
    }

    const oldStatus = enquiry.status;
    if (oldStatus === normalizedStatus) return res.json({ success: true, enquiry });
    if (["CANCELLED", "LOST", "WON", "COMPLETED"].includes(oldStatus)) {
      return res.status(409).json({ message: "This enquiry is closed." });
    }
    enquiry.$where = { status: oldStatus };
    // Model setter will normalize to uppercase
    enquiry.status = normalizedStatus;
    enquiry.history.push({
      action: `Status changed: ${oldStatus} → ${normalizedStatus}`,
      comment: "",
    });

    await enquiry.save();

    res.json({
      success: true,
      message: `Enquiry status updated to ${normalizedStatus}`,
      enquiry,
    });
  } catch (error) {
    log("error", "updatekitenquirystatus_error", { requestId: req.id, type: error.name });
    res.status(500).json({ message: error.message });
  }
};