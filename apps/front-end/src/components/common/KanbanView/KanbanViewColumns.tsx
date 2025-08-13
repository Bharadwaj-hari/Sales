import React, { useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import KanbanCard from './KanbanCard';
import AddOrEditTaskModal from './AddOrEditTask';
import { Card, KanbanColumnProps } from './types';
import { Priority } from 'constants/kanbanView.config';



const KanbanColumn: React.FC<KanbanColumnProps> = ({
    column,
    onCardClick,
    onAddCard,
    onEditColumn,
    onDeleteColumn,
    allAssignees
}) => {
    const cards = column.tasks;
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id: column.id });

    const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
    const [taskToEdit, setTaskToEdit] = useState<Card | null>(null);
    const [activeColumnId, setActiveColumnId] = useState<string>('');
    const [tempCardsByColumn, setTempCardsByColumn] = useState<Record<string, Card[]>>({});

    const { setNodeRef: setDroppableNodeRef, isOver } = useDroppable({
        id: column.id,
        data: { type: 'column' },
    });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        zIndex: isDragging ? 10 : 'auto',
        opacity: isDragging ? 0.7 : 1,
    };
    const handleSaveTask = (task: Card | Omit<Card, 'id'>) => {
        if ('id' in task) {
            // Here you would update an existing task (optional in demo)
        } else {
            const newCard: Card = {
                id: `temp-${Date.now()}`, // temporary ID
                title: task.title,
                priority: task.priority,
                dueDate: task.dueDate,
                description: task.description
            };

            setTempCardsByColumn(prev => ({
                ...prev,
                [activeColumnId]: [...(prev[activeColumnId] || []), newCard],
            }));
        }

        setIsTaskModalOpen(false);
        setTaskToEdit(null);
    };


    const [showMenu, setShowMenu] = useState(false);
    const isWIPExceeded = column.wipLimit && cards.length > column.wipLimit;

    const mergedCards = [
        ...column.tasks,
        ...(tempCardsByColumn[column.id] || [])
    ];


    return (
        <div
            ref={setNodeRef}
            style={style}
            className="flex flex-col w-80 bg-transparent flex-shrink-0 mx-3 my-4"
        >
            {/* Column Header */}
            <div
                className={`relative p-2 px-5 rounded-lg shadow bg-white border flex items-center justify-between ${isWIPExceeded ? 'border-red-300 bg-red-100' : 'border-gray-200'
                    }`}
            >
                <div className="flex items-center gap-2">
                    {/* Only title is draggable */}
                    <h3
                        className="text-[17px] font-bold text-gray-800 truncate cursor-grab"
                        {...attributes}
                        {...listeners}
                    >
                        {column.title}
                    </h3>
                    <span
                        className={`text-sm font-semibold px-2 py-1 w-7 text-center rounded ${isWIPExceeded ? 'bg-red-500 text-white' : 'bg-blue-100 text-coreColorOne'
                            }`}
                    >
                        {cards.length}
                    </span>
                </div>

                <div className="flex items-center gap-1">
                    {/* Add Card Button */}
                    <button
                        onClick={() => setIsTaskModalOpen(true)}
                        className="p-1 rounded bg-blue-100 hover:bg-blue-100 text-coreColorOne"
                        title="Add Card"
                    >
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                            <path d="M10 5a1 1 0 011 1v3h3a1 1 0 110 2h-3v3a1 1 0 11-2 0v-3H6a1 1 0 110-2h3V6a1 1 0 011-1z" />
                        </svg>
                    </button>

                    {/* Menu Button */}
                    <div className="relative">
                        <button
                            onClick={(e) => {
                                e.stopPropagation(); // prevent drag trigger
                                setShowMenu((prev) => !prev);
                            }}
                            className="p-1 rounded hover:bg-gray-200 text-coreColorOne bg-blue-100 mt-1"
                            title="More options"
                        >
                            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                                <path d="M10 4a2 2 0 110 4 2 2 0 010-4zm0 4a2 2 0 110 4 2 2 0 010-4zm0 4a2 2 0 110 4 2 2 0 010-4z" />
                            </svg>
                        </button>

                        {showMenu && (
                            <div className="absolute right-0 mt-2 w-32 bg-white border border-gray-200 rounded shadow z-20">
                                <button
                                    onClick={() => {
                                        setShowMenu(false);
                                        onEditColumn(column.id);
                                    }}
                                    className="w-full px-4 py-2 text-left text-sm hover:bg-gray-100"
                                >
                                    Edit
                                </button>
                                <button
                                    onClick={() => {
                                        setShowMenu(false);
                                        onDeleteColumn(column.id);
                                    }}
                                    className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50"
                                >
                                    Delete
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Space between header and cards */}
            <div className="h-2" />

            {/* Cards Section */}
            <div
                ref={setDroppableNodeRef}
                className={`flex-grow overflow-y-auto px-1 space-y-2 ${isOver ? 'bg-blue-50 rounded-md' : ''}`}
            >
                <SortableContext items={mergedCards.map((card) => card.id)} strategy={verticalListSortingStrategy}>
                    {mergedCards.map((card) => (
                        <KanbanCard
                            key={card.id}
                            card={card}
                            onClick={(card) => {
                                setTaskToEdit(card);
                                setActiveColumnId(column.id);
                                setIsTaskModalOpen(true);
                            }}
                        />))}
                        
                </SortableContext>
            </div>

            <div className="mt-1">
                <button
                    onClick={() => {
                        setTaskToEdit(null); // this makes it an add flow
                        setActiveColumnId(column.id);
                        setIsTaskModalOpen(true);
                    }}
                    className="w-full py-2 text-center bg-blue-50 text-coreColorOne hover:bg-blue-50 rounded-md transition-transform duration-200 transform hover:scale-105"
                >
                    + Add Task
                </button>
            </div>

            <AddOrEditTaskModal
                isOpen={isTaskModalOpen}
                onClose={() => {
                    setIsTaskModalOpen(false);
                    setTaskToEdit(null);
                }}
                onSave={handleSaveTask}
                taskToEdit={taskToEdit}
                columnId={activeColumnId}
                availableAssignees={allAssignees}
            />
        </div>
    );
};

export default KanbanColumn;
