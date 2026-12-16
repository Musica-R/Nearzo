import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { registerUser, loginUser, verifyOtpUser, resendOtpUser } from "../../api/authApi";
import { clearRoleChoice } from "../../utils/role";
import { writeLocation } from "../../utils/location";

const storedUser = localStorage.getItem("lokal_user");
const storedToken = localStorage.getItem("lokal_token");

// Normalizes Laravel-style validation error responses:
// { success:false, message:"Validation Error.", errors:{ field:["msg"] } }
// Also returns the HTTP status so callers can react to e.g. 403.
const parseError = (err, fallback) => {
  const data = err.response?.data;
  const status = err.response?.status || null;
  if (!data) return { message: fallback, errors: {}, status };
  return {
    message: data.message || fallback,
    errors: data.errors || {},
    status,
  };
};

/**
 * formData must be a FormData (or object) containing:
 *   role: "user" | "vendor"
 *   type: "user" for customers, the selected vendor type (e.g. "Home Services") for vendors
 *   name, email, mobile_number, password, password_confirmation, [profile_image, location, latitude, longitude]
 */
export const register = createAsyncThunk(
  "auth/register",
  async (formData, { rejectWithValue }) => {
    try {
      const res = await registerUser(formData);
      return res.data;
    } catch (err) {
      return rejectWithValue(parseError(err, "Registration failed"));
    }
  }
);

export const login = createAsyncThunk(
  "auth/login",
  async (payload, { rejectWithValue }) => {
    try {
      const res = await loginUser(payload);
      if (res.data?.token) {
        // The whole login response user (incl. role / type) is what drives
        // the navbar and the profile page, so persist it as-is.
        localStorage.setItem("lokal_token", res.data.token);
        localStorage.setItem("lokal_user", JSON.stringify(res.data.user));
      }
      return res.data;
    } catch (err) {
      return rejectWithValue(parseError(err, "Login failed"));
    }
  }
);

export const verifyOtp = createAsyncThunk(
  "auth/verifyOtp",
  async ({ email, otp }, { rejectWithValue }) => {
    try {
      const res = await verifyOtpUser({ email, otp });
      return res.data;
    } catch (err) {
      return rejectWithValue(parseError(err, "OTP verification failed"));
    }
  }
);

export const resendOtp = createAsyncThunk(
  "auth/resendOtp",
  async ({ email }, { rejectWithValue }) => {
    try {
      const res = await resendOtpUser({ email });
      return res.data;
    } catch (err) {
      return rejectWithValue(parseError(err, "Could not resend OTP"));
    }
  }
);

const authSlice = createSlice({
  name: "auth",
  initialState: {
    user: storedUser ? JSON.parse(storedUser) : null,
    token: storedToken || null,
    loading: false,
    error: null,
    fieldErrors: {},
    otpVerified: false,
  },
  reducers: {
    updateUser: (state, action) => {
      state.user = { ...state.user, ...action.payload };
      localStorage.setItem("lokal_user", JSON.stringify(state.user));
    },
    logout: (state) => {
      // Logout wipes the saved location (this user's AND the guest one)
      // so the location popup asks again on the next login.
      writeLocation(state.user?.id ?? null, null);
      writeLocation(null, null);

      state.user = null;
      state.token = null;
      localStorage.removeItem("lokal_token");
      localStorage.removeItem("lokal_user");
      clearRoleChoice();
    },
    // Replace / merge fields of the logged-in user (e.g. after "become a freelancer")
    // and keep localStorage in step so a refresh keeps the new type.
    updateUser: (state, action) => {
      if (!state.user) return;
      state.user = { ...state.user, ...action.payload };
      localStorage.setItem("lokal_user", JSON.stringify(state.user));
    },
    clearAuthError: (state) => {
      state.error = null;
      state.fieldErrors = {};
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(register.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.fieldErrors = {};
      })
      .addCase(register.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(register.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message;
        state.fieldErrors = action.payload?.errors || {};
      })
      .addCase(login.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.fieldErrors = {};
      })
      .addCase(login.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
      })
      .addCase(login.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message;
        state.fieldErrors = action.payload?.errors || {};
      })
      .addCase(verifyOtp.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.fieldErrors = {};
        state.otpVerified = false;
      })
      .addCase(verifyOtp.fulfilled, (state) => {
        state.loading = false;
        state.otpVerified = true;
      })
      .addCase(verifyOtp.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message;
        state.fieldErrors = action.payload?.errors || {};
        state.otpVerified = false;
      })
      .addCase(resendOtp.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.fieldErrors = {};
      })
      .addCase(resendOtp.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(resendOtp.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message;
        state.fieldErrors = action.payload?.errors || {};
      });
  },
});

export const { logout, clearAuthError, updateUser } = authSlice.actions;
export default authSlice.reducer;