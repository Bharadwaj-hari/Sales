import React from "react";

const SectionHeader: React.FC<{ icon: React.ReactNode; title: string; action?: React.ReactNode }> = ({
  icon,
  title,
  action,
}) => (
  <div className="flex justify-between items-center mb-6 pb-3 border-b border-gray-200">
    <div className="flex items-center gap-3">
      <div className="p-2 bg-blue-50 rounded-lg text-blue-600">{icon}</div>
      <h2 className="text-xl font-semibold text-gray-800">{title}</h2>
    </div>
    {action}
  </div>
);

export default SectionHeader;
