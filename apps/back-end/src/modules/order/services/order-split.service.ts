import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { OrderSplit } from '../entity/sub.order.entity';
import { Quote } from '../entity/quote.entity';
import { PaymentDetails } from '../entity/paymentDetails.entity';
import { CreateOrderSplitDto } from '../dto/create-split.dto';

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
    const { originalOrderId, ...orderSplitData } = createOrderSplitDto;

    // Find the original order
    const originalOrder = await this.orderRepository.findOne({
      where: { quote_Id: originalOrderId.toString() },
    });

    if (!originalOrder) {
      throw new NotFoundException(`Order with ID ${originalOrderId} not found`);
    }

    // Create the order split
    const orderSplit = this.orderSplitRepository.create({
      ...orderSplitData,
      originalOrder,
    });

    return await this.orderSplitRepository.save(orderSplit);
  }

  /**
   * Step 2: Attach payment details to a split order
   */
  async addPaymentDetails(
    orderSplitId: number,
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

  async findAllByOrder(orderId: number): Promise<OrderSplit[]> {
    return await this.orderSplitRepository.find({
      where: { 
        originalOrder: { id: orderId },
        isActive: true 

      },
      relations: ['originalOrder'],
      
    });
  }

  async findOne(id: number): Promise<OrderSplit> {
    const orderSplit = await this.orderSplitRepository.findOne({
      where: { id },
      relations: ['originalOrder', 'paymentDetails'],
    });

    if (!orderSplit) {
      throw new NotFoundException(`OrderSplit with ID ${id} not found`);
    }

    return orderSplit;
  }

  async remove(id: number): Promise<void> {
    await this.orderSplitRepository.update(id, { isActive: false });
  }
}
