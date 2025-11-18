// src/services/pdi.service.ts
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { OrderSplit } from '../order/entity/sub.order.entity';
import { MailService } from '../../../src/util/mail/mail.service';

@Injectable()
export class PdiService {
  constructor(
    @InjectRepository(OrderSplit)
    private readonly orderSplitRepository: Repository<OrderSplit>,
    private readonly mailService: MailService,
    // Removed UserService dependency
  ) {}

  async requestPDI(orderSplitId: string, requestedByUserId: string): Promise<OrderSplit> {
    // Find the order split
    const orderSplit = await this.orderSplitRepository.findOne({
      where: { id: orderSplitId },
      relations: ['originalOrder', 'originalOrder.opportunity']
    });

    if (!orderSplit) {
      throw new Error('Order split not found');
    }

    if (orderSplit.PDIRequested) {
      throw new Error('PDI already requested for this order');
    }

    // Hardcoded user email instead of fetching from UserService
    const userEmail = 'haribalbharadwaj@gmail.com'; // You can make this configurable
    const userName = 'System Requester'; // Hardcoded name

    // Update order split with PDI request details
    orderSplit.PDIRequested = true;
    orderSplit.PDIRequestedAt = new Date();
    orderSplit.PDIRequestedBy = userEmail;

    const updatedOrderSplit = await this.orderSplitRepository.save(orderSplit);

    // Send email notification with hardcoded user info
    await this.sendPDIRequestEmail(orderSplit, {
      email: userEmail,
      name: userName
    });

    return updatedOrderSplit;
  }

  private async sendPDIRequestEmail(orderSplit: OrderSplit, requestedBy: { email: string; name: string }): Promise<void> {
    try {
      const emailData = {
        to: 'pdi-team@yourcompany.com', // Replace with actual PDI team email
        cc: [requestedBy.email], // CC the requester
        subject: `PDI Request - Order ${orderSplit.soNumber}`,
        text: this.generatePDIEmailText(orderSplit, requestedBy),
        dynamicData: {
          orderNumber: orderSplit.soNumber,
          customer: orderSplit.originalOrder?.opportunity?.account?.account_name || 'N/A',
          requestedBy: requestedBy.email,
          requestedByFullName: requestedBy.name,
          requestedDate: new Date().toLocaleDateString('en-GB'),
          shipTo: orderSplit.shipTo,
          totalValue: orderSplit.totalValue ? `₹${orderSplit.totalValue.toLocaleString('en-IN')}` : 'N/A',
          quantity: orderSplit.quantity || 'N/A',
          link: `${process.env.FRONTEND_URL}/orders/${orderSplit.id}`,
        }
      };

      await this.mailService.sendMail(emailData);
    } catch (error) {
      console.error('Failed to send PDI request email:', error);
      // Don't throw error here - PDI request should still succeed even if email fails
    }
  }

  private generatePDIEmailText(orderSplit: OrderSplit, requestedBy: { email: string; name: string }): string {
    return `
PDI REQUEST NOTIFICATION

A new Pre-Dispatch Inspection (PDI) has been requested.

Order Details:
---------------
• Order Number: ${orderSplit.soNumber}
• Customer: ${orderSplit.originalOrder?.opportunity?.account?.account_name || 'N/A'}
• Quantity: ${orderSplit.quantity || 'N/A'}
• Total Value: ${orderSplit.totalValue ? `₹${orderSplit.totalValue.toLocaleString('en-IN')}` : 'N/A'}
• Ship To: ${orderSplit.shipTo}

Request Details:
----------------
• Requested By: ${requestedBy.name} (${requestedBy.email})
• Requested Date: ${new Date().toLocaleDateString('en-GB')}
• Requested Time: ${new Date().toLocaleTimeString('en-GB')}

Please proceed with the Pre-Dispatch Inspection for this order.

You can view the order details here: ${process.env.FRONTEND_URL}/orders/${orderSplit.id}

Thank you,
System Automation
    `.trim();
  }

  // Alternative: If you want to use environment variables for email addresses
  private async sendPDIRequestEmailWithEnvVars(orderSplit: OrderSplit, requestedBy: { email: string; name: string }): Promise<void> {
    try {
      const emailData = {
        to: process.env.PDI_TEAM_EMAIL || 'pdi-team@yourcompany.com', // From environment variable
        cc: [process.env.PDI_REQUEST_CC_EMAIL || requestedBy.email], // From environment variable
        subject: `PDI Request - Order ${orderSplit.soNumber}`,
        text: this.generatePDIEmailText(orderSplit, requestedBy),
      };

      await this.mailService.sendMail(emailData);
    } catch (error) {
      console.error('Failed to send PDI request email:', error);
    }
  }

  async getPDIStatus(orderSplitId: string): Promise<{ 
    PDIRequested: boolean; 
    PDIRequestedAt: Date | null; 
    PDIRequestedBy: string | null;
    orderNumber?: string;
  }> {
    const orderSplit = await this.orderSplitRepository.findOne({
      where: { id: orderSplitId },
      select: ['PDIRequested', 'PDIRequestedAt', 'PDIRequestedBy', 'soNumber']
    });

    if (!orderSplit) {
      throw new Error('Order split not found');
    }

    return {
      PDIRequested: orderSplit.PDIRequested,
      PDIRequestedAt: orderSplit.PDIRequestedAt,
      PDIRequestedBy: orderSplit.PDIRequestedBy,
      orderNumber: orderSplit.soNumber
    };
  }

  // Optional: Method to check if PDI can be requested (payment approved)
  async canRequestPDI(orderSplitId: string): Promise<boolean> {
    const orderSplit = await this.orderSplitRepository.findOne({
      where: { id: orderSplitId },
      relations: ['approvals']
    });

    if (!orderSplit) {
      return false;
    }

    // Check if PDI already requested
    if (orderSplit.PDIRequested) {
      return false;
    }

    // Check if there's an approved payment approval
    const hasApprovedPayment = orderSplit.approvals?.some(approval => 
      approval.requestType === 'PAYMENT' && approval.status === 'APPROVED'
    );

    return hasApprovedPayment || false;
  }
}