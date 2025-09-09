import React from 'react';
import { useNavigate } from 'react-router-dom';

const SubOrdersTable = ({subOrders}) => {
  // Sub orders data
//   const subOrders = [
//     { soNumber: '00016509-1', totalQuantity: 50, paymentStatus: 'Paid', deliveryDate: '12/08/2025', status: '' },
//     { soNumber: '00016509-2', totalQuantity: 50, paymentStatus: 'Payment Pending', deliveryDate: '•', status: '10/08/2025' },
//     { soNumber: '00016509-3', totalQuantity: 50, paymentStatus: 'Partial Paid', deliveryDate: '09/08/2025', status: '' }
//   ];

  // Function to determine payment status styling
  const getPaymentStatusStyle = (status) => {
    switch (status) {
      case 'Paid':
        return 'bg-green-100 text-green-800';
      case 'Payment Pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'Partial Paid':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const navigate=useNavigate();

  const handleRowClick = (order) => {
    navigate(`/details/${order.id}`,{
      state: { splitId:order.id }, // ✅ state passed
    });
  };

  return (
    <div className="bg-white p-4 rounded-md shadow-sm border border-gray-200">
      <h3 className="font-medium text-blue-800 mb-4 text-lg">Sub Orders</h3>
      
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead>
            <tr className="bg-gray-50">
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">SO Number</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total Quantity</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Payment Status</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Delivery date</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {subOrders.map((order, index) => (
              <tr key={index} className="hover:bg-gray-50" onClick={(e) => {handleRowClick(order)}}>
                <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900">{order.soNumber||"-"}</td>
                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-700">{order.quantity}</td>
                <td className="px-4 py-3 whitespace-nowrap text-sm">
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${getPaymentStatusStyle(order.paymentStatus)}`}>
                    {/* {order.paymentStatus} */}
                  </span>
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-700">
                  {order.deliveryDate === '•' ? (
                    <span className="text-gray-400">•</span>
                  ) : (
                    order.deliveryDate
                  )}
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-700">{order.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default SubOrdersTable;