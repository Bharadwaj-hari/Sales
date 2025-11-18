import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Client } from '@microsoft/microsoft-graph-client';
import { TokenCredentialAuthenticationProvider } from '@microsoft/microsoft-graph-client/authProviders/azureTokenCredentials';
import { ClientSecretCredential } from '@azure/identity';

@Injectable()
export class OneDriveService {
  private graphClient: Client;
  private clientId: string;
  private clientSecret: string;
  private tenantId: string;

  constructor(private configService: ConfigService) {
    this.clientId = this.configService.get<string>('AZURE_CLIENT_ID');
    this.clientSecret = this.configService.get<string>('AZURE_CLIENT_SECRET');
    this.tenantId = this.configService.get<string>('AZURE_TENANT_ID');

    this.initializeGraphClient();
  }

  private initializeGraphClient() {
    const credential = new ClientSecretCredential(
      this.tenantId,
      this.clientId,
      this.clientSecret
    );

    const authProvider = new TokenCredentialAuthenticationProvider(credential, {
      scopes: ['https://graph.microsoft.com/.default'],
    });

    this.graphClient = Client.initWithMiddleware({
      authProvider,
    });
  }

  async createUserFolder(userId: string, mdccRequestId: string): Promise<string> {
    try {
      console.log('🔄 Creating user folder in OneDrive...');
      
      const folderName = `MDCC_${mdccRequestId}_User_${userId}`;
      
      // Development mock mode
      if (process.env.NODE_ENV === 'development') {
        console.log('🔄 Using mock folder creation for development');
        return `mock-folder-${mdccRequestId}`;
      }

      // Create folder in service account's OneDrive root using /me/drive
      const folder = await this.graphClient
        .api('/me/drive/root/children')
        .post({
          name: folderName,
          folder: {},
          '@microsoft.graph.conflictBehavior': 'fail',
        });

      console.log('✅ Main folder created:', folder.id);

      // Create subfolders for each document type
      const subfolders = [
        'Commercial_Invoice',
        'Packing_List',
        'Bill_of_Lading',
        'Certificate_of_Origin',
        'Insurance_Certificate',
        'Quality_Certificate',
        'Manufacturing_Certificate',
        'Shipping_Instructions',
        'Export_Documents',
        'Import_Documents',
        'Other_Documents'
      ];

      for (const subfolder of subfolders) {
        try {
          await this.graphClient
            .api(`/me/drive/items/${folder.id}/children`)
            .post({
              name: subfolder,
              folder: {},
              '@microsoft.graph.conflictBehavior': 'fail',
            });
          console.log(`✅ Subfolder created: ${subfolder}`);
        } catch (subfolderError) {
          console.warn(`⚠️ Failed to create subfolder ${subfolder}:`, subfolderError.message);
          // Continue with other subfolders even if one fails
        }
      }

      return folder.id;
    } catch (error) {
      console.error('❌ Error creating user folder:', error);
      
      // Development fallback - return mock folder ID
      if (process.env.NODE_ENV === 'development') {
        console.log('🔄 Using mock folder ID for development');
        return `mock-folder-${mdccRequestId}`;
      }
      
      throw new Error('Failed to create user folder in OneDrive');
    }
  }

  async uploadFileToFolder(folderId: string, fileName: string, fileBuffer: Buffer, folderName: string): Promise<string> {
    try {
      console.log(`📤 Uploading file to folder: ${folderName}/${fileName}`);
      console.log(`📁 Folder ID: ${folderId}`);
      
      // Validate folderId
      if (!folderId) {
        throw new Error('Folder ID is null or undefined');
      }

      // Development mock mode
      if (folderId.startsWith('mock-folder-') && process.env.NODE_ENV === 'development') {
        console.log('🔄 Using mock file upload for development');
        return `mock-file-${Date.now()}`;
      }

      // First, get the subfolder ID
      const subfolders = await this.graphClient
        .api(`/me/drive/items/${folderId}/children`)
        .get();

      const targetSubfolder = subfolders.value.find((folder: any) => 
        folder.name === folderName && folder.folder
      );

      if (!targetSubfolder) {
        console.warn(`⚠️ Subfolder ${folderName} not found, attempting to create it...`);
        
        // Try to create the subfolder if it doesn't exist
        const newSubfolder = await this.graphClient
          .api(`/me/drive/items/${folderId}/children`)
          .post({
            name: folderName,
            folder: {},
            '@microsoft.graph.conflictBehavior': 'fail',
          });
        
        console.log(`✅ Created missing subfolder: ${folderName}`);
        
        // Upload file to the newly created subfolder
        const uploadedFile = await this.graphClient
          .api(`/me/drive/items/${newSubfolder.id}:/${fileName}:/content`)
          .put(fileBuffer);

        console.log('✅ File uploaded successfully to new subfolder:', uploadedFile.id);
        return uploadedFile.id;
      }

      // Upload file to the existing subfolder
      const uploadedFile = await this.graphClient
        .api(`/me/drive/items/${targetSubfolder.id}:/${fileName}:/content`)
        .put(fileBuffer);

      console.log('✅ File uploaded successfully:', uploadedFile.id);
      return uploadedFile.id;
    } catch (error) {
      console.error('❌ Error uploading file to OneDrive:', error);
      
      // Development fallback
      if (process.env.NODE_ENV === 'development') {
        console.log('🔄 Using mock file ID for development');
        return `mock-file-${Date.now()}`;
      }
      
      throw new Error('Failed to upload file to OneDrive');
    }
  }

  async createShareLink(fileId: string): Promise<string> {
    try {
      console.log('🔗 Creating share link for file:', fileId);
      
      // Validate fileId
      if (!fileId) {
        throw new Error('File ID is null or undefined');
      }
      
      // Development mock mode
      if (fileId.startsWith('mock-file-') && process.env.NODE_ENV === 'development') {
        const mockLink = `https://example.com/mock-share-link/${fileId}`;
        console.log('🔄 Using mock share link for development:', mockLink);
        return mockLink;
      }

      const permission = await this.graphClient
        .api(`/me/drive/items/${fileId}/createLink`)
        .post({
          type: 'view',
          scope: 'anonymous',
          expirationDateTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days expiry
        });

      console.log('✅ Share link created:', permission.link.webUrl);
      return permission.link.webUrl;
    } catch (error) {
      console.error('❌ Error creating share link:', error);
      
      // Development fallback
      if (process.env.NODE_ENV === 'development') {
        return `https://example.com/mock-share-link/${fileId}`;
      }
      
      throw new Error('Failed to create share link');
    }
  }

  async createFolderShareLink(folderId: string): Promise<string> {
    try {
      console.log('🔗 Creating share link for folder:', folderId);
      
      // Validate folderId
      if (!folderId) {
        throw new Error('Folder ID is null or undefined');
      }
      
      // Development mock mode
      if (folderId.startsWith('mock-folder-') && process.env.NODE_ENV === 'development') {
        const mockLink = `https://example.com/mock-folder-share/${folderId}`;
        console.log('🔄 Using mock folder share link for development:', mockLink);
        return mockLink;
      }

      const permission = await this.graphClient
        .api(`/me/drive/items/${folderId}/createLink`)
        .post({
          type: 'view',
          scope: 'anonymous',
          expirationDateTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        });

      console.log('✅ Folder share link created:', permission.link.webUrl);
      return permission.link.webUrl;
    } catch (error) {
      console.error('❌ Error creating folder share link:', error);
      
      // Development fallback
      if (process.env.NODE_ENV === 'development') {
        return `https://example.com/mock-folder-share/${folderId}`;
      }
      
      throw new Error('Failed to create folder share link');
    }
  }

  async getFolderContents(folderId: string): Promise<any[]> {
    try {
      if (!folderId) {
        throw new Error('Folder ID is null or undefined');
      }

      const response = await this.graphClient
        .api(`/me/drive/items/${folderId}/children`)
        .get();

      return response.value;
    } catch (error) {
      console.error('Error getting folder contents:', error);
      throw new Error('Failed to get folder contents');
    }
  }

  async deleteFile(fileId: string): Promise<void> {
    try {
      // Validate fileId
      if (!fileId) {
        throw new Error('File ID is null or undefined');
      }

      // Skip deletion for mock files in development
      if (fileId.startsWith('mock-file-') && process.env.NODE_ENV === 'development') {
        console.log('🔄 Skipping deletion for mock file');
        return;
      }

      await this.graphClient
        .api(`/me/drive/items/${fileId}`)
        .delete();
      
      console.log('✅ File deleted successfully:', fileId);
    } catch (error) {
      console.error('❌ Error deleting file:', error);
      throw new Error('Failed to delete file');
    }
  }

  // Test method to verify connection
  async testConnection(): Promise<any> {
    try {
      console.log('🧪 Testing OneDrive connection...');
      
      // Test by getting the service account's profile
      const me = await this.graphClient
        .api('/me')
        .get();

      console.log('✅ OneDrive Connection Successful');
      console.log('Service Account:', me.displayName, me.mail);

      // Test drive access
      const drive = await this.graphClient
        .api('/me/drive')
        .get();

      console.log('✅ Drive Access Successful');
      console.log('Drive ID:', drive.id);
      console.log('Drive Type:', drive.driveType);

      return {
        success: true,
        serviceAccount: me,
        drive: drive
      };
    } catch (error) {
      console.error('❌ OneDrive Connection Failed:', error);
      throw new Error(`OneDrive connection failed: ${error.message}`);
    }
  }
}