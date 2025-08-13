export interface CalendarEvent {
  id: string;
  title: string;
  start: string; // ISO format
  end: string;   // ISO format
  allDay?: boolean;
  resourceId?: string;
  description?:string
}

export interface CalendarViewProps {
  events: CalendarEvent[];
  onEventClick?: (event: CalendarEvent) => void;
  onEventAdd?: (event: CalendarEvent) => void;
  onEventUpdate?: (event: CalendarEvent) => void;
  onEventDelete?: (eventId: string) => void;
  defaultView?: 'month' | 'week' | 'day';
}
