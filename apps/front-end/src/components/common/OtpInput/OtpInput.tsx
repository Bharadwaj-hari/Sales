import React, { useRef } from 'react';

interface OtpInputProps {
  otp: string[];
  setOtp: React.Dispatch<React.SetStateAction<string[]>>;
}

const OtpInput: React.FC<OtpInputProps> = ({ otp, setOtp }) => {
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const handleChange = (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    if (value.length > 1) return;

    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    if (index < inputRefs.current.length - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleClear = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && index > 0 && !otp[index]) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  return (
    <div className="flex flex-col w-full font-poppins">
      <p className="text-sm font-medium mb-2">OTP</p>

      <div className="flex justify-between">
        {[...Array(6)].map((_, index) => (
          <input
            key={index}
            type="text"
            onChange={(e) => handleChange(index, e)}
            ref={(element) => (inputRefs.current[index] = element)}
            onKeyDown={(e) => handleClear(index, e)}
            maxLength={1}
            className="w-14 h-14 border-2 border-gray-300 text-xl text-center rounded focus:outline-none focus:border-blue-500 transition-all duration-300"
          />
        ))}
      </div>
    </div>
  );
};

export default OtpInput;
