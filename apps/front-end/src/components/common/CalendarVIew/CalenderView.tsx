import React, { useEffect } from 'react';
import { useCalendarApp, ScheduleXCalendar } from '@schedule-x/react';
import {
    createViewDay,
    createViewWeek,
    createViewMonthGrid,
} from '@schedule-x/calendar';
import { createDragAndDropPlugin } from '@schedule-x/drag-and-drop';
import { createResizePlugin } from '@schedule-x/resize';
import { createEventModalPlugin } from '@schedule-x/event-modal';
import '@schedule-x/theme-default/dist/index.css';
import './style.css';
import Button from '../button/button';

export interface CalendarEvent {
    id: string | number;
    title: string;
    start: string;
    end: string;
    [key: string]: any;
}

interface CalendarViewProps {
    events: CalendarEvent[];
    onEventUpdate?: (e: CalendarEvent) => void;
    onSelectDateTime?: (dt: string) => void;
    defaultView?: 'day' | 'week' | 'monthGrid';
    onAddEventClick?: () => void;
    onCalendarAppReady?: (calendarApp: ReturnType<typeof useCalendarApp>) => void;
}



const CalendarView: React.FC<CalendarViewProps> = ({
    events,
    onEventUpdate,
    onSelectDateTime,
    defaultView = 'week',
    onAddEventClick,
    onCalendarAppReady,
}) => {
    const viewDay = createViewDay();
    const viewWeek = createViewWeek();
    const viewMonth = createViewMonthGrid();

    const calendarApp = useCalendarApp({
        views: [viewDay, viewWeek, viewMonth],
        defaultView: defaultView === 'monthGrid' ? viewMonth.name : defaultView,
        events,
        plugins: [
            createDragAndDropPlugin(),
            createResizePlugin(),
            createEventModalPlugin()
        ],
        callbacks: {
            onEventUpdate: ({ event }) => onEventUpdate?.(event),
        },
    });

    useEffect(() => {
        onCalendarAppReady?.(calendarApp);
    }, [calendarApp]);

    return (
        <div className="rounded-lg border p-4 shadow bg-white">
            <div className="flex justify-between items-center mb-2">
                <h3 className="text-lg font-semibold">Your Calendar</h3>
                {onAddEventClick && (
                    <Button
                        text="+ New Event"
                        variant="primary"
                        size="small"
                        onClick={onAddEventClick}
                        className="max-h-10"
                    />
                )}
            </div>

            <ScheduleXCalendar calendarApp={calendarApp} />
        </div>
    );
};

export default CalendarView;
