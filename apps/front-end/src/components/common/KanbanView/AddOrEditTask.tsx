import React, { useEffect, useState, KeyboardEvent } from 'react';
import Modal from '../Modal/Modal';
import DatePicker from '../DatePicker/DatePicker';
import { Assignee, Card } from './types';

interface AddOrEditTaskModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (card: Omit<Card, 'id'> | Card) => void;
    taskToEdit?: Card | null;
    columnId: string;
    onDelete?: (taskId: string) => void;
    availableAssignees: Assignee[];
}

const AddOrEditTaskModal: React.FC<AddOrEditTaskModalProps> = ({
    isOpen,
    onClose,
    onSave,
    taskToEdit,
    columnId,
    onDelete,
    availableAssignees,
}) => {
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [priority, setPriority] = useState<'low' | 'medium' | 'high' | 'urgent'>('low');
    const [tags, setTags] = useState<string[]>([]);
    const [tagInput, setTagInput] = useState('');
    const [dueDate, setDueDate] = useState<Date | null>(null);
    const [assignees, setAssignees] = useState<Assignee[]>([]);

    const isEdit = Boolean(taskToEdit);

    useEffect(() => {
        if (taskToEdit) {
            setTitle(taskToEdit.title);
            setDescription(taskToEdit.description || '');
            setPriority((taskToEdit.priority as any) || 'low');
            setTags(taskToEdit.tags?.map(tag => tag.name) || []);
            setDueDate(taskToEdit.dueDate ? new Date(taskToEdit.dueDate) : null);
            setAssignees(taskToEdit?.assignees || []);
        } else {
            setTitle('');
            setDescription('');
            setPriority('low');
            setTags([]);
            setTagInput('');
            setDueDate(null);
            setAssignees([]);
        }
    }, [taskToEdit, isOpen]);

    const handleTagKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
        if ((e.key === 'Enter' || e.key === ',') && tagInput.trim()) {
            e.preventDefault();
            if (!tags.includes(tagInput.trim())) {
                setTags([...tags, tagInput.trim()]);
            }
            setTagInput('');
        }
    };

    const removeTag = (tagToRemove: string) => {
        setTags(tags.filter(tag => tag !== tagToRemove));
    };

    const handleConfirm = () => {
        if (!title.trim()) {
            alert('Task title is required');
            return;
        }

        const cardPayload: any = {
            ...(taskToEdit || {}),
            title: title.trim(),
            description: description.trim(),
            priority,
            columnId,
            tags: tags.map(name => ({ name })),
            dueDate: dueDate ? dueDate.toISOString() : null,
            assignees,
        };

        onSave(cardPayload);
        onClose();
    };

    return (
        <Modal
            isOpen={isOpen}
            onRequestClose={onClose}
            onConfirm={handleConfirm}
            title={isEdit ? 'Edit Task' : 'Add Task'}
            subTitle={isEdit ? 'Update task details' : 'Enter details for the new task'}
            confirmLabel={isEdit ? 'Update' : 'Add'}
        >
            <div className="space-y-4">
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
                    <input
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        className="w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Task name"
                    />
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                    <textarea
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        className="w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        rows={3}
                        placeholder="Optional description..."
                    />
                </div>

                <div className="flex gap-6">
                    <div className="w-1/2">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Tags</label>
                        <div className="flex flex-wrap gap-2 mb-2">
                            {tags.map((tag) => (
                                <span
                                    key={tag}
                                    className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-sm flex items-center gap-1"
                                >
                                    {tag}
                                    <button
                                        onClick={() => removeTag(tag)}
                                        className="text-blue-600 hover:text-blue-800 font-bold"
                                    >
                                        &times;
                                    </button>
                                </span>
                            ))}
                        </div>
                        <div className="flex gap-2">
                            <input
                                type="text"
                                value={tagInput}
                                onChange={(e) => setTagInput(e.target.value)}
                                onKeyDown={handleTagKeyDown}
                                className="flex-grow px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                placeholder="Type a tag"
                            />
                            <button
                                type="button"
                                onClick={() => {
                                    if (tagInput.trim() && !tags.includes(tagInput.trim())) {
                                        setTags([...tags, tagInput.trim()]);
                                        setTagInput('');
                                    }
                                }}
                                className="px-4 py-2 rounded bg-blue-100 text-blue-800 font-bold hover:bg-blue-200"
                            >
                                +
                            </button>
                        </div>
                    </div>

                    <div className="h-10 mt-2">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Due Date</label>
                        <DatePicker
                            selectedDate={dueDate}
                            onChange={(date) => setDueDate(date as Date)}
                            placeholder="Select due date"
                            mode="single"
                        />
                    </div>
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Assignees</label>
                    <select
                        onChange={(e) => {
                            const user = availableAssignees.find(a => a.id === e.target.value);
                            if (user && !assignees.some(a => a.id === user.id)) {
                                setAssignees([...assignees, user]);
                            }
                        }}
                        className="w-full px-3 py-2 border rounded-md"
                        value=""
                    >
                        <option value="" disabled>Add an assignee</option>
                        {availableAssignees.map(user => (
                            <option key={user.id} value={user.id}>{user.name}</option>
                        ))}
                    </select>
                    <div className="flex flex-wrap mt-2 gap-2">
                        {assignees.map(a => (
                            <div key={a.id} className="flex items-center bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-sm">
                                {a.name}
                                <button
                                    onClick={() => setAssignees(prev => prev.filter(x => x.id !== a.id))}
                                    className="ml-2 text-blue-600 hover:text-blue-800 font-bold"
                                >
                                    &times;
                                </button>
                            </div>
                        ))}
                    </div>
                </div>

                {isEdit && onDelete && taskToEdit?.id && (
                    <button
                        onClick={() => {
                            onDelete(taskToEdit.id);
                            onClose();
                        }}
                        className="text-red-600 hover:underline text-sm mt-4"
                    >
                        Delete Task
                    </button>
                )}
            </div>
        </Modal>
    );
};

export default AddOrEditTaskModal;
