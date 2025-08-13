import React from "react";
import clsx from "clsx";
import { FaSpinner } from "react-icons/fa";

export type ButtonProps = {
  text?: string;
  variant?: "primary" | "secondary" | "tertiary";
  disabled?: boolean;
  size?: "small" | "medium" | "large";
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
  className?: string;
  icon?: React.ReactNode;
  iconPosition?: "left" | "right";
  loading?: boolean;
  fullWidth?: boolean;
};

const sizeStyles = {
  small: "py-2 h-[56px] px-6 text-sm leading-[16px]",
  medium: "py-3.5 h-[48px] px-8 text-base leading-[20px]",
  large: "py-4 h-[32px] px-8 text-lg leading-[24px]",
};

const Button: React.FC<ButtonProps> = ({
  text,
  variant = "primary",
  disabled = false,
  size = "medium",
  onClick,
  className,
  icon,
  iconPosition = "left",
  loading,
  fullWidth,
  ...props
}) => {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={disabled ? undefined : onClick}
      id="my-first-step"
      className={clsx(
        "rounded-sm font-normal border cursor-pointer inline-flex items-center justify-center transition-colors duration-200",
        sizeStyles[size],
        {
          "w-full": fullWidth,
          // Primary
          "bg-[#0973BA] text-white border-2 border-transparent hover:shadow-[0px_4px_24px_0px_#0973BA80] focus:outline-none focus:border-[2px_solid_#0A5282] active:border-[#0B5F97] active:border-2":
            variant === "primary" && !disabled,

          // Secondary
          "bg-white text-[#0973BA] border-[#0973BA] hover:bg-[#E6E8E9] focus:outline-none focus:border-[2px_solid_#0973BA] active:border-[#E6E8E9]":
            variant === "secondary" && !disabled,

          // Tertiary
          // "bg-white text-[#0973BA] border-transparent hover:bg-[#E6E8E9] focus:bg-white focus:border-2 focus:border-[#0973BA] active:bg-[#C3E1FF] active:border-none":
          //   variant === "tertiary" && !disabled,

          // Disabled
          "bg-[#E6E8E9] text-[#ADAEAF] border-transparent cursor-not-allowed":
            disabled,
        },
        className
      )}
      {...props}
    >
      {icon && iconPosition === "left" && (
        <span className="mr-2 flex items-center" style={{ fontSize: 16 }}>
          {icon}
        </span>
      )}
      {text}
      {loading && (
        <span className="ml-2 flex items-center">
          <FaSpinner className="animate-spin text-base" />
        </span>
      )}
      {icon && !loading && iconPosition === "right" && (
        <span className="ml-2 flex items-center" style={{ fontSize: 16 }}>
          {icon}
        </span>
      )}
    </button>
  );
};

export default Button;
