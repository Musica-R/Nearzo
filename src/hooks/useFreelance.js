import { useCallback, useEffect, useRef, useState } from "react";
import { fetchFreelancerWorks, fetchFreelancers } from "../api/freelancerApi";
import {
  apiMessage,
  normalizePerson,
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
      const list = listFrom(res.data).map(normalizeWork);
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
    fetchFreelancers()
      .then((res) => {
        if (ignore) return;
        setPeople(listFrom(res.data, "freelancers").map(normalizePerson).filter(Boolean));
      })
      .catch((err) => !ignore && setError(apiMessage(err, "Could not load freelancers.")))
      .finally(() => !ignore && setLoading(false));
    return () => {
      ignore = true;
    };
  }, [enabled]);

  return { people, loading, error };
};

export default useFreelanceWorks;
