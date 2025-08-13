import React, { useEffect, useState } from "react";
import { Task, ViewMode } from "gantt-task-react";
import { getStartEndDateForProject } from "../components/common/GanttChart/helper";
import { ViewSwitcher } from "../components/common/GanttChart/ViewSwitcher";
import { GanttWrapper } from "../components/common/GanttChart/GanttChart";



const sampleData: Task[] = [
    {
        id: "loc-1",
        name: "Falta Plant",
        start: new Date("2025-06-01"),
        end: new Date("2025-06-30"),
        type: "project" as const,
        progress: 0,
        hideChildren: false,
        styles: {
            backgroundColor: "#625f62",             // Solid color for bar
            backgroundSelectedColor: "#625f62",     // Same solid color for selected state
            progressColor: "#8e24aa",               // Optional: progress bar color
            progressSelectedColor: "#8e24aa",
        },
    },
    {
        id: "order-1",
        name: "Sterling (20005023) - 101.6MW",
        start: new Date("2025-06-01"),
        end: new Date("2025-06-15"),
        type: "task" as const,
        progress: 80,
        project: "loc-1",
        styles: {
            backgroundColor: "#7fb8f4",
            progressColor: "#0056b3",
        },
    },
    {
        id: "order-2",
        name: "Company-1 (10014559) - 3.84MW",
        start: new Date("2025-06-03"),
        end: new Date("2025-06-06"),
        type: "task" as const,
        progress: 50,
        project: "loc-1",
        styles: {
             backgroundColor: "#7fb8f4",
            progressColor: "#0056b3",
        },
    },
    {
        id: "order-3",
        name: "Company-2 (20005329) - 12.75MW",
        start: new Date("2025-06-08"),
        end: new Date("2025-06-12"),
        type: "task" as const,
        progress: 25,
        project: "loc-1",
        styles: {
            backgroundColor: "#7fb8f4",
            progressColor: "#0056b3",
        },
    },
    {
        id: "loc-2",
        name: "Chennai Plant",
        start: new Date("2025-07-01"),
        end: new Date("2025-07-30"),
        type: "project" as const,
        progress: 0,
        hideChildren: false,
        styles: {
            backgroundColor: "#625f62ff", // Lavender for plant
            progressColor: "#8e24aa",
        },
    },
    {
        id: "order-4",
        name: "Company-3 (10014752) - 23.77MW",
        start: new Date("2025-07-02"),
        end: new Date("2025-07-10"),
        type: "task" as const,
        progress: 90,
        project: "loc-2",
        styles: {
             backgroundColor: "#7fb8f4",
            progressColor: "#0056b3",
        },
    },
    {
        id: "order-5",
        name: "Company-4 (10014863) - 24.85MW",
        start: new Date("2025-07-12"),
        end: new Date("2025-07-22"),
        type: "task" as const,
        progress: 65,
        project: "loc-2",
        styles: {
             backgroundColor: "#7fb8f4",
            progressColor: "#0056b3",
        },
    },
];


const GanttExample = () => {
    const [tasks, setTasks] = useState<Task[]>(sampleData);
    const [viewMode, setViewMode] = useState<ViewMode>(ViewMode.Week);
    const [showList, setShowList] = useState(true);


    const updateTask = (updated: Task) => {
        const newTasks = tasks.map(task =>
            task.id === updated.id ? updated : task
        );

        if (updated.project) {
            const [start, end] = getStartEndDateForProject(newTasks, updated.project);
            const index = newTasks.findIndex(task => task.id === updated.project);
            if (index !== -1) {
                newTasks[index] = { ...newTasks[index], start, end };
            }
        }

        setTasks(newTasks);
    };

    const deleteTask = (task: Task) => {
        if (confirm(`Delete ${task.name}?`)) {
            setTasks(tasks.filter(t => t.id !== task.id));
        }
    };

    const handleAddTask = (parent: Task) => {
        const now = new Date();
        const newTask: Task = {
            id: Date.now().toString(),
            name: "New Order",
            type: "task",
            start: now,
            end: new Date(now.getTime() + 3 * 86400000),
            progress: 0,
            project: parent.id
        };
        setTasks(prev => [...prev, newTask]);
    };

    return (
        <div className="bg-white min-h-screen">
            <ViewSwitcher
                onViewModeChange={setViewMode}
                onToggleList={setShowList}
                isListVisible={showList}
            />

            <GanttWrapper
                tasks={tasks}
                viewMode={viewMode}
                isListVisible={showList}
                onTaskChange={updateTask}
                onTaskDelete={deleteTask}
                onProgressChange={updateTask}
                onClick={(task) => console.log("Clicked:", task)}
                onSelect={(task, selected) => console.log(task.name, selected)}
                onExpanderClick={(task) => {
                    setTasks(tasks.map(t =>
                        t.id === task.id ? { ...t, hideChildren: !t.hideChildren } : t
                    ));
                }}
                onAddTask={handleAddTask}
            />
        </div>
    );
};

export default GanttExample;
