import { Priority } from "constants/kanbanView.config";

/** Tag on a task */
export interface Tag {
  id: string;
  name: string;
  color: string; // e.g., 'bg-blue-200 text-blue-800'
}

/** Assignee user */
export interface Assignee {
  id: string;
  name: string;
  avatarUrl?: string;
}

/** Comment on a card */
export interface Comment {
  id: string;
  author: string;
  text: string;
  timestamp: Date;
}

/** File attachment on a card */
export interface Attachment {
  id: string;
  name: string;
  url: string;
}

/** Single task card */
export interface Card {
  id: string;
  title: string;
  description?: string;
  assignees?: Assignee[];
  dueDate?: Date;
  priority: Priority;
  tags?: Tag[];
  comments?: Comment[];
  attachments?: Attachment[];
}

/** Single Kanban column */
export interface Column {
  id: string;
  title: string;
  tasks: Card[]; // embedded tasks
  wipLimit?: number;
}

/** Top-level Kanban board state */
export interface KanbanData {
  columns: Record<string, Column>; // by ID
  columnOrder: string[];           // ordered column IDs
}

export interface KanbanColumnProps {
  column: Column;
  onCardClick: (card: Card) => void;
  onAddCard: (columnId: string) => void;
  onEditColumn: (columnId: string) => void;
  onDeleteColumn: (columnId: string) => void;
  allAssignees: Assignee[];
  
}


export interface AssigneeDisplayProps {
  assignee: Assignee;
  size?: 'sm' | 'md' | 'lg';
  showName?: boolean;
  className?: string;
}