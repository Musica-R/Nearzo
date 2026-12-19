import api from "./axios";

/**
 * Student Entrepreneur (freelancer) API.
 * Every call goes through the shared axios instance, so the Bearer token
 * from localStorage ("lokal_token") is attached automatically.
 *
 * NOTE: creating a work (POST /freelancer-works) is done from the
 * Become Vendor page, through api/vendorApi.js (type "freelancer").
 */

// GET  /freelancer-works  -> { status: true, data: [ ...works ] }
export const fetchFreelancerWorks = () => api.get("/freelancer-works");

// GET /freelancer-categories -> { message, data: [ { id, name, image, status, ... } ] }
// The work categories (Design & Posters, Website & App, ...) come from here, not from a fixed list.
export const fetchFreelancerCategories = () => api.get("/freelancer-categories");

// Owner picks a freelancer for a work.
// POST /freelancer-assign-work  { freelancer_work_id, user_id }
export const assignFreelancerToWork = ({ freelancer_work_id, user_id }) =>
  api.post("/freelancer-assign-work", { freelancer_work_id, user_id });

// After an assign succeeds, read the saved assignment back so the screen shows
// the real, updated record (id + taken / paid / delivered / finished flags).
// GET /freelancer-assignments?freelancer_work_id=3  -> { status, message, data: [ ...assignments ] }
export const fetchAssignmentsForWork = (freelancer_work_id) =>
  api.get("/freelancer-assignments", { params: { freelancer_work_id } });

// POST /freelancer-update-assignment-status  { assignment_id, field, value }
//   field: taken | paid | delivered | finished     value: 0 | 1
//   taken + delivered -> set by the freelancer,  paid + finished -> set by the owner
export const updateAssignmentStatus = ({ assignment_id, field, value }) =>
  api.post("/freelancer-update-assignment-status", { assignment_id, field, value });

// !!! CONFIRM THIS ENDPOINT !!!
// The list of users who registered as "Freelancer" (shown on the right side of the
// work page so the owner can assign one). Replace the path with your real endpoint.
// Paginated: { total, current_page, per_page, last_page, data: [...] }  (?page=2 for the next page)
export const fetchFreelancers = (params = {}) => api.get("/freelancer", { params });


// !!! CONFIRM THIS ENDPOINT !!!
// A logged-in customer upgrades their own account to a Freelancer (Student Entrepreneur).
// Sends the profile fields + type[] = user, Freelancer. Replace the path / fields with
// your real "update profile" endpoint. The response should return the updated user
// ({ user: {...} } or { data: {...} }); if it does not, the screen adds "Freelancer"
// to the saved user itself.
export const becomeFreelancer = (formData) =>
  api.post("/update-profile", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });


// ---------------------------------------------------------------------------
// Proposals ("Apply for this work")
// ---------------------------------------------------------------------------

// A freelancer sends a proposal for a work.
// POST /freelancer-profile
//   { user_id, name, description, role, language, hourly_rate, linkedin_link, portfolio_link, github_link }
export const submitFreelancerProfile = (payload) => api.post("/freelancer-profile", payload);

// Proposals list.
// GET /freelancer-profiles?user_id=15  -> the proposals of ONE freelancer
// GET /freelancer-profiles             -> every proposal (the vendor's profile filters them to its own works)
export const fetchFreelancerProfiles = (params = {}) => api.get("/freelancer-profiles", { params });
export const rateWork = (payload) => api.post("/rate-work", payload);
export const storeTicket = (payload) => api.post("/ticket-store", payload);

// Vendor (work owner) changes the status of a ticket.
// POST /ticket/update-status  { ticket_id, status }   status: approved | rejected | pending
export const updateTicketStatus = ({ ticket_id, status }) =>
  api.post("/ticket/update-status", { ticket_id, status });

export const updateProfile = (payload) => api.post("/update-profile", payload);
export const reassignWork = (payload) => api.post("/reassign-work", payload);

// GET /user-profile-list?user_id=3 -> { success, message, data: { id, name, email, mobile_number,
//   position, location, linkedin_link, portfolio_link, github_link, profile_image, type[], ... } }
// Used to pre-fill the profile page and the "Apply for this work" form.
export const fetchUserProfile = (user_id) => api.get("/user-profile-list", { params: { user_id } });