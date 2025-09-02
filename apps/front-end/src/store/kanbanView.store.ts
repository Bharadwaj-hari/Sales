import { Card, Column, KanbanData } from "../components/common/KanbanView/types";
import { createNewColumn, createTask } from "../Service/kanban.service";
import { create } from "zustand";
import { CreateKanbanColumnData, CreateKanbanTaskData } from "./store.interface";


interface KanbanViewStoreState {
    kanbanData: KanbanData;
    actions: {
        createTask: (createTaskData: CreateKanbanTaskData) => void;
        createColumn: (column: CreateKanbanColumnData) => Promise<any>;
        // updateCard: (cardId: string, updates: Partial<Card>) => void;
        // deleteCard: (cardId: string) => void;
        // updateColumn: (columnId: string, updates: Partial<Column>) => void;
        // deleteColumn: (columnId: string) => void;
        // setData: (data: KanbanData) => void;
    };
}

export const useKanbanStore = create<KanbanViewStoreState>((set, get) => ({
    kanbanData: {
        columns: {},
        columnOrder: [],
        cards: {},
    },
    actions: {
        createTask: async (createTaskData) => {
            const response = await createTask(createTaskData)
            return response
        },
        createColumn: async (createTaskData) => {
            console.log(createTaskData)
            const response = await createNewColumn(createTaskData)
            return response
        }
    },
}));
export const createKbColumn=(props)=>useKanbanStore((state)=>state.actions.createColumn(props))
export const useKanbanData = () => useKanbanStore((state) => state.kanbanData);
export const useKanbanActions = () => useKanbanStore((state) => state.actions);
