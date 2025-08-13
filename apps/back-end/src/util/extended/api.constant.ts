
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
        
    }

    
};

