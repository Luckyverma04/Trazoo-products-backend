export const scoreFields = {
  leadScore: { type: Number, min: 0, max: 100 },
  leadTemperature: { type: String, enum: ["Cold", "Warm", "Hot"] },
  leadReasons: [String],
  scoreRevision: { type: Number, select: false },
};

export function scoreLead(session = {}, repeat = false, kind, brief = {}) {
  const reasons = [];
  let points = 0;
  const add = (value, label) => {
    points += value;
    reasons.push(label + " (+" + value + ")");
  };
  const pages = new Set((session.pagesVisited || []).map(p => p.route?.split(/[?#]/)[0]).filter(Boolean));
  const touches = session.productsTouched || [];
  const products = new Set(touches.map(p => String(p.productId || p.productName || "")).filter(Boolean));
  const actions = new Set([...(session.intentActions || []), ...touches.flatMap(p => p.interactionTypes || [])]);
  const kinds = new Set((session.submissions || []).map(s => s.kind));
  if (kind) kinds.add(kind);
  if (pages.size) add(Math.min(15, 3 * pages.size), pages.size + " unique pages");
  if (products.size) add(Math.min(25, 5 * products.size), products.size + " products explored");
  if (actions.has("PRODUCT_CLICK")) add(10, "Clicked a product");
  if (session.totalTimeSeconds >= 120) add(15, "Spent 2+ minutes");
  else if (session.totalTimeSeconds >= 30) add(5, "Spent 30+ seconds");
  // Persistent guest IDs can span visits. Count a return after 30 minutes away.
  const visits = (session.pagesVisited || []).filter(p => p.enteredAt);
  const returned = visits.some((page, i) => i > 0 &&
    new Date(page.enteredAt) - new Date(visits[i - 1].exitedAt || visits[i - 1].enteredAt) >= 1800000 &&
    !page.exitedAt);
  if (repeat || returned) add(10, "Repeat visitor");
  if (kinds.has("Enquiry")) add(15, "Sent enquiry");
  if (kinds.has("ProposalRequest")) add(35, "Requested proposal");
  if (kinds.has("KitEnquiry")) add(25, "Kit or customization request");
  if (actions.has("ADD_TO_PACKAGE") || brief.enquiryType === "GIFT_PACKAGE") add(15, "Built a package");
  if (actions.has("CUSTOMIZER_OPEN") || brief.requestType === "customization" || brief.enquiryType === "CUSTOM_SOURCING") add(15, "Customization interest");
  const leadScore = Math.min(100, points);
  return { leadScore, leadTemperature: leadScore >= 70 ? "Hot" : leadScore >= 35 ? "Warm" : "Cold", leadReasons: reasons };
}

export function scoreFilter({ temperature }) {
  if (temperature === "Priority") return { leadTemperature: "Hot" };
  return ["Hot", "Warm", "Cold"].includes(temperature) ? { leadTemperature: temperature } : {};
}

export const openEnquiry = { finalStatus: "IN_PROCESS", status: { $nin: ["COMPLETED", "CANCELLED"] } };
export const openKit = { status: { $nin: ["WON", "LOST", "COMPLETED", "CANCELLED"] } };
