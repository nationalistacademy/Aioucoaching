"use strict";
const OFFICIAL_AIOU_HOST = "aiou.edu.pk";
function isOfficialAIOUUrl(value) {
  if (typeof value !== "string" || !value.trim()) return false;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) return false;
    const host = url.hostname.toLowerCase();
    return host === OFFICIAL_AIOU_HOST || host.endsWith("." + OFFICIAL_AIOU_HOST);
  } catch { return false; }
}
function isIsoDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value + "T00:00:00Z");
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}
function evaluateResearchItem(item, options = {}) {
  const today = options.today || new Date().toISOString().slice(0, 10);
  if (!item || typeof item !== "object") return { status: "rejected", publishable: false, reasons: ["Research item is missing or invalid."] };
  if (item.conflict === true) return { status: "needs_follow_up", publishable: false, reasons: ["Conflicting information requires human review."] };
  if (item.expiresOn && !isIsoDate(item.expiresOn)) return { status: "needs_follow_up", publishable: false, reasons: ["Expiry date is invalid and requires human review."] };
  if (item.expiresOn && item.expiresOn < today) return { status: "rejected", publishable: false, reasons: ["The source item has expired."] };
  const sources = Array.isArray(item.sources) ? item.sources : [];
  const officialSource = sources.find(source => source && source.type === "official" && isOfficialAIOUUrl(source.url) && isIsoDate(source.checkedAt) && source.checkedAt <= today);
  if (!officialSource) return { status: "unverified", publishable: false, reasons: ["No current, dated official AIOU source was supplied; community messages are leads only."] };
  if (item.requiresFollowUp === true) return { status: "needs_follow_up", publishable: false, reasons: ["The item is marked for follow-up."] };
  return { status: "verified", publishable: true, reasons: [], verifiedSource: { url: officialSource.url, checkedAt: officialSource.checkedAt } };
}
module.exports = { isOfficialAIOUUrl, evaluateResearchItem };
