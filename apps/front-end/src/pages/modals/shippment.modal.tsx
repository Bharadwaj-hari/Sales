import React, { useState, useRef, useEffect, useMemo } from "react";

// Example: replace with your ShipmentRoutes import
import { ShipmentRoutes, ShipmentRouteDescriptions } from "../../config/salesroutes";

const ShipmentDropdown: React.FC<{
  selected: string;
  setSelected: (val: string) => void;
}> = ({ selected, setSelected }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);

  const routes = Object.entries(ShipmentRoutes);

  // Debounce logic
  useEffect(() => {
    const handler = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(handler);
  }, [search]);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Filtered list
  const filteredRoutes = useMemo(() => {
    if (!debouncedSearch) return routes;
    return routes.filter(([label, value]) =>
      `${label} ${ShipmentRouteDescriptions[value as ShipmentRoutes] || ""}`
        .toLowerCase()
        .includes(debouncedSearch.toLowerCase())
    );
  }, [debouncedSearch, routes]);

  return (
    <div ref={dropdownRef} className="relative inline-block text-left z-10">
      <div>
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          className="inline-flex w-64 justify-between rounded-xl bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-md hover:bg-gray-100"
        >
          {selected
            ? `${selected} - ${ShipmentRouteDescriptions[selected as ShipmentRoutes] || ""}`
            : "Select Shipment Route"}
          <svg
            className={`ml-2 h-5 w-5 text-gray-500 transform transition-transform ${
              isOpen ? "rotate-180" : "rotate-0"
            }`}
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path
              fillRule="evenodd"
              d="M5.23 7.21a.75.75 0 011.06.02L10 11.293l3.71-4.06a.75.75 0 111.08 1.04l-4.25 4.65a.75.75 0 01-1.08 0l-4.25-4.65a.75.75 0 01.02-1.06z"
              clipRule="evenodd"
            />
          </svg>
        </button>
      </div>

      {isOpen && (
        <div className="absolute mt-2 w-72 rounded-xl bg-white shadow-lg ring-1 ring-black ring-opacity-5 animate-fadeIn">
          {/* Search box */}
          <div className="p-2">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search route..."
              className="w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring focus:ring-indigo-300"
            />
          </div>

          <div className="py-1 max-h-56 overflow-y-auto">
            {filteredRoutes.length > 0 ? (
              filteredRoutes.map(([label, value]) => (
                <button
                  key={value}
                  onClick={() => {
                    setSelected(value);
                    setIsOpen(false);
                    setSearch("");
                  }}
                  className={`block w-full px-4 py-2 text-left text-sm ${
                    selected === value
                      ? "bg-indigo-500 text-white"
                      : "text-gray-700 hover:bg-gray-100"
                  }`}
                >
                  {value} - {ShipmentRouteDescriptions[value as ShipmentRoutes] || ""}
                </button>
              ))
            ) : (
              <div className="px-4 py-2 text-sm text-gray-500">No results found</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ShipmentDropdown;
