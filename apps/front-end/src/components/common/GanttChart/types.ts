import { Task as GanttTask, ViewMode } from "gantt-task-react";

export interface CustomTask extends GanttTask {
  lineId?: string;
  customer?: string;
  capacity?: number;
}

export interface ReusableGanttProps {
  tasks: CustomTask[];
  viewMode: ViewMode;
  onTaskChange: (task: CustomTask) => void;
  onTaskDelete: (task: CustomTask) => void;
  onProgressChange: (task: CustomTask) => void;
  onClick: (task: CustomTask) => void;
  onSelect: (task: CustomTask, isSelected: boolean) => void;
  onExpanderClick: (task: CustomTask) => void;
  isListExpanded?: boolean;
  TaskListHeader?: React.FC<{ headerHeight: number }>;
  TaskListTable?: React.FC<any>;
}