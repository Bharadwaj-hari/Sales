import { AUTH_API_ENDPOINTS } from "../config/api.config";
import { API_BASE_URL } from "../config/url.config";

// ---------------- SSO (OAuth2 / Azure AD) ----------------
export const loginWithSSO = () => {
  const link = document.createElement("a");
  link.href = API_BASE_URL+AUTH_API_ENDPOINTS.SSO_LOGIN;
  console.log(AUTH_API_ENDPOINTS.SSO_LOGIN)
   // NestJS backend SSO login
  link.style.display = "none"; // hidden
  document.body.appendChild(link);
  
  link.click(); // 👈 triggers the anchor tag click
//   document.body.removeChild(link);
};

export const ssoLogout=async ()=>{
   const link = document.createElement("a");
  link.href = API_BASE_URL+AUTH_API_ENDPOINTS.SSO_LOGOUT;
  console.log(AUTH_API_ENDPOINTS.SSO_LOGIN)
   // NestJS backend SSO login
  link.style.display = "none"; // hidden
  document.body.appendChild(link);
  link.click(); 
 
}

export const handleSSOCallback = () => {
  const params = new URLSearchParams(window.location.search);

  const accessToken = params.get("access_token");
  const refreshToken = params.get("refresh_token");

  if (accessToken && refreshToken) {
    return { success: true, accessToken, refreshToken };
  }

  return { success: false, error: "sso_failed" };
};