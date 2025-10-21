import React, { useState, useRef, useCallback } from "react";

const stageColors: Record<string, string> = {
  "SO Created": "#F1C21B",
  "In Production": "#0088FF",
  "Payment Received": "#F17400",
  "DO Created": "#65D764",
};

const MainOrderStatusBar = ({ subOrders = [] }) => {
  const [hoveredOrder, setHoveredOrder] = useState<any | null>(null);
  const [tooltipPosition, setTooltipPosition] = useState({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);

  // Show default gray bar when no subOrders
  if (!subOrders.length) {
    return (
      <div className="w-full bg-gray-300 rounded-full h-3 flex overflow-hidden relative">
        <div 
          className="w-full h-full bg-gray-300"
          title="No split orders created"
        />
      </div>
    );
  }

  const getApprovalStatusLabel = (order: any) => {
    if (order.isDoCreated) return "DO Created";
    const exceptionalApproved = order.approvals?.some(
      (a: any) => a.requestType?.toLowerCase() === "exception" && a.status === "APPROVED"
    );
    if (exceptionalApproved) return "In Production";
    const paymentApprovals = order.approvals?.filter(
      (a: any) => a.requestType?.toLowerCase() === "payment"
    );
    const allPaymentApproved = paymentApprovals?.length > 0 &&
      paymentApprovals.every((a: any) => a.status === "APPROVED");
    if (allPaymentApproved) return "Payment Received";
    return "SO Created";
  };

  // Group orders by stage
  const stageGroups: Record<string, any[]> = {};
  subOrders.forEach((order) => {
    const stage = getApprovalStatusLabel(order);
    if (!stageGroups[stage]) stageGroups[stage] = [];
    stageGroups[stage].push(order);
  });

  const totalOrders = subOrders.length;

  const calculateTooltipPosition = useCallback((rect: DOMRect) => {
    let x = rect.left + window.scrollX;
    let y = rect.bottom + window.scrollY + 5;
    const tooltipWidth = 200;
    if (x + tooltipWidth > window.innerWidth + window.scrollX) {
      x = window.innerWidth + window.scrollX - tooltipWidth - 10;
    }
    return { x, y };
  }, []);

  const handleOrderHover = (order: any, event: React.MouseEvent) => {
    setHoveredOrder(order);
    const rect = event.currentTarget.getBoundingClientRect();
    setTooltipPosition(calculateTooltipPosition(rect));
  };

  const handleOrderLeave = () => {
    setHoveredOrder(null);
  };

  return (
    <>
      <div
        ref={containerRef}
        className="w-full bg-gray-100 rounded-full h-3 flex overflow-hidden relative"
      >
        {Object.entries(stageGroups).map(([stage, orders]) => {
          const stageWidthPercent = (orders.length / totalOrders) * 100;

          return (
            <div key={stage} className="flex h-full" style={{ width: `${stageWidthPercent}%` }}>
              {orders.map((order, index) => (
                <div
                  key={order.id || index}
                  className="h-full cursor-help transition-all duration-200 hover:brightness-110"
                  style={{ width: `${100 / orders.length}%`, backgroundColor: stageColors[stage] }}
                  onMouseEnter={(e) => handleOrderHover({ ...order, stage }, e)}
                  onMouseLeave={handleOrderLeave}
                ></div>
              ))}
            </div>
          );
        })}
      </div>

      {/* Tooltip */}
      {hoveredOrder && (
        <div
          ref={tooltipRef}
          className="fixed z-[9999] bg-gray-900 text-white rounded-lg shadow-xl border border-gray-700 p-3"
          style={{
            left: tooltipPosition.x,
            top: tooltipPosition.y,
            minWidth: '180px',
          }}
        >
          <div className="text-xs text-gray-300 mt-1 flex justify-between">
            <span className="font-mono">{hoveredOrder.soNumber || hoveredOrder.id}:</span>
              <span className="font-semibold">{hoveredOrder.stage}</span>
          </div>
        </div>
      )}
    </>
  );
};

export default MainOrderStatusBar;