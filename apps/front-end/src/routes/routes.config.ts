import { Role } from "../constants/access.config";
import { lazy } from "react";


export interface RouteConfig {
  path: string;
  component: React.LazyExoticComponent<React.ComponentType<any>> | any; // Component that is lazy-loaded
}


export const privateRoutes: RouteConfig[] = [
  {
    path: "/",
    component: lazy(() => import("../pages/Orderlist")),
  },

  {
    path: "/suborder/:id",
    component: lazy(() => import("../pages/OrderDetail")),
  },

  {
    path: "/details/:id",
    component: lazy(() => import("../pages/subOrderDetails")),
  },
  {
    path: "/Bom/:materialCode",
    component: lazy(() => import("../pages/BomView")),
  },
  {
    path: "/RawMaterials",
    component: lazy(() => import("../components/rawMaterials/rawMaterials")),
  },
  {
    path: "/Products",
    component: lazy(() => import("../components/products/products")),
  },
  {
    path: "/Plants",
    component: lazy(() => import("../components/plants/plants")),
  },
  {
    path: "/UnitConfiguration",
    component: lazy(() => import("../components/unit/index")),
  },
  {
    path: "/Users",
    component: lazy(() => import("../pages/userManagement")),
  },
  {
    path: "/Approvals",
    component: lazy(() => import("../pages/approvals/approvalList")),
  },
  {
    path: "/approvals/:id",
    component: lazy(() => import("../pages/approvals/approvalPage")),
  },
  {
    path: "/Calender",
    component: lazy(() => import("../pages/CalenderView")),
  },
  {
    path: "/FileUploadView",
    component: lazy(() => import("../pages/uploadView")),
  },
  {
    path: "/TrackingView",
    component: lazy(() => import("../pages/trackingView")),
  },
  {
    path: "/PopUpView",
    component: lazy(() => import("../pages/popUpView")),
  },
  {
    path: "/GanttView",
    component: lazy(() => import("../pages/ganntView")),
  },
  {
    path: "/CommonComponents",
    component: lazy(() => import("../pages/commonComponents")),
  },

];


export const publicRoutes: RouteConfig[] = [
  {
    path: "/Login",
    component: lazy(() => import("../pages/login")),
  },
];
