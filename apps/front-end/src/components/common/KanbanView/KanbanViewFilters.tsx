import { useEffect, useState } from 'react';
import MultiSelectDropdown from '../Select/Select';
import SearchInput from '../SearchInput/SearchInput';
import AssigneeDisplay from './KanbanView.assigneeDisplay';

type ViewType = 'card' | 'list' | 'compact';

const KanbanFilters = ({
    searchTerm,
    setSearchTerm,
    filterAssignee,
    setFilterAssignee,
    filterPriority,
    setFilterPriority,
    filterDue,
    setFilterDue,
    assigneeFilterOptions,
    priorityOptions,
    dueOptions,
    view,
    setView,
}: any) => {
    const resetFilters = () => {
        setSearchTerm('');
        setFilterAssignee(null);
        setFilterPriority(null);
        setFilterDue(null);
    };

    useEffect(() => {
        localStorage.setItem('kanbanView', view);
    }, [view]);

    useEffect(() => {
        const savedView = localStorage.getItem('kanbanView') as ViewType;
        if (savedView) setView(savedView);
    }, []);

    const renderBadge = (label: string, onRemove: () => void) => (
        <div className="flex items-center bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs font-medium gap-1">
            {label}
            <p className="cursor-pointer" onClick={onRemove}>X</p>
        </div>
    );

    return (
        <div className="mb-6 w-full px-4 py-3 rounded-xl bg-white shadow-sm border border-gray-200">
            <div className="mb-4 flex justify-between items-center">
                <div className='flex justify-between w-full'>
                    <h2 className="text-xl font-semibold text-zinc-500 flex items-center gap-2">
                        <svg
                            className="w-5 h-5"
                            fill='currentColor'
                            viewBox="0 0 20 20"
                        >
                            <path d="M3 4a1 1 0 011-1h12a1 1 0 01.8 1.6L13 10.267V16a1 1 0 01-1.447.894l-2-1A1 1 0 019 15v-4.733L3.2 4.6A1 1 0 013 4z" />
                        </svg>
                        Filters
                    </h2>
                    <div className="w-full sm:w-auto flex items-center">
                        <button
                            className="ml-auto px-4 py-1 text-sm rounded bg-white border-3 border-coreColorOne text-coreColorOne font-semibold hover:bg-coreColorOne hover:text-white transition"
                            onClick={resetFilters}
                        >
                            Reset Filters
                        </button>
                    </div>

                </div>
                {/* <div className="flex items-center gap-3">
          {['card', 'list', 'compact'].map((v) => (
            <button
              key={v}
              className={`p-2 rounded transition ${view === v ? 'bg-blue-100 text-blue-600' : 'hover:bg-gray-200'}`}
              title={`${v.charAt(0).toUpperCase() + v.slice(1)} View`}
              onClick={() => setView(v)}
            >
              {v === 'card' ? (
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path d="M4 3h12a1 1 0 011 1v12a1 1 0 01-1 1H4a1 1 0 01-1-1V4a1 1 0 011-1zM5 5v2h10V5H5zm0 4v6h10V9H5z" /></svg>
              ) : v === 'list' ? (
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path d="M4 6h12v2H4V6zm0 4h12v2H4v-2zm0 4h12v2H4v-2z" /></svg>
              ) : (
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path d="M3 4h2v2H3V4zm0 5h2v2H3V9zm0 5h2v2H3v-2zm4-10h10v2H7V4zm0 5h10v2H7V9zm0 5h10v2H7v-2z" /></svg>
              )}
            </button>
          ))}
        </div> */}
            </div>

            <div className="flex flex-wrap gap-4">
                <div className="w-full sm:w-[180px]">
                    <SearchInput placeholder="Search..." value={searchTerm} onChange={setSearchTerm} />
                </div>

                {/* Assignee */}
                <div className="w-full sm:w-[180px]">
                    <MultiSelectDropdown
                        options={assigneeFilterOptions}
                        selectedOptions={filterAssignee ? [{ value: filterAssignee, label: filterAssignee.name }] : []}
                        onChange={(selected) => setFilterAssignee(selected.length > 0 ? selected[0].value : null)}
                        placeholder="Assignee"
                        className="w-full"
                        optionRenderer={(option) => (
                            <AssigneeDisplay assignee={option.value} showName={true} size="sm" />
                        )}
                        multiple={false}
                    />
                </div>

                {/* Priority */}
                <div className="w-full sm:w-[160px]">
                    <MultiSelectDropdown
                        options={priorityOptions}
                        selectedOptions={filterPriority ? [{ value: filterPriority, label: filterPriority }] : []}
                        onChange={(selected) =>
                            setFilterPriority(selected.length > 0 ? selected[0].value as 'Low' | 'Medium' | 'High' | 'Urgent' : null)
                        }
                        placeholder="Priority"
                        className="w-full"
                        multiple={false}
                    />
                </div>

                {/* Due Date */}
                <div className="w-full sm:w-[160px]">
                    <MultiSelectDropdown
                        options={dueOptions}
                        selectedOptions={filterDue ? [{ value: filterDue, label: filterDue }] : []}
                        onChange={(selected) =>
                            setFilterDue(selected.length > 0 ? selected[0].value as 'Today' | 'Upcoming' | 'Overdue' : null)
                        }
                        placeholder="Due Date"
                        className="w-full"
                        multiple={false}
                    />
                </div>

                {/* Reset Button */}

            </div>

            {/* Filter badges */}
            <div className="flex flex-wrap gap-2 mt-3">
                {filterAssignee && renderBadge(filterAssignee.name, () => setFilterAssignee(null))}
                {filterPriority && renderBadge(filterPriority, () => setFilterPriority(null))}
                {filterDue && renderBadge(filterDue, () => setFilterDue(null))}
                {searchTerm && renderBadge(searchTerm, () => setSearchTerm(''))}
            </div>
        </div>
    );
};

export default KanbanFilters;
