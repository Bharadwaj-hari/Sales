import React from "react";

export type InputFieldProps = {
  label: string;
  required?: boolean;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
  type?: string;
  name?: string;
  id?: string;
  className?: string;
  disabled?: boolean;
  autoFocus?: boolean;
};

const InputTextField: React.FC<InputFieldProps> = ({
  label,
  required = false,
  value,
  onChange,
  placeholder,
  type = "text",
  name,
  id,
  className,
  disabled,
  autoFocus,
}) => {
  return (
    <div className="flex flex-col gap-1">
      <label
        htmlFor={id || name}
        className="text-sm font-medium text-black flex items-center gap-1"
      >
        {label}
        {required && <span className="text-error">*</span>}
      </label>
      <input
        id={id || name}
        name={name}
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className={`
          px-3 py-2 rounded-lg border border-[#B7B7B7] focus:outline-none 
          focus:border-[#0973BA] text-sm text-[#717680]
          ${type === "number" ? "appearance-none" : ""}
          ${className || ""}
        `}
        disabled={disabled}
        autoFocus={autoFocus}
        aria-required={required}
      />
    </div>
  );
};

export default InputTextField;
