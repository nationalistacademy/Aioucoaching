"use strict";
const PLATFORM_LIMITS = Object.freeze({ facebook: 63206, tiktok: 2200, pinterest: 500, gbp: 1500 });
function evaluateContentDraft(draft) {
  const errors = [];
  if (!draft || typeof draft !== "object") return { approvedForReview: false, errors: ["Draft is missing or invalid."] };
  const platform = String(draft.platform || "").toLowerCase();
  const text = typeof draft.text === "string" ? draft.text.trim() : "";
  if (!Object.prototype.hasOwnProperty.call(PLATFORM_LIMITS, platform)) errors.push("Unsupported platform. YouTube is intentionally outside the current scope.");
  if (!text) errors.push("Post text is required.");
  if (PLATFORM_LIMITS[platform] && text.length > PLATFORM_LIMITS[platform]) errors.push("Post text exceeds the platform character limit.");
  if (draft.containsPersonalData !== false) errors.push("An explicit privacy check confirming no personal data is required.");
  if (draft.originalityConfirmed !== true) errors.push("Originality must be confirmed by a human reviewer.");
  if (draft.requiresFactualVerification !== false && draft.verificationStatus !== "verified") errors.push("Factual content requires a verified official source.");
  if (draft.humanApproved !== true) errors.push("Human approval is required before a draft can enter the publish queue.");
  return { approvedForReview: errors.length === 0, errors };
}
module.exports = { PLATFORM_LIMITS, evaluateContentDraft };
