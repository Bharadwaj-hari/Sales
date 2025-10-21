import axios from 'axios';
import FormData from 'form-data';
/*let data={
    "doc_type": "LC",
    "file_path": "/tmp/lc_extraction_n05_573o/20250828183001.pdf",
    "generic": {
        "advising_bank_address": {
            "value": "MAGMA HOUSE, 24 PARK STREET, KOLKATA, INDIA PIN Code 700016"
        },
        "advising_bank_name": {
            "value": "STATE BANK OF INDIA"
        },
        "contact_email": {
            "value": ""
        },
        "contact_person": {
            "value": ""
        },
        "contact_phone": {
            "value": ""
        },
        "issuing_bank_address": {
            "value": ""
        },
        "issuing_bank_branch_code": {
            "value": ""
        },
        "issuing_bank_name": {
            "value": "ICICI BANK LTD"
        }
    },
    "mandatory": {
        "Reference_Number": {
            "value": "143NILC0005526"
        },
        "applicant_customer": {
            "value": "AMPIN ENERGY TRANSITION PRIVATE LIMITED. REFER FIELD 47A CLAUSE 7 INDIA"
        },
        "balance_amount": {
            "currency": "INR",
            "value": "73689032.32"
        },
        "currency": {
            "value": "INR"
        },
        "date_of_issue": {
            "value": "26/05/2025"
        },
        "latest_shipment_date": {
            "value": "25/06/2025"
        },
        "lc_number": {
            "value": "07530022500100428"
        },
        "seller_beneficiary": {
            "value": "VIKRAM SOLAR LIMITED REFER FIELD 47A CLAUSE 8 INDIA"
        }
    },
    "success": true
}*/
export const extractInvoiceDetails = async (files: Express.Multer.File[]) => {
  try {
    const form = new FormData();
     for (const file of files) {
       if (!Buffer.isBuffer(file.buffer)) {
         console.error('Invalid buffer:', file.originalname);
         continue;
       }

       form.append('LC_Document', file.buffer, {
         filename: file.originalname,
         contentType: file.mimetype,
       });
     }
    console.log(process.env.VIKI_AI_BASE_URL+"/extract-lc")
     const response = await axios.post(process.env.VIKI_AI_BASE_URL+"/extract-lc", form, {
       headers: form.getHeaders(),
       timeout: 600000,
     });
         console.log(response.data)
         return response.data;
   // return data;
  } catch (error) {
    console.error('Axios error in extractInvoiceDetails:', error.message);
    return null;
  }
};
