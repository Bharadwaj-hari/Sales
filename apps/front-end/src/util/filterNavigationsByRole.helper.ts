import { Role } from "constants/access.config";
import { Route } from "../routes/navigator.routes";


export const filterRoutesByRole = (routes: Route[], role: Role): Route[] => {
  return routes
    .filter(route => !route.access || route.access.includes(role))
    .map(route => ({
      ...route,
      children: route.children?.filter(child => !child.access || child.access.includes(role)),
    }));
};