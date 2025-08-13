import React, { useState, useRef, useLayoutEffect } from "react";
import { createPortal } from "react-dom";

type TooltipProps = {
  title: string;
  content: string;
  children: React.ReactNode;
};

const Tooltip: React.FC<TooltipProps> = ({ title, content, children }) => {
  const [visible, setVisible] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0, width: 0 });
  const triggerRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (visible && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      setCoords({
        top: rect.bottom + window.scrollY,
        left: rect.left + rect.width / 2 + window.scrollX,
        width: rect.width,
      });
    }
  }, [visible]);

  return (
    <>
      <div
        ref={triggerRef}
        className="inline-block"
        onMouseEnter={() => setVisible(true)}
        onMouseLeave={() => setVisible(false)}
        onFocus={() => setVisible(true)}
        onBlur={() => setVisible(false)}
        tabIndex={0}
        style={{ outline: "none" }}
      >
        {children}
      </div>
      {visible &&
        createPortal(
          <div
            className="fixed z-50"
            style={{
              top: coords.top + 12,
              left: coords.left,
              transform: "translateX(-10%)",
              fontFamily: "'Arial', sans-serif",
              pointerEvents: "none",
            }}
            role="tooltip"
          >
            <div className="tooltip-bubble w-72 max-w-xs p-4 rounded-lg relative">
              {/* Arrow */}
              <span
                className="tooltip-arrow"
                data-position="bottom"
                style={{ position: "absolute", left: "10%", top: -8,  }}
              />
              <h3 className="mb-3 text-[16px] font-semibold text-[#4B4B4B]">{title}</h3>
              <p className="text-[14px] text-[#4B4B4B]">{content}</p>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};

export default Tooltip;
