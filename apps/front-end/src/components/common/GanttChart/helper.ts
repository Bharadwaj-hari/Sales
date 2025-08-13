import { Task } from "gantt-task-react";

export const getStartEndDateForProject = (tasks: Task[], projectId: string): [Date, Date] => {
  const projectTasks = tasks.filter(task => task.project === projectId);
  if (projectTasks.length === 0) return [new Date(), new Date()];

  let start = projectTasks[0].start;
  let end = projectTasks[0].end;

  for (const task of projectTasks) {
    if (task.start < start) start = task.start;
    if (task.end > end) end = task.end;
  }

  return [start, end];
};