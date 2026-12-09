import { Navigate, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import { hasFreelancerType } from "../utils/role";

/**
 * Student Entrepreneur pages are only for accounts whose `type` array
 * contains "Freelancer". Guests go to /login, everyone else goes home.
 */
const RequireFreelancer = ({ children }) => {
  const user = useSelector((s) => s.auth.user);
  const location = useLocation();

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ redirectTo: location.pathname + location.search }}
      />
    );
  }
  if (!hasFreelancerType(user)) return <Navigate to="/" replace />;
  return children;
};

export default RequireFreelancer;
