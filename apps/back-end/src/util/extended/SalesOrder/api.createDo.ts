// src/util/extended/SalesOrder/api.createDo.ts
import { API_ROUTES } from "../api.constant";
import * as xml2js from 'xml2js';
import { authGetCSRFToken } from "./api.createSo";

export const createDoFromSAP = async (data: any) => {
  try {
    const endpoint = API_ROUTES.DO.CREATE_DO;
    let username = process.env.SAP_API_USERNAME?.toString();
    let password = process.env.SAP_API_PASSWORD?.toString();
    const { csrfToken, cookies } = await authGetCSRFToken();
    const base64Credentials = btoa(`${username}:${password}`);

    const myHeaders = new Headers();
    myHeaders.append("key", process.env.BASE_KEY || '');
    myHeaders.append("x-csrf-token", csrfToken);
    myHeaders.append("Content-Type", "application/json");
    myHeaders.append("Authorization", `Basic ${base64Credentials}`);
    myHeaders.append("Cookie", cookies.replace("path=/", ""));

    const options = {
      method: "POST",
      headers: myHeaders,
      body: JSON.stringify(data),
    };

    console.log('📤 DO Creation URL:', endpoint);
    console.log('📤 DO Creation Payload:', JSON.stringify(data, null, 2));
    console.log('🔑 CSRF Token:', csrfToken);

    const response = await fetch(endpoint, options);
    
    console.log('📥 DO Creation Response Status:', response.status);
    console.log('📥 DO Creation Response Headers:', Object.fromEntries(response.headers.entries()));

    const responseText = await response.text();
    console.log('📥 DO Creation Response Body:', responseText);

    // Check if response is successful
    if (!response.ok) {
      // Parse XML error response
      if (responseText.includes('<?xml') || response.headers.get('content-type')?.includes('application/xml')) {
        const parser = new xml2js.Parser({ explicitArray: false, mergeAttrs: true });
        const errorResult = await parser.parseStringPromise(responseText);
        
        // Extract detailed error messages from errordetails
        let detailedErrors: string[] = [];
        
        if (errorResult?.error?.innererror?.errordetails?.errordetail) {
          const errorDetails = Array.isArray(errorResult.error.innererror.errordetails.errordetail) 
            ? errorResult.error.innererror.errordetails.errordetail 
            : [errorResult.error.innererror.errordetails.errordetail];
          
          detailedErrors = errorDetails.map((detail: any) => 
            `${detail.code}: ${detail.message}`
          );
        }
        
        // Get main error message
        const mainMessage = errorResult?.error?.message?._ || 
                           errorResult?.error?.message ||
                           'Unknown SAP error';
        const errorCode = errorResult?.error?.code || 'UNKNOWN_ERROR';
        
        // Combine all error messages
        const fullErrorMessage = detailedErrors.length > 0 
          ? `${mainMessage}. Details: ${detailedErrors.join('; ')}`
          : mainMessage;
        
        throw new Error(`SAP DO Creation Failed (${response.status} - ${errorCode}): ${fullErrorMessage}`);
      } else {
        // Handle non-XML error responses
        throw new Error(`SAP DO Creation Failed (${response.status}): ${responseText || 'Unknown error'}`);
      }
    }

    // Parse successful XML response
    if (responseText.includes('<?xml') || response.headers.get('content-type')?.includes('application/xml')) {
      const parser = new xml2js.Parser({ explicitArray: false, mergeAttrs: true });
      const result = await parser.parseStringPromise(responseText);
      
      console.log('📋 Parsed XML Response:', JSON.stringify(result, null, 2));

      // Safely extract DeliveryDoc from successful response
      const donumber = result?.entry?.content?.['m:properties']?.['d:DeliveryDocument'] || 
                      result?.entry?.content?.['m:properties']?.['d:DeliveryDoc'] ||
                      result?.d?.DeliveryDocument ||
                      null;

      console.log('✅ Extracted DO Number:', donumber);

      if (!donumber) {
        throw new Error('Delivery Document number not found in SAP response');
      }

      return {
        d: {
          DeliveryDocument: donumber
        }
      };
    } else {
      // Handle JSON response (if applicable)
      try {
        const jsonResponse = JSON.parse(responseText);
        console.log('📋 JSON Response:', jsonResponse);
        return jsonResponse;
      } catch (jsonError) {
        throw new Error(`Invalid response format from SAP: ${responseText}`);
      }
    }

  } catch (error: any) {
    console.error('❌ Error in createDoFromSAP:', error);
    
    // Provide more specific error messages
    if (error.message.includes('SAP DO Creation Failed')) {
      throw error; // Re-throw SAP-specific errors
    } else if (error.message.includes('fetch') || error.message.includes('network')) {
      throw new Error('Network error connecting to SAP system');
    } else {
      throw new Error(`DO Creation service error: ${error.message}`);
    }
  }
};

export const getDoFromSAP = async (soNumber: string) => {
  try {
    const endpoint = API_ROUTES.DO.GET_DO(soNumber);
    let username = process.env.SAP_API_USERNAME?.toString();
    let password = process.env.SAP_API_PASSWORD?.toString();
    const { csrfToken, cookies } = await authGetCSRFToken();
    const base64Credentials = btoa(`${username}:${password}`);

    const myHeaders = new Headers();
    myHeaders.append("key", process.env.BASE_KEY || '');
    myHeaders.append("x-csrf-token", csrfToken);
    myHeaders.append("Content-Type", "application/json");
    myHeaders.append("Authorization", `Basic ${base64Credentials}`);
    myHeaders.append("Cookie", cookies.replace("path=/", ""));
    
    const options = {
      method: "GET",
      headers: myHeaders,
    };

    const response = await fetch(endpoint, options);
    
    if (!response.ok) {
      throw new Error(`Failed to fetch DO details: ${response.status} ${response.statusText}`);
    }
    
    const data = await response.json();
    return data.d.results;

  } catch (error) {
    console.error('❌ Error in getDoFromSAP:', error);
    throw error;
  }
};