import React, { useState, useEffect } from "react";
import { FaBars, FaChevronDown, FaChevronRight } from "react-icons/fa";
import { useLocation, useNavigate } from "react-router-dom";

export type Route = {
  key: string;
  path: string;
  label: string;
  icon?: string | React.ReactNode;
  children?: Route[];
};

type SidebarProps = {
  collapsed: boolean;
  setCollapsed: React.Dispatch<React.SetStateAction<boolean>>;
  routes: Route[];
  className?: string;
  itemClassName?: string;
  selectedItemClassName?: string;
};

const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  setCollapsed,
  routes,
  className = "",
  itemClassName = "",
  selectedItemClassName = "",
}) => {
  const [expandedKeys, setExpandedKeys] = useState<Record<string, boolean>>({});
  const [selectedKey, setSelectedKey] = useState<string>("");
  const [tooltip, setTooltip] = useState<{label: string, x: number, y: number} | null>(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    // Highlight correct menu based on current path
    const findActive = (routes: Route[], path: string): { parentKey?: string; childKey?: string } => {
      for (const route of routes) {
        if (route.path === path) return { parentKey: route.key };
        if (route.children) {
          for (const child of route.children) {
            if (child.path === path) return { parentKey: route.key, childKey: child.key };
          }
        }
      }
      return {};
    };

    const { parentKey, childKey } = findActive(routes, location.pathname);
    if (childKey) {
      setExpandedKeys((prev) => ({ ...prev, [parentKey!]: true }));
      setSelectedKey(childKey);
    } else if (parentKey) {
      setSelectedKey(parentKey);
    }
  }, [location.pathname, routes]);

  const toggleExpand = (key: string) => {
    setExpandedKeys((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleMouseEnter = (e: React.MouseEvent, label: string) => {
    if (collapsed) {
      const rect = e.currentTarget.getBoundingClientRect();
      setTooltip({
        label,
        x: rect.right + 10,
        y: rect.top + window.scrollY
      });
    }
  };

  const handleMouseLeave = () => {
    setTooltip(null);
  };

  const renderRoute = (route: Route, level = 0) => {
    const hasChildren = route.children?.length > 0;
    const isExpanded = expandedKeys[route.key];
    const selected = selectedKey === route.key;
    const isChild = level > 0;
    const isActiveParent = selectedKey && route.children?.some((child) => child.key === selectedKey);

    return (
      <li key={route.key}>
        <div className="flex w-full items-center">
          {!isChild && (selected || isActiveParent) ? (
            <div className="w-1 bg-blue-600 rounded-tr-2xl rounded-br-2xl" style={{ minHeight: "40px" }} />
          ) : (
            <div className="w-1" />
          )}

          <div
            className={`flex flex-grow items-center rounded-md py-2 mb-2 cursor-pointer select-none transition-colors
              ${!collapsed && "px-3"}
              ${isChild ? "text-sm ml-4 mr-4" : ""}
              ${(selected || isActiveParent)
                ? isChild
                  ? `bg-gray-100 text-blue-600 ${selectedItemClassName}`
                  : `bg-gradient-to-r from-blue-600 to-blue-700 text-white ${collapsed ? "mx-2" : "mr-4 ml-2"} ${selectedItemClassName}`
                : `text-gray-700 hover:bg-gray-100 mx-4 ml-2 ${itemClassName}`
              }
            `}
            onClick={() => {
              if (hasChildren) {
                toggleExpand(route.key);
              } else {
                setSelectedKey(route.key);
                navigate(route.path);
              }
            }}
            onMouseEnter={(e) => handleMouseEnter(e, route.label)}
            onMouseLeave={handleMouseLeave}
          >
            {route.icon && (
              <div className="w-5 h-5 mr-2 ml-1 flex-shrink-0 flex items-center justify-center">
                {typeof route.icon === "string" ? (
                  <img
                    src={route.icon}
                    className={`w-4 h-4 object-contain transition duration-200
                      ${(selected || isActiveParent) && !isChild ? "invert brightness-200 contrast-125" : ""}
                    `}
                    alt=""
                  />
                ) : (
                  route.icon
                )}
              </div>
            )}

            {!collapsed && (
              <>
                <span className="flex-1 text-sm font-medium">{route.label}</span>
                {hasChildren && (
                  <span className="text-xs ml-1">
                    {isExpanded ? <FaChevronDown /> : <FaChevronRight />}
                  </span>
                )}
              </>
            )}
          </div>
        </div>

        {hasChildren && isExpanded && !collapsed && (
          <ul className="ml-2">
            {route.children.map((child) =>
              renderRoute(child, level + 1)
            )}
          </ul>
        )}
      </li>
    );
  };

  return (
    <>
      <div
        className={`h-screen mt-3 sticky top-0 transition-all duration-300 rounded-r-lg bg-white flex flex-col border-r border-gray-200 ${
          collapsed ? "w-16" : "w-64"
        } ${className}`}
      >
        <button
          className="absolute top-4 right-4 p-1 text-gray-500 hover:text-gray-700 z-10"
          onClick={() => setCollapsed(!collapsed)}
        >
          <FaBars />
        </button>

        <div className="flex-1 flex flex-col mt-12 justify-start overflow-y-auto py-4">
          <ul className="flex flex-col gap-1">
            {routes.map((route) => renderRoute(route))}
          </ul>
        </div>
      </div>

      {/* Tooltip for collapsed items */}
      {tooltip && collapsed && (
        <div 
          className="fixed bg-gray-800 text-white text-sm px-2 py-1 rounded-md shadow-lg z-50"
          style={{
            top: `${tooltip.y}px`,
            left: `${tooltip.x}px`,
          }}
        >
          {tooltip.label}
        </div>
      )}
    </>
  );
};

export default Sidebar;