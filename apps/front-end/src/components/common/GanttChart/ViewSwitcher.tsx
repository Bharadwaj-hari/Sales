import React from "react";
import { ViewMode } from "gantt-task-react";

type ViewSwitcherProps = {
  onViewModeChange: (viewMode: ViewMode) => void;
  onToggleList: (checked: boolean) => void;
  isListVisible: boolean;
};

export const ViewSwitcher: React.FC<ViewSwitcherProps> = ({
  onViewModeChange,
  onToggleList,
  isListVisible,
}) => (
  <div className="flex flex-wrap justify-start items-center gap-6 p-6 bg-white rounded-2xl shadow-md border border-gray-200 mb-6">
    <div className="flex flex-col">
      <label className="text-sm font-medium text-gray-700 mb-2">View Mode</label>
      <select
        onChange={(e) => onViewModeChange(e.target.value as ViewMode)}
        className="px-4 py-2 rounded-md border border-gray-300 bg-white text-sm text-gray-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"
      >
        {Object.values(ViewMode).map((mode) => (
          <option key={mode} value={mode}>
            {mode}
          </option>
        ))}
      </select>
    </div>

    <div className="flex items-center mt-5">
      <input
        type="checkbox"
        checked={isListVisible}
        onChange={(e) => onToggleList(e.target.checked)}
        className="w-5 h-5 bg-gray-200 text-black border border-gray-400 rounded focus:ring-2 focus:ring-offset-1 focus:ring-gray-500 transition-all"
        id="toggle-list"
      />
      <label htmlFor="toggle-list" className="ml-2 text-sm font-medium text-zinc-500  select-none">
        Show Task List
      </label>
    </div>
  </div>

);
