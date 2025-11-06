import React, { useEffect, useState } from "react";
import {
  useAuthActions,
  useSentOtpSuccess,
  useUserInfo,
  useAuthStore,
} from "../store/auth.store";
import { useNavigate, useLocation } from "react-router-dom";
import OtpInput from "../components/common/OtpInput/OtpInput";
import Logo from "../components/common/Logo/logo";
import SalesLogo from "../assets/WelcomeLogo.png";
import Welcome from "../assets/WelcomeLogo.png";
import BackGround from "@assets/Rectangle 10865.png";
import MicrosoftLogo from "../assets/microsoft.png";
import { loginWithSSO } from "../Service/sso.service";

const Login = () => {
  const [email, setEmail] = useState<string>("");
  const [otp, setOtp] = useState<string[]>(Array(5).fill(""));
  const [error, setError] = useState<string | null>(null);
  const { sentOtp, verifyOtp, setTokens } = useAuthActions();
  const sentOtpSuccess = useSentOtpSuccess();
  const navigate = useNavigate();
  const location = useLocation();
  const userInfo = useUserInfo();
  const [resendCooldown, setResendCooldown] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const verifyOtpSuccess = useAuthStore((state) => state.verifyOtpSuccess);

 useEffect(() => {
  if (verifyOtpSuccess) {
    const user = useAuthStore.getState().user;
    if (user.role === "Approver") {
      navigate("/Approvals");
    } else {
      navigate("/");
    }
  }
}, [verifyOtpSuccess]);


  useEffect(() => {
    const queryParams = new URLSearchParams(location.search);
    const accessToken = queryParams.get("access_token");
    const refreshToken = queryParams.get("refresh_token");
    const user = queryParams.get("user");

    if (accessToken && refreshToken && user) {
      try {
        const userData = JSON.parse(decodeURIComponent(user));
        setTokens(accessToken, refreshToken, userData);
        setError(null);
        if (userData.role === "Approver") {
      navigate("/Approvals");
    } else {
      navigate("/");
    }
      } catch (err) {
        setError("SSO login failed: Please Enter a Email and Get Otp to move  forward");
        navigate("/login");
        console.error("SSO login error:", err);
      }
    } else if (location.search) {
      setError("SSO login failed: Please Enter a Email and Get Otp to move  forward");
      navigate("/login");
    }
  }, [location, navigate, setTokens]);

  useEffect(() => {
    if (sentOtpSuccess) {
      setCanResend(false);
      setResendCooldown(60);
      const timer = setInterval(() => {
        setResendCooldown((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            setCanResend(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => clearInterval(timer);
    }
  }, [sentOtpSuccess]);

  const handleSubmit = async () => {
    if (!sentOtpSuccess) {
      await sentOtp(email);
    } else {
      const otpString = otp.join("");
      const otpNumber = Number(otpString);
      await verifyOtp(email, otpNumber);
    }
  };

  const handleResend = async () => {
    if (!canResend || !email) return;
    await sentOtp(email);
  };

  const handleMicrosoftLogin = () => {
    setError(null);
    loginWithSSO();
  };

  return (
    <div className="flex h-screen overflow-y-auto overflow-x-hidden flex-col md:flex-row bg-[#FFFFFF]">
      <div
        className="w-full md:w-3/5 h-full bg-cover bg-center flex justify-center items-center"
        style={{ backgroundImage: `url(${BackGround})` }}
      >
        <div className="relative">
          <img src={Welcome} alt="Login Visual" className="h-[50vh]" />
        </div>
      </div>

      <div className="w-full md:w-3/5 h-full flex justify-center items-center px-4 py-12">
        <div className="max-w-md w-full">
          <div className="flex flex-col">
            <h2 className="text-3xl font-semibold mb-6 font-sans">
              <Logo size={120} imageSrc="/src/assets/SalesPortalLogo.png" />
              <br />
              Welcome
            </h2>
            <h3 className="mb-4 text-lg">Welcome to Sales Portal</h3>

            {error && (
              <div className="mb-4 text-red-500 text-sm text-center">
                {error}
              </div>
            )}

            <button
              type="button"
              onClick={handleMicrosoftLogin}
              className="flex items-center justify-center gap-3 w-full py-3 border rounded bg-white shadow hover:bg-gray-100 transition"
            >
              <img src={MicrosoftLogo} alt="Microsoft" className="h-5" />
              <span className="text-gray-700 font-medium">
                Sign in with Microsoft
              </span>
            </button>

            <div className="flex items-center my-6">
              <hr className="flex-grow border-gray-300" />
              <span className="mx-2 text-gray-400">or</span>
              <hr className="flex-grow border-gray-300" />
            </div>
            <div className="flex flex-col mb-4">
              <label className="mb-2 text-sm font-medium">Email ID</label>
              <input
                type="email"
                required
                disabled={sentOtpSuccess}
                onChange={(e) => setEmail(e.target.value)}
                value={email}
                placeholder="Enter your email ID"
                className="px-3 py-2 border-2 border-[#09797A] rounded"
              />
            </div>

            {sentOtpSuccess && (
              <>
                <OtpInput otp={otp} setOtp={setOtp} />
                <div className="mt-4 text-sm text-center text-gray-600">
                  {canResend ? (
                    <button
                      type="button"
                      className="text-coreColorOne font-medium hover:underline"
                      onClick={handleResend}
                    >
                      Resend OTP
                    </button>
                  ) : (
                    <span className="text-gray-400">
                      Resend in {resendCooldown}s
                    </span>
                  )}
                </div>
              </>
            )}

            <button
              onClick={handleSubmit} // ✅ Use onClick instead of type="submit"
              className="mt-6 w-full bg-[#1B91FF] text-white font-bold text-lg py-3 border-2 rounded 
                transition-transform active:scale-95 active:bg-[#1B91FF] duration-150"
            >
              {sentOtpSuccess ? "Sign in" : "Get OTP"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;