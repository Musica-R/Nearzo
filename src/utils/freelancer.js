/**
 * Student Entrepreneur (freelancer) - shared helpers.
 * Replaces the old localStorage store (utils/freelanceStore.js): all data now
 * comes from the API, this file only normalises it for the screens.
 */

/* ------------------------------------------------------------------ */
/* Lookups                                                             */
/* ------------------------------------------------------------------ */

// The work categories now come from GET /freelancer-categories (see useFreelancerCategories
// in hooks/useFreelance.js) - there is no fixed list here any more.
// { id, name, image, status } -> { id, name, image }   (inactive ones are dropped)
export const normalizeCategory = (raw) => {
  if (!raw || typeof raw !== "object" || !raw.name) return null;
  if (raw.status && String(raw.status).toLowerCase() !== "active") return null;
  return { id: String(raw.id), name: String(raw.name), image: mediaUrl(raw.image) };
};

// category name -> key of the picture in assets/freelance (design, web, video, writing,
// marketing, other). Matched on words in the name so a new category still gets a picture.
export const thumbKey = (category) => {
  const n = String(category || "").toLowerCase();
  if (/design|poster|logo|graphic/.test(n)) return "design";
  if (/web|app|software|code|develop/.test(n)) return "web";
  if (/video|photo|reel|film|edit/.test(n)) return "video";
  if (/writ|content|blog|translat/.test(n)) return "writing";
  if (/market|seo|social|ads?\b/.test(n)) return "marketing";
  return "other";
};

// GET /user-profile-list  data -> the fields the screens use
export const normalizeUserProfile = (body) => {
  const raw = body?.data && !Array.isArray(body.data) ? body.data : body;
  if (!raw || typeof raw !== "object" || raw.id == null) return null;
  return {
    id: String(raw.id),
    name: raw.name || "",
    email: raw.email || "",
    phone: raw.mobile_number || "",
    position: raw.position || "",
    location: raw.location || "",
    linkedin: raw.linkedin_link || "",
    portfolio: raw.portfolio_link || "",
    github: raw.github_link || "",
    image: mediaUrl(raw.profile_image),
  };
};

export const formatINR = (n) =>
  `₹${Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;

const MEDIA_BASE = "https://booking.mpdatahub.com/public/";

// "uploads/x.jpg" -> full URL.  Full URLs and empty values pass through.
export const mediaUrl = (path) => {
  if (!path) return "";
  const p = String(path);
  if (/^(https?:)?\/\//i.test(p) || p.startsWith("data:")) return p;
  return MEDIA_BASE + p.replace(/^\/+/, "").replace(/^public\//, "");
};

// Best readable message out of an axios error (Laravel style).
export const apiMessage = (err, fallback = "Something went wrong. Please try again.") => {
  const data = err?.response?.data;
  const firstFieldError = data?.errors ? Object.values(data.errors)?.[0]?.[0] : null;
  return firstFieldError || data?.message || err?.message || fallback;
};

/* ------------------------------------------------------------------ */
/* Normalising API data                                                */
/* ------------------------------------------------------------------ */

const flag = (v) => v === true || v === 1 || v === "1" || v === "true";

// GET /freelancer  data[] -> { id, name, mobile_number, profile_image, location, position,
//   linkedin_link, portfolio_link, github_link, rating, ... }
export const normalizePerson = (raw) => {
  if (!raw || typeof raw !== "object") return null;
  // the links are now on the person itself; older responses nested them in freelancer_profiles[0]
  const nested = raw.freelancer_profiles?.[0] || {};
  const rating = Number(raw.rating ?? raw.average_rating);
  const completed = raw.total_completed_works ?? raw.completed_works ?? raw.completed;
  return {
    id: String(raw.id ?? raw.user_id ?? ""),
    name: raw.name || raw.full_name || "Freelancer",
    phone: raw.mobile_number || raw.phone || raw.whatsapp_number || "",
    email: raw.email || "",
    image: mediaUrl(raw.profile_image),
    location: raw.location || "",
    position: raw.position || nested.position || "",
    // 0 = not rated yet
    rating: Number.isFinite(rating) && rating > 0 ? rating : 0,
    // null = the API does not send it (the screens hide the number instead of showing a false 0)
    completed: completed == null || completed === "" ? null : Number(completed) || 0,
    links: [
      ["LinkedIn", "linkedin_link"],
      ["Portfolio", "portfolio_link"],
      ["GitHub", "github_link"],
    ]
      .map(([label, key]) => ({ label, url: raw[key] || nested[key] }))
      .filter((l) => /^https?:\/\//i.test(l.url || "")),
  };
};

// The assignment we just created / changed in this session. The works list
// should already carry it, but if your API does not return it yet this keeps
// the screen correct until the page is refreshed.
const localAssignments = new Map();
export const rememberAssignment = (workId, assignment) => {
  if (assignment) localAssignments.set(String(workId), assignment);
};

/**
 * Assignment shape used by the screens:
 *   { id, freelancerId, freelancer: {id,name,phone,image}, taken, paid, delivered, finished }
 */
export const normalizeAssignment = (raw, fallbackPerson = null) => {
  if (!raw || typeof raw !== "object") return null;
  const person = normalizePerson(raw.user || raw.freelancer);
  const freelancerId = raw.user_id ?? raw.freelancer_id ?? person?.id ?? fallbackPerson?.id;
  const id = raw.id ?? raw.assignment_id;
  if (id == null && (freelancerId == null || freelancerId === "")) return null;

  const fallbackName = freelancerId != null ? `Freelancer #${freelancerId}` : "Freelancer";
  return {
    id: id ?? null,
    freelancerId: freelancerId != null ? String(freelancerId) : "",
    freelancer: person || fallbackPerson || { id: String(freelancerId ?? ""), name: raw.freelancer_name || fallbackName, phone: "", email: "", image: "" },
    taken: flag(raw.taken),
    paid: flag(raw.paid),
    delivered: flag(raw.delivered),
    finished: flag(raw.finished),
  };
};

// Different backends nest the assignment differently; accept the common shapes.
const rawAssignmentOf = (raw) => {
  const nested =
    raw.assignment ??
    raw.work_assignment ??
    raw.freelancer_work_assignment ??
    (Array.isArray(raw.assignments) && raw.assignments.length
      ? raw.assignments[raw.assignments.length - 1]
      : null);
  if (nested) return nested;
  if (raw.assignment_id != null) {
    return {
      id: raw.assignment_id,
      user_id: raw.assigned_user_id ?? raw.assigned_to ?? raw.freelancer_id,
      user: raw.freelancer,
      taken: raw.taken,
      paid: raw.paid,
      delivered: raw.delivered,
      finished: raw.finished,
    };
  }
  return null;
};

// category: { id, name, ... } | "Writing" | null  ->  "Writing"
const categoryName = (c) => {
  const name = typeof c === "string" ? c : c?.name;
  return String(name || "").trim() || "Other";
};

// GET /freelancer-works -> work.tickets[]   { id, user_id, freelancer_id, work_id, name, description, status }
export const normalizeTicket = (raw) => {
  if (!raw || typeof raw !== "object" || raw.id == null) return null;
  return {
    id: raw.id,
    userId: String(raw.user_id ?? ""),
    freelancerId: String(raw.freelancer_id ?? ""),
    workId: String(raw.work_id ?? ""),
    name: raw.name || "",
    description: raw.description || "",
    status: String(raw.status || "pending").toLowerCase(),
    createdAt: raw.created_at || null,
  };
};

/**
 * Work shape used by the screens (API fields -> readable names):
 *   work_title -> title, company_name -> company, amount -> amount (number),
 *   whatsapp_number -> whatsapp, profile_image -> image, user_id -> ownerId
 */
export const normalizeWork = (raw) => ({
  id: String(raw.id),
  ownerId: String(raw.user_id ?? ""),
  ownerRole: String(raw.role || "").toLowerCase(),
  ownerName: raw.user?.name || raw.owner?.name || raw.owner_name || "",
  title: raw.work_title || "Untitled work",
  // API now sends category as an object { id, name, ... } (plus category_id);
  // an older plain string still works.
  categoryId: raw.category_id ?? raw.category?.id ?? null,
  category: categoryName(raw.category),
  company: raw.company_name || "",
  description: raw.description || "",
  amount: Number(raw.amount) || 0,
  deadline: raw.deadline || null,
  // rating of the work from GET /freelancer-works (null = not rated yet)
  rating: raw.rating === null || raw.rating === undefined || raw.rating === "" ? null : Number(raw.rating) || null,
  whatsapp: raw.whatsapp_number || "",
  image: mediaUrl(raw.profile_image),
  status: String(raw.status || "active").toLowerCase(),
  createdAt: raw.created_at || null,
  // tickets raised on this work (freelancer raises, vendor updates the status)
  tickets: Array.isArray(raw.tickets) ? raw.tickets.map(normalizeTicket).filter(Boolean) : [],
  assignment:
    normalizeAssignment(rawAssignmentOf(raw)) || localAssignments.get(String(raw.id)) || null,
});

/* ------------------------------------------------------------------ */
/* Who is who                                                          */
/* ------------------------------------------------------------------ */

export const isOwner = (work, user) => !!user && work.ownerId === String(user.id);

// The poster of a work can never be its freelancer: a work you posted can't be taken by you.
export const isAssignedTo = (work, user) =>
  !!user &&
  !isOwner(work, user) &&
  !!work.assignment &&
  work.assignment.freelancerId === String(user.id);

/* ------------------------------------------------------------------ */
/* Status                                                              */
/* ------------------------------------------------------------------ */

export const STATUS = {
  open: { label: "Open", tone: "blue" },
  assigned: { label: "Assigned", tone: "amber" },
  in_progress: { label: "In progress", tone: "amber" },
  delivered: { label: "Delivered", tone: "violet" },
  finished: { label: "Finished", tone: "green" },
  closed: { label: "Closed", tone: "red" },
};

export const displayStatus = (work) => {
  if (["cancelled", "canceled", "closed", "inactive"].includes(work.status)) return "closed";
  const a = work.assignment;
  if (!a) return "open";
  if (a.finished) return "finished";
  if (a.delivered) return "delivered";
  if (a.taken) return "in_progress";
  return "assigned";
};

// The 4 flags of an assignment, in the order they happen:
//   taken -> delivered -> paid -> finished
// Each one belongs to ONE person:
//   freelancer -> accept (taken) and deliver     owner -> pay (after delivery) and finish
// A person only ever sees the buttons that belong to them.
export const FLAG_ROWS = [
  {
    field: "taken",
    by: "freelancer",
    label: "Accept the work",
    doneLabel: "Work accepted",
    hint: "Freelancer accepts the work the owner assigned",
    action: "Accept work",
  },
  {
    field: "delivered",
    by: "freelancer",
    label: "Deliver the work",
    doneLabel: "Work delivered",
    hint: "Freelancer sends the final work to the owner",
    action: "Mark as delivered",
    needs: "taken",
  },
  {
    field: "paid",
    by: "owner",
    label: "Payment",
    doneLabel: "Payment done",
    hint: "Owner checks the delivered work and pays the amount",
    action: "Mark as paid",
    needs: "delivered",
  },
  {
    field: "finished",
    by: "owner",
    label: "Approve & finish",
    doneLabel: "Work finished",
    hint: "Owner approves the work and closes it",
    action: "Approve & finish",
    needs: "paid",
  },
];

// The rows a person can act on (freelancer: accept, deliver | owner: pay, finish).
export const rowsFor = (role) => FLAG_ROWS.filter((r) => r.by === role);

// Steps for the progress line, in order. Each step is done by its own flag.
//   Posted > Assigned > Taken > Delivered > Paid > Finished
export const progressSteps = (work) => {
  const a = work.assignment;
  return [
    { label: "Posted", hint: "Work is live", done: true },
    { label: "Assigned", hint: "Freelancer chosen", done: !!a },
    { label: "Taken", hint: "Freelancer accepted", done: !!a?.taken },
    { label: "Delivered", hint: "Work sent", done: !!a?.delivered },
    { label: "Paid", hint: "Owner paid", done: !!a?.paid },
    { label: "Finished", hint: "Owner approved", done: !!a?.finished },
  ];
};