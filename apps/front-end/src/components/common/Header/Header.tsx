import React, { useState } from "react";
import { useAuthActions, useUserInfo } from "../../../store/auth.store";
import { useActiveMenu } from "../../../store/navigation.store";
import { ArrowDropDown } from "@mui/icons-material";
import Logo from "../Logo/logo";
import logoImage from '../../../assets/viki_collapsed.png'

const HeaderMain: React.FC = () => {
  const userInfo = useUserInfo();
  const { logout } = useAuthActions();
  const [dropdownVisible, setDropdownVisible] = useState(false);
  const activeMenu = useActiveMenu();

  const handleLogout = () => {
    logout();
    window.location.reload();
  };

  return (
    <div className="sticky top-0 z-50 flex items-center justify-between h-16 px-4 bg-mainBackground text-white border-b border-gray-200 shadow">
      <div className="ml-4">
        <Logo size={180} imageSrc={logoImage} />
      </div>

      <div className="flex items-center gap-3">
        <div
          className="relative flex items-center justify-center w-32 h-10 px-2 bg-mainBackground rounded cursor-pointer"
          onMouseEnter={() => setDropdownVisible(true)}
          onMouseLeave={() => setDropdownVisible(false)}
        >
          <p className="text-xs font-medium text-center truncate">
            {userInfo?.email} {/* 👈 use email instead of firstName */}
          </p>
          <ArrowDropDown className="ml-1 text-white" />

          {dropdownVisible && (
            <div className="absolute right-0 z-10 w-32 mt-10 bg-mainBackground rounded shadow">
              <div
                onClick={handleLogout}
                className="w-full px-4 py-2 text-sm text-white transition-colors cursor-pointer hover:bg-white hover:text-mainBackground"
              >
                Logout
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default HeaderMain;
