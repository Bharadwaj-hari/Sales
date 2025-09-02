import { useAuthActions, useUserInfo } from "../store/auth.store";
import { Navbar } from "../components/common/Navbar";
import logoImage from "../assets/viki_collapsed.png";

const Header = () => {
  const { logout } = useAuthActions();
  const userInfo = useUserInfo();

  return (
    <Navbar
      userImageSrc="/src/assets/userImage.webp"
      logoSrc={logoImage}
      userName={userInfo?.email || "John Doe"}
      dropdownOptions={[
      /*  {
          label: "View Profile",
          onClick: () => console.log("View Profile clicked"),
        },
        {
          label: "Settings",
          onClick: () => console.log("Settings clicked"),
        },*/
        {
          label: "Logout",
          onClick: () => {
            logout();
            window.location.reload();
          },
        },
      ]}
    />
  );
};

export default Header;