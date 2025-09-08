import axios from 'axios';
import FormData from 'form-data';

export const extractInvoiceDetails = async (files: Express.Multer.File[]) => {
  try {
    const form = new FormData();

    for (const file of files) {
      if (!Buffer.isBuffer(file.buffer)) {
        console.error('Invalid buffer:', file.originalname);
        continue;
      }

      form.append('file', file.buffer, {
        filename: file.originalname,
        contentType: file.mimetype,
      });
    }
   console.log(process.env.VIKI_AI_BASE_URL+"/extractdatatracer")
    const response = await axios.post(process.env.VIKI_AI_BASE_URL+"/extractdatatracer", form, {
      headers: form.getHeaders(),
      timeout: 60000,
    });
        console.log(response.data)
    return response.data;
  } catch (error) {
    console.error('Axios error in extractInvoiceDetails:', error.message);
    return null;
  }
};
