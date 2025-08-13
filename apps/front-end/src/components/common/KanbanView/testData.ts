import { Priority } from "../../../constants/kanbanView.config";
import { Assignee, KanbanData, Tag } from "./types";

export const generateUniqueId = (): string =>
    Date.now().toString(36) + Math.random().toString(36).substring(2, 9);

export const sampleAssignees: Assignee[] = [
    { id: generateUniqueId(), name: "Alice Smith", avatarUrl: "https://i.pravatar.cc/30?img=1" },
    { id: generateUniqueId(), name: "Bob Johnson", avatarUrl: "https://i.pravatar.cc/30?img=2" },
    { id: generateUniqueId(), name: "Charlie Brown", avatarUrl: "https://i.pravatar.cc/30?img=3" },
];

export const sampleTags: Tag[] = [
    { id: generateUniqueId(), name: "Feature", color: "bg-blue-200 text-blue-800" },
    { id: generateUniqueId(), name: "Bug", color: "bg-red-200 text-red-800" },
    { id: generateUniqueId(), name: "Hot Fix", color: "bg-yellow-200 text-yellow-800" },
    { id: generateUniqueId(), name: "Enhancement", color: "bg-green-200 text-green-800" },
];

export const initialData: KanbanData = {
    columns: {
        "todo": {
            id: "todo",
            title: "To Do",
            wipLimit: 5,
            tasks: [
                {
                    id: "task-1",
                    title: "Design Landing Page",
                    description: "Create a responsive landing page with Figma design.",
                    assignees: [sampleAssignees[0]],
                    dueDate: new Date(Date.now() + 3 * 86400000),
                    priority: Priority.HIGH,
                    tags: [sampleTags[0]],
                    comments: [
                        {
                            id: generateUniqueId(),
                            author: "Alice Smith",
                            text: "We should include testimonials section too.",
                            timestamp: new Date(),
                        },
                    ],
                },
                {
                    id: "task-2",
                    title: "Set up MongoDB Atlas",
                    priority: Priority.MEDIUM,
                    dueDate: new Date(Date.now() - 1),
                    tags: [sampleTags[3]],
                },
            ],
        },
        "in-progress": {
            id: "in-progress",
            title: "In Progress",
            wipLimit: 3,
            tasks: [
                {
                    id: "task-3",
                    title: "Implement Auth Flow",
                    assignees: [sampleAssignees[1], sampleAssignees[2]],
                    priority: Priority.URGENT,
                    dueDate: new Date(Date.now() + 3 * 86400000),
                    tags: [sampleTags[1]],
                    comments: [
                        {
                            id: generateUniqueId(),
                            author: "Bob Johnson",
                            text: "JWT config is done. Just wiring up frontend.",
                            timestamp: new Date(),
                        },
                    ],
                },
            ],
        },
        "review": {
            id: "review",
            title: "Review",
            wipLimit: 2,
            tasks: [
                {
                    id: "task-4",
                    title: "Code Review - Product Service",
                    assignees: [sampleAssignees[2]],
                    priority: Priority.LOW,
                    tags: [],
                    dueDate: new Date(Date.now() + 3 * 8200000),
                    comments: [
                        {
                            id: generateUniqueId(),
                            author: "Charlie Brown",
                            text: "Please check the caching logic again.",
                            timestamp: new Date(),
                        },
                    ],
                    attachments: [
                        {
                            id: generateUniqueId(),
                            name: "ProductService.js",
                            url: "https://your-storage.com/files/ProductService.js",
                        },
                    ],
                },
            ],
        },
        "done": {
            id: "done",
            title: "Done",
            tasks: [
                {
                    id: "task-5",
                    title: "Create Project Repo",
                    assignees: [sampleAssignees[1]],
                    priority: Priority.LOW,
                    dueDate: new Date(Date.now() - 1),
                    tags: [sampleTags[3]],
                },
                {
                    id: "task-6",
                    title: "Integrate Tailwind CSS",
                    assignees: [sampleAssignees[0]],
                    priority: Priority.MEDIUM,
                    dueDate: new Date(Date.now() - 1),
                    tags: [sampleTags[0]],
                },
            ],
        },
    },
    columnOrder: ["todo", "in-progress", "review", "done"],
};
