
const BASE_URLS ={
    DISTRIBUTOR:'/',
    PRODUCT:'/',
    
}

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
    GET_BOM_DATA:{
        GET:"https://vsloccsalesprocessbomdata-184727826362.asia-south1.run.app/"
    },
    GET_USER_INFO:{
        GET:"https://vsloccsalesprocesscustomerdata-184727826362.asia-south1.run.app/"
    },

    GET_PAYMENT_TERM:{
        GET:"https://vslo2cpaymentterms-184727826362.asia-south1.run.app/"
    }



    
};

