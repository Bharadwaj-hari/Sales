import React, { useEffect, useState } from "react";
import {
  useAuthActions,
  useSentOtpSuccess,
  useUserInfo,
  useVerifyOtpSuccess,
   useAuthStore
} from "../store/auth.store";
import { useNavigate } from "react-router-dom";
import OtpInput from "../components/common/OtpInput/OtpInput";
import Logo from "../components/common/Logo/logo";
import Image from "@assets/login-standing.png";
import BackGround from "@assets/Rectangle 10865.png";

const Login = () => {
  const [email, setEmail] = useState<string>("");
  const [otp, setOtp] = useState<string[]>(Array(5).fill(""));
  const { sentOtp, verifyOtp } = useAuthActions();
  const sentOtpSuccess = useSentOtpSuccess();
  const navigate = useNavigate();
  const userInfo = useUserInfo();
  const [resendCooldown, setResendCooldown] = useState(60);
  const [canResend, setCanResend] = useState(false);

  const verifyOtpSuccess = useAuthStore(state => state.verifyOtpSuccess);


  useEffect(() => {
    if (verifyOtpSuccess) {
      navigate("/");
    }
  }, [verifyOtpSuccess]);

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

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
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

  return (
    <div className="flex h-screen overflow-y-auto overflow-x-hidden flex-col md:flex-row bg-primary">
      <div
        className="w-full md:w-2/5 h-full bg-cover bg-center flex justify-center items-center"
        style={{ backgroundImage: `url(${BackGround})` }}
      >
        <div className="relative">
          <img
            src={Image}
            alt="Login Visual"
            className="h-[100vh] w-auto object-contain absolute top-[-10%] left-[5%]"
          />
        </div>
      </div>

      <div className="w-full md:w-3/5 h-full flex justify-center items-center px-4 py-12">
        <div className="max-w-md w-full">
          <form onSubmit={handleSubmit}>
            <h2 className="text-3xl font-semibold mb-6 font-sans">
              <Logo size={120} imageSrc="/src/assets/icons/vikiLogo.png" />
              <br />
              Welcome
            </h2>
            <h3 className="mb-4 text-lg">
              Login Using Email and Go To Traceability
            </h3>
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
              type="submit"
              className="mt-6 w-full bg-background text-white font-bold text-lg py-3 border-2 rounded 
                transition-transform active:scale-95 active:bg-background duration-150"
            >
              {sentOtpSuccess ? "Sign in" : "Get OTP"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Login;
