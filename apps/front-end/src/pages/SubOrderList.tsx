import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const SubOrdersTable = ({ subOrders = [], masterStatus }) => {
  const navigate = useNavigate();
  const [hoveredRow, setHoveredRow] = useState<string | null>(null);

  const getPaymentStatusStyle = (status: string) => {
    switch (status) {
      case 'Paid':
        return 'text-[#37A936]';
      case 'Payment Pending':
        return 'text-[#F24339]';
      case 'Partial Paid':
        return 'text-[#2E7BFF]';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const handleRowClick = (order: any) => {
    navigate(`/details/${order.id}`, { state: { splitId: order.id } });
  };

  const sortedSubOrders = [...subOrders].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  const getPaymentStatusFromApprovals = (approvals: any[] = []) => {
    const paymentApprovals = approvals.filter(
      (a) => a.requestType?.toLowerCase() === 'payment'
    );

    if (paymentApprovals.length === 0) return '—';

    const allApproved = paymentApprovals.every((a) => a.status === 'APPROVED');
    const allPending = paymentApprovals.every((a) => a.status === 'Pending');
    const hasApproved = paymentApprovals.some((a) => a.status === 'APPROVED');

    if (allApproved) return 'Paid';
    if (hasApproved && !allApproved) return 'Partial Paid';
    if (allPending) return 'Payment Pending';
    return 'Payment Pending';
  };

  // Define all stages in order
  const getAllStages = () => {
    return [
      { stage: 'SO Created', color: '#F1C21B' },
      { stage: 'Payment Received', color: '#F17400' },
      { stage: 'In Production', color: '#0088FF' },
      { stage: 'DO Created', color: '#65D764' }
    ];
  };

  const getCurrentStage = (order: any) => {
    if (order.isDoCreated) return 'DO Created';

    const exceptionalApproved = order.approvals?.some(
      (a: any) =>
        a.requestType?.toLowerCase() === 'exception' &&
        a.status === 'APPROVED'
    );
    if (exceptionalApproved) return 'In Production';

    const paymentApprovals = order.approvals?.filter(
      (a: any) => a.requestType?.toLowerCase() === 'payment'
    );
    const allPaymentApproved =
      paymentApprovals?.length > 0 &&
      paymentApprovals.every((a: any) => a.status === 'APPROVED');
    if (allPaymentApproved) return 'Payment Received';

    return 'SO Created';
  };

  const getStageProgress = (order: any) => {
    const currentStage = getCurrentStage(order);
    const allStages = getAllStages();
    const currentStageIndex = allStages.findIndex(stage => stage.stage === currentStage);
    
    return {
      currentStage,
      currentStageIndex,
      completedStages: allStages.slice(0, currentStageIndex + 1),
      remainingStages: allStages.slice(currentStageIndex + 1),
      allStages
    };
  };

  const getStageColor = (stage: string) => {
    switch (stage) {
      case 'In Production':
        return '#0088FF';
      case 'Payment Received':
        return '#F17400';
      case 'DO Created':
        return '#65D764';
      case 'SO Created':
      default:
        return '#F1C21B';
    }
  };

  return (
    <div className="bg-white p-4 rounded-md shadow-sm border border-gray-200">
      <h3 className="font-medium text-[#0080F7] mb-2">Sub Orders</h3>

      <div className="overflow-x-auto relative">
        <table className="min-w-full divide-y divide-gray-200">
          <thead>
            <tr className="bg-gray-50">
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                SO Number
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Total Quantity
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Payment Status
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Created Date
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Approval Status
              </th>
            </tr>
          </thead>

          <tbody className="bg-white divide-y divide-gray-200 relative">
            {sortedSubOrders.map((order, index) => {
              const totalQty = order.materials?.reduce(
                (sum, m) => sum + (m.quantity || 0),
                0
              );

              const paymentStatus = getPaymentStatusFromApprovals(order.approvals);
              const progress = getStageProgress(order);
              const currentColor = getStageColor(progress.currentStage);

              return (
                <tr
                  key={order.id || index}
                  className="hover:bg-gray-50 cursor-pointer relative"
                  onClick={() => handleRowClick(order)}
                  onMouseEnter={() => setHoveredRow(order.id)}
                  onMouseLeave={() => setHoveredRow(null)}
                >
                  <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900">
                    {order.soNumber || '-'}
                  </td>

                  <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-700">
                    {totalQty || '-'}
                  </td>

                  <td className="px-4 py-3 whitespace-nowrap text-sm">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${getPaymentStatusStyle(
                        paymentStatus
                      )}`}
                    >
                      {paymentStatus}
                    </span>
                  </td>

                  <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-700">
                    {new Date(order.createdAt).toLocaleDateString('en-IN')}
                  </td>

                  <td className="px-4 py-3 whitespace-nowrap text-sm relative">
                    {/* Segmented Progress Bar with decreased width */}
                    <div className="w-32 h-1.5 rounded-full bg-gray-200 flex overflow-hidden">
                      {progress.allStages.map((stage, stageIndex) => {
                        const isCompleted = stageIndex <= progress.currentStageIndex;
                        const isCurrent = stageIndex === progress.currentStageIndex;
                        
                        return (
                          <div
                            key={stage.stage}
                            className={`flex-1 transition-all duration-300 ${
                              stageIndex < progress.allStages.length - 1 ? 'border-r border-white' : ''
                            }`}
                            style={{
                              backgroundColor: isCompleted ? stage.color : '#E5E7EB',
                              opacity: isCurrent ? 1 : isCompleted ? 0.7 : 1
                            }}
                            title={stage.stage}
                          />
                        );
                      })}
                    </div>

                    {/* Hover Tooltip */}
                    {hoveredRow === order.id && (
                      <div
                        className="absolute left-1/2 transform -translate-x-1/2 -top-8 px-3 py-1 rounded text-white text-xs font-medium shadow-md whitespace-nowrap z-10"
                        style={{
                          backgroundColor: currentColor,
                        }}
                      >
                        {progress.currentStage}
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default SubOrdersTable;