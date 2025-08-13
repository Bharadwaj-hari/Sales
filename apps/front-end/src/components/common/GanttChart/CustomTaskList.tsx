import React from "react";
import { Task } from "gantt-task-react";

type Props = {
  tasks: Task[];
  rowHeight: number;
  rowWidth: string | number;
  onExpanderClick: (task: Task) => void;
  handleAddTask: (parent: Task) => void;
};

const getDepth = (task: Task, tasks: Task[], depth = 0): number => {
  if (!task.project) return depth;
  const parent = tasks.find(t => t.id === task.project);
  if (!parent) return depth;
  return getDepth(parent, tasks, depth + 1);
};

const TaskListTable = ({
  tasks,
  rowHeight,
  rowWidth,
  onExpanderClick,
  handleAddTask
}: Props) => {
  return (
    <div style={{ border: "1px solid #dfe1e5" }}>
      {tasks.map((item, i) => {
        const isProject = item.type === "project";
        const isExpanded = !item.hideChildren;
        const depth = getDepth(item, tasks);
        const indent = 12 + depth * 20;

        return (
          <div
            key={item.id}
            style={{
              height: rowHeight,
              width: rowWidth,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              paddingLeft: indent,
              padding: "0 10px",
              background: i % 2 === 0 ? "#fff" : "#f9fafb",
              borderBottom: "1px solid #eee"
            }}
          >
            <div
              onClick={() => isProject && onExpanderClick(item)}
              style={{ display: "flex", alignItems: "center", flex: 1 }}
              title={item.name.length > 35 ? item.name : ""}
            >
              {isProject && <span style={{ marginRight: 6 }}>{isExpanded ? "▾" : "▸"}</span>}
              <span
                style={{
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  fontWeight: isProject ? 600 : 400,
                  color: isProject ? "#333" : "#555",
                  fontSize: "14px"
                }}
              >
                {item.name}
              </span>
            </div>

            {isProject && (
              <div
                onClick={() => handleAddTask(item)}
                style={{
                  width: 20,
                  height: 20,
                  borderRadius: 4,
                  backgroundColor: "#e5e7eb",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 16,
                  fontWeight: "bold",
                  cursor: "pointer"
                }}
              >
                +
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default TaskListTable;
