import React from "react";
import { Gantt, Task, ViewMode } from "gantt-task-react";
import "gantt-task-react/dist/index.css";
import TaskListTable from "./CustomTaskList";

interface GanttWrapperProps {
  tasks: Task[];
  viewMode: ViewMode;
  isListVisible: boolean;
  onTaskChange: (task: Task) => void;
  onTaskDelete: (task: Task) => void;
  onProgressChange: (task: Task) => void;
  onClick: (task: Task) => void;
  onSelect: (task: Task, isSelected: boolean) => void;
  onExpanderClick: (task: Task) => void;
  onAddTask: (parent: Task) => void;
}

export const GanttWrapper: React.FC<GanttWrapperProps> = ({
  tasks,
  viewMode,
  isListVisible,
  onTaskChange,
  onTaskDelete,
  onProgressChange,
  onClick,
  onSelect,
  onExpanderClick,
  onAddTask
}) => {
  const getColumnWidth = (view: ViewMode) => {
    switch (view) {
      case ViewMode.Year: return 350;
      case ViewMode.Month: return 300;
      case ViewMode.Week: return 250;
      default: return 105;
    }
  };

  return (
    <Gantt
      tasks={tasks}
      viewMode={viewMode}
      onDateChange={onTaskChange}
      onDelete={onTaskDelete}
      onProgressChange={onProgressChange}
      onClick={onClick}
      onSelect={onSelect}
      onExpanderClick={onExpanderClick}
      listCellWidth={isListVisible ? "290px" : ""}
      columnWidth={getColumnWidth(viewMode)}
      rowHeight={40} 
      
      timeStep={100}
      todayColor="rgba(255,255,255,0.6)"
      TaskListHeader={({ headerHeight }) => (
        <div
          className="flex items-center px-4 font-medium text-gray-700 border border-gray-300"
          style={{ height: headerHeight }}
        >
          Location
        </div>
      )}
      TaskListTable={(props) => <TaskListTable {...props} handleAddTask={onAddTask} />}
    />
  );
};
