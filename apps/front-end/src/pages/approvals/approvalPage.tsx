// ApprovalPage.tsx
import React from 'react';
import { useParams } from 'react-router-dom';
import PaymentApproval from './payment';
import LineItemApproval from './LineItemApproval';
import PriceChangeApproval from './priceChange'; // You'll need to create this similarly
import EditDeliveryItems from './editDelivery';
import EditMainOrder from './EditMainOrder';

const ApprovalPage: React.FC = () => {
  const { id, type } = useParams<{ id: string; type: string }>();
  
  // In a real app, you would fetch approval data based on id
  // and determine the type from the data
  
  const renderApprovalComponent = () => {
    switch(type) {
      case 'payment':
        return <PaymentApproval approvalId={id || ''} orderId={''} customer={''} orderAmount={''} paymentRefNo={''} paymentDate={''} paymentMethod={''} lcNumber={''} lcAmount={''} bgNumber={''} bgAmount={''} validFrom={''} validTo={''} />;
      case 'line-item':
        case 'line-item-update':
        return <LineItemApproval approvalId={id || ''} orderId={''} customer={''} orderDate={''} totalValue={''} crdd={''} salesPerson={''} requestedBy={''} quantity={''} customerName={''} productCode={''} productName={''} oldQuantity={''} newQuantity={''} lcNumber={''} lcAmount={''} lcDate={''} lcExpiryDate={''} />;
      case 'price-change':
        return <PriceChangeApproval approvalId={id || ''} />;
       case 'delivery-change':
        return <EditDeliveryItems  />;
         case 'mainOrder':
        return <EditMainOrder/>;
      default:
        return <div>Unknown approval type</div>;
    }
  };

  return (
    <div>
      {renderApprovalComponent()}
    </div>
  );
};

export default ApprovalPage;