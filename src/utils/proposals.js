/**
 * Proposals ("Apply for this work").
 *
 * The API stores a proposal as a freelancer profile
 *   POST /freelancer-profile   GET /freelancer-profiles
 * and that table has no work_id column. So the work the freelancer applied for
 * is written as the first line of `description`:
 *
 *     [Work #12] Diwali offer poster
 *
 *     <the freelancer's own proposal text>
 *
 * buildDescription() writes that line, normalizeProposal() reads it back.
 * The API now also stores `freelance_work_id` (and `deadline`) on the proposal, so that column is
 * read first and the "[Work #12]" line is only the fallback for older proposals.
 */
import { mediaUrl } from "./freelancer";

const TAG_RE = /^\s*\[Work #(\d+)\][^\n]*(?:\n+|$)/;

export const buildDescription = (work, note) =>
  `[Work #${work.id}] ${work.title}\n\n${String(note || "").trim()}`;

// { data: [...] } | { data: { data: [...] } } | [...]
export const dataList = (body) => {
  const d = body?.data ?? body;
  if (Array.isArray(d)) return d;
  if (Array.isArray(d?.data)) return d.data;
  return [];
};

// `role` on a proposal is now the account role (vendor / user ...); the job title is `position`.
// Older proposals stored the job title in `role`, so it is only used when it is not an account role.
const ACCOUNT_ROLES = ["vendor", "user", "customer", "admin", "freelancer"];
const jobTitle = (raw) => {
  if (raw?.position) return String(raw.position);
  const r = String(raw?.role || "");
  return ACCOUNT_ROLES.includes(r.toLowerCase()) ? "" : r;
};

export const normalizeProposal = (raw) => {
  const desc = String(raw?.description || "");
  const m = desc.match(TAG_RE);
  const rate = raw?.hourly_rate;
  return {
    id: String(raw?.id ?? ""),
    userId: String(raw?.user_id ?? ""),
    name: raw?.name || raw?.user?.name || "Freelancer",
    email: raw?.user?.email || "",
    image: mediaUrl(raw?.user?.profile_image),
    role: jobTitle(raw),
    language: raw?.language || "",
    rate: rate !== null && rate !== undefined && rate !== "" ? Number(rate) : null,
    linkedin: raw?.linkedin_link || "",
    portfolio: raw?.portfolio_link || "",
    github: raw?.github_link || "",
    createdAt: raw?.created_at || null,
    workId: raw?.freelance_work_id != null && raw.freelance_work_id !== "" ? String(raw.freelance_work_id) : m ? m[1] : "",
    deadline: raw?.deadline || null,
    note: (m ? desc.replace(TAG_RE, "") : desc).trim(),
  };
};

// newest first
export const normalizeProposals = (body) =>
  dataList(body)
    .map(normalizeProposal)
    .sort((a, b) => Number(b.id) - Number(a.id));

export const isUrl = (v) => {
  try {
    const u = new URL(String(v).trim());
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
};