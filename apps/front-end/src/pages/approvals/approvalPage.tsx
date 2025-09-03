// ApprovalPage.tsx
import React from 'react';
import { useParams } from 'react-router-dom';
import PaymentApproval from './payment';
import LineItemApproval from './LineItemApproval';
import PriceChangeApproval from './priceChange'; // You'll need to create this similarly

const ApprovalPage: React.FC = () => {
  const { id, type } = useParams<{ id: string; type: string }>();
  
  // In a real app, you would fetch approval data based on id
  // and determine the type from the data
  
  const renderApprovalComponent = () => {
    switch(type) {
      case 'payment':
        return <PaymentApproval approvalId={id || ''} />;
      case 'line-item':
        return <LineItemApproval approvalId={id || ''} />;
      case 'price-change':
        return <PriceChangeApproval approvalId={id || ''} />;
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