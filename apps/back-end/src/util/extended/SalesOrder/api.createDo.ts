export async function createDo(SoldToPartyId:string): Promise<any>
  {
    const { csrfToken, cookies,etag } = await authGetCSRFToken();
    
    const username = process.env.SAP_API_USERNAME;
    const password = process.env.SAP_API_PASSWORD;

    if (!username || !password) {
      throw new Error('SAP credentials not configured');
    }

    const base64Credentials = Buffer.from(`${username}:${password}`).toString('base64');
    const headers = {
      'Authorization': `Basic ${base64Credentials}`,
      'x-csrf-token': csrfToken,
      'Content-Type': 'application/json',
      'Cookie': cookies.replace("path=/", ""),
      'Accept': 'application/json'
    };
    // let products:any=await fetch(API_ROUTES.GET_MATERIAL_PRICE_INFO.GET_PRICE,{method:"GET"});
    
    
   
   



   let url=process.env.SAP_API+API_ROUTES.GET_CREDIT_BALANCE.GET_BALANCE+`$filter=Customer eq '${SoldToPartyId}'&$format=json`

    
    const response = await fetch(url, {
      method:"GET",
      headers,
      redirect: 'follow'
    });
    console.log("Order Get Legedger API ----------------",response)
    if (!response.ok) {
      let responseD=await response.json();
      console.log(responseD);
      throw new HttpException(
        {
          status: 'error',
          message: 'SAP API request failed',
          sapStatus: response.status,
          timestamp: new Date().toISOString()
        },
        HttpStatus.BAD_GATEWAY
      );

      
    }
    let responseD=await response.json();
    
    return {response:responseD};
  }
