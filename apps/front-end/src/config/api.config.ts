
const AUTH_BASE_URL = '/auth'
const USER_BASE_URL = '/users'
const CONFIGURATION_BASE_URL = '/configuration'
const SALES_BASE_URL="/sales"
const ACTIVITY_BASE_URL = "/activities";

export const AUTH_API_ENDPOINTS = {

    GET_OTP: `${AUTH_BASE_URL}/otp`,
    VERIFY_OTP: `${AUTH_BASE_URL}/login/otp`,
    SSO_LOGIN:`${AUTH_BASE_URL}/oauth/login`,
    SSO_CALLBACK:`${AUTH_BASE_URL}/oauth/callback`,
    SSO_LOGOUT:`${AUTH_BASE_URL}/oauth/logout`
    
}

export const USER_API_ENDPOINTS = {
    REGISTER_USER: `${USER_BASE_URL}/register`,
    GET_USERS: `${USER_BASE_URL}`,
    GET_USER_BY_ID: (id: string) => `${USER_BASE_URL}/${id}`,
    UPDATE_USER: (id: string) => `${USER_BASE_URL}/${id}`,
    DELETE_USER: (id: string) => `${USER_BASE_URL}/${id}`,
}


export const CONFIGURATION_API_ENDPOINTS = {
    CREATE_NEW_RAW_MATERIAL: `${CONFIGURATION_BASE_URL}/create-new-raw-material`,
    GET_RAW_MATERIALS: `${CONFIGURATION_BASE_URL}/get-raw-materials`,
    UPDATE_RAW_MATERIAL:`${CONFIGURATION_BASE_URL}/update-raw-material`,
    CREATE_NEW_PRODUCT: `${CONFIGURATION_BASE_URL}/create-new-product`,
    GET_PRODUCTS: `${CONFIGURATION_BASE_URL}/get-products`,
    UPDATE_PRODUCT:`${CONFIGURATION_BASE_URL}/update-product`,
    CREATE_NEW_PLANT: `${CONFIGURATION_BASE_URL}/create-new-plant`,
    GET_PLANTS: `${CONFIGURATION_BASE_URL}/get-plants`,
    CREATE_NEW_LINE:`${CONFIGURATION_BASE_URL}/create-line`,
    UPDATE_PLANT:`${CONFIGURATION_BASE_URL}/update-plant`,
    CREATE_NEW_PARAMETER:`${CONFIGURATION_BASE_URL}/create-parameter`,
    CREATE_NEW_UNIT:`${CONFIGURATION_BASE_URL}/create-parameter-unit`,
    GET_ALL_PARAMETERS:`${CONFIGURATION_BASE_URL}/get-parameters`,
    UPDATE_LINE:`${CONFIGURATION_BASE_URL}/update-line`,
    UPDATE_LINE_STATUS:`${CONFIGURATION_BASE_URL}/update-line-status`,
    CHANGE_ACTIVE_UNIT:`${CONFIGURATION_BASE_URL}/change-active-unit`
}   
export const KANBAN_API_ENDPOINTS = {
    CREATE_TASK:'/kanban/create-task',
    CREATE_COLUMN:'/kanban/create-column'


}

export const ACTIONS_API_ENDPOINTS = {
  GET_ACTIONS: '/actions', // this matches your backend route
  GET_ASSIGNED_ACTIONS:'/actions'
};


export const  SALES_API={
      GET_ORDERS: SALES_BASE_URL,
      GET_BOM_DETAILS: SALES_BASE_URL+'/bom/',
      GET_ORDER_DETAILS: SALES_BASE_URL+'/order/',
      SPLIT_ORDER:SALES_BASE_URL+'/order/split',
      GET_ACCOUNT_INFORMATION:SALES_BASE_URL+'/order/account/',
      GET_PAYMENT_TERMS:SALES_BASE_URL+'/order/getPaymentTerms/',
      CREATE_DO:SALES_BASE_URL+'/createDo/',
      GET_SO_DETAILS: SALES_BASE_URL + '/soDetails/',
      GET_DISPATCH_ORDERS: '/sales/dispatch-orders/',

}


const APPROVAL_BASE_URL = '/approvals';

export const APPROVAL_API_ENDPOINTS = {
  GET_APPROVALS: `${APPROVAL_BASE_URL}/get-approvals`,
  GET_APPROVAL_BY_ID: (id: string) => `${APPROVAL_BASE_URL}/request/${id}`,
  UPDATE_STATUS: (id: string) => `${APPROVAL_BASE_URL}/${id}/status`,
  CREATE_APPROVAL: `${APPROVAL_BASE_URL}`,
  GET_PRICES:`${APPROVAL_BASE_URL}/get-price`,
  LEDGER_BALANCE: "/approvals/ledger-balance",
UPDATE_LINE_ITEM: (soNumber: string, salesOrderItem: string) =>
    `/approvals/line-item/${soNumber}/${salesOrderItem}`,
};



export const ACTIVITY_API_ENDPOINTS = {
  CREATE_ACTIVITY: `${ACTIVITY_BASE_URL}`, 
  GET_ACTIVITIES: `${ACTIVITY_BASE_URL}`,  
  GET_ACTIVITIES_BY_RELATION: (relationId: string) =>
    `${ACTIVITY_BASE_URL}/relation/${relationId}`, 
};

export const PRICE_BREAKUP_API = {
  CREATE: "/price-breakup",
  GET_ALL: "/price-breakup",
  GET_ONE: (id: string) => `/price-breakup/${id}`,
  UPDATE: (id: string) => `/price-breakup/${id}`,
  DELETE: (id: string) => `/price-breakup/${id}`,
};

const MDCC_BASE_URL = '/mdcc-documents';

export const MDCC_API_ENDPOINTS = {
  CREATE_REQUEST: `${MDCC_BASE_URL}/request`,
  GET_REQUEST_BY_SPLIT_ORDER: (splitOrderId: string) => `${MDCC_BASE_URL}/request/${splitOrderId}`,
  UPLOAD_DOCUMENT: (requestId: string, folderType: string) => `${MDCC_BASE_URL}/upload/${requestId}/${folderType}`,
  SEND_TO_CUSTOMER: (requestId: string) => `${MDCC_BASE_URL}/send/${requestId}`,
  GET_DOCUMENTS: (requestId: string) => `${MDCC_BASE_URL}/documents/${requestId}`,
  DELETE_DOCUMENT: (documentId: string) => `${MDCC_BASE_URL}/document/${documentId}`,
  SEND_ONE_DRIVE_LINK: `/mdcc-documents/send-onedrive-link`,
  TEST: `${MDCC_BASE_URL}/test`,
    UPLOAD_CERTIFICATE: (splitOrderId: string) => `${MDCC_BASE_URL}/upload-certificate/${splitOrderId}`,
  GET_CERTIFICATES: (splitOrderId: string) => `${MDCC_BASE_URL}/certificates/${splitOrderId}`,
  DELETE_CERTIFICATE: (documentId: string) => `${MDCC_BASE_URL}/certificate/${documentId}`,
  GET_STATUS: (splitOrderId: string) => `${MDCC_BASE_URL}/status/${splitOrderId}`,
};
