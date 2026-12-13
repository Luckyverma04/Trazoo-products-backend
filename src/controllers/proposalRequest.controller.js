import { scoreFilter } from "../utils/leadScore.js";
import { log } from "../utils/logger.js";
import { saveGuestLead } from "../utils/guestLead.js";
import ProposalRequest from "../models/proposalRequest.model.js";
import sendEmail, { ADMIN_EMAIL } from "../utils/sendEmail.js";

/* ================================================
   CREATE PROPOSAL REQUEST  —  POST /api/proposal-requests
================================================ */
export const createProposalRequest = async (req, res) => {
  try {
    const { name, company, email, phone, programme, qty, deadline, brief } = req.body;

    if (!name || !phone || !email) {
      return res.status(400).json({ message: "Name, email and phone are required" });
    }

    const { record: request, repeated } = await saveGuestLead(ProposalRequest, req, {
      name,
      company,
      email,
      phone,
      programme,
      qty: qty || null,
      deadline: deadline || null,
      brief,
    });

    // Respond immediately — don't make the customer wait on SMTP
    res.status(201).json({
      success: true,
      message: "Requirement received",
      requestId: request._id,
    });
    if (repeated) return;

    // Admin notification email (background, doesn't block the response)
    sendEmail({
      to: ADMIN_EMAIL,
      replyTo: email,
      subject: `🚀 New Proposal Request — ${name}`,
      html: `
        <h2 style="color:#DF4607;font-family:sans-serif">New Proposal Request</h2>
        <table style="border-collapse:collapse;width:100%;font-family:sans-serif">
          <tr><td style="padding:8px;border:1px solid #ddd"><b>Name</b></td><td style="padding:8px;border:1px solid #ddd">${name}</td></tr>
          <tr><td style="padding:8px;border:1px solid #ddd"><b>Company</b></td><td style="padding:8px;border:1px solid #ddd">${company || "Not provided"}</td></tr>
          <tr><td style="padding:8px;border:1px solid #ddd"><b>Email</b></td><td style="padding:8px;border:1px solid #ddd">${email}</td></tr>
          <tr><td style="padding:8px;border:1px solid #ddd"><b>Phone</b></td><td style="padding:8px;border:1px solid #ddd">${phone}</td></tr>
          <tr><td style="padding:8px;border:1px solid #ddd"><b>Programme</b></td><td style="padding:8px;border:1px solid #ddd">${programme || "Not provided"}</td></tr>
          <tr><td style="padding:8px;border:1px solid #ddd"><b>Quantity</b></td><td style="padding:8px;border:1px solid #ddd">${qty || "Not provided"}</td></tr>
          <tr><td style="padding:8px;border:1px solid #ddd"><b>Needed by</b></td><td style="padding:8px;border:1px solid #ddd">${deadline || "Not provided"}</td></tr>
          <tr><td style="padding:8px;border:1px solid #ddd"><b>Brief</b></td><td style="padding:8px;border:1px solid #ddd">${brief || "Not provided"}</td></tr>
        </table>
        <p style="font-family:sans-serif;margin-top:20px;color:#888">Request ID: ${request._id}</p>
      `,
    }).catch(() => {});

    // Customer confirmation email (background, doesn't block the response)
    sendEmail({
      to: email,
      subject: "We've received your requirement — Trazoo",
      html: `
        <h2 style="color:#DF4607;font-family:sans-serif">Thank you, ${name}!</h2>
        <p style="font-family:sans-serif">We've received your requirement and will be in touch within 1 working day.</p>
        <br/>
        <p style="font-family:sans-serif;color:#888">Team Trazoo Global</p>
      `,
    }).catch(() => {});
  } catch (error) {
    log("error", "create_proposal_request_error", { requestId: req.id, type: error.name });
    res.status(500).json({ message: "Something went wrong" });
  }
};

/* ================================================
   GET ALL PROPOSAL REQUESTS  —  GET /api/proposal-requests
   Supports date filtering
================================================ */
export const getAllProposalRequests = async (req, res) => {
  try {
    const { dateFilter = "", startDate = "", endDate = "" } = req.query;
    
    const query = scoreFilter(req.query);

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

    const requests = await ProposalRequest.find(query).sort(req.query.temperature ? { leadScore: -1, createdAt: -1, _id: -1 } : { createdAt: -1 });
    res.json(requests);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};