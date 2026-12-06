/**
 * Student Entrepreneur (freelance work) — STATIC store.
 *
 * Everything is kept in localStorage so the whole flow works with no backend:
 * post a work -> someone takes it -> pay -> deliver -> approve / cancel.
 *
 * Every function below is the one place a real API call would go later
 * (e.g. POST /freelance/works, POST /freelance/works/:id/take ...).
 * The screens only talk to these functions, so swapping to an API means
 * editing THIS file only.
 */
import { THOZHAA_WA_NUMBER, toIndianNumber } from "./booking";

const STORAGE_KEY = "thozhaa_freelance_works_v1";

/* ------------------------------------------------------------------ */
/* Config                                                              */
/* ------------------------------------------------------------------ */

// Thozhaa's cut of every work, in percent. 0 = no fee shown anywhere.
// Change this one number when you decide your commission.
export const PLATFORM_FEE_PERCENT = 0;

export const SUPPORT_WA_NUMBER = THOZHAA_WA_NUMBER;

/* ------------------------------------------------------------------ */
/* Lookups                                                             */
/* ------------------------------------------------------------------ */

export const WORK_CATEGORIES = [
  { id: "design", label: "Design & Posters" },
  { id: "web", label: "Website & App" },
  { id: "video", label: "Video & Photo" },
  { id: "writing", label: "Writing" },
  { id: "marketing", label: "Marketing" },
  { id: "other", label: "Other" },
];

export const categoryLabel = (id) =>
  WORK_CATEGORIES.find((c) => c.id === id)?.label || "Other";

// status shown on every card / profile row
export const STATUS = {
  open: { label: "Open", tone: "blue" },
  in_progress: { label: "In progress", tone: "amber" },
  delivered: { label: "Delivered", tone: "violet" },
  finished: { label: "Finished", tone: "green" },
  cancelled: { label: "Cancelled", tone: "red" },
};

// "delivered" is a display-only stage: status stays in_progress until the owner approves.
export const displayStatus = (work) => {
  if (work.status === "in_progress" && work.deliveredAt) return "delivered";
  return work.status;
};

export const PAYMENT = {
  unpaid: "Not paid yet",
  held: "Paid · held by Thozhaa",
  released: "Released to freelancer",
  refund: "Refund requested",
};

export const payoutFor = (amount) => {
  const fee = Math.round((Number(amount) * PLATFORM_FEE_PERCENT) / 100);
  return { fee, payout: Number(amount) - fee };
};

export const formatINR = (n) =>
  `₹${Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;

/* ------------------------------------------------------------------ */
/* Seed data (shown until real users post)                             */
/* ------------------------------------------------------------------ */

const day = 86400000;
const iso = (offsetDays) => new Date(Date.now() + offsetDays * day).toISOString();

// NOTE: seed owners use Thozhaa's own number so a test "Take work" never
// opens WhatsApp to a stranger. Real works use the poster's own number.
const seedOwner = (id, name) => ({ id: `seed-${id}`, name, phone: SUPPORT_WA_NUMBER });

const SEED = [
  {
    id: "w-seed-1",
    title: "Diwali offer poster for my shop",
    category: "design",
    description:
      "Need one eye-catching Diwali poster (A4, print + WhatsApp size). Text: 'Diwali Dhamaka – Flat 20% off'. I will share the logo and photos once you take the work.",
    budget: 1000,
    deadline: iso(4),
    brand: "Deepam Crackers & Gifts",
    logoKey: "deepam",
    owner: seedOwner(1, "Karthik R"),
    createdAt: iso(-1),
  },
  {
    id: "w-seed-2",
    title: "Landing page for a jewellery website",
    category: "web",
    description:
      "One responsive landing page for our jewellery store: hero banner, featured collections, about, testimonials and WhatsApp enquiry button. Design is ready in Figma.",
    budget: 20000,
    deadline: iso(21),
    brand: "Shine Jewels",
    logoKey: "shine",
    owner: seedOwner(2, "Meena S"),
    createdAt: iso(-2),
  },
  {
    id: "w-seed-3",
    title: "Edit 5 Instagram reels for a bakery",
    category: "video",
    description:
      "Raw clips are ready. Need trending cuts, captions and background music. Vertical 9:16, 20–30 seconds each.",
    budget: 2500,
    deadline: iso(7),
    brand: "Bloom Bakes",
    logoKey: "bloom",
    owner: seedOwner(3, "Anitha P"),
    createdAt: iso(-3),
  },
  {
    id: "w-seed-4",
    title: "Write 20 product descriptions",
    category: "writing",
    description:
      "Short, friendly, SEO-aware descriptions (60–80 words) for our spice range. English with a light Tamil touch where it fits.",
    budget: 1500,
    deadline: iso(6),
    brand: "Spice Route",
    logoKey: "spice",
    owner: seedOwner(4, "Rahul V"),
    createdAt: iso(-3),
  },
  {
    id: "w-seed-5",
    title: "Logo and brand colours for a new startup",
    category: "design",
    description:
      "Minimal logo for an ed-tech startup run by students. Deliver PNG + SVG and a one-page colour and font guide.",
    budget: 3000,
    deadline: iso(10),
    brand: "Nova Learn",
    logoKey: "nova",
    owner: seedOwner(5, "Divya K"),
    createdAt: iso(-4),
  },
  {
    id: "w-seed-6",
    title: "Run a 7-day Instagram ad campaign",
    category: "marketing",
    description:
      "Set up and monitor a small local ad campaign for our new creative studio. Ad spend is separate; this is for the setup and daily report.",
    budget: 4000,
    deadline: iso(9),
    brand: "Pixel Studio",
    logoKey: "pixel",
    owner: seedOwner(6, "Suresh M"),
    createdAt: iso(-5),
  },
];

const hydrateSeed = (s) => ({
  ...s,
  status: "open",
  payment: "unpaid",
  freelancer: null,
  takenAt: null,
  deliveredAt: null,
  finishedAt: null,
  cancelledAt: null,
  cancelReason: "",
  events: [{ at: s.createdAt, type: "posted", text: `Work posted by ${s.owner.name}` }],
});

/* ------------------------------------------------------------------ */
/* Storage + subscription                                              */
/* ------------------------------------------------------------------ */

let cache = null;
const listeners = new Set();

const load = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    /* fall through to seed */
  }
  return SEED.map(hydrateSeed);
};

const persist = () => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
  } catch {
    /* storage full / blocked: keep working in memory */
  }
};

const emit = () => listeners.forEach((l) => l());

export const getWorks = () => {
  if (!cache) cache = load();
  return cache;
};

export const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

// keep several open tabs in sync
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === STORAGE_KEY) {
      cache = load();
      emit();
    }
  });
}

const commit = (next) => {
  cache = next;
  persist();
  emit();
};

export const getWork = (id) => getWorks().find((w) => String(w.id) === String(id)) || null;

/* ------------------------------------------------------------------ */
/* People                                                              */
/* ------------------------------------------------------------------ */

// Redux auth user -> the small shape stored on a work
export const toPerson = (user) => ({
  id: String(user?.id ?? ""),
  name: user?.name || user?.full_name || "Member",
  phone: user?.mobile_number || user?.phone || "",
  image: user?.profile_image || "",
});

export const isOwner = (work, user) => !!user && String(work.owner.id) === String(user.id);
export const isFreelancer = (work, user) =>
  !!user && !!work.freelancer && String(work.freelancer.id) === String(user.id);

/* ------------------------------------------------------------------ */
/* Actions                                                             */
/* ------------------------------------------------------------------ */

const update = (id, fn) => {
  const works = getWorks();
  const idx = works.findIndex((w) => String(w.id) === String(id));
  if (idx === -1) throw new Error("This work could not be found.");
  const updated = fn({ ...works[idx], events: [...works[idx].events] });
  const next = works.slice();
  next[idx] = updated;
  commit(next);
  return updated;
};

const log = (work, type, text) => {
  work.events.push({ at: new Date().toISOString(), type, text });
};

// Unique even when two works are created in the same millisecond.
const newId = () => {
  let id;
  do {
    id = `w-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  } while (getWorks().some((w) => w.id === id));
  return id;
};

export const createWork = (form, user) => {
  if (!user) throw new Error("Please log in to post a work.");
  const title = String(form.title || "").trim();
  const description = String(form.description || "").trim();
  const budget = Number(form.budget);

  if (title.length < 5) throw new Error("Give your work a clear title (at least 5 characters).");
  if (description.length < 20) throw new Error("Describe the work in a little more detail (at least 20 characters).");
  if (!Number.isFinite(budget) || budget < 100) throw new Error("Enter a budget of at least ₹100.");
  if (!form.deadline) throw new Error("Pick a deadline.");
  if (!toIndianNumber(form.phone)) throw new Error("Enter a valid 10-digit WhatsApp number.");

  const now = new Date().toISOString();
  const owner = { ...toPerson(user), phone: form.phone };

  const work = {
    id: newId(),
    title,
    category: form.category || "other",
    description,
    budget,
    deadline: new Date(form.deadline).toISOString(),
    brand: String(form.brand || "").trim(),
    logoKey: null, // owner without a logo gets one chosen from their name in the UI
    owner,
    status: "open",
    payment: "unpaid",
    freelancer: null,
    takenAt: null,
    deliveredAt: null,
    finishedAt: null,
    cancelledAt: null,
    cancelReason: "",
    createdAt: now,
    events: [{ at: now, type: "posted", text: `Work posted by ${owner.name}` }],
  };

  commit([work, ...getWorks()]);
  return work;
};

export const takeWork = (id, user) => {
  if (!user) throw new Error("Please log in to take this work.");
  const work = getWork(id);
  if (!work) throw new Error("This work could not be found.");
  if (work.status !== "open") throw new Error("Someone has already taken this work.");
  if (isOwner(work, user)) throw new Error("You can't take your own work.");

  const person = toPerson(user);
  if (!toIndianNumber(person.phone)) {
    throw new Error("Add a mobile number to your profile so the owner can reach you on WhatsApp.");
  }

  return update(id, (w) => {
    w.status = "in_progress";
    w.freelancer = person;
    w.takenAt = new Date().toISOString();
    log(w, "taken", `${person.name} took this work`);
    return w;
  });
};

// freelancer steps away before delivering: the work goes back to Open
export const withdrawWork = (id, user) =>
  update(id, (w) => {
    if (!isFreelancer(w, user)) throw new Error("Only the freelancer can withdraw.");
    if (w.status !== "in_progress" || w.deliveredAt) throw new Error("This work can't be withdrawn now.");
    log(w, "withdrawn", `${w.freelancer.name} withdrew from this work`);
    w.status = "open";
    w.freelancer = null;
    w.takenAt = null;
    return w;
  });

// owner has sent the money to Thozhaa (proof is shared on WhatsApp)
export const markPaid = (id, user) =>
  update(id, (w) => {
    if (!isOwner(w, user)) throw new Error("Only the work owner can mark payment.");
    if (w.status !== "in_progress") throw new Error("Payment can be made once a freelancer has taken the work.");
    if (w.payment !== "unpaid") throw new Error("Payment is already marked.");
    w.payment = "held";
    log(w, "paid", `${w.owner.name} paid ${formatINR(w.budget)} to Thozhaa (held safely)`);
    return w;
  });

export const deliverWork = (id, user) =>
  update(id, (w) => {
    if (!isFreelancer(w, user)) throw new Error("Only the freelancer can deliver the work.");
    if (w.status !== "in_progress" || w.deliveredAt) throw new Error("This work can't be delivered now.");
    w.deliveredAt = new Date().toISOString();
    log(w, "delivered", `${w.freelancer.name} delivered the work`);
    return w;
  });

// owner is happy: work is finished and the amount is released to the freelancer
export const approveWork = (id, user) =>
  update(id, (w) => {
    if (!isOwner(w, user)) throw new Error("Only the work owner can approve.");
    if (w.status !== "in_progress" || !w.deliveredAt) throw new Error("Wait until the freelancer delivers the work.");
    if (w.payment === "unpaid") throw new Error("Mark the payment first, then approve the work.");
    w.status = "finished";
    w.finishedAt = new Date().toISOString();
    if (w.payment === "held") w.payment = "released";
    log(w, "finished", `${w.owner.name} approved the work${w.payment === "released" ? " · amount released" : ""}`);
    return w;
  });

export const cancelWork = (id, user, reason = "") =>
  update(id, (w) => {
    if (!isOwner(w, user)) throw new Error("Only the work owner can cancel.");
    if (w.status === "finished" || w.status === "cancelled") throw new Error("This work is already closed.");
    w.status = "cancelled";
    w.cancelledAt = new Date().toISOString();
    w.cancelReason = String(reason || "").trim();
    if (w.payment === "held") w.payment = "refund";
    log(w, "cancelled", `${w.owner.name} cancelled the work${w.payment === "refund" ? " · refund requested" : ""}`);
    return w;
  });

/* ------------------------------------------------------------------ */
/* Selectors                                                           */
/* ------------------------------------------------------------------ */

export const worksPostedBy = (works, user) => works.filter((w) => isOwner(w, user));
export const worksTakenBy = (works, user) => works.filter((w) => isFreelancer(w, user));

// Past freelancers who withdrew are not kept on the record; only the log remembers them.
export const flowStep = (work) => {
  if (work.status === "cancelled") return -1;
  if (work.status === "finished") return 4;
  if (work.deliveredAt) return 3;
  if (work.payment !== "unpaid") return 2;
  if (work.status === "in_progress") return 1;
  return 0;
};
