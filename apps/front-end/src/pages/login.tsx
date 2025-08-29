import React, { useState } from "react";
import { useAuthActions } from "../store/auth.store"; // ✅ useAuthActions
import { useNavigate } from "react-router-dom";
import Logo from "../components/common/Logo/logo";
import Image from "@assets/login-standing.png";
import BackGround from "@assets/Rectangle 10865.png";

const Login = () => {
  const [email, setEmail] = useState<string>("");
  const { checkUserAndRedirect } = useAuthActions(); // ✅ destructure directly
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (email) {
      await checkUserAndRedirect(email); // ✅ now works
    }
  };

  return (
    <div className="flex h-screen flex-col md:flex-row bg-primary">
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
              Enter your email to continue with Microsoft Login
            </h3>
            <div className="flex flex-col mb-4">
              <label className="mb-2 text-sm font-medium">Email ID</label>
              <input
                type="email"
                required
                onChange={(e) => setEmail(e.target.value)}
                value={email}
                placeholder="Enter your email ID"
                className="px-3 py-2 border-2 border-[#09797A] rounded"
              />
            </div>
            <button
              type="submit"
              className="mt-6 w-full bg-background text-white font-bold text-lg py-3 border-2 rounded 
                transition-transform active:scale-95 active:bg-background duration-150"
            >
              Continue with Microsoft
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Login;
