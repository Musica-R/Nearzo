import { useCallback, useEffect, useRef, useState } from "react";
import {
  fetchAssignmentsForWork,
  fetchFreelancerCategories,
  fetchFreelancerWorks,
  fetchFreelancers,
  fetchUserProfile,
} from "../api/freelancerApi";
import {
  apiMessage,
  normalizeAssignment,
  normalizeCategory,
  normalizePerson,
  normalizeUserProfile,
  normalizeWork,
  rememberAssignment,
} from "../utils/freelancer";

// The API may answer { data: [...] }, { data: { data: [...] } } or a bare array.
const listFrom = (body, extraKey) => {
  const d = body?.data ?? body;
  if (Array.isArray(d)) return d;
  if (Array.isArray(d?.data)) return d.data;
  if (extraKey && Array.isArray(body?.[extraKey])) return body[extraKey];
  return [];
};

// GET /freelancer is paginated (20 per page). Read every page so the "top freelancers
// by rating" are chosen from all of them, not only the first 20.
export const fetchAllFreelancers = async () => {
  const first = await fetchFreelancers();
  let rows = listFrom(first.data, "freelancers");
  const lastPage = Math.min(Number(first.data?.last_page) || 1, 25);
  for (let page = 2; page <= lastPage; page += 1) {
    const next = await fetchFreelancers({ page });
    rows = rows.concat(listFrom(next.data, "freelancers"));
  }
  return rows;
};

// The newest assignment row (highest id) out of GET /freelancer-assignments.
const latestRow = (body) => {
  const rows = listFrom(body);
  if (!rows.length) return null;
  return rows.reduce((a, b) => (Number(b?.id) >= Number(a?.id) ? b : a));
};

/**
 * Works do not carry their assignment steps, so after every load (and every
 * page refresh) the assignment of each work is read from
 *   GET /freelancer-assignments?freelancer_work_id=<id>
 * and put on the work. Freelancer names come from the freelancer list.
 */
const withAssignments = async (works, peopleById) => {
  const results = await Promise.allSettled(works.map((w) => fetchAssignmentsForWork(w.id)));
  return works.map((w, i) => {
    const r = results[i];
    if (r.status !== "fulfilled") return w; // keep what the work already has
    const row = latestRow(r.value.data);
    if (!row) return w;
    const person = peopleById.get(String(row.user_id)) || null;
    const assignment = normalizeAssignment(row, person);
    return assignment ? { ...w, assignment } : w;
  });
};

/**
 * All freelancer works from GET /freelancer-works.
 *   { works, loading, error, reload, updateWork }
 * updateWork(id, patchOrFn) changes one work on screen at once (after assign / status calls).
 */
const useFreelanceWorks = () => {
  const [works, setWorks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const alive = useRef(true);

  const reload = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    setError("");
    try {
      const res = await fetchFreelancerWorks();
      if (!alive.current) return;
      let list = listFrom(res.data).map(normalizeWork);

      // names of the freelancers (best effort - steps still work without them)
      const peopleById = new Map();
      try {
        const rows = await fetchAllFreelancers();
        rows
          .map(normalizePerson)
          .filter(Boolean)
          .forEach((p) => peopleById.set(p.id, p));
      } catch {
        /* ignore */
      }

      // the real job steps (taken / paid / delivered / finished) from the API
      list = await withAssignments(list, peopleById);
      if (!alive.current) return;

      list.forEach((w) => rememberAssignment(w.id, w.assignment));
      list.sort((a, b) => Number(b.id) - Number(a.id) || 0);
      setWorks(list);
    } catch (err) {
      if (alive.current) setError(apiMessage(err, "Could not load the works."));
    } finally {
      if (alive.current && !silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    alive.current = true;
    reload();
    return () => {
      alive.current = false;
    };
  }, [reload]);

  const updateWork = useCallback((id, patch) => {
    setWorks((list) =>
      list.map((w) => {
        if (w.id !== String(id)) return w;
        const next = typeof patch === "function" ? patch(w) : { ...w, ...patch };
        rememberAssignment(w.id, next.assignment);
        return next;
      })
    );
  }, []);

  return { works, loading, error, reload, updateWork };
};

/** People registered as freelancers - for the owner to pick one. */
export const useFreelancers = (enabled = true) => {
  const [people, setPeople] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!enabled) return undefined;
    let ignore = false;
    setLoading(true);
    setError("");
    fetchAllFreelancers()
      .then((rows) => {
        if (ignore) return;
        setPeople(rows.map(normalizePerson).filter(Boolean));
      })
      .catch((err) => !ignore && setError(apiMessage(err, "Could not load freelancers.")))
      .finally(() => !ignore && setLoading(false));
    return () => {
      ignore = true;
    };
  }, [enabled]);

  return { people, loading, error };
};

/**
 * Work categories from GET /freelancer-categories (only the active ones).
 *   { categories: [{ id, name, image }], loading, error }
 * enabled=false skips the request (e.g. a form tab that is not open).
 */
export const useFreelancerCategories = (enabled = true) => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!enabled) return undefined;
    let ignore = false;
    setLoading(true);
    setError("");
    fetchFreelancerCategories()
      .then((res) => {
        if (ignore) return;
        setCategories(listFrom(res.data).map(normalizeCategory).filter(Boolean));
      })
      .catch((err) => !ignore && setError(apiMessage(err, "Could not load the categories.")))
      .finally(() => !ignore && setLoading(false));
    return () => {
      ignore = true;
    };
  }, [enabled]);

  return { categories, loading, error };
};

/** One user's saved profile (GET /user-profile-list): position, links, mobile, location ... */
export const useUserProfile = (userId) => {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!userId) return undefined;
    let ignore = false;
    setLoading(true);
    fetchUserProfile(userId)
      .then((res) => !ignore && setProfile(normalizeUserProfile(res.data)))
      .catch(() => !ignore && setProfile(null))
      .finally(() => !ignore && setLoading(false));
    return () => {
      ignore = true;
    };
  }, [userId]);

  return { profile, loading };
};

export default useFreelanceWorks;