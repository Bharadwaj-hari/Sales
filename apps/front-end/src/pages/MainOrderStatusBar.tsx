import React, { useState, useRef, useCallback, useEffect } from "react";

const stageColors: Record<string, string> = {
  "SO Created": "#F1C21B",
  "In Production": "#0088FF",
  "Payment Received": "#F17400",
  "DO Created": "#65D764",
};

const MainOrderStatusBar = ({ subOrders = [] }) => {
  const [hoveredStage, setHoveredStage] = useState<string | null>(null);
  const [tooltipPosition, setTooltipPosition] = useState({ x: 0, y: 0 });
  const [isHoveringTooltip, setIsHoveringTooltip] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const hoverTimeoutRef = useRef<NodeJS.Timeout>();

  if (!subOrders.length) return null;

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

  const total = subOrders.length;
  const stageEntries = Object.entries(stageGroups);
  const stagePercentages = stageEntries.map(
    ([stage, orders]) => ({
      stage,
      count: orders.length,
      percent: (orders.length / total) * 100,
      orders,
    })
  );

  const calculateTooltipPosition = useCallback((rect: DOMRect) => {
    const viewport = {
      width: window.innerWidth,
      height: window.innerHeight,
      scrollX: window.scrollX,
      scrollY: window.scrollY,
    };

    const tooltip = {
      width: 300,
      height: 200,
    };

    // Start with position below the segment with minimal gap
    let x = rect.left + viewport.scrollX;
    let y = rect.bottom + viewport.scrollY + 2; // Reduced gap to 2px

    // Center the tooltip relative to the segment
    x = x - (tooltip.width - rect.width) / 2;

    // Adjust for right edge
    if (x + tooltip.width > viewport.width + viewport.scrollX) {
      x = viewport.width + viewport.scrollX - tooltip.width - 10;
    }

    // Adjust for left edge
    if (x < viewport.scrollX) {
      x = viewport.scrollX + 10;
    }

    // Adjust for bottom edge - show above if not enough space below
    if (y + tooltip.height > viewport.height + viewport.scrollY) {
      y = rect.top + viewport.scrollY - tooltip.height - 2;
    }

    return { x, y };
  }, []);

  const handleStageHover = (stage: string, event: React.MouseEvent) => {
    // Clear any pending timeout
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
    }
    
    setHoveredStage(stage);
    setIsHoveringTooltip(true);
    const rect = event.currentTarget.getBoundingClientRect();
    const position = calculateTooltipPosition(rect);
    setTooltipPosition(position);
  };

  const handleStageLeave = () => {
    // Add a small delay before hiding to allow moving to tooltip
    hoverTimeoutRef.current = setTimeout(() => {
      if (!isHoveringTooltip) {
        setHoveredStage(null);
      }
    }, 100); // 100ms delay
  };

  const handleTooltipEnter = () => {
    // Clear the timeout when entering tooltip
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
    }
    setIsHoveringTooltip(true);
  };

  const handleTooltipLeave = () => {
    setIsHoveringTooltip(false);
    setHoveredStage(null);
  };

  // Close tooltip when clicking outside or pressing Escape
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        tooltipRef.current && 
        !tooltipRef.current.contains(event.target as Node) &&
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setHoveredStage(null);
        setIsHoveringTooltip(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setHoveredStage(null);
        setIsHoveringTooltip(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
      if (hoverTimeoutRef.current) {
        clearTimeout(hoverTimeoutRef.current);
      }
    };
  }, []);

  // Add invisible bridge between status bar and tooltip
  const bridgeStyle = {
    left: tooltipPosition.x,
    top: tooltipPosition.y - 10, // Position above the tooltip
    width: '300px',
    height: '10px', // Bridge height
  };

  return (
    <>
      <div ref={containerRef} className="w-full bg-gray-100 rounded-full h-3 flex overflow-hidden relative">
        {stagePercentages.map(({ stage, percent }, index) => {
          const isFirst = index === 0;
          const isLast = index === stagePercentages.length - 1;
          
          return (
            <div
              key={stage}
              className="relative h-full group overflow-visible"
              style={{ width: `${percent}%` }}
              onMouseEnter={(e) => handleStageHover(stage, e)}
              onMouseLeave={handleStageLeave}
            >
              <div
                className={`h-full w-full transition-all duration-200 hover:brightness-110 cursor-help ${
                  isFirst ? 'rounded-l-full' : 'rounded-l-none'
                } ${
                  isLast ? 'rounded-r-full' : 'rounded-r-none'
                }`}
                style={{ backgroundColor: stageColors[stage] }}
              ></div>
            </div>
          );
        })}
      </div>

      {/* Invisible bridge between status bar and tooltip */}
      {hoveredStage && stageGroups[hoveredStage] && (
        <div
          className="fixed z-[9998] bg-transparent pointer-events-none"
          style={bridgeStyle}
          onMouseEnter={handleTooltipEnter}
        />
      )}

      {/* Custom Tooltip */}
      {hoveredStage && stageGroups[hoveredStage] && (
        <div
          ref={tooltipRef}
          className="fixed z-[9999] bg-gray-900 text-white rounded-lg shadow-xl border border-gray-700"
          style={{
            left: tooltipPosition.x,
            top: tooltipPosition.y,
            minWidth: '200px',
            maxWidth: '300px',
          }}
          onMouseEnter={handleTooltipEnter}
          onMouseLeave={handleTooltipLeave}
        >
          {/* Tooltip Header */}
          <div className="px-3 py-2 border-b border-gray-700">
            <div className="font-semibold text-sm">{hoveredStage}</div>
            <div className="text-xs text-gray-300 mt-1">
              {stageGroups[hoveredStage].length} of {total} orders
            </div>
          </div>
          
          {/* SO Numbers List - Now scrollable */}
          <div className="max-h-40 overflow-y-auto p-2">
            <div className="text-xs text-gray-400 font-medium mb-2">SO Numbers:</div>
            <ul className="space-y-1">
              {stageGroups[hoveredStage].map((order) => (
                <li 
                  key={order.id} 
                  className="text-white text-xs font-mono bg-gray-800 px-2 py-1 rounded hover:bg-gray-700 transition-colors truncate"
                >
                  {order.soNumber || order.id}
                </li>
              ))}
            </ul>
          </div>

          {/* Close button for better UX */}
          <div className="px-3 py-2 border-t border-gray-700 text-right">
            <button 
              onClick={() => {
                setHoveredStage(null);
                setIsHoveringTooltip(false);
              }}
              className="text-xs text-gray-400 hover:text-white transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default MainOrderStatusBar;