import { useEffect } from "react";
import { useAuthStore } from "../../store/auth.store";
import { useNavigate } from "react-router-dom";
import { Spin } from "antd";

const AuthCallback = () => {
  const { actions } = useAuthStore();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchUser = async () => {
      try {
        // Call backend callback endpoint
        const res = await fetch(
          `${import.meta.env.VITE_API_BASE_URL}/auth/azure/callback`,
          { credentials: "include" } // keep session cookies if backend uses them
        );

        const data = await res.json();

        if (data.success) {
          actions.setUserFromAzure(data);

          // 🔑 Redirect after login
          navigate("/", { replace: true });
        } else {
          navigate("/Login");
        }
      } catch (err) {
        console.error("Callback error", err);
        navigate("/Login");
      }
    };

    fetchUser();
  }, [actions, navigate]);

  return (
    <div className="flex justify-center items-center h-screen">
      <Spin size="large" />
    </div>
  );
};

export default AuthCallback;
