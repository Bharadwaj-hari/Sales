// CalendarExample.tsx
import React, { useState, useRef } from 'react';
import { CalendarEvent } from './types';
import CalendarView from './CalenderView';
import './style.css';
import AddEventModal from './AddEventModal';

export const formatToScheduleX = (date: Date): string => {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ` +
        `${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const generateRandomEvents = (count: number): CalendarEvent[] => {
    const titles = [
        'Team Sync',
        'Client Call',
        'Design Review',
        '1:1 with Anamika',
        'Product Demo',
        'Planning Session',
        'Code Review',
        'Marketing Sync',
        'Stand-up Meeting',
        'Sales Presentation',
        'UX Workshop',
        'Tech Talk',
        'Hiring Interview',
        'Sprint Planning',
        'Retrospective',
    ];
    const today = new Date();
    const events: CalendarEvent[] = [];

    for (let i = 0; i < count; i++) {
        const dayOffset = Math.floor(Math.random() * 7);
        const startHour = 8 + Math.floor(Math.random() * 9); // 8 to 16
        const startMinutes = Math.random() < 0.5 ? 0 : 30;
        const possibleDurations = [30, 60, 90, 120];
        const duration = possibleDurations[Math.floor(Math.random() * possibleDurations.length)];

        const start = new Date(today);
        start.setDate(today.getDate() + dayOffset);
        start.setHours(startHour, startMinutes, 0, 0);

        const end = new Date(start.getTime() + duration * 60 * 1000);

        events.push({
            id: `${i + 1}`,
            title: titles[Math.floor(Math.random() * titles.length)],
            start: formatToScheduleX(start),
            end: formatToScheduleX(end),
            description: 'Auto-generated event for demo',
        });
    }

    return events;
};


const initialEvents: CalendarEvent[] = generateRandomEvents(25);

const CalendarExample: React.FC = () => {
    const [events, setEvents] = useState<CalendarEvent[]>(initialEvents);
    const [isAddOpen, setIsAddOpen] = useState(false);
    const [selectedDate, setSelectedDate] = useState<string | undefined>();

    const calendarAppRef = useRef<any>(null);

    const updateCalendarEvents = (newEvents: CalendarEvent[]) => {
        setEvents(newEvents);
        calendarAppRef.current?.events.set(newEvents);
    };

    const handleUpdate = (updatedEvent: CalendarEvent | undefined) => {
        if (!updatedEvent || !updatedEvent.id) return;
        const updatedEvents = events.map(e => (e.id === updatedEvent.id ? updatedEvent : e));
        updateCalendarEvents(updatedEvents);
    };

    const handleClick = (event: CalendarEvent) => {
        alert(`Clicked on: ${event.title}`);
    };

    const handleDateClick = (dateTime: string) => {
        setSelectedDate(dateTime);
        setIsAddOpen(true);
    };

    const handleAddNewEvent = (event: CalendarEvent) => {
        updateCalendarEvents([...events, event]);
    };

    return (
        <div className="p-2">
            <h2 className="text-2xl text-zinc-700 font-semibold mb-4">Calendar</h2>
            <CalendarView
                events={events}
                onEventUpdate={handleUpdate}
                onSelectDateTime={handleDateClick}
                defaultView="week"
                onAddEventClick={() => {
                    setSelectedDate(undefined);
                    setIsAddOpen(true);
                }}
                onCalendarAppReady={(app) => {
                    calendarAppRef.current = app;
                }}
            />
            <AddEventModal
                isOpen={isAddOpen}
                onClose={() => setIsAddOpen(false)}
                onSave={handleAddNewEvent}
                initialStart={selectedDate}
            />
        </div>
    );
};

export default CalendarExample;
