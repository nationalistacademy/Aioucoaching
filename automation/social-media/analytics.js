"use strict";
const METRIC_FIELDS = ["impressions","reach","engagements","likes","comments","shares","saves","videoViews","linkClicks","watchTimeSeconds"];
function nullableNonNegativeNumber(value) {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : null;
}
function normalizeMetrics(input = {}) {
  const normalized = {};
  for (const field of METRIC_FIELDS) normalized[field] = nullableNonNegativeNumber(input[field]);
  const interactions = ["likes","comments","shares","saves"];
  const allPresent = interactions.every(field => normalized[field] !== null);
  normalized.engagementRate = normalized.impressions > 0 && allPresent
    ? interactions.reduce((sum, field) => sum + normalized[field], 0) / normalized.impressions * 100
    : null;
  return normalized;
}
module.exports = { METRIC_FIELDS, normalizeMetrics };
