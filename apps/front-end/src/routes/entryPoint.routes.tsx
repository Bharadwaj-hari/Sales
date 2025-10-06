import { useUserInfo } from "../store/auth.store";
import { Route, Routes, Navigate, useLocation } from "react-router-dom";
import renderRoutes from "./render.routes";
import { privateRoutes, publicRoutes } from "./routes.config";

const AppRoutes = () => {
  const userInfo = useUserInfo();
  const location = useLocation();

  const isLoggedIn = userInfo?.id && userInfo?.email;
  const accessInfo = userInfo?.accessInfo || [];

  const accessAbleRoutes = privateRoutes.filter(route => (accessInfo as any)?.frontEndRoutes?.includes(route.path));
  console.log(accessAbleRoutes)
  // .filter(route => paths.includes(route.path));

  return (
    <Routes>
      {/* Always render public routes like /Login */}
      {renderRoutes({
        routes: publicRoutes,
        isPrivate: false,
        redirectUrl: "/",
        role: ""
      })}

      {isLoggedIn &&
        renderRoutes({
          routes: accessAbleRoutes,
          isPrivate: true,
          redirectUrl: "/Login",
          role: userInfo.role
        })}

      <Route
        path="*"
        element={<Navigate to={isLoggedIn ? "/" : "/Login"} replace />}
      />
    </Routes>
  );
};

export default AppRoutes;
