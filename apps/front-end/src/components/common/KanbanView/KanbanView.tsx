import React, { useEffect, useState } from 'react';
import {
    DndContext,
    closestCorners,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
    DragEndEvent,
    DragOverlay,
    Active,
} from '@dnd-kit/core';
import {
    SortableContext,
    horizontalListSortingStrategy,
} from '@dnd-kit/sortable';
import KanbanColumn from './KanbanViewColumns';
import KanbanCard from './KanbanCard';
import { generateUniqueId, initialData, sampleAssignees } from './testData';
import KanbanFilters from './KanbanViewFilters';
import AddOrEditColumnModal from './AddOrEditColumnModal';
import { DueDateFilter, Priority } from '../../../constants/kanbanView.config';
import { Assignee, Card, Column, KanbanData } from './types';
import { CreateKanbanColumnData, CreateKanbanTaskData } from '../../../store/store.interface';

interface KanbanBoardProps {
    kanbandata: KanbanData;
    setKanbanData: React.Dispatch<React.SetStateAction<KanbanData>>;
    addColumn: (data: CreateKanbanColumnData) => Promise<any>;
    updateCard: (card: Card) => void;
    addTask: (data: CreateKanbanTaskData) => void;
    updateColumn: (column: Column) => void;
    deleteColumn: (columnId: string) => void;
}

const KanbanBoard: React.FC<KanbanBoardProps> = ({
    kanbandata,
    setKanbanData,
    addColumn,
    updateCard,
    addTask,
    updateColumn,
    deleteColumn,
}) => {

    const [data, setData] = useState<KanbanData>(kanbandata);
    const [isCardModalOpen, setIsCardModalOpen] = useState(false);
    const [selectedCard, setSelectedCard] = useState<Card | null>(null);
    const [isAddColumnModalOpen, setIsAddColumnModalOpen] = useState(false);
    const [columnToEdit, setColumnToEdit] = useState<Column | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterAssignee, setFilterAssignee] = useState<Assignee | null>(null);
    const [activeId, setActiveId] = useState<string | null>(null);
    const [filterPriority, setFilterPriority] = useState<Priority | null>(null);
    const [filterDue, setFilterDue] = useState<DueDateFilter | null>(null);
    const [view, setView] = useState<'card' | 'list' | 'compact'>('card');
    const [tempColumns, setTempColumns] = useState<Record<string, Column>>({});
    const [tempColumnOrder, setTempColumnOrder] = useState<string[]>([]);
    const [tempCardsByColumn, setTempCardsByColumn] = useState<Record<string, Card[]>>({});

    const sensors = useSensors(
        useSensor(PointerSensor),
        useSensor(KeyboardSensor)
    );

    const priorityOptions = Object.values(Priority).map(p => ({ value: p, label: p }));
    const dueOptions = Object.values(DueDateFilter).map(d => ({ value: d, label: d }));

    const findColumn = (id: string) => {
        if (id in data.columns) return data.columns[id];
        return Object.values(data.columns).find(col =>
            col.tasks.some(task => task.id === id)
        );
    };

    const onDragStart = (event: { active: Active }) => {
        setActiveId(event.active.id as string);
    };

    const onDragEnd = (event: DragEndEvent) => {
        const { active, over } = event;
        if (!over || !active) return;

        const activeId = active.id as string;
        const overId = over.id as string;

        const fromColumnId = findColumnContainingCard(activeId, data.columns, tempCardsByColumn);
        const toColumnId = over.data.current?.type === 'column'
            ? over.id as string
            : findColumnContainingCard(overId, data.columns, tempCardsByColumn);

        if (!fromColumnId || !toColumnId) return;

        const fromCards = [
            ...(data.columns[fromColumnId]?.tasks || []),
            ...(tempCardsByColumn[fromColumnId] || [])
        ];
        const toCards = [
            ...(data.columns[toColumnId]?.tasks || []),
            ...(tempCardsByColumn[toColumnId] || [])
        ];

        const draggedCard = fromCards.find(card => card.id === activeId);
        if (!draggedCard) return;

        if (fromColumnId === toColumnId) {
            const oldIndex = fromCards.findIndex(c => c.id === activeId);
            const newIndex = toCards.findIndex(c => c.id === overId);
            if (oldIndex === newIndex || newIndex === -1) return;
        }

        const updatedFromCards = fromCards.filter(c => c.id !== activeId);

        let insertIndex = toCards.findIndex(c => c.id === overId);
        if (insertIndex === -1) insertIndex = toCards.length;

        const updatedToCards = [
            ...toCards.slice(0, insertIndex),
            draggedCard,
            ...toCards.slice(insertIndex),
        ];

        const isFromTemp = activeId.startsWith("temp");

        if (isFromTemp) {
            setTempCardsByColumn(prev => ({
                ...prev,
                [fromColumnId]: updatedFromCards.filter(c => c.id.startsWith("temp")),
                [toColumnId]: updatedToCards.filter(c => c.id.startsWith("temp")),
            }));
        } else {
            setData(prev => ({
                ...prev,
                columns: {
                    ...prev.columns,
                    [fromColumnId]: {
                        ...prev.columns[fromColumnId],
                        tasks: updatedFromCards.filter(c => !c.id.startsWith("temp")),
                    },
                    [toColumnId]: {
                        ...prev.columns[toColumnId],
                        tasks: updatedToCards.filter(c => !c.id.startsWith("temp")),
                    },
                }
            }));
        }
    };

    const findColumnContainingCard = (
        cardId: string,
        dataColumns: Record<string, Column>,
        tempCardsByColumn: Record<string, Card[]>
    ): string | null => {
        for (const colId of Object.keys(dataColumns)) {
            if (dataColumns[colId].tasks.some(c => c.id === cardId)) return colId;
        }
        for (const colId of Object.keys(tempCardsByColumn)) {
            if (tempCardsByColumn[colId]?.some(c => c.id === cardId)) return colId;
        }
        return null;
    };

    const handleAddCard = (columnId: string) => {
        const newCard: Card = {
            id: generateUniqueId(),
            title: 'New Task',
            priority: Priority.LOW,
            dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        };

        setData(prev => {
            const column = prev.columns[columnId];
            const newTasks = [...column.tasks, newCard];
            return {
                ...prev,
                columns: {
                    ...prev.columns,
                    [columnId]: { ...column, tasks: newTasks },
                },
            };
        });

        setSelectedCard(newCard);
        setIsCardModalOpen(true);
    };

    const handleCardClick = (card: Card) => {
        setSelectedCard(card);
        setIsCardModalOpen(true);
    };

    const handleColumnSave = async (columnData: CreateKanbanColumnData) => {
        const newColumnId = generateUniqueId();
        const newColumn: Column = {
            id: newColumnId,
            title: columnData.title,
            wipLimit: columnData.maxTasks,
            tasks: [],
        };

        setTempColumns(prev => ({
            ...prev,
            [columnData.title]: newColumn,
        }));

        setTempColumnOrder(prev => [...prev, columnData.title]);
        setColumnToEdit(null);
        setIsAddColumnModalOpen(false);
    };

    const handleEditColumn = (columnId: string) => {
        setColumnToEdit(data.columns[columnId]);
        setIsAddColumnModalOpen(true);
    };

    const handleDeleteColumn = (columnId: string) => {
        if (window.confirm('Are you sure you want to delete this column and all its cards?')) {
            setData(prev => {
                const newColumnOrder = prev.columnOrder.filter(id => id !== columnId);
                const { [columnId]: _, ...remainingColumns } = prev.columns;
                return {
                    ...prev,
                    columns: remainingColumns,
                    columnOrder: newColumnOrder,
                };
            });
        }
    };

    const filteredCards = (cards: Card[]) => {
        return cards.filter(card => {
            const matchesSearch =
                searchTerm.trim() === '' ||
                card.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                (card.description && card.description.toLowerCase().includes(searchTerm.toLowerCase()));

            const matchesAssignee =
                !filterAssignee || (card.assignees && card.assignees.some(a => a.id === filterAssignee.id));

            const matchesPriority = !filterPriority || card.priority === filterPriority;

            const today = new Date();
            const dueDate = new Date(card.dueDate || '');
            const matchesDue =
                !filterDue ||
                (filterDue === 'Today' && dueDate.toDateString() === today.toDateString()) ||
                (filterDue === 'Upcoming' && dueDate > today) ||
                (filterDue === 'Overdue' && dueDate < today);

            return matchesSearch && matchesAssignee && matchesPriority && matchesDue;
        });
    };

    const assigneeFilterOptions = sampleAssignees.map(assignee => ({
        value: assignee,
        label: assignee.name,
    }));

    const allColumns = { ...data.columns, ...tempColumns };
    const allColumnOrder = [...data.columnOrder, ...tempColumnOrder];

    const activeColumnId = findColumnContainingCard(activeId || '', allColumns, tempCardsByColumn);
    const mergedActiveTasks = activeColumnId ? [
        ...(allColumns[activeColumnId]?.tasks || []),
        ...(tempCardsByColumn[activeColumnId] || [])
    ] : [];
    const filteredActiveTasks = filteredCards(mergedActiveTasks);
    const activeCard = filteredActiveTasks.find(t => t.id === activeId) || null;

    return (
        <div className="p-4 bg-white shadow rounded-lg min-h-screen mt-10 bg-dotted bg-gradient-to-br from-blue-100 via-blue-50">
            <h1 className="text-2xl font-semibold text-zinc-700 mb-6 text-center">Kanban Board</h1>
            <KanbanFilters
                searchTerm={searchTerm}
                setSearchTerm={setSearchTerm}
                filterAssignee={filterAssignee}
                setFilterAssignee={setFilterAssignee}
                filterPriority={filterPriority}
                setFilterPriority={setFilterPriority}
                filterDue={filterDue}
                setFilterDue={setFilterDue}
                assigneeFilterOptions={assigneeFilterOptions}
                priorityOptions={priorityOptions}
                dueOptions={dueOptions}
                view={view}
                setView={setView}
            />

            <DndContext
                sensors={sensors}
                collisionDetection={closestCorners}
                onDragStart={onDragStart}
                onDragEnd={onDragEnd}
            >
                <SortableContext items={allColumnOrder} strategy={horizontalListSortingStrategy}>
                    <div className="flex items-start overflow-x-auto pb-4 custom-scrollbar" style={{ minHeight: 'calc(100vh - 180px)' }}>
                        {allColumnOrder.map(columnId => {
                            const column = allColumns[columnId];
                            const mergedCards = [
                                ...column.tasks,
                                ...(tempCardsByColumn[columnId] || [])
                            ];
                            const columnWithMergedTasks = {
                                ...column,
                                tasks: filteredCards(mergedCards),
                            };
                            return (
                                <KanbanColumn
                                    key={column.id}
                                    column={columnWithMergedTasks}
                                    onCardClick={handleCardClick}
                                    onAddCard={handleAddCard}
                                    onEditColumn={handleEditColumn}
                                    onDeleteColumn={handleDeleteColumn}
                                    allAssignees={sampleAssignees}
                                />
                            );
                        })}
                        <div className="flex-shrink-0 w-80 max-h-full bg-white rounded-lg shadow-md mx-2 my-3 p-2 flex items-center justify-center">
                            <button
                                onClick={() => {
                                    setIsAddColumnModalOpen(true);
                                    setColumnToEdit(null);
                                }}
                                className="w-full py-1 text-center text-coreColorOne hover:bg-blue-50 rounded-md transition-colors duration-200 border-2 border-dashed border-coreColorOne"
                            >
                                + Add New Column
                            </button>
                        </div>
                    </div>
                </SortableContext>
                <DragOverlay>
                    {activeCard ? (
                        <KanbanCard card={activeCard} onClick={() => { }} />
                    ) : null}
                </DragOverlay>
            </DndContext>

            <AddOrEditColumnModal
                isOpen={isAddColumnModalOpen}
                onClose={() => {
                    setColumnToEdit(null);
                    setIsAddColumnModalOpen(false);
                }}
                onSave={handleColumnSave}
                columnToEdit={columnToEdit}
            />
        </div>
    );
};

export default KanbanBoard;
