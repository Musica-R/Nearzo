import { useEffect, useState } from "react";
import {
  CheckCircle2, Check, X, Store, Sparkles, MapPin, ImagePlus, IndianRupee, Users, ShieldCheck, Zap, User, Phone, MessageCircle, Tag, Briefcase,
  CalendarDays, Clock, Building2, Hash, Link2, Award, ListChecks, GraduationCap
} from "lucide-react";
import SectionHeader from "../../components/SectionHeader/SectionHeader";
import "./BecomeVendor.css";
import customerpic from "../../assets/customer.jpg"

import { useMemo } from "react";

import { useDispatch, useSelector } from "react-redux";
import { getCategories } from "../../redux/slices/categorySlice";
import { useFreelancerCategories } from "../../hooks/useFreelance";
import { getCities } from "../../redux/slices/citySlice";
import { getActivityCategories, clearActivityCategories, } from "../../redux/slices/activityCategorySlice";
import { submitVendorRegistration, resetVendorState } from "../../redux/slices/vendorSlice";


const TABS = [
  { key: "service", label: "Service Vendor", icon: Store },
  { key: "activity", label: "Activity Provider", icon: Sparkles },
  { key: "stall", label: "Nearby Stall", icon: MapPin },
  { key: "job", label: "Post a Job", icon: Briefcase },
  { key: "freelancer", label: "Post Freelance Work", icon: Award },
];

const todayISO = () => new Date().toISOString().slice(0, 10);

const ACTIVITY_TYPES = ["Learning & Training", "Sports & Fitness"];

/* ---------------------------------------------------------------
   Which form(s) to show comes from the vendor's own type in
   localStorage ("lokal_user"), e.g. type: ["Home Services", "Activity"]
     Home Services -> Service Vendor form
     Activity      -> Activity Provider form
     jobs          -> Post a Job form
     nearbystall   -> Nearby Stall form
   Type names are matched loosely (case / spaces / symbols ignored).
=================================================================== */
const TYPE_TO_TAB = {
  homeservices: "service",
  activity: "activity",
  activities: "activity",
  learningtraining: "activity",
  sportsfitness: "activity",
  jobs: "job",
  job: "job",
  nearbystall: "stall",
  nearbystalls: "stall",
  nearstalls: "stall",
  stall: "stall",
  stalls: "stall",
  freelancer: "freelancer",
  freelancers: "freelancer",
};

// The type name sent to the backend for each form
const TAB_API_TYPE = {
  service: "Home Services",
  activity: "Activity",
  job: "jobs",
  stall: "nearbystall",
  freelancer: "Freelancer", // not sent: POST /freelancer-works has no `type` field
};

// user.type can be an array, a JSON string, or "A|B" / "A,B"
const normalizeTypes = (raw) => {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.map((t) => String(t).trim()).filter(Boolean);
  const text = String(raw).trim();
  if (text.startsWith("[")) {
    try {
      return normalizeTypes(JSON.parse(text));
    } catch {
      /* fall through to the plain split */
    }
  }
  return text.split(/[|,]/).map((t) => t.trim()).filter(Boolean);
};

const readStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem("lokal_user") || "null");
  } catch {
    return null;
  }
};

const tabKeysForTypes = (types) => {
  const keys = new Set();
  types.forEach((t) => {
    const key = TYPE_TO_TAB[String(t).toLowerCase().replace(/[^a-z0-9]/g, "")];
    if (key) keys.add(key);
  });
  return keys;
};

// No (known) type -> show every form, so the page never ends up empty
const tabsForTypes = (types) => {
  const keys = tabKeysForTypes(types);
  const tabs = TABS.filter((t) => keys.has(t.key));
  return tabs.length ? tabs : TABS;
};

const PROMO_POINTS = [
  { icon: Users, text: "Get discovered by thousands of nearby customers" },
  { icon: Zap, text: "Go live in minutes after a quick verification" },
  { icon: ShieldCheck, text: "Free listing — no fees to get started" },
];

const HERO_COPY = {
  service: {
    title: "List Your Service",
    sub: "List your service under your account — it's free and goes live after a quick review.",
  },
  activity: {
    title: "List Your Activity",
    sub: "List your activity or center — it's free and goes live after a quick review.",
  },
  stall: {
    title: "List Your Stall",
    sub: "List your stall under your account — it's free and goes live after a quick review.",
  },
  job: {
    title: "Post a Job",
    sub: "Post a job opening under your account — it's free and goes live after a quick review.",
  },
  freelancer: {
    title: "Post Freelance Work",
    sub: "Post a work for student freelancers, then assign the freelancer you like from the Student Entrepreneur page.",
  },
};

const initialState = {
  type: "service",
  full_name: "",
  business_name: "",
  shop_center_name: "",
  shop_name: "",
  phone_number: "",
  whatsapp_number: "",
  category_id: "",
  subcategory_ids: [],
  subcategory_name: "",        // temp text being typed
  subcategory_custom_names: [], // list of custom sub-categories added by the user
  activity_type: "",       // UI-only, not sent to backend
  activity_category_id: "", // UI-only, not sent to backend
  activity: "",             // this is what actually gets submitted
  experience: "",
  price: "",
  availability_type: "all_days",
  working_from: "09:00",
  working_to: "18:00",
  address_line1: "",
  address_line2: "",
  city_id: "",
  pincode: "",
  badge: "Verified",
  google_map_link: "",
  profile_photo: null,
  shop_photo: null,
  shop_photo2: null,
  shop_photo3: null,

  company_name: "",
  job_title: "",
  job_email: "",
  job_mobile: "",
  job_logo: null,
  job_description: "",
  job_type: "",
  experience_min: "",
  experience_max: "",
  salary_min: "",
  salary_max: "",
  salary_type: "",
  location: "",
  work_mode: "",
  skills: "",
  qualification: "",
  vacancies: "",
  application_deadline: "",
  gender: "",
  shift: "",
  benefits: "",
  responsibilities: "",
  requirements: "",

  // freelancer work (POST /freelancer-works)
  work_title: "",
  work_category_id: "", // chosen from GET /freelancer-categories
  work_description: "",
  amount: "",
  deadline: "",
  work_image: null,
};

/* Small wrapper: icon-prefixed input/select "pill" field */
const Field = ({ icon: Icon, children }) => (
  <div className="bv-field">
    <Icon size={15} className="bv-field-icon" />
    {children}
  </div>
);

/* ---------------------------------------------------------------
   Validation helper for the Job form's Min/Max range fields.
   Rule: Max must be strictly greater than Min whenever both are
   filled in (applies to Experience years and Salary amount).
=================================================================== */
const validateJobRanges = ({ experience_min, experience_max, salary_min, salary_max }) => {
  const errors = { experience: "", salary: "" };

  if (experience_min !== "" && experience_max !== "") {
    const min = Number(experience_min);
    const max = Number(experience_max);
    if (Number.isNaN(min) || Number.isNaN(max)) {
      errors.experience = "Enter valid numbers for experience.";
    } else if (max <= min) {
      errors.experience = `Max experience must be greater than min (${min}).`;
    }
  }

  if (salary_min !== "" && salary_max !== "") {
    const min = Number(salary_min);
    const max = Number(salary_max);
    if (Number.isNaN(min) || Number.isNaN(max)) {
      errors.salary = "Enter valid numbers for salary.";
    } else if (max <= min) {
      errors.salary = `Max salary must be greater than min (${min}).`;
    }
  }

  return errors;
};

const BecomeVendor = () => {
  const dispatch = useDispatch();
  const { list: categories } = useSelector((s) => s.category);
  const homeServiceCategories = categories.filter((c) => c.type === "Home Services");
  const { list: cities } = useSelector((s) => s.city);
  const { list: activityCategories, loading: activityCategoriesLoading } = useSelector(
    (s) => s.activityCategory
  );
  const { loading, success, error } = useSelector((s) => s.vendor);
  const authUser = useSelector((s) => s.auth.user);

  // Vendor account from localStorage ("lokal_user"): id + type(s)
  const vendorUser = authUser || readStoredUser();
  const allowedTypes = useMemo(() => normalizeTypes(vendorUser?.type), [vendorUser]);

  const visibleTabs = useMemo(() => tabsForTypes(allowedTypes), [allowedTypes]);

  const [form, setForm] = useState(() => ({ ...initialState, type: visibleTabs[0].key }));
  const [fieldErrors, setFieldErrors] = useState({ experience: "", salary: "" });

  // freelancer work categories from the API (only fetched on the "Post Freelance Work" tab)
  const { categories: workCategories, loading: workCatLoading, error: workCatError } =
    useFreelancerCategories(form.type === "freelancer");

  useEffect(() => {
    dispatch(getCategories());
    dispatch(getCities());
    return () => {
      dispatch(resetVendorState());
      dispatch(clearActivityCategories());
    };
  }, [dispatch]);

  useEffect(() => {
    if (!visibleTabs.some((t) => t.key === form.type)) {
      setForm((prev) => ({ ...initialState, type: visibleTabs[0].key, city_id: prev.city_id }));
    }
  }, [visibleTabs, form.type]);

  const handleTypeChange = (type) => {
    setForm((prev) => ({ ...initialState, type, city_id: prev.city_id }));
    setFieldErrors({ experience: "", salary: "" });
    dispatch(resetVendorState());
    dispatch(clearActivityCategories());
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    if (name === "category_id") {
      setForm((prev) => ({ ...prev, category_id: value, subcategory_ids: [] }));
      return;
    }

    setForm((prev) => {
      const updated = { ...prev, [name]: value };

      // Live-validate the job min/max range fields as the user types.
      if (["experience_min", "experience_max", "salary_min", "salary_max"].includes(name)) {
        setFieldErrors(validateJobRanges(updated));
      }

      return updated;
    });
  };

  const handleSubcategoryToggle = (id) => {
    setForm((prev) => ({
      ...prev,
      subcategory_ids: prev.subcategory_ids.includes(id)
        ? prev.subcategory_ids.filter((i) => i !== id)
        : [...prev.subcategory_ids, id],
    }));
  };

  const handleAddCustomSubcategory = () => {
    const name = form.subcategory_name.trim();
    if (!name) return;
    setForm((prev) => ({
      ...prev,
      subcategory_custom_names: prev.subcategory_custom_names.includes(name)
        ? prev.subcategory_custom_names
        : [...prev.subcategory_custom_names, name],
      subcategory_name: "",
    }));
  };

  const handleCustomSubcategoryKeyDown = (e) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      handleAddCustomSubcategory();
    }
  };

  const handleRemoveCustomSubcategory = (name) => {
    setForm((prev) => ({
      ...prev,
      subcategory_custom_names: prev.subcategory_custom_names.filter((n) => n !== name),
    }));
  };

  const handleActivityTypeChange = (e) => {
    const type = e.target.value;
    setForm((prev) => ({ ...prev, activity_type: type, activity_category_id: "", activity: "" }));
    if (type) {
      dispatch(getActivityCategories(type));
    } else {
      dispatch(clearActivityCategories());
    }
  };

  const handleActivityCategoryChange = (e) => {
    const id = e.target.value;
    const selected = activityCategories.find((c) => String(c.id) === String(id));
    setForm((prev) => ({
      ...prev,
      activity_category_id: id,
      activity: selected ? selected.name : "",
    }));
  };

  const handleFileChange = (e) => {
    const { name, files } = e.target;
    setForm((prev) => ({ ...prev, [name]: files?.[0] || null }));
  };

  const buildFormData = () => {
    const fd = new FormData();

    // Vendor id from localStorage ("lokal_user") + the type of the form being submitted
    if (vendorUser?.id != null) fd.append("user_id", vendorUser.id);
    if (form.type !== "freelancer") fd.append("type", TAB_API_TYPE[form.type]);

    if (form.type === "freelancer") {
      fd.append("role", "vendor");
      fd.append("work_title", form.work_title);
      const chosenCat = workCategories.find((c) => c.id === String(form.work_category_id));
      fd.append("category_id", form.work_category_id);
      if (chosenCat) fd.append("category", chosenCat.name); // name too, for older backends
      if (form.company_name) fd.append("company_name", form.company_name);
      fd.append("description", form.work_description);
      fd.append("amount", form.amount);
      fd.append("deadline", form.deadline);
      fd.append("whatsapp_number", form.whatsapp_number);
      if (form.work_image) fd.append("profile_image", form.work_image);
    }

    if (form.type === "service") {
      fd.append("role", "vendor");
      fd.append("full_name", form.full_name);
      fd.append("business_name", form.business_name);
      fd.append("phone_number", form.phone_number);
      fd.append("whatsapp_number", form.whatsapp_number);
      fd.append("category_id", form.category_id);
      form.subcategory_ids.forEach((id) => fd.append("subcategory_id[]", id));
      form.subcategory_custom_names.forEach((name) => fd.append("subcategory_name[]", name));
      fd.append("experience", form.experience);
      fd.append("price", form.price);
      fd.append("availability_type", form.availability_type);
      fd.append("working_from", `${form.working_from}:00`);
      fd.append("working_to", `${form.working_to}:00`);
      fd.append("address_line1", form.address_line1);
      fd.append("address_line2", form.address_line2);
      fd.append("city_id", form.city_id);
      fd.append("pincode", form.pincode);
      fd.append("google_map_link", form.google_map_link);
      if (form.profile_photo) fd.append("profile_photo", form.profile_photo);
    }

    if (form.type === "activity") {
      fd.append("role", "vendor");
      fd.append("full_name", form.full_name);
      fd.append("shop_center_name", form.shop_center_name);
      fd.append("phone_number", form.phone_number);
      fd.append("whatsapp_number", form.whatsapp_number);
      fd.append("category_id", form.activity_category_id);// only the resolved name is sent
      fd.append("experience", form.experience);
      fd.append("price", form.price);
      fd.append("availability_type", form.availability_type);
      fd.append("working_from", form.working_from);
      fd.append("working_to", form.working_to);
      fd.append("address_line1", form.address_line1);
      fd.append("address_line2", form.address_line2);
      fd.append("city_id", form.city_id);
      fd.append("pincode", form.pincode);
      fd.append("google_map_link", form.google_map_link);
      if (form.profile_photo) fd.append("profile_photo", form.profile_photo);
    }

    if (form.type === "stall") {
      fd.append("role", "vendor");
      fd.append("shop_name", form.shop_name);
      fd.append("phone_number", form.phone_number);
      fd.append("whatsapp_number", form.whatsapp_number);
      fd.append("badge", form.badge);
      fd.append("price", form.price);
      fd.append("address_line1", form.address_line1);
      fd.append("address_line2", form.address_line2);
      fd.append("city_id", form.city_id);
      fd.append("pincode", form.pincode);
      fd.append("google_map_link", form.google_map_link);
      fd.append("working_from", form.working_from);
      fd.append("working_to", form.working_to);
      if (form.shop_photo) fd.append("shop_photo", form.shop_photo);
      if (form.shop_photo2) fd.append("shop_photo2", form.shop_photo2);
      if (form.shop_photo3) fd.append("shop_photo3", form.shop_photo3);
    }

    if (form.type === "job") {
      fd.append("role", "vendor");
      fd.append("company_name", form.company_name);
      fd.append("job_title", form.job_title);
      fd.append("email", form.job_email);
      fd.append("mobile", form.job_mobile);
      if (form.job_logo) fd.append("logo", form.job_logo);
      fd.append("job_description", form.job_description);
      fd.append("job_type", form.job_type);
      if (form.experience_min !== "") fd.append("experience_min", form.experience_min);
      if (form.experience_max !== "") fd.append("experience_max", form.experience_max);
      if (form.salary_min !== "") fd.append("salary_min", form.salary_min);
      if (form.salary_max !== "") fd.append("salary_max", form.salary_max);
      fd.append("salary_type", form.salary_type);
      fd.append("location", form.location);
      fd.append("city_id", form.city_id);
      fd.append("work_mode", form.work_mode);
      fd.append("skills", form.skills);
      fd.append("qualification", form.qualification);
      if (form.vacancies !== "") fd.append("vacancies", form.vacancies);
      if (form.application_deadline) fd.append("application_deadline", form.application_deadline);
      fd.append("gender", form.gender);
      fd.append("shift", form.shift);
      fd.append("benefits", form.benefits);
      fd.append("responsibilities", form.responsibilities);
      fd.append("requirements", form.requirements);
      fd.append("google_map_link", form.google_map_link);
    }

    return fd;
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (form.type === "job") {
      const errors = validateJobRanges(form);
      setFieldErrors(errors);
      if (errors.experience || errors.salary) {
        // Stop submission — min/max ranges are invalid.
        return;
      }
    }

    dispatch(submitVendorRegistration({ type: form.type, formData: buildFormData() }));
  };

  const hero = HERO_COPY[form.type];
  const selectedCategory = homeServiceCategories.find((c) => String(c.id) === String(form.category_id));

  return (
    <div className="lk-home section become-vendor-page">
      <div className="container">
        <SectionHeader
          eyebrow="Grow with Thozhaa"
          title="Become a Vendor"
          subtitle="List your service, activity, or stall and get discovered by thousands of nearby customers."
        />

        {visibleTabs.length > 1 && (
        <div className="bv-tabs">
          {visibleTabs.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              className={`bv-tab ${form.type === key ? "active" : ""}`}
              onClick={() => handleTypeChange(key)}
            >
              <Icon size={16} />
              {label}
            </button>
          ))}
        </div>
        )}

        <div className="bv-layout">
          {/* ---------------- FORM CARD ---------------- */}
          <div className="bv-form-col">
            {success ? (
              <div className="bv-card bv-success">
                <div className="bv-success-icon">
                  <CheckCircle2 size={36} />
                </div>
                <h3>{form.type === "freelancer" ? "Work posted!" : "Application submitted!"}</h3>
                <p className="text-muted">
                  {form.type === "freelancer"
                    ? "Your work is live. Open the Student Entrepreneur page to assign a freelancer and track its progress."
                    : "We've received your details. Our team will verify and get back to you shortly."}
                </p>
                <button
                  className="btn btn-primary"
                  onClick={() => { setForm({ ...initialState, type: visibleTabs[0].key }); setFieldErrors({ experience: "", salary: "" }); dispatch(resetVendorState()); dispatch(clearActivityCategories()); }}
                >
                  Register another
                </button>
              </div>
            ) : (
              <form className="bv-card bv-form" onSubmit={handleSubmit}>
                {/* ---------------- HERO BANNER ---------------- */}
                <div className="bv-hero">
                  <h2 className="bv-hero-title">{hero.title}</h2>
                  <p className="bv-hero-sub">{hero.sub}</p>
                </div>

                <div className="bv-form-body">
                  <div className="bv-form-icon">
                    <span className="bv-form-icon-badge">
                      <Store size={18} />
                    </span>
                    <span className="bv-form-icon-title">
                      {form.type === "service" && "Business Details"}
                      {form.type === "activity" && "Activity Details"}
                      {form.type === "stall" && "Stall Details"}
                      {form.type === "job" && "Job Details"}
                      {form.type === "freelancer" && "Work Details"}
                    </span>
                  </div>

                  <div className="bv-grid">
                    {/* ---------------- SERVICE ---------------- */}
                    {form.type === "service" && (
                      <>
                        <label>
                          <span className="bv-label-text">Full Name <span className="req">*</span></span>
                          <Field icon={User}>
                            <input name="full_name" value={form.full_name} onChange={handleChange} required placeholder="e.g. Kavin" />
                          </Field>
                        </label>
                        <label>
                          <span className="bv-label-text">Phone Number <span className="req">*</span></span>
                          <Field icon={Phone}>
                            <input name="phone_number" value={form.phone_number} onChange={handleChange} required placeholder="9876543210" />
                          </Field>
                        </label>
                        <label>
                          <span className="bv-label-text">Business Name</span>
                          <Field icon={Store}>
                            <input name="business_name" value={form.business_name} onChange={handleChange} placeholder="e.g. Kavin Electronics" />
                          </Field>
                        </label>
                        <label>
                          <span className="bv-label-text">WhatsApp Number</span>
                          <Field icon={MessageCircle}>
                            <input name="whatsapp_number" value={form.whatsapp_number} onChange={handleChange} placeholder="9876543210" />
                          </Field>
                        </label>

                        <label>
                          <span className="bv-label-text">Category <span className="req">*</span></span>
                          <Field icon={Tag}>
                            <select name="category_id" value={form.category_id} onChange={handleChange} required>
                              <option value="">Select category</option>
                              {homeServiceCategories.map((c) => (
                                <option key={c.id} value={c.id}>{c.name}</option>
                              ))}
                            </select>
                          </Field>
                        </label>

                        {/* ---- Sub-category: row list with tick ---- */}
                        <label className="bv-span-2">
                          <span className="bv-label-text">Sub-category</span>
                          {!form.category_id && <p className="bv-hint">Select a category first</p>}
                          {selectedCategory?.sub_categories?.length > 0 && (
                            <div className="bv-subcat-rows">
                              {selectedCategory.sub_categories.map((sub) => {
                                const active = form.subcategory_ids.includes(sub.id);
                                return (
                                  <label key={sub.id} className={`bv-subcat-row ${active ? "active" : ""}`}>
                                    <input
                                      type="checkbox"
                                      checked={active}
                                      onChange={() => handleSubcategoryToggle(sub.id)}
                                    />
                                    <span className="bv-subcat-tick">
                                      {active && <Check size={12} />}
                                    </span>
                                    <span className="bv-subcat-row-label">{sub.name}</span>
                                  </label>
                                );
                              })}
                            </div>
                          )}
                        </label>

                        {/* ---- Custom sub-category: multi tag input ---- */}
                        <label className="bv-span-2">
                          <span className="bv-label-text">Sub-category not listed? Type it here</span>
                          <Field icon={Tag}>
                            <input
                              name="subcategory_name"
                              value={form.subcategory_name}
                              onChange={handleChange}
                              onKeyDown={handleCustomSubcategoryKeyDown}
                              placeholder="e.g. Aquarium Cleaning — press Enter to add"
                            />
                            <button
                              type="button"
                              className="bv-tag-add-btn"
                              onClick={handleAddCustomSubcategory}
                            >
                              Add
                            </button>
                          </Field>
                          {form.subcategory_custom_names.length > 0 && (
                            <div className="bv-tag-list">
                              {form.subcategory_custom_names.map((name) => (
                                <span key={name} className="bv-tag">
                                  {name}
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveCustomSubcategory(name)}
                                    aria-label={`Remove ${name}`}
                                  >
                                    <X size={12} />
                                  </button>
                                </span>
                              ))}
                            </div>
                          )}
                        </label>

                        <label>
                          <span className="bv-label-text">Experience</span>
                          <Field icon={Briefcase}>
                            <input name="experience" value={form.experience} onChange={handleChange} placeholder="e.g. 5 Years" />
                          </Field>
                        </label>
                        <label>
                          <span className="bv-label-text">Price (starting from) <span className="req">*</span></span>
                          <Field icon={IndianRupee}>
                            <input type="number" min="0" step="1" name="price" value={form.price} onChange={handleChange} required placeholder="e.g. 499" />
                          </Field>
                        </label>
                        <label>
                          <span className="bv-label-text">Availability</span>
                          <Field icon={CalendarDays}>
                            <select name="availability_type" value={form.availability_type} onChange={handleChange}>
                              <option value="all_days">All Days</option>
                              <option value="weekdays">Weekdays Only</option>
                              <option value="weekends">Weekends Only</option>
                            </select>
                          </Field>
                        </label>

                        <label>
                          <span className="bv-label-text">Working From</span>
                          <Field icon={Clock}>
                            <input type="time" name="working_from" value={form.working_from} onChange={handleChange} />
                          </Field>
                        </label>
                        <label>
                          <span className="bv-label-text">Working To</span>
                          <Field icon={Clock}>
                            <input type="time" name="working_to" value={form.working_to} onChange={handleChange} />
                          </Field>
                        </label>

                        <label className="bv-span-2 bv-file">
                          <span className="bv-label-text"><ImagePlus size={14} /> Profile Photo (optional)</span>
                          <input type="file" name="profile_photo" accept="image/jpeg,image/png,image/jpg" onChange={handleFileChange} />
                        </label>
                      </>
                    )}

                    {/* ---------------- ACTIVITY ---------------- */}
                    {form.type === "activity" && (
                      <>
                        <label>
                          <span className="bv-label-text">Full Name <span className="req">*</span></span>
                          <Field icon={User}>
                            <input name="full_name" value={form.full_name} onChange={handleChange} required placeholder="e.g. Kavin" />
                          </Field>
                        </label>
                        <label>
                          <span className="bv-label-text">Phone Number <span className="req">*</span></span>
                          <Field icon={Phone}>
                            <input name="phone_number" value={form.phone_number} onChange={handleChange} required placeholder="9876543210" />
                          </Field>
                        </label>
                        <label>
                          <span className="bv-label-text">Shop / Center Name</span>
                          <Field icon={Store}>
                            <input name="shop_center_name" value={form.shop_center_name} onChange={handleChange} placeholder="e.g. Sunrise Play Zone" />
                          </Field>
                        </label>
                        <label>
                          <span className="bv-label-text">WhatsApp Number</span>
                          <Field icon={MessageCircle}>
                            <input name="whatsapp_number" value={form.whatsapp_number} onChange={handleChange} placeholder="9876543210" />
                          </Field>
                        </label>

                        <label>
                          <span className="bv-label-text">Activity Type <span className="req">*</span></span>
                          <Field icon={Sparkles}>
                            <select name="activity_type" value={form.activity_type} onChange={handleActivityTypeChange} required>
                              <option value="">Select activity type</option>
                              {ACTIVITY_TYPES.map((t) => (
                                <option key={t} value={t}>{t}</option>
                              ))}
                            </select>
                          </Field>
                        </label>
                        <label>
                          <span className="bv-label-text">Activity <span className="req">*</span></span>
                          <Field icon={ListChecks}>
                            <select
                              name="activity_category_id"
                              value={form.activity_category_id}
                              onChange={handleActivityCategoryChange}
                              required
                              disabled={!form.activity_type || activityCategoriesLoading}
                            >
                              <option value="">
                                {!form.activity_type
                                  ? "Select activity type first"
                                  : activityCategoriesLoading
                                    ? "Loading..."
                                    : "Select activity"}
                              </option>
                              {activityCategories.map((c) => (
                                <option key={c.id} value={c.id}>{c.name}</option>
                              ))}
                            </select>
                          </Field>
                        </label>

                        <label>
                          <span className="bv-label-text">Experience</span>
                          <Field icon={Briefcase}>
                            <input name="experience" value={form.experience} onChange={handleChange} placeholder="e.g. 3 Years" />
                          </Field>
                        </label>
                        <label>
                          <span className="bv-label-text">Price (starting from) <span className="req">*</span></span>
                          <Field icon={IndianRupee}>
                            <input type="number" min="0" step="1" name="price" value={form.price} onChange={handleChange} required placeholder="e.g. 299" />
                          </Field>
                        </label>
                        <label>
                          <span className="bv-label-text">Availability</span>
                          <Field icon={CalendarDays}>
                            <select name="availability_type" value={form.availability_type} onChange={handleChange}>
                              <option value="all_days">All Days</option>
                              <option value="weekdays">Weekdays Only</option>
                              <option value="weekends">Weekends Only</option>
                            </select>
                          </Field>
                        </label>

                        <label>
                          <span className="bv-label-text">Working From</span>
                          <Field icon={Clock}>
                            <input type="time" name="working_from" value={form.working_from} onChange={handleChange} />
                          </Field>
                        </label>
                        <label>
                          <span className="bv-label-text">Working To</span>
                          <Field icon={Clock}>
                            <input type="time" name="working_to" value={form.working_to} onChange={handleChange} />
                          </Field>
                        </label>

                        <label className="bv-span-2 bv-file">
                          <span className="bv-label-text"><ImagePlus size={14} /> Profile Photo (optional)</span>
                          <input type="file" name="profile_photo" accept="image/jpeg,image/png,image/jpg" onChange={handleFileChange} />
                        </label>
                      </>
                    )}

                    {/* ---------------- STALL ---------------- */}
                    {form.type === "stall" && (
                      <>
                        <label>
                          <span className="bv-label-text">Shop Name <span className="req">*</span></span>
                          <Field icon={Store}>
                            <input name="shop_name" value={form.shop_name} onChange={handleChange} required placeholder="e.g. Amma's Snacks Corner" />
                          </Field>
                        </label>
                        <label>
                          <span className="bv-label-text">Phone Number <span className="req">*</span></span>
                          <Field icon={Phone}>
                            <input name="phone_number" value={form.phone_number} onChange={handleChange} required placeholder="9876543210" />
                          </Field>
                        </label>
                        <label>
                          <span className="bv-label-text">WhatsApp Number</span>
                          <Field icon={MessageCircle}>
                            <input name="whatsapp_number" value={form.whatsapp_number} onChange={handleChange} placeholder="9876543210" />
                          </Field>
                        </label>
                        <label>
                          <span className="bv-label-text">Badge</span>
                          <Field icon={Award}>
                            <select name="badge" value={form.badge} onChange={handleChange}>
                              <option value="Verified">Verified</option>
                              <option value="Popular">Popular</option>
                              <option value="New">New</option>
                            </select>
                          </Field>
                        </label>

                        <label>
                          <span className="bv-label-text">Price (starting from) <span className="req">*</span></span>
                          <Field icon={IndianRupee}>
                            <input type="number" min="0" step="1" name="price" value={form.price} onChange={handleChange} required placeholder="e.g. 49" />
                          </Field>
                        </label>
                        <label>
                          <span className="bv-label-text">Working From</span>
                          <Field icon={Clock}>
                            <input type="time" name="working_from" value={form.working_from} onChange={handleChange} />
                          </Field>
                        </label>
                        <label className="bv-span-2">
                          <span className="bv-label-text">Working To</span>
                          <Field icon={Clock}>
                            <input type="time" name="working_to" value={form.working_to} onChange={handleChange} />
                          </Field>
                        </label>

                        <label className="bv-file">
                          <span className="bv-label-text"><ImagePlus size={14} /> Shop Photo (required)</span>
                          <input type="file" name="shop_photo" accept="image/jpeg,image/png,image/jpg" onChange={handleFileChange} required />
                        </label>
                        <label className="bv-file">
                          <span className="bv-label-text"><ImagePlus size={14} /> Shop Photo 2 (optional)</span>
                          <input type="file" name="shop_photo2" accept="image/jpeg,image/png,image/jpg" onChange={handleFileChange} />
                        </label>
                        <label className="bv-file bv-span-2">
                          <span className="bv-label-text"><ImagePlus size={14} /> Shop Photo 3 (optional)</span>
                          <input type="file" name="shop_photo3" accept="image/jpeg,image/png,image/jpg" onChange={handleFileChange} />
                        </label>
                      </>
                    )}


                    {/* ---------------- FREELANCER WORK ---------------- */}
                    {form.type === "freelancer" && (
                      <>
                        <label className="bv-span-2">
                          <span className="bv-label-text">Work Title <span className="req">*</span></span>
                          <Field icon={Briefcase}>
                            <input name="work_title" value={form.work_title} onChange={handleChange} required maxLength={255} placeholder="e.g. Diwali Poster Design" />
                          </Field>
                        </label>

                        <label>
                          <span className="bv-label-text">Category <span className="req">*</span></span>
                          <Field icon={Tag}>
                            <select name="work_category_id" value={form.work_category_id} onChange={handleChange} required disabled={workCatLoading}>
                              <option value="">{workCatLoading ? "Loading categories…" : "Select a category"}</option>
                              {workCategories.map((c) => (
                                <option key={c.id} value={c.id}>{c.name}</option>
                              ))}
                            </select>
                          </Field>
                          {workCatError && <small className="req" role="alert">{workCatError}</small>}
                        </label>

                        <label>
                          <span className="bv-label-text">Company Name</span>
                          <Field icon={Building2}>
                            <input name="company_name" value={form.company_name} onChange={handleChange} maxLength={255} placeholder="e.g. ABC Jewellery Shop" />
                          </Field>
                        </label>

                        <label className="bv-span-2">
                          <span className="bv-label-text">Description <span className="req">*</span></span>
                          <textarea className="bv-textarea" name="work_description" value={form.work_description} onChange={handleChange} required rows={4} placeholder="Tell the freelancer exactly what you need: size, language, style, files you will share…" />
                        </label>

                        <label>
                          <span className="bv-label-text">Amount (₹) <span className="req">*</span></span>
                          <Field icon={IndianRupee}>
                            <input type="number" min="1" step="1" name="amount" value={form.amount} onChange={handleChange} required placeholder="e.g. 1000" />
                          </Field>
                        </label>

                        <label>
                          <span className="bv-label-text">Deadline <span className="req">*</span></span>
                          <Field icon={CalendarDays}>
                            <input type="date" name="deadline" min={todayISO()} value={form.deadline} onChange={handleChange} required />
                          </Field>
                        </label>

                        <label className="bv-span-2">
                          <span className="bv-label-text">WhatsApp Number <span className="req">*</span></span>
                          <Field icon={MessageCircle}>
                            <input name="whatsapp_number" value={form.whatsapp_number} onChange={handleChange} required maxLength={20} inputMode="tel" placeholder="e.g. 9876543210" />
                          </Field>
                        </label>

                        <label className="bv-span-2">
                          <span className="bv-label-text">Company Logo / Image</span>
                          <Field icon={ImagePlus}>
                            <input type="file" name="work_image" accept="image/jpeg,image/png,image/jpg,image/webp" onChange={handleFileChange} />
                          </Field>
                        </label>
                      </>
                    )}

                    {form.type !== "job" && form.type !== "freelancer" && (
                      <>
                        <label className="bv-span-2">
                          <span className="bv-label-text">Address Line<span className="req">*</span></span>
                          <Field icon={MapPin}>
                            <input name="address_line1" value={form.address_line1} onChange={handleChange} required placeholder="Address" />
                          </Field>
                        </label>

                        <label>
                          <span className="bv-label-text">City <span className="req">*</span></span>
                          <Field icon={Building2}>
                            <select name="city_id" value={form.city_id} onChange={handleChange} required>
                              <option value="">Select city</option>
                              {cities.map((c) => (
                                <option key={c.id} value={c.id}>{c.name}</option>
                              ))}
                            </select>
                          </Field>
                        </label>

                        <label>
                          <span className="bv-label-text">Pincode <span className="req">*</span></span>
                          <Field icon={Hash}>
                            <input name="pincode" value={form.pincode} onChange={handleChange} required placeholder="637102" />
                          </Field>
                        </label>

                        <label className="bv-span-2">
                          <span className="bv-label-text">Google Map Link</span>
                          <Field icon={Link2}>
                            <input name="google_map_link" value={form.google_map_link} onChange={handleChange} placeholder="https://maps.google.com/..." />
                          </Field>
                        </label>
                      </>
                    )}


                    {/* ---------------- JOB ---------------- */}
                    {form.type === "job" && (
                      <>
                        <label>
                          <span className="bv-label-text">Company Name <span className="req">*</span></span>
                          <Field icon={Building2}>
                            <input name="company_name" value={form.company_name} onChange={handleChange} required placeholder="e.g. Kavin Electronics" />
                          </Field>
                        </label>

                        <label>
                          <span className="bv-label-text">Job Title <span className="req">*</span></span>
                          <Field icon={Briefcase}>
                            <input name="job_title" value={form.job_title} onChange={handleChange} required placeholder="e.g. Sales Executive" />
                          </Field>
                        </label>

                        <label>
                          <span className="bv-label-text">Email</span>
                          <Field icon={Phone}>
                            <input type="email" name="job_email" value={form.job_email} onChange={handleChange} placeholder="e.g. hr@company.com" />
                          </Field>
                        </label>
                        <label>
                          <span className="bv-label-text">Mobile Number</span>
                          <Field icon={Phone}>
                            <input name="job_mobile" value={form.job_mobile} onChange={handleChange} placeholder="9876543210" />
                          </Field>
                        </label>
                        <label className="bv-file">
                          <span className="bv-label-text"><ImagePlus size={14} /> Company Logo (optional)</span>
                          <input type="file" name="job_logo" accept="image/jpeg,image/png,image/jpg,image/webp" onChange={handleFileChange} />
                        </label>

                        <label className="bv-span-2">
                          <span className="bv-label-text">Job Description <span className="req">*</span></span>
                          <textarea
                            className="bv-textarea"
                            name="job_description"
                            value={form.job_description}
                            onChange={handleChange}
                            required
                            rows={4}
                            placeholder="Describe the role, day-to-day tasks, etc."
                          />
                        </label>

                        <label>
                          <span className="bv-label-text">Job Type <span className="req">*</span></span>
                          <Field icon={Tag}>
                            <select name="job_type" value={form.job_type} onChange={handleChange} required>
                              <option value="">Select job type</option>
                              <option value="Full-time">Full-time</option>
                              <option value="Part-time">Part-time</option>
                              <option value="Internship">Internship</option>
                              <option value="Contract">Contract</option>
                              <option value="Freelance">Freelance</option>
                            </select>
                          </Field>
                        </label>
                        <label>
                          <span className="bv-label-text">Work Mode</span>
                          <Field icon={MapPin}>
                            <select name="work_mode" value={form.work_mode} onChange={handleChange}>
                              <option value="">Select work mode</option>
                              <option value="On-site">On-site</option>
                              <option value="Remote">Remote</option>
                              <option value="Hybrid">Hybrid</option>
                            </select>
                          </Field>
                        </label>

                        <label>
                          <span className="bv-label-text">Experience Min (years)</span>
                          <Field icon={Briefcase}>
                            <input
                              type="number"
                              min="0"
                              step="1"
                              name="experience_min"
                              value={form.experience_min}
                              onChange={handleChange}
                              placeholder="e.g. 1"
                            />
                          </Field>
                        </label>
                        <label>
                          <span className="bv-label-text">Experience Max (years)</span>
                          <Field icon={Briefcase}>
                            <input
                              type="number"
                              min="0"
                              step="1"
                              name="experience_max"
                              value={form.experience_max}
                              onChange={handleChange}
                              placeholder="e.g. 5"
                            />
                          </Field>
                        </label>
                        {fieldErrors.experience && (
                          <p className="bv-field-error bv-span-2">{fieldErrors.experience}</p>
                        )}

                        <label>
                          <span className="bv-label-text">Salary Min</span>
                          <Field icon={IndianRupee}>
                            <input
                              type="number"
                              min="0"
                              step="1"
                              name="salary_min"
                              value={form.salary_min}
                              onChange={handleChange}
                              placeholder="e.g. 15000"
                            />
                          </Field>
                        </label>
                        <label>
                          <span className="bv-label-text">Salary Max</span>
                          <Field icon={IndianRupee}>
                            <input
                              type="number"
                              min="0"
                              step="1"
                              name="salary_max"
                              value={form.salary_max}
                              onChange={handleChange}
                              placeholder="e.g. 25000"
                            />
                          </Field>
                        </label>
                        {fieldErrors.salary && (
                          <p className="bv-field-error bv-span-2">{fieldErrors.salary}</p>
                        )}

                        <label>
                          <span className="bv-label-text">Salary Type</span>
                          <Field icon={IndianRupee}>
                            <select name="salary_type" value={form.salary_type} onChange={handleChange}>
                              <option value="">Select salary type</option>
                              <option value="Monthly">Monthly</option>
                              <option value="Yearly">Yearly</option>
                              <option value="Hourly">Hourly</option>
                              <option value="Negotiable">Negotiable</option>
                            </select>
                          </Field>
                        </label>
                        <label>
                          <span className="bv-label-text">Qualification</span>
                          <Field icon={GraduationCap}>
                            <input name="qualification" value={form.qualification} onChange={handleChange} placeholder="e.g. Any Degree" />
                          </Field>
                        </label>

                        <label>
                          <span className="bv-label-text">Skills</span>
                          <Field icon={Tag}>
                            <input name="skills" value={form.skills} onChange={handleChange} placeholder="e.g. Communication, MS Excel" />
                          </Field>
                        </label>
                        <label>
                          <span className="bv-label-text">Vacancies</span>
                          <Field icon={Users}>
                            <input type="number" min="1" step="1" name="vacancies" value={form.vacancies} onChange={handleChange} placeholder="e.g. 2" />
                          </Field>
                        </label>

                        <label>
                          <span className="bv-label-text">Application Deadline</span>
                          <Field icon={CalendarDays}>
                            <input type="date" name="application_deadline" value={form.application_deadline} onChange={handleChange} />
                          </Field>
                        </label>
                        <label>
                          <span className="bv-label-text">Gender Preference</span>
                          <Field icon={User}>
                            <select name="gender" value={form.gender} onChange={handleChange}>
                              <option value="">Any</option>
                              <option value="Male">Male</option>
                              <option value="Female">Female</option>
                            </select>
                          </Field>
                        </label>

                        <label>
                          <span className="bv-label-text">Shift</span>
                          <Field icon={Clock}>
                            <select name="shift" value={form.shift} onChange={handleChange}>
                              <option value="">Select shift</option>
                              <option value="Day">Day</option>
                              <option value="Night">Night</option>
                              <option value="Rotational">Rotational</option>
                            </select>
                          </Field>
                        </label>
                        <div />{/* spacer to keep the grid even */}

                        <label className="bv-span-2">
                          <span className="bv-label-text">Benefits</span>
                          <textarea className="bv-textarea" name="benefits" value={form.benefits} onChange={handleChange} rows={3} placeholder="e.g. PF, Health Insurance, Incentives" />
                        </label>
                        <label className="bv-span-2">
                          <span className="bv-label-text">Responsibilities</span>
                          <textarea className="bv-textarea" name="responsibilities" value={form.responsibilities} onChange={handleChange} rows={3} placeholder="Key responsibilities for this role" />
                        </label>
                        <label className="bv-span-2">
                          <span className="bv-label-text">Requirements</span>
                          <textarea className="bv-textarea" name="requirements" value={form.requirements} onChange={handleChange} rows={3} placeholder="Must-have requirements for applicants" />
                        </label>

                        <label className="bv-span-2">
                          <span className="bv-label-text">Location <span className="req">*</span></span>
                          <Field icon={MapPin}>
                            <input name="location" value={form.location} onChange={handleChange} required placeholder="e.g. Anna Nagar, Chennai" />
                          </Field>
                        </label>

                        <label>
                          <span className="bv-label-text">City <span className="req">*</span></span>
                          <Field icon={Building2}>
                            <select name="city_id" value={form.city_id} onChange={handleChange} required>
                              <option value="">Select city</option>
                              {cities.map((c) => (
                                <option key={c.id} value={c.id}>{c.name}</option>
                              ))}
                            </select>
                          </Field>
                        </label>
                        <div />

                        <label className="bv-span-2">
                          <span className="bv-label-text">Google Map Link</span>
                          <Field icon={Link2}>
                            <input name="google_map_link" value={form.google_map_link} onChange={handleChange} placeholder="https://maps.google.com/..." />
                          </Field>
                        </label>
                      </>
                    )}

                  </div>

                  {error && <p className="bv-error">{error}</p>}

                  <button type="submit" className="btn btn-primary btn-block bv-submit" disabled={loading}>
                    {loading ? (form.type === "freelancer" ? "Posting..." : "Submitting...") : form.type === "freelancer" ? "Post Work" : "Submit Application"}
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* ---------------- PROMO CARD ---------------- */}
          <aside className="bv-promo">
            <div className="bv-promo-badge">100% Free</div>
            <h3 className="bv-promo-title">List your service here</h3>
            <p className="bv-promo-sub">
              Get in front of customers who are already looking nearby.
            </p>

            <div className="bv-promo-image">
              <img
                src={customerpic}
                alt="Happy customer discovering local businesses on Thozhaa"
              />
            </div>

            <ul className="bv-promo-points">
              {PROMO_POINTS.map(({ icon: Icon, text }, i) => (
                <li key={i}>
                  <span className="bv-promo-point-icon">
                    <Icon size={15} />
                  </span>
                  {text}
                </li>
              ))}
            </ul>

            <div className="bv-promo-footer">
              <span className="bv-promo-footer-label">Get customers here</span>
              <span className="bv-promo-footer-sub">Your listing goes live after a quick review</span>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};

export default BecomeVendor;