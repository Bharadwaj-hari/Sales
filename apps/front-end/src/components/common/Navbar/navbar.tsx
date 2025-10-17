import React, { useState, useRef, useEffect } from "react";
import { FaChevronDown } from "react-icons/fa";
import Logo from '../../../assets/SalesPortalLogo.png'
import { useNavigate } from "react-router-dom";

type DropdownOption = {
  label: string;
  onClick: () => void;
};

type NavbarProps = {
  logoSrc?: string;
  userImageSrc: string;
  userName: string;
  iconButtons?: React.ReactNode[];
  dropdownOptions?: DropdownOption[];
};

const Navbar: React.FC<NavbarProps> = ({
  logoSrc,
  userImageSrc,
  userName,
  iconButtons = [],
  dropdownOptions = [],
}) => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
    const navigate = useNavigate();

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <nav className="w-full h-16 bg-white shadow flex items-center justify-between px-6 relative">
      {/* Left: Logo */}
     <div className="flex items-center py-2 cursor-pointer" onClick={() => navigate("/")}>
        <img src={Logo} alt="Logo" className="h-15 w-auto" />
      </div>

      {/* Right: Icon Buttons + User */}
      <div className="flex items-center gap-5">
        {/* Custom Icon Buttons */}
       {iconButtons.map((iconButton, index) => (
          <div
            key={index}
            className=" w-8 h-8 flex items-center justify-center rounded-full transition-colors duration-150 hover:bg-[#E7E8EA] active:scale-95"
          >
            {iconButton}
          </div>
      ))}

        {/* User Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <div
            className="flex items-center gap-2 cursor-pointer"
            onClick={() => setIsDropdownOpen((prev) => !prev)}
          >
            {/*<img
              src={userImageSrc}
              alt="User"
              className="h-8 w-8 rounded-full object-cover"
            />*/}
            <span className="text-sm text-black font-medium">{userName}</span>
            <FaChevronDown className="text-sm text-disabled-text" />
          </div>

          {/* Dropdown Menu */}
          {isDropdownOpen && dropdownOptions.length > 0 && (
            <div className="absolute right-[-24px] mt-2 w-40 bg-white border border-gray-200 shadow-md rounded-sm z-50">
              {dropdownOptions.map((option, index) => (
                <button
                  key={index}
                  onClick={() => {
                    option.onClick();
                    setIsDropdownOpen(false);
                  }}
                  className="w-full text-left px-4 py-2 hover:bg-gray-100 text-sm text-gray-700"
                >
                  {option.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
