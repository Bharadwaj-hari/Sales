import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { OrderSplit } from '../entity/sub.order.entity';
import { Quote } from '../entity/quote.entity';
import { PaymentDetails } from '../entity/paymentDetails.entity';
import { CreateOrderSplitDto } from '../dto/create-split.dto';
import { v4 as uuidv4 } from 'uuid';
import { createSaleSOrder } from 'src/util/extended/SalesOrder/api.createSo';
import { updateSoDetailsR2R3 } from 'src/util/extended/SalesOrder/api.updateSO';

@Injectable()
export class OrderSplitService {
  constructor(
    @InjectRepository(OrderSplit)
    private orderSplitRepository: Repository<OrderSplit>,

    @InjectRepository(Quote)
    private orderRepository: Repository<Quote>,

    @InjectRepository(PaymentDetails)
    private paymentDetailsRepository: Repository<PaymentDetails>,
  ) {}

  /**
   * Step 1: Create a split order
   */
  async createOrderSplit(createOrderSplitDto: CreateOrderSplitDto): Promise<OrderSplit> {
    const { originalOrderId,additionalDetails,salesPerson, accountInfo, ...orderSplitData } = createOrderSplitDto;

    // Find the original order
    const originalOrder = await this.orderRepository.findOne({
      where: { quote_Id: originalOrderId.toString() },
    });

    if (!originalOrder) {
      throw new NotFoundException(`Order with ID ${originalOrderId} not found`);
    }

    // Create the order split
    const orderSplit = this.orderSplitRepository.create({
      id: uuidv4(),
      ...orderSplitData,
         accountInfo,
       salesPerson,
      requestedDeliveryDate: additionalDetails?.requestedDeliveryDate,
      incotermsClassification: additionalDetails?.incotermsClassification,
      originalOrder,
      
    });

    
    console.log("req addtional ",additionalDetails)
    let {response}= await this.placeOrderFromRequest({
      originalOrderId,
      shipFrom:createOrderSplitDto.shipFrom,
      shipTo:createOrderSplitDto.shipTo,
      billTo:createOrderSplitDto.billTo,
      paymentTerm:createOrderSplitDto.paymentTerm,
      materials:createOrderSplitDto.materials,
      additionalDetails: additionalDetails,
      accountInfo: createOrderSplitDto.accountInfo 
    })
 
     console.log(response)
     //updateSoDetailsR2R3(response?.d.SalesOrder, ' ');
    return await this.orderSplitRepository.save({soNumber:response?.d.SalesOrder,...orderSplit});
  }


 private async placeOrderFromRequest(reqBody: any) {
  const {
    originalOrderId,
    shipFrom,
    shipTo,
    billTo,
    paymentTerm,
    comments,
    materials,
    additionalDetails
  } = reqBody;

  // Convert incoming materials into SAP format
  const to_Item = materials.map((m) => ({
    "Material": m.materialCode,
    "RequestedQuantity": m.quantity.toString(),
    "RequestedQuantityUnit": "EA",
    "ProductionPlant": shipFrom || "1001",
    "Amount": (m.pricePerWp).toString(),
    "Currency": "INR",
    "Description": m.description || ""
  }));
  console.log("addtioal details",additionalDetails)
  // Build SAP payload with additional details
  const payload = {
    "SalesOrderType": "ZTES",
    "SalesOrganization": "IN01",
    "DistributionChannel": "DI",
    "OrganizationDivision": "CD",
    "SalesGroup": additionalDetails?.salesGroup || "A01",
    "SalesOffice": additionalDetails?.salesOffice || "I001",
    "SoldToParty": shipTo,
    "PurchaseOrderByShipToParty": billTo,
    "SDDocumentReason": additionalDetails?.sdDocumentReason || "A01",
    "PurchaseOrderByCustomer": "TEST",
    "CustomerPurchaseOrderDate": new Date().toISOString().split("T")[0],
    "TransactionCurrency": "INR",
    "PricingDate": new Date().toISOString().split("T")[0],
    "RequestedDeliveryDate": additionalDetails?.requestedDeliveryDate || new Date().toISOString().split("T")[0],
    "ShippingCondition": additionalDetails?.shippingCondition || "01",
    "CompleteDeliveryIsDefined": additionalDetails?.completeDeliveryIsDefined || false,
    "IncotermsClassification": additionalDetails?.incotermsClassification || "EXW",
    "CustomerPaymentTerms": paymentTerm,
    "PriceListType": additionalDetails?.priceListType || "01",
    "to_Item": to_Item,
    // 
    
    // "CustomerComment": comments || ""
  };
console.log('SO payload',payload);
  return await createSaleSOrder(payload);
}
  /**
   * Step 2: Attach payment details to a split order
   */
  async addPaymentDetails(
    orderSplitId: string,
    paymentDetailsDto: Partial<PaymentDetails>,
  ): Promise<PaymentDetails> {
    const orderSplit = await this.orderSplitRepository.findOne({
      where: { id: orderSplitId },
    });

    if (!orderSplit) {
      throw new NotFoundException(`OrderSplit with ID ${orderSplitId} not found`);
    }

    const paymentDetails = this.paymentDetailsRepository.create({
      ...paymentDetailsDto,
      orderSplit,
    });

    return await this.paymentDetailsRepository.save(paymentDetails);
  }

 async findAllByOrder(orderId: string): Promise<OrderSplit[]> {
  const numericOrderId = Number(orderId); // convert string -> number

  return await this.orderSplitRepository.find({
    where: { 
      originalOrder: { id: numericOrderId },
      isActive: true 
    },
    relations: ['originalOrder'],
  });
}



  async findOne(id: string): Promise<OrderSplit> {
    const orderSplit = await this.orderSplitRepository.findOne({
      where: { id },
      relations: ['originalOrder', 'paymentDetails'],
    });

    if (!orderSplit) {
      throw new NotFoundException(`OrderSplit with ID ${id} not found`);
    }

    return orderSplit;
  }

  async remove(id: string): Promise<void> {
    await this.orderSplitRepository.update(id, { isActive: false });
  }
}
