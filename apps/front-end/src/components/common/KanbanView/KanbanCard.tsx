// src/components/Kanban/KanbanCard.tsx

import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { format } from 'date-fns';
import Chip from '../Chip/Chip';
import AssigneeDisplay from './KanbanView.assigneeDisplay';
import Tag from '../Chip/Chip';
import { Priority } from 'constants/kanbanView.config';
import { Card } from './types';

interface KanbanCardProps {
    card: Card;
    onClick: (card: Card) => void;
}

const KanbanCard: React.FC<KanbanCardProps> = ({ card, onClick }) => {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id: card.id });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        zIndex: isDragging ? 10 : 'auto',
        opacity: isDragging ? 0.7 : 1,
    };

    const getPriorityColor = (priority: string, baseOnly = false) => {
        switch (priority?.toLowerCase()) {
            case 'urgent':
                return baseOnly ? 'rose' : 'bg-rose-600';
            case 'high':
                return baseOnly ? 'red' : 'bg-red-500';
            case 'medium':
                return baseOnly ? 'yellow' : 'bg-yellow-400';
            case 'low':
                return baseOnly ? 'green' : 'bg-green-500';
            default:
                return baseOnly ? 'gray' : 'bg-gray-400';
        }
    };

    return (
        <div
            ref={setNodeRef}
            style={style}
            className={`
                bg-white rounded-lg shadow-md p-4 mb-3
                ${isDragging ? 'border-2 border-blue-500' : 'hover:shadow-lg'}
                transition-shadow duration-200 ease-in-out
            `}
        >
            {/* Drag Handle */}
            <div
                {...attributes}
                {...listeners}
                className="cursor-grab text-gray-400 hover:text-gray-600 w-5 h-5 mb-2"
                title="Drag"
            >
                <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="w-5 h-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 10h16M4 14h16" />
                </svg>
            </div>

            {/* Clickable Content */}
            <div onClick={() => onClick(card)} className="cursor-pointer">
                <div className="mb-2">
                    {(card.tags?.length > 0 || card.priority) && (
                        <div className="flex flex-wrap gap-1 mb-2">
                            {card.tags?.map(tag => (
                                <Tag key={tag.id} name={tag.name} colorBase="blue" />
                            ))}
                            {card.priority && (
                                <Tag name={card.priority} colorBase={getPriorityColor(card.priority, true)} />
                            )}
                        </div>
                    )}

                    <div className="flex justify-between items-start">
                        <h4 className="text-md font-semibold text-zinc-700 break-words flex-grow">
                            {card.title}
                        </h4>
                        <div
                            className={`w-2 h-2 rounded-full flex-shrink-0 ${getPriorityColor(card.priority)}`}
                            title={`Priority: ${card.priority}`}
                        ></div>
                    </div>
                </div>

                {card.description && (
                    <p className="text-sm text-gray-600 mb-2 truncate max-h-12 overflow-hidden">
                        {card.description}
                    </p>
                )}

                <div className="flex items-center justify-between text-sm text-gray-500">
                    {card.dueDate && (() => {
                        const parsedDate = new Date(card.dueDate);
                        return !isNaN(parsedDate.getTime()) ? (
                            <div className="flex items-center">
                                <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    className="w-4 h-4 mr-1 text-gray-400"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                    strokeWidth={2}
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        d="M5 5v14m0-14h11l-1.5 5L16 14H5"
                                    />
                                </svg>
                                <span>{format(parsedDate, 'MMM dd')}</span>
                            </div>
                        ) : null;
                    })()}
                    {card.assignees && card.assignees.length > 0 && (
                        <div className="flex -space-x-1 overflow-hidden ml-auto">
                            {card.assignees.map(assignee => (
                                <AssigneeDisplay key={assignee.id} assignee={assignee} size="sm" />
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default KanbanCard;
