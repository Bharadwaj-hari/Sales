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

  const renderRoute = (route: Route, level = 0, parentSelected = false) => {
    const hasChildren = route.children?.length > 0;
    const isExpanded = expandedKeys[route.key];
    const selected = selectedKey === route.key;
    const isChild = level > 0;
    const isActiveParent = selectedKey && route.children?.some((child) => child.key === selectedKey);

    return (
      <li key={route.key}>
        <div className="flex w-full items-center">
          {!isChild && (selected || isActiveParent) ? (
            <div className="w-1 bg-coreColorOne rounded-tr-2xl rounded-br-2xl" style={{ minHeight: "40px" }} />
          ) : (
            <div className="w-1" />
          )}

          <div
            className={`flex flex-grow items-center rounded-md py-2 mb-2 cursor-pointer select-none transition-colors font-poppins
              ${!collapsed && "px-3"}
              ${isChild ? "text-xs font-medium ml-4 mr-4" : ""}
              ${(selected || isActiveParent)
                ? isChild
                  ? `bg-[#E6E8E9] text-black ${selectedItemClassName}`
                  : `bg-gradient-to-r from-coreColorOne to-coreColorTwo text-white font-semibold ${collapsed ? "mx-2" : "mr-4 ml-2"} ${selectedItemClassName}`
                : `text-black mx-4 font-semibold ml-2 ${itemClassName}`
              }
            `}
            onClick={() => {
              if (hasChildren) toggleExpand(route.key);
              setSelectedKey(route.key);
              if (!hasChildren) navigate(route.path);
            }}
          >
            {route.icon && (
              <div className="w-5 h-5 mr-2 ml-1 flex-shrink-0">
                {typeof route.icon === "string" ? (
                  <img
                    src={route.icon}
                    className={`w-full h-full object-contain transition duration-200
                      ${(selected || isActiveParent) && !isChild ? "invert brightness-[200%] contrast-[120%]" : ""}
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
                <span className="flex-1 text-[15px] font-normal">{route.label}</span>
                {hasChildren && (
                  <span className="text-sm ml-1">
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
              renderRoute(child, level + 1, selected || isActiveParent)
            )}
          </ul>
        )}
      </li>
    );
  };

  return (
    <div
      className={`h-[calc(100vh-85px)] sticky top-0 transition-all duration-500 rounded-2xl bg-white mx-2 mt-3 flex flex-col ${
        collapsed ? "w-15" : "w-60"
      } ${className}`}
    >
      <button
        className="absolute top-2 right-4 p-1 text-disabled-text z-10"
        onClick={() => setCollapsed(!collapsed)}
      >
        <FaBars />
      </button>

      <div className="flex-1 flex flex-col mt-7 justify-start overflow-y-auto">
        <ul className={`flex flex-col gap-1 ${collapsed ? "mt-8" : "mt-4"}`}>
          {routes.map((route) => renderRoute(route))}
        </ul>
      </div>
    </div>
  );
};

export default Sidebar;
