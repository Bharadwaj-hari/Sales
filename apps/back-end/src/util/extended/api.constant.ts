
const BASE_URLS ={
    DISTRIBUTOR:'/',
    PRODUCT:'/',
    SALES:process.env.SAP_API
    
}
import { Get } from '@nestjs/common'
import dotenv from 'dotenv'
dotenv.config()
const SAP_BASE_URL = process.env.SAP_API

export const API_ROUTES = {

    PRODUCT: {
        GET_PRODUCTS:`${BASE_URLS.DISTRIBUTOR}/GRID`,
        
    },

    DISTRIBUTOR: {
        DISTRIBUTOR_DETAILS: `${BASE_URLS.DISTRIBUTOR}/details`,
        CREATE_DISTRIBUTOR:`${BASE_URLS.DISTRIBUTOR}/create` ,
        GET_LEDGER_BALANCE:`${BASE_URLS.DISTRIBUTOR}/GRIDBALANCE`,
       
    },
    QUTATION:{
        CREATE_QUOTATION:'/A_SalesQuotation',
        
        
    },

    SALES_ORDER:{
          CREATE:'/A_SalesOrder',
          EDIT:'/A_SalesOrder',
          GET:'/sap/opu/odata/sap/API_SALES_ORDER_SRV/A_SalesOrder',
          ADD_LINE_ITEMS:'/API_SALES_ORDER_SRV/A_SalesOrderItem'
    },
    GET_BOM_DATA:{
        GET:"https://vsloccsalesprocessbomdata-184727826362.asia-south1.run.app/"
    },
    GET_USER_INFO:{
        GET:"https://vsloccsalesprocesscustomerdata-184727826362.asia-south1.run.app/"
    },

    GET_PAYMENT_TERM:{
        GET:"https://vslo2cpaymentterms-184727826362.asia-south1.run.app/"
    },
    GET_MATERIAL_PRICE_INFO:{
        GET_PRICE:'https://vslo2cmaterialpricing-5rknzqggma-el.a.run.app/'
    },
    GET_CREDIT_BALANCE:{
        GET_BALANCE:'/sap/opu/odata/sap/ZODATA_LEDGER_SRV/LedgerSet?'
    }
,
    DO_CREATE:"/sap/opu/odata/sap/ZODATA_DELV_ORD_SRV/DeliverySet",


     DO: {
      
        CREATE_DO: `${SAP_BASE_URL}/sap/opu/odata/sap/ZODATA_DELV_ORD_SRV/DeliverySet`,
        GET_DO: (soNumber: string) => `${SAP_BASE_URL}/sap/opu/odata/sap/API_OUTBOUND_DELIVERY_SRV;v=2/A_OutbDeliveryItem?$filter=ReferenceSDDocument eq '${soNumber}'&$format=json`,
    },
    

    



    
};

