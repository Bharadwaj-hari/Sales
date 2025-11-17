import { Role } from "../constants/access.config";
import { lazy } from "react";

export interface RouteConfig {
  path: string;
  component: React.LazyExoticComponent<React.ComponentType<any>> | any;
}

export const lazyImport = (importFn: () => Promise<any>, retries = 3) => {
  return lazy(async () => {
    let lastError: Error;
    
    for (let i = 0; i < retries; i++) {
      try {
        return await importFn();
      } catch (error) {
        lastError = error as Error;
        console.warn(`Dynamic import attempt ${i + 1} failed:`, error);
        
        if (i < retries - 1) {
          await new Promise(resolve => setTimeout(resolve, 1000 * (i + 1)));
        }
      }
    }
    
    throw lastError!;
  });
};

export const privateRoutes: RouteConfig[] = [
 
  {
    path: "/",
    component: lazy(() => import("../pages/Orderlist")),
  },

  
  {
    path: "/suborder/:id",
    component: lazyImport(() => import("../pages/OrderDetail")),
  },

  {
    path: "/details/:id",
    component: lazy(() => import("../pages/splittedOrderDetails")),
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
    path: "/Emails",
    component: lazy(() => import("../pages/Emailconfiguration")),
  },
  {
    path: "/Approvals",
    component: lazy(() => import("../pages/approvals/approvalList")),
  },
  // Updated approval routes to handle different types
  {
    path: "/approvals/payment/:id",
    component: lazy(() => import("../pages/approvals/payment")),
  },
   {
    path: "/approvals/main-order/:id",
    component: lazy(() => import("../pages/approvals/EditMainOrder")),
  },
  {
    path: "/approvals/line-item/:id",
    component: lazy(() => import("../pages/approvals/LineItemApproval")),
  },
  {
  path: "/approvals/line-item-update/:id",
  component: lazy(() => import("../pages/approvals/LineItemApproval")),
},

  {
    path: "/approvals/price-change/:id",
    component: lazy(() => import("../pages/approvals/priceChange")),
  },
   {
    path: "/approvals/delivery-change/:id",
    component: lazy(() => import("../pages/approvals/editDelivery")),
  },

  {
    path: "/approvals/exception/:id",
    component: lazy(() => import("../pages/approvals/exceptionFLow")),
  },

   {
    path: "/approvals/customer/:id",
    component: lazy(() => import("../pages/approvals/customerCreateApproval")),
  },

  
  // Keep the old route for backward compatibility (redirects to payment)
  {
    path: "/approvals/:id",
    component: lazy(() => import("../pages/approvals/approvalPage")),
  },

  { 
  path:"/performa-invoice/:invoiceId",
  component:lazy(()=> import("../pages/PerformaInvoice"))
},

{
  path:"/performa-invoices",
  component:lazy(()=> import("../pages/PerformaInvoiceList"))
},

{
  path:"/PriceBreakup",
  component:lazy(()=> import("../pages/PriceBreakupList"))
},

  {
    path: "/paymentDetails/:id",
    component: lazy(() => import("../pages/approvals/payment"))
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
  {
    path: "/Customers/create",
    component: lazy(() => import("../pages/customer/CreateCustomerForm/index")),
  },
  {
    path: "/Customers",
    component: lazy(() => import("../pages/customer/customerList")),
  }
];

export const publicRoutes: RouteConfig[] = [

  {
    path: "/sso",
    component: lazy(() => import("../pages/login")),
  },
  {
    path: "/Login",
    component: lazy(() => import("../pages/login")),
  }

   


];