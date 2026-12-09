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

// Owner picks a freelancer for a work.
// POST /freelancer-assign-work  { freelancer_work_id, user_id }
export const assignFreelancerToWork = ({ freelancer_work_id, user_id }) =>
  api.post("/freelancer-assign-work", { freelancer_work_id, user_id });

// POST /freelancer-update-assignment-status  { assignment_id, field, value }
//   field: taken | paid | delivered | finished     value: 0 | 1
//   taken + delivered -> set by the freelancer,  paid + finished -> set by the owner
export const updateAssignmentStatus = ({ assignment_id, field, value }) =>
  api.post("/freelancer-update-assignment-status", { assignment_id, field, value });

// !!! CONFIRM THIS ENDPOINT !!!
// The list of users who registered as "Freelancer" (shown on the right side of the
// work page so the owner can assign one). Replace the path with your real endpoint.
export const fetchFreelancers = () => api.get("/freelancer");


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