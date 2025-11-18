import { Injectable, Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { OneDriveService } from '../onedrive/onedrive.services';
import { MDCCDocument } from '../mdcc/mdcc-document.entity';
import { MDCCRequest } from '../mdcc/mdcc-request.entity';
import { OrderSplit } from '../order/entity/sub.order.entity';
import { getCustomerData } from '../../util/extended/User/api.user';

@Injectable()
export class MDCCDocumentService {
  constructor(
    @InjectRepository(MDCCDocument)
    private readonly mdccDocumentRepository: Repository<MDCCDocument>,
    @InjectRepository(MDCCRequest)
    private readonly mdccRequestRepository: Repository<MDCCRequest>,
    @InjectRepository(OrderSplit)
    private readonly orderSplitRepository: Repository<OrderSplit>,
    private readonly oneDriveService: OneDriveService,
  ) {}

  async createMDCCRequest(userId: string, splitOrderId: string): Promise<MDCCRequest> {
    console.log(`🔄 Creating MDCC request for user: ${userId}, splitOrder: ${splitOrderId}`);
    
    try {
      // Get the order split to extract customer information
      const orderSplit = await this.orderSplitRepository.findOne({
        where: { id: splitOrderId },
        relations: ['originalOrder', 'originalOrder.opportunity', 'originalOrder.opportunity.account']
      });

      if (!orderSplit) {
        throw new Error('Order split not found');
      }

      console.log('✅ Order split found:', orderSplit.id);

      // Extract customer email from order data
      const customerEmail = await this.getCustomerEmailFromOrder(orderSplit);
      console.log('✅ Customer email extracted:', customerEmail);

      // **FIX: Create OneDrive folder FIRST before saving the request**
      console.log('📁 Creating OneDrive folder...');
      const folderId = await this.oneDriveService.createUserFolder(userId, splitOrderId);
      console.log('✅ OneDrive folder created:', folderId);

      // Now create the MDCC request with the folder ID
      const mdccRequest = this.mdccRequestRepository.create({
        userId,
        splitOrderId,
        customerEmail,
        status: 'pending',
        oneDriveFolderId: folderId, // This will NOT be null now
        shareLink: null,
      });

      const savedRequest = await this.mdccRequestRepository.save(mdccRequest);
      console.log('✅ MDCC request saved with folder ID:', savedRequest.oneDriveFolderId);
      
      return savedRequest;
    } catch (error) {
      console.error('❌ Error creating MDCC request:', error);
      throw new Error(`Failed to create MDCC request: ${error.message}`);
    }
  }

  private async getCustomerEmailFromOrder(orderSplit: OrderSplit): Promise<string> {
    try {
      console.log('🔍 Extracting customer email from order:', {
        splitOrderId: orderSplit.id,
        hasOriginalOrder: !!orderSplit.originalOrder,
        hasOpportunity: !!orderSplit.originalOrder?.opportunity,
        hasAccount: !!orderSplit.originalOrder?.opportunity?.account
      });

      // Method 1: Try to get from account data (check available properties)
      const account = orderSplit.originalOrder?.opportunity?.account;
      if (account) {
        console.log('📋 Account properties:', Object.keys(account));
        
        // Try common email property names
        const possibleEmailFields = [
          'email', 'account_email', 'customer_email', 'contact_email', 
          'primary_email', 'email_address', 'accountEmail'
        ];
        
        for (const field of possibleEmailFields) {
          if (account[field]) {
            console.log(`✅ Found email in account.${field}:`, account[field]);
            return account[field];
          }
        }
        
        // If no email field found, check if we can construct from name
        if (account.account_name) {
          const generatedEmail = this.generateEmailFromName(account.account_name);
          console.log(`📧 Generated email from account name:`, generatedEmail);
          return generatedEmail;
        }
      }

      // Method 2: Try to get from SAP customer data using shipTo party
      const shipToParty = orderSplit.shipTo || orderSplit.originalOrder?.ship_to;
      if (shipToParty) {
        console.log(`🔍 Fetching customer data for shipToParty: ${shipToParty}`);
        try {
          const customerData = await getCustomerData(shipToParty);
          console.log('📋 Customer data response:', customerData);
          
          if (customerData && Array.isArray(customerData) && customerData.length > 0) {
            // Look for email in customer data
            const customerWithEmail = customerData.find(customer => {
              const email = customer.customer_1_email_address || customer.customer_2_email_address;
              return email && email.includes('@');
            });
            
            if (customerWithEmail) {
              const email = customerWithEmail.customer_1_email_address || customerWithEmail.customer_2_email_address;
              console.log(`✅ Found email in SAP customer data:`, email);
              return email;
            }
          }
        } catch (sapError) {
          console.warn('❌ SAP customer data fetch failed:', sapError);
          // Don't throw, continue to other methods
        }
      }

      // Method 3: Try to get from opportunity data
      const opportunity = orderSplit.originalOrder?.opportunity;
      if (opportunity) {
        console.log('📋 Opportunity properties:', Object.keys(opportunity));
        
        // Check common opportunity email fields
        const oppEmailFields = ['contact_email', 'customer_email', 'email', 'primary_contact_email'];
        for (const field of oppEmailFields) {
          if (opportunity[field]) {
            console.log(`✅ Found email in opportunity.${field}:`, opportunity[field]);
            return opportunity[field];
          }
        }
        
        // Try opportunity owner (might be internal sales person, but could have email)
        if (opportunity.opportunity_owner && opportunity.opportunity_owner.includes('@')) {
          console.log(`✅ Using opportunity owner as email:`, opportunity.opportunity_owner);
          return opportunity.opportunity_owner;
        }
      }

      // Method 4: Final fallback - use customer name from various sources
      const customerName = 
        account?.account_name || 
        opportunity?.opportunity_name || 
        orderSplit.originalOrder?.quote_name || 
        'Customer';
      
      const fallbackEmail = this.generateEmailFromName(customerName);
      console.log(`📧 Using fallback generated email:`, fallbackEmail);
      return fallbackEmail;
      
    } catch (error) {
      console.error('❌ Error fetching customer email:', error);
      // Ultimate fallback
      const fallbackEmail = 'customer@vikramsolar.com';
      console.log(`📧 Using ultimate fallback email:`, fallbackEmail);
      return fallbackEmail;
    }
  }

  private generateEmailFromName(name: string): string {
    if (!name) return 'customer@vikramsolar.com';
    
    // Clean the name and generate email
    const cleanName = name
      .toLowerCase()
      .replace(/\s+/g, '.')
      .replace(/[^a-z0-9.]/g, '')
      .substring(0, 30); // Limit length
    
    return `${cleanName}@vikramsolar.com`;
  }

  async uploadDocument(
    mdccRequestId: string,
    folderType: string,
    file: Express.Multer.File,
    userId: string,
  ): Promise<MDCCDocument> {
    console.log(`📤 Uploading document for request: ${mdccRequestId}, type: ${folderType}`);
    
    const mdccRequest = await this.mdccRequestRepository.findOne({
      where: { id: mdccRequestId, userId },
    });

    if (!mdccRequest) {
      throw new Error('MDCC request not found');
    }

    console.log('📁 MDCC request found, folder ID:', mdccRequest.oneDriveFolderId);

    // Validate that folder ID exists
    if (!mdccRequest.oneDriveFolderId) {
      throw new Error('OneDrive folder not created for this request. Please recreate the MDCC request.');
    }

    try {
      // Upload to OneDrive
      const fileId = await this.oneDriveService.uploadFileToFolder(
        mdccRequest.oneDriveFolderId,
        file.originalname,
        file.buffer,
        folderType
      );

      console.log('✅ File uploaded to OneDrive, file ID:', fileId);

      // Create share link
      const shareLink = await this.oneDriveService.createShareLink(fileId);
      console.log('✅ Share link created');

      // Save document record
      const document = this.mdccDocumentRepository.create({
        mdccRequestId,
        fileName: file.originalname,
        fileType: file.mimetype,
        fileSize: file.size,
        folderType,
        oneDriveFileId: fileId,
        shareLink,
        uploadedBy: userId,
      });

      const savedDocument = await this.mdccDocumentRepository.save(document);
      console.log('✅ Document record saved to database');
      
      return savedDocument;
    } catch (error) {
      console.error('❌ Error uploading document:', error);
      throw new Error(`Failed to upload document: ${error.message}`);
    }
  }

  async sendDocumentsToCustomer(mdccRequestId: string, userId: string): Promise<string> {
    console.log(`📧 Sending documents to customer for request: ${mdccRequestId}`);
    
    const mdccRequest = await this.mdccRequestRepository.findOne({
      where: { id: mdccRequestId, userId },
      relations: ['documents'],
    });

    if (!mdccRequest) {
      throw new Error('MDCC request not found');
    }

    console.log('📋 Documents count:', mdccRequest.documents.length);

    if (mdccRequest.documents.length === 0) {
      throw new Error('No documents uploaded');
    }

    // Validate folder ID exists
    if (!mdccRequest.oneDriveFolderId) {
      throw new Error('OneDrive folder not available for this request');
    }

    try {
      // Create a folder-level share link for all documents
      const folderShareLink = await this.oneDriveService.createFolderShareLink(mdccRequest.oneDriveFolderId);
      console.log('✅ Folder share link created:', folderShareLink);

      // Update request with share link
      mdccRequest.shareLink = folderShareLink;
      mdccRequest.status = 'sent';
      await this.mdccRequestRepository.save(mdccRequest);

      console.log('✅ MDCC request updated with share link');
      return folderShareLink;
    } catch (error) {
      console.error('❌ Error sending documents to customer:', error);
      throw new Error(`Failed to send documents: ${error.message}`);
    }
  }

  async getMDCCRequestDocuments(mdccRequestId: string, userId: string): Promise<MDCCDocument[]> {
    return await this.mdccDocumentRepository.find({
      where: { 
        mdccRequestId,
        mdccRequest: { userId } 
      },
      order: { createdAt: 'DESC' },
    });
  }

  async deleteDocument(documentId: string, userId: string): Promise<void> {
    const document = await this.mdccDocumentRepository.findOne({
      where: { id: documentId },
      relations: ['mdccRequest'],
    });

    if (!document || document.mdccRequest.userId !== userId) {
      throw new Error('Document not found or access denied');
    }

    // Delete from OneDrive
    await this.oneDriveService.deleteFile(document.oneDriveFileId);

    // Delete from database
    await this.mdccDocumentRepository.delete(documentId);
  }

  // Get MDCC request by split order ID
  async getRequestBySplitOrder(splitOrderId: string, userId: string): Promise<MDCCRequest | null> {
    return await this.mdccRequestRepository.findOne({
      where: { splitOrderId, userId },
      relations: ['documents'],
    });
  }

  // NEW METHOD: Fix existing requests with null folderId
  async fixNullFolderRequests(): Promise<void> {
    const requestsWithNullFolder = await this.mdccRequestRepository.find({
      where: { oneDriveFolderId: null }
    });

    console.log(`🔄 Found ${requestsWithNullFolder.length} requests with null folder ID`);

    for (const request of requestsWithNullFolder) {
      try {
        console.log(`🔧 Fixing request: ${request.id}`);
        const folderId = await this.oneDriveService.createUserFolder(request.userId, request.splitOrderId);
        
        request.oneDriveFolderId = folderId;
        await this.mdccRequestRepository.save(request);
        
        console.log(`✅ Fixed request ${request.id} with folder ID: ${folderId}`);
      } catch (error) {
        console.error(`❌ Failed to fix request ${request.id}:`, error);
      }
    }
  }
}