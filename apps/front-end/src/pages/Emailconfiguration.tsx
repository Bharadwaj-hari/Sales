// components/ActionManagement/ActionManagement.tsx
import React, { useState, useEffect, useMemo } from "react";
import { Plus, Edit2, Trash2, Save, X, Search, Users, Loader2, ChevronDown } from "lucide-react";
import { User } from "../store/store.interface";
import { useUsers, useUserActions } from "../store/user.store";
import { fetchActions, ActionItem } from "../Service/action.service";
import axios from "axios";
import { toast } from "react-toastify";

interface ActionManagementProps { }

interface ActionFormData {
  action: string;
  label: string;
  description: string;
}

interface ActionLevel {
  id: string;
  name: string;
  users: User[];
}

interface ActionAssignment {
  actionId: string;
  levels: ActionLevel[];
}

// New interface for pending assignments
interface PendingAssignment {
  action: ActionItem;
  levels: ActionLevel[];
}

const ActionManagement: React.FC<ActionManagementProps> = () => {
  // Store hooks
  const users = useUsers();
  const { getAllUsers } = useUserActions();

  // Local state
  const [actions, setActions] = useState<ActionItem[]>([]);
  const [assignedActions, setAssignedActions] = useState<ActionAssignment[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [filteredUsers, setFilteredUsers] = useState<User[]>([]);
  const [localLoading, setLocalLoading] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [formData, setFormData] = useState<ActionFormData>({
    action: "",
    label: "",
    description: ""
  });
  const [bulkActionsInput, setBulkActionsInput] = useState("");

  // New state for action assignment popup
  const [showActionPopup, setShowActionPopup] = useState(false);
  const [selectedActionForAssignment, setSelectedActionForAssignment] = useState<ActionItem | null>(null);
  const [assignmentLevels, setAssignmentLevels] = useState<ActionLevel[]>([
    { id: "level1", name: "Level 1", users: [] }
  ]);
  const [showActionsDropdown, setShowActionsDropdown] = useState(false);

  // New state for managing pending assignments before final save
  const [pendingAssignments, setPendingAssignments] = useState<PendingAssignment[]>([]);

  // Initialize data
  useEffect(() => {
    const initializeData = async () => {
      setLocalLoading(true);
      try {
        await getAllUsers();
        const fetchedActions = await fetchActions();
        console.log('fetchedActions', fetchedActions);
        setActions(fetchedActions);
        // Load assigned actions from backend
        await loadAssignedActions();
      } catch (error) {
        console.error("Failed to initialize data:", error);
      } finally {
        setLocalLoading(false);
      }
    };

    initializeData();
  }, [getAllUsers]);

  // Load assigned actions from backend
  const loadAssignedActions = async () => {
    try {
      const response = await axios.get("http://localhost:3002/actions");
      const formatted: ActionAssignment[] = (response.data || []).map(item => ({
        actionId: item.id, // map 'id' to 'actionId'
        levels: item.levels || [],
      }));
      console.log('formatted',formatted);
      setAssignedActions(formatted);
    } catch (error) {
      console.error("Failed to load assigned actions:", error);
      setAssignedActions([]);
    }
  };

  // Filter users based on search query
  useEffect(() => {
    if (!searchQuery.trim()) {
      setFilteredUsers([]);
      return;
    }

    const filtered = users.filter(user =>
      user.email.toLowerCase().includes(searchQuery.toLowerCase())
    );
    setFilteredUsers(filtered);
  }, [searchQuery, users]);

  // Auto show dropdown when popup opens and no action is selected
  useEffect(() => {
    if (showActionPopup && !selectedActionForAssignment) {
      setShowActionsDropdown(true);
    }
  }, [showActionPopup, selectedActionForAssignment]);

  // Action Management Functions
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleAddActions = () => {
    setShowActionPopup(true);
    setSelectedActionForAssignment(null);
    setShowActionsDropdown(true);
    setAssignmentLevels([{ id: `level-${Date.now()}`, name: "Level 1", users: [] }]);
  };

const handleEditAssignment = (action: ActionItem) => {
  console.log("🟦 handleEditAssignment triggered for:", action);

  setSelectedActionForAssignment(action);
  setShowActionPopup(true);
  setShowActionsDropdown(false);

  // Check if this action has pending assignments first
  const existingPendingAssignment = pendingAssignments.find(pa => pa.action.id === action.id);
  if (existingPendingAssignment) {
    console.log("🟩 Found pending assignment:", existingPendingAssignment);
    setAssignmentLevels(existingPendingAssignment.levels);
    return;
  }

  // Check if it has existing assignments from backend
  const existingAssignment = getAssignedAction(action.id);
  console.log("🟨 Existing backend assignment for action:", existingAssignment);

  if (existingAssignment) {
    // ✅ Map backend user IDs to full user objects
    const resolvedLevels = existingAssignment.levels.map(level => ({
      ...level,
      users: level.users.map(userOrId =>
        typeof userOrId === "string"
          ? users.find(u => u.id === userOrId) || { id: userOrId, email: "Unknown user" }
          : userOrId
      ),
    }));

    console.log("🟩 Resolved levels (mapped with user details):", resolvedLevels);
    setAssignmentLevels(resolvedLevels);
  } else {
    console.log("🟥 No existing assignment found, initializing empty level");
    setAssignmentLevels([{ id: `level-${Date.now()}`, name: "Level 1", users: [] }]);
  }
};


  const handleSaveAction = (action: ActionItem) => {
    setSelectedActionForAssignment(action);
    setShowActionPopup(true);
    setShowActionsDropdown(false);

    // Check if this action already has assignments in pending state first
    const existingPendingAssignment = pendingAssignments.find(pa => pa.action.id === action.id);
    if (existingPendingAssignment) {
      setAssignmentLevels(existingPendingAssignment.levels);
      return;
    }

    // Then check if it has existing assignments from backend
    const existingAssignment = getAssignedAction(action.id);
    if (existingAssignment) {
      setAssignmentLevels(existingAssignment.levels);
    } else {
      // Initialize with one level
      setAssignmentLevels([{ id: `level-${Date.now()}`, name: "Level 1", users: [] }]);
    }
  };

  const handleActionSelect = (action: ActionItem) => {
    setSelectedActionForAssignment(action);
    setShowActionsDropdown(false);

    // Check if this action already has assignments in pending state first
    const existingPendingAssignment = pendingAssignments.find(pa => pa.action.id === action.id);
    if (existingPendingAssignment) {
      setAssignmentLevels(existingPendingAssignment.levels);
      return;
    }

    // Then check if it has existing assignments from backend
    const existingAssignment = getAssignedAction(action.id);
    if (existingAssignment) {
      setAssignmentLevels(existingAssignment.levels);
    } else {
      // Initialize with one level
      setAssignmentLevels([{ id: `level-${Date.now()}`, name: "Level 1", users: [] }]);
    }
  };

  const handleAddLevel = () => {
    const newLevel: ActionLevel = {
      id: `level-${Date.now()}`,
      name: `Level ${assignmentLevels.length + 1}`,
      users: []
    };
    setAssignmentLevels(prev => [...prev, newLevel]);
  };

  
  const handleRemoveLevel = (levelId: string) => {
  if (assignmentLevels.length > 1) {
    // Filter out the removed level
    const updatedLevels = assignmentLevels.filter(level => level.id !== levelId);

    // 🔁 Renumber remaining levels (Level 1, Level 2, etc.)
    const renumbered = updatedLevels.map((level, index) => ({
      ...level,
      name: `Level ${index + 1}`,
    }));

    setAssignmentLevels(renumbered);
  }
};


  const handleUserSelect = (user: User, levelId: string) => {
    setAssignmentLevels(prev =>
      prev.map(level =>
        level.id === levelId
          ? { ...level, users: [...level.users, user] }
          : level
      )
    );
    setSearchQuery("");
    setFilteredUsers([]);
  };

  const handleRemoveUser = (userId: string, levelId: string) => {
    setAssignmentLevels(prev =>
      prev.map(level =>
        level.id === levelId
          ? { ...level, users: level.users.filter(user => user.id !== userId) }
          : level
      )
    );
  };

  const saveActionAssignmentToState = () => {
    if (!selectedActionForAssignment) return;

    // Validate that each level has at least one user
    const invalidLevels = assignmentLevels.filter(level => level.users.length === 0);
    if (invalidLevels.length > 0) {
      return;
    }

    // Save to pending assignments state
    const newPendingAssignment: PendingAssignment = {
      action: selectedActionForAssignment,
      levels: assignmentLevels,
    };

    setPendingAssignments(prev => {
      const filtered = prev.filter(pa => pa.action.id !== selectedActionForAssignment.id);
      return [...filtered, newPendingAssignment];
    });

    // Reset for next action assignment but keep popup open and show dropdown
    setSelectedActionForAssignment(null);
    setAssignmentLevels([{ id: `level-${Date.now()}`, name: "Level 1", users: [] }]);
    setSearchQuery("");
    setShowActionsDropdown(true);
  }

  const saveAllAssignments = async () => {
    if (pendingAssignments.length === 0) {
      return;
    }

    setLocalLoading(true);
    try {
      // Save all pending assignments to backend
      const savePromises = pendingAssignments.map(assignment =>
        axios.post("http://localhost:3002/email-config", {
          action: assignment.action.id,
          levels: assignment.levels.map(level => ({
            name: level.name,
            users: level.users.map(user => user.id), // ✅ send only user IDs
          })),
        })
      );

      await Promise.all(savePromises);

      // Update local state with all saved assignments
      const newAssignedActions: ActionAssignment[] = pendingAssignments.map(assignment => ({
        actionId: assignment.action.id,
        levels: assignment.levels,
      }));

      setAssignedActions(prev => {
        // Remove any existing assignments for these actions
        const filtered = prev.filter(a =>
          !pendingAssignments.some(pa => pa.action.id === a.actionId)
        );
        return [...filtered, ...newAssignedActions];
      });

      // Clear pending assignments and close popup
      setPendingAssignments([]);
      closeActionPopup();

      toast.success(`Successfully saved ${pendingAssignments.length} assignment(s)!`);
    } catch (error) {
      console.error("Failed to save action assignments:", error);
       toast.error('Failed to save action assignments');
    } finally {
      setLocalLoading(false);
    }
  };

  const closeActionPopup = () => {
    setShowActionPopup(false);
    setSelectedActionForAssignment(null);
    setAssignmentLevels([]);
    setSearchQuery("");
    setPendingAssignments([]); // Clear pending assignments if canceled
  };

  const goBackToActionSelection = () => {
    setSelectedActionForAssignment(null);
    setAssignmentLevels([{ id: `level-${Date.now()}`, name: "Level 1", users: [] }]);
    setSearchQuery("");
    setShowActionsDropdown(true);
  };

  // Remove a pending assignment
  const removePendingAssignment = (actionId: string) => {
    setPendingAssignments(prev => prev.filter(pa => pa.action.id !== actionId));
  };

  // Parse comma-separated actions and create action objects
  const parseBulkActions = (input: string): ActionFormData[] => {
    if (!input.trim()) return [];

    return input.split(',')
      .map(action => action.trim())
      .filter(action => action.length > 0)
      .map(action => {
        const actionCode = action.toUpperCase().replace(/\s+/g, '_');
        const label = action
          .split('_')
          .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
          .join(' ');

        return {
          action: actionCode,
          label: label,
          description: `Triggered when ${action.toLowerCase()} occurs`
        };
      });
  };

  const saveBulkActions = async () => {
    setLocalLoading(true);
    try {
      const actionsToCreate = parseBulkActions(bulkActionsInput);

      if (actionsToCreate.length === 0) {
        toast('Please enter at least one valid action');
        return;
      }

      const createPromises = actionsToCreate.map(action =>
        axios.post('http://localhost:3002/actions', action)
      );

      const responses = await Promise.all(createPromises);
      const newActions = responses.map(response => ({
        ...response.data,
        users: []
      }));

      setActions(prev => [...prev, ...newActions]);
      setBulkActionsInput("");
      setIsAdding(false);

      toast(`Successfully created ${newActions.length} action(s)`);
    } catch (error) {
      console.error('Failed to create actions:', error);
      toast.error('Failed to create actions');
    } finally {
      setLocalLoading(false);
    }
  };

  const cancelAddActions = () => {
    setIsAdding(false);
    setBulkActionsInput("");
  };

  const startEditing = (action: ActionItem) => {
    setEditingId(action.id);
    setFormData({
      action: action.action || "",
      label: action.label || action.name || "",
      description: action.description || ""
    });
  };

  const saveEdit = async () => {
    if (!editingId) return;

    setLocalLoading(true);
    try {
      const response = await axios.patch(`http://localhost:3002/actions/${editingId}`, formData);

      setActions(prev =>
        prev.map(action =>
          action.id === editingId ? { ...action, ...response.data } : action
        )
      );

      setEditingId(null);
      setFormData({ action: "", label: "", description: "" });
      toast('Action updated successfully');
    } catch (error) {
      console.error('Failed to update action:', error);
      toast.error('Failed to update action');
    } finally {
      setLocalLoading(false);
    }
  };

  const cancelEdit = () => {
    setEditingId(null);
    setFormData({ action: "", label: "", description: "" });
  };

  const deleteAction = async (id: string) => {
    if (!confirm('Are you sure you want to delete this action?')) return;

    setLocalLoading(true);
    try {
      await axios.delete(`http://localhost:3002/actions/${id}`);
      setActions(prev => prev.filter(action => action.id !== id));
      setAssignedActions(prev => prev.filter(assignment => assignment.actionId !== id));
      setPendingAssignments(prev => prev.filter(pa => pa.action.id !== id));
      toast('Action deleted successfully');
    } catch (error) {
      console.error('Failed to delete action:', error);
      toast.error('Failed to delete action');
    } finally {
      setLocalLoading(false);
    }
  };

  // Helper Functions
const getAssignedAction = (actionId: string) => {
  console.log('assignedActions',assignedActions)
  const found = assignedActions.find(
    a => a.action?.id === actionId || a.actionId === actionId
  );
  console.log("🟩 getAssignedAction matched:", found);
  return found;
};


  const getActionName = (actionId: string) => {
    const action = actions.find(a => a.id === actionId);
    return action?.label || action?.name || actionId;
  };

  // Get preview of parsed actions
  const parsedActionsPreview = useMemo(() => {
    return parseBulkActions(bulkActionsInput);
  }, [bulkActionsInput]);

  // Show ALL actions, not just assigned ones
  const actionsToShow = actions.filter(action =>
    action.levels && action.levels.some(level => level.users && level.users.length > 0)
  );

  if (localLoading && actions.length === 0) {
    return (
      <div className="p-6 bg-white rounded-2xl shadow flex items-center justify-center min-h-64">
        <div className="flex items-center gap-3">
          <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
          <span className="text-gray-600">Loading actions...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 bg-white rounded-2xl">
      <h2 className="text-xl font-semibold text-gray-800 mb-2">Email Management</h2>
      <div className="flex justify-between items-center mb-6">
        <div>

        </div>

        <div className="flex items-center gap-3">
          {isAdding ? (
            <>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={bulkActionsInput}
                  onChange={(e) => setBulkActionsInput(e.target.value)}
                  placeholder="Enter actions (comma separated)..."
                  className="w-80 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  disabled={localLoading}
                />
                <button
                  onClick={saveBulkActions}
                  disabled={localLoading || parsedActionsPreview.length === 0}
                  className="flex items-center gap-2 bg-[#0080F7] text-white px-3 py-2 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 transition-colors"
                >
                  {localLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  Save ({parsedActionsPreview.length})
                </button>
                <button
                  onClick={cancelAddActions}
                  disabled={localLoading}
                  className="flex items-center gap-2 bg-gray-500 text-white px-3 py-2 rounded-lg hover:bg-gray-600 disabled:bg-gray-400 transition-colors"
                >
                  <X className="w-4 h-4" />
                  Cancel
                </button>
              </div>
            </>
          ) : (
            <button
              onClick={handleAddActions}
              disabled={localLoading}
              className="flex items-center gap-2 bg-[#0080F7] text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add Actions
            </button>
          )}
        </div>
      </div>

      {/* Pending Assignments Summary */}
      {pendingAssignments.length > 0 && (
        <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
          <h3 className="font-medium text-yellow-800 mb-2">
            Pending Assignments ({pendingAssignments.length})
          </h3>
          <div className="space-y-2">
            {pendingAssignments.map((assignment) => (
              <div key={assignment.action.id} className="flex items-center justify-between bg-white p-3 rounded border">
                <div>
                  <span className="font-medium">{assignment.action.label || assignment.action.name}</span>
                  <span className="text-sm text-gray-600 ml-2">
                    - {assignment.levels.length} level(s), {assignment.levels.reduce((total, level) => total + level.users.length, 0)} user(s)
                  </span>
                </div>
                <button
                  onClick={() => removePendingAssignment(assignment.action.id)}
                  className="text-red-600 hover:text-red-800 p-1"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Actions List - Show ALL actions */}
      <div>
        {actionsToShow.map((action) => {
          const assignedAction = getAssignedAction(action.id);
          const isEditing = editingId === action.id;
          const hasAssignment = !!assignedAction;
          const isPending = pendingAssignments.some(pa => pa.action.id === action.id);

          return (
            <div
              key={action.id}
              className="p-4 border border-gray-200 rounded-lg hover:border-blue-300 transition-colors"
            >
              {isEditing ? (
                // Edit Mode
                <div className="space-y-4">


                </div>
              ) : (
                // View Mode
             <div className="grid grid-cols-3 gap-4 items-start">
  {/* Column 1 — Action Info */}
  <div>
    <div className="flex items-center gap-2 mb-1">
      <h3 className="font-medium text-gray-800">
        {action.label || action.name}
      </h3>
      {isPending && (
        <span className="bg-yellow-100 text-yellow-800 text-xs px-2 py-1 rounded-full">
          Pending
        </span>
      )}
  
    </div>
    <p className="text-xs text-gray-500">{action.description}</p>
  </div>

{/* Column 2 — Levels & Users (side-by-side scrollable) */}
{/* Column 2 — Levels & Users (side-by-side, table-like layout) */}
<div>
  {assignedAction && assignedAction.levels && assignedAction.levels.length > 0 ? (
    <div className="flex flex-col gap-3">
      {assignedAction.levels.map((level) => (
        <div
          key={level.id}
          className="flex flex-row items-start gap-4 p-2"
        >
          {/* Level Name */}
          <div className="min-w-[120px] font-semibold text-gray-700">
            {level.name}
          </div>

          {/* Assigned Users */}
          <div className="flex flex-wrap gap-2">
            {level.users.length > 0 ? (
              level.users.map((user) => (
                <span
                  key={user.id}
                  className="text-xs text-gray-800 bg-blue-50 px-2 py-0.5 rounded-full"
                >
                  {user.email}
                </span>
              ))
            ) : (
              <span className="text-gray-400 text-xs italic">No users</span>
            )}
          </div>
        </div>
      ))}

      
    </div>
  ) : (
    <p className="text-gray-500 text-sm italic">No levels assigned</p>
  )}

  
</div>




  {/* Column 3 — Actions (Edit/Delete) */}
  <div className="flex justify-end gap-2">
    <button
      onClick={() => handleEditAssignment(action)}
      disabled={localLoading}
      className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors disabled:opacity-50"
    >
      <Edit2 className="w-4 h-4" />
    </button>

  {/*  <button
      onClick={() => deleteAction(action.id)}
      disabled={localLoading}
      className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
    >
      <Trash2 className="w-4 h-4" />
    </button> */}
  </div>
</div>

              )}
            </div>
          );
        })}

        {actionsToShow.length === 0 && !isAdding && (
          <div className="text-center py-12 rounded-lg">
            <h3 className="text-lg font-medium text-gray-600 mb-2">No actions available</h3>
            <p className="text-gray-500 mb-4">Create some actions to get started</p>
            <button
              onClick={() => setIsAdding(true)}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              Create Actions
            </button>
          </div>
        )}
      </div>

      {/* Action Assignment Side Popup */}
      {showActionPopup && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          <div
            onClick={closeActionPopup}
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: "rgba(0, 0, 0, 0.3)",
              transition: "opacity 0.3s ease",
              zIndex: 40,
            }}
          />
          <div className="absolute right-0 top-0 h-full w-[500px] bg-white shadow-xl transform transition-transform duration-300 ease-in-out z-50">
            <div className="flex flex-col h-full">
              {/* Header */}
              <div className="flex items-center justify-between p-6 border-b border-gray-200">
                <div className="flex items-center gap-3">
                  {selectedActionForAssignment && (
                    <button
                      onClick={goBackToActionSelection}
                      className="p-1 hover:bg-gray-100 rounded transition-colors"
                      disabled={localLoading}
                    >
                      <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                      </svg>
                    </button>
                  )}
                <h3 className="text-lg font-semibold text-gray-800">
  {selectedActionForAssignment
    ? `Assign Users - ${selectedActionForAssignment.label || selectedActionForAssignment.name}`
    : 'Select Action'}
</h3>

                </div>
                <button
                  onClick={closeActionPopup}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                  disabled={localLoading}
                >
                  <X className="w-5 h-5 text-gray-500" />
                </button>
              </div>

              {/* Content */}
              <div className="flex-1 overflow-y-auto p-6">
                {!selectedActionForAssignment ? (
                  // Action Selection with Dropdown
                  <div className="space-y-6">
                    {/* Pending assignments summary inside popup */}
                    {pendingAssignments.length > 0 && (
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                        <h4 className="font-medium text-blue-800 mb-2">
                          Pending Assignments ({pendingAssignments.length})
                        </h4>
                        <ul className="text-sm text-blue-700 space-y-1">
                          {pendingAssignments.map(assignment => (
                            <li key={assignment.action.id}>
                              • {assignment.action.label || assignment.action.name}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div>
                      <h4 className="font-medium text-gray-700 mb-4">Select an Action</h4>

                      {/* Actions Dropdown */}
                      <div className="relative">
                        <button
                          onClick={() => setShowActionsDropdown(!showActionsDropdown)}
                          className="w-full flex items-center justify-between p-3 border border-gray-300 rounded-lg bg-white hover:border-blue-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-colors"
                        >
                          <span className="text-gray-500">
                            Choose an action...
                          </span>
                          <ChevronDown
                            className={`w-5 h-5 text-gray-400 transition-transform ${showActionsDropdown ? 'transform rotate-180' : ''
                              }`}
                          />
                        </button>

                        {/* Dropdown Menu */}
                        {showActionsDropdown && (
                          <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-y-auto z-10">
                            {actions.map(action => {
                              const isPending = pendingAssignments.some(pa => pa.action.id === action.id);
                              const isAssigned = getAssignedAction(action.id) && !isPending;

                              return (
                                <button
                                  key={action.id}
                                  onClick={() => handleActionSelect(action)}
                                  className="w-full px-4 py-3 text-left hover:bg-blue-50 border-b border-gray-100 last:border-b-0 transition-colors"
                                >
                                  <div className="font-medium text-gray-800 flex items-center gap-2">
                                    {action.label || action.name}
                                    {isPending && (
                                      <span className="bg-yellow-100 text-yellow-800 text-xs px-2 py-1 rounded-full">
                                        Pending
                                      </span>
                                    )}
                           
                                  </div>
                                  <div className="text-sm text-gray-600 mt-1">{action.description}</div>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Save All Assignments Button */}
                    {pendingAssignments.length > 0 && (
                      <button
                        onClick={saveAllAssignments}
                        disabled={localLoading}
                        className="w-full bg-green-600 text-white py-3 px-4 rounded-lg hover:bg-green-700 disabled:bg-gray-400 transition-colors flex items-center justify-center gap-2"
                      >
                        {localLoading ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            Saving All...
                          </>
                        ) : (
                          <>
                            <Save className="w-4 h-4" />
                            Save All Assignments ({pendingAssignments.length})
                          </>
                        )}
                      </button>
                    )}
                  </div>
                ) : (
                  // Level Assignment
                  <div className="space-y-6">
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                      <h4 className="font-medium text-gray-800 mb-1">
                        {selectedActionForAssignment.label || selectedActionForAssignment.name}
                      </h4>
                      <p className="text-sm text-gray-600">{selectedActionForAssignment.description}</p>
                    </div>

                    {/* Levels */}
                    <div className="space-y-4">
                      {assignmentLevels.map((level, index) => (
                        <div key={level.id} className="border border-gray-200 rounded-lg p-4">
                          <div className="flex items-center justify-between mb-4">
                            <h5 className="font-medium text-gray-800">{level.name}</h5>
                            <div className="flex items-center gap-2">
                              <span className="text-sm text-gray-500">
                                {level.users.length} user{level.users.length !== 1 ? 's' : ''}
                              </span>
                              {assignmentLevels.length > 1 && (
                                <button
                                  onClick={() => handleRemoveLevel(level.id)}
                                  className="p-1 text-red-600 hover:bg-red-50 rounded transition-colors"
                                  disabled={localLoading}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Selected Users */}
                          {level.users.length > 0 && (
                            <div className="mb-4">
                              <div className="flex flex-wrap gap-2">
                                {level.users.map(user => (
                                  <div
                                    key={user.id}
                                    className="flex items-center gap-2 bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm"
                                  >
                                    <span>{user.email}</span>
                                    <button
                                      onClick={() => handleRemoveUser(user.id, level.id)}
                                      className="hover:text-blue-600 transition-colors"
                                      disabled={localLoading}
                                    >
                                      <X className="w-3 h-3" />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* User Search */}
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Add Users
                            </label>
                            <div className="relative mb-2">
                              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                              <input
                                type="text"
                                value={searchQuery}
                                onChange={e => setSearchQuery(e.target.value)}
                                placeholder="Search by email..."
                                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
                                disabled={localLoading}
                              />
                            </div>

                            {/* Search Results */}
                            {searchQuery && filteredUsers.length > 0 && (
                              <div className="border border-gray-200 rounded-lg bg-white shadow-lg max-h-40 overflow-y-auto">
                                {filteredUsers.map(user => (
                                  <button
                                    key={user.id}
                                    onClick={() => handleUserSelect(user, level.id)}
                                    className="w-full px-4 py-3 text-left hover:bg-gray-50 border-b border-gray-100 last:border-b-0 transition-colors disabled:opacity-50"
                                    disabled={localLoading || level.users.some(u => u.id === user.id)}
                                  >
                                    <div className="font-medium text-gray-800">{user.email}</div>
                                    <div className="text-sm text-gray-500 capitalize">{user.role}</div>
                                  </button>
                                ))}
                              </div>
                            )}

                            {searchQuery && filteredUsers.length === 0 && (
                              <div className="px-3 py-2 text-sm text-gray-500 text-center border border-gray-200 rounded-lg">
                                No users found
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Add Level Button */}
                    <button
                      onClick={handleAddLevel}
                      className="flex items-center gap-2 text-blue-600 hover:text-blue-700 transition-colors w-full justify-center py-2 border border-dashed border-gray-300 rounded-lg hover:border-blue-300"
                      disabled={localLoading}
                    >
                      <Plus className="w-4 h-4" />
                      Add Level
                    </button>

                    {/* Save to State Button */}
                    <button
                      onClick={saveActionAssignmentToState}
                      disabled={localLoading || assignmentLevels.some(level => level.users.length === 0)}
                      className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
                    >
                      <Save className="w-4 h-4" />
                      Save to State & Add Another
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default React.memo(ActionManagement);