// components/ActionManagement/ActionManagement.tsx
import React, { useState, useEffect, useMemo } from "react";
import { Plus, Edit2, Trash2, Save, X, Search, Users, Loader2 } from "lucide-react";
import { User } from "../store/store.interface";
import { useActionStore, ActionUser, useActionActions, useActions, useActionUsers, useActionLoading } from "../store/action.store";
import { useUsers, useUserActions } from "../store/user.store";
import { fetchActions, ActionItem } from "../Service/action.service";
import axios from "axios";

interface ActionManagementProps {
  // Props can be kept for flexibility, but will use store by default
}

interface ActionFormData {
  action: string;
  label: string;
  description: string;
}

const ActionManagement: React.FC<ActionManagementProps> = () => {
  // Store hooks
  const users = useUsers();
  const { getAllUsers } = useUserActions();
  const actionUsers = useActionUsers();
  const loading = useActionLoading();

  // Local state
  const [selectedAction, setSelectedAction] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedUsers, setSelectedUsers] = useState<User[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<User[]>([]);
  const [localLoading, setLocalLoading] = useState(false);
  const [actions, setActions] = useState<ActionItem[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [formData, setFormData] = useState<ActionFormData>({
    action: "",
    label: "",
    description: ""
  });
  const [bulkActionsInput, setBulkActionsInput] = useState("");

  // Initialize data
  useEffect(() => {
    const initializeData = async () => {
      setLocalLoading(true);
      try {
        await getAllUsers();
        const fetchedActions = await fetchActions();
        setActions(fetchedActions);
      } catch (error) {
        console.error("Failed to initialize data:", error);
      } finally {
        setLocalLoading(false);
      }
    };

    initializeData();
  }, [getAllUsers]);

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

  

  const savedUsersForSelectedAction = useMemo(() => {
  if (!selectedAction) return [];
  const actionObj = actions.find(a => a.id === selectedAction);
  return selectedUsers.length ? selectedUsers : actionObj?.users || [];
}, [selectedAction, actions, selectedUsers]);


  // Action Management Functions
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleAddActions = () => {
    setIsAdding(true);
    setBulkActionsInput("");
  };

  // Parse comma-separated actions and create action objects
  const parseBulkActions = (input: string): ActionFormData[] => {
    if (!input.trim()) return [];

    // Split by comma and clean up each action
    return input.split(',')
      .map(action => action.trim())
      .filter(action => action.length > 0)
      .map(action => {
        // Convert action name to proper format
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
        alert('Please enter at least one valid action');
        return;
      }

      // Create all actions
      const createPromises = actionsToCreate.map(action => 
        axios.post('http://localhost:3002/actions', action)
      );

      const responses = await Promise.all(createPromises);
      const newActions = responses.map(response => ({
        ...response.data,
        users: [] // Initialize with empty users array
      }));

      setActions(prev => [...prev, ...newActions]);
      setBulkActionsInput("");
      setIsAdding(false);
      
      alert(`Successfully created ${newActions.length} action(s)`);
    } catch (error) {
      console.error('Failed to create actions:', error);
      alert('Failed to create actions');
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
      alert('Action updated successfully');
    } catch (error) {
      console.error('Failed to update action:', error);
      alert('Failed to update action');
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
      
      // Close popup if the deleted action was selected
      if (selectedAction === id) {
        setSelectedAction(null);
      }
      
      alert('Action deleted successfully');
    } catch (error) {
      console.error('Failed to delete action:', error);
      alert('Failed to delete action');
    } finally {
      setLocalLoading(false);
    }
  };

  // User Assignment Functions
  const handleActionClick = (actionItem: ActionItem) => {
    setSelectedAction(actionItem.action);
    setSelectedUsers(actionItem.users || []);
    setSearchQuery("");
  };

  const handleClosePopup = () => {
    setSelectedAction(null);
    setSelectedUsers([]);
    setSearchQuery("");
  };

  const handleUserSelect = (user: User) => {
    if (!selectedUsers.find(u => u.id === user.id)) {
      setSelectedUsers(prev => [...prev, user]);
    }
    setSearchQuery("");
    setFilteredUsers([]);
  };

  const handleRemoveSelectedUser = (userId: string) => {
    setSelectedUsers(prev => prev.filter(user => user.id !== userId));
  };

  const handleSaveUsers = async () => {
  if (!selectedAction) return;

  setLocalLoading(true);
  try {
    // Save to backend
    await axios.post("http://localhost:3002/email-config", {
      action: selectedAction,
      userIds: selectedUsers.map(u => u.id),
    });

    // Re-fetch actions to get latest users from backend
    const updatedActions = await fetchActions();
    setActions(updatedActions);

    // Clear selection & close popup
    setSelectedUsers([]);
    setSelectedAction(null);
  } catch (error) {
    console.error("Failed to save action users:", error);
  } finally {
    setLocalLoading(false);
  }
};


 const handleRemoveSavedUser = async (userId: string) => {
  if (!selectedAction) return;

  setLocalLoading(true);
  try {
    // Find by action code instead of id
    const action = actions.find(a => a.action === selectedAction);
    if (!action) return;

    const updatedUsers = action.users.filter(u => u.id !== userId);

    // Persist to backend
    await axios.post("http://localhost:3002/email-config", {
      action: selectedAction, // string code
      userIds: updatedUsers.map(u => u.id),
    });

    // Update local state
    setActions(prev =>
      prev.map(a =>
        a.action === selectedAction ? { ...a, users: updatedUsers } : a
      )
    );

    // Update selected users state too
    setSelectedUsers(prev => prev.filter(u => u.id !== userId));
  } catch (error) {
    console.error("Failed to remove user from action:", error);
  } finally {
    setLocalLoading(false);
  }
};


  // Helper Functions
  const getActionName = (actionId: string) => {
    const action = actions.find(a => a.id === actionId);
    return action?.label || action?.name || actionId;
  };

  const getActionDescription = (actionId: string) => {
    const action = actions.find(a => a.id === actionId);
    return action?.description || "";
  };

  const getSavedUsersCount = (actionId: string) => {
    const action = actions.find(a => a.id === actionId);
    return action?.users?.length || 0;
  };

  // Get preview of parsed actions
  const parsedActionsPreview = useMemo(() => {
    return parseBulkActions(bulkActionsInput);
  }, [bulkActionsInput]);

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
        <h2 className="text-xl font-semibold text-gray-800 mb-2">Action Management</h2>
      <div className="flex justify-between items-center mb-6">
        <div>
        
          <p className="text-gray-600">Manage workflow actions and assign users</p>
        </div>
        
        {/*<div className="flex items-center gap-3">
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
                  Save 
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
        </div>*/}
      </div>

      {/* Actions List */}
      <div className="space-y-3">
        {actions.map((action) => {
          const savedUsersCount = getSavedUsersCount(action.id);
          const isEditing = editingId === action.id;

          return (
            <div
              key={action.id}
              className="p-4 border border-gray-200 rounded-lg hover:border-blue-300 transition-colors"
            >
              {isEditing ? (
                // Edit Mode
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Action Code
                      </label>
                      <input
                        type="text"
                        name="action"
                        value={formData.action}
                        onChange={handleInputChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Label
                      </label>
                      <input
                        type="text"
                        name="label"
                        value={formData.label}
                        onChange={handleInputChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                      />
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Description
                    </label>
                    <textarea
                      name="description"
                      value={formData.description}
                      onChange={handleInputChange}
                      rows={3}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                    />
                  </div>

                  <div className="flex gap-3">
                    <button
                      onClick={saveEdit}
                      disabled={localLoading || !formData.action.trim() || !formData.label.trim()}
                      className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 disabled:bg-gray-400 transition-colors"
                    >
                      {localLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Save className="w-4 h-4" />
                      )}
                      Save Changes
                    </button>
                    
                    <button
                      onClick={cancelEdit}
                      disabled={localLoading}
                      className="flex items-center gap-2 bg-gray-500 text-white px-4 py-2 rounded-lg hover:bg-gray-600 disabled:bg-gray-400 transition-colors"
                    >
                      <X className="w-4 h-4" />
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                // View Mode
                <div className="flex items-center justify-between">
                  <div 
                    className="flex items-center gap-3 flex-1 cursor-pointer"
                    onClick={() => handleActionClick(action)}
                  >
                 
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-medium text-gray-800">
                          {action.label || action.name}
                        </h3>
                        <p className="text-sm text-gray-500">
                        {savedUsersCount} user{savedUsersCount !== 1 ? "s" : ""} assigned
                      </p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex gap-2">
                    <button
                      onClick={() => startEditing(action)}
                      disabled={localLoading}
                      className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors disabled:opacity-50"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    
                    <button
                      onClick={() => deleteAction(action.id)}
                      disabled={localLoading}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {actions.length === 0 && !isAdding && (
          <div className="text-center py-12 border-2 border-dashed border-gray-300 rounded-lg">
            <div className="text-gray-400 mb-3">
              <svg className="w-12 h-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-gray-600 mb-2">No actions yet</h3>
            <p className="text-gray-500 mb-4">Get started by creating your first action</p>
            <button
              onClick={handleAddActions}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              Add Actions
            </button>
          </div>
        )}
      </div>

      {/* User Assignment Side Popup */}
      {selectedAction && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          <div
            onClick={handleClosePopup}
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
                <div>
                  <h3 className="text-lg font-semibold text-gray-800">
                    {getActionName(selectedAction)}
                  </h3>
                  <p className="text-sm text-gray-500 mt-1">
                    {getActionDescription(selectedAction)}
                  </p>
                </div>
                <button 
                  onClick={handleClosePopup} 
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                  disabled={localLoading}
                >
                  <X className="w-5 h-5 text-gray-500" />
                </button>
              </div>

              {/* Content */}
              <div className="flex-1 overflow-y-auto p-6">
                {/* Selected Users Chips */}
                {selectedUsers.length > 0 && (
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Selected Users ({selectedUsers.length})
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {selectedUsers.map(user => (
                        <div 
                          key={user.id} 
                          className="flex items-center gap-2 bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm"
                        >
                          <span>{user.email}</span>
                          <button
                            onClick={() => handleRemoveSelectedUser(user.id)}
                            className="hover:text-blue-600 transition-colors"
                            disabled={localLoading}
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Search Section */}
             {/* Search Section */}
<div className="mb-6">
  <label className="block text-sm font-medium text-gray-700 mb-2">
    Search Users by Email
  </label>
  <div className="flex gap-2">
    {/* Input */}
    <div className="relative flex-1">
      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
      <input
        type="text"
        value={searchQuery}
        onChange={e => setSearchQuery(e.target.value)}
        placeholder="Type user email..."
        className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
        disabled={localLoading}
      />

      {/* Search Results Dropdown */}
      {searchQuery && filteredUsers.length > 0 && (
        <div className="mt-2 border border-gray-200 rounded-lg bg-white shadow-lg max-h-60 overflow-y-auto absolute w-full z-10">
          {filteredUsers.map(user => (
            <button
              key={user.id}
              onClick={() => handleUserSelect(user)}
              className="w-full px-4 py-3 text-left hover:bg-gray-50 border-b border-gray-100 last:border-b-0 transition-colors"
              disabled={localLoading}
            >
              <div className="font-medium text-gray-800">{user.email}</div>
              <div className="text-sm text-gray-500 capitalize">{user.role}</div>
            </button>
          ))}
        </div>
      )}

      {searchQuery && filteredUsers.length === 0 && (
        <div className="mt-2 px-4 py-3 text-sm text-gray-500 text-center border border-gray-200 rounded-lg absolute w-full z-10">
          No users found
        </div>
      )}
    </div>

    {/* Save Button */}
    <button
      onClick={handleSaveUsers}
      disabled={selectedUsers.length === 0 || localLoading}
      className="bg-[#0080F7] text-white py-2 px-4 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
    >
      {localLoading ? (
        <>
          <Loader2 className="w-4 h-4 animate-spin" />
          Saving...
        </>
      ) : (
        <>
          Save 
        </>
      )}
    </button>
  </div>
</div>


              

                {/* Saved Users Section */}
                <div className="mt-8">
                  <h4 className="font-medium text-gray-800 mb-4">Currently Assigned Users</h4>

                  {savedUsersForSelectedAction.length === 0 ? (
                    <div className="text-center py-8 text-gray-500 border-2 border-dashed border-gray-200 rounded-lg">
                      <Users className="w-12 h-12 mx-auto mb-2 text-gray-300" />
                      <p>No users assigned yet</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {savedUsersForSelectedAction.map(actionUser => (
                        <div
                          key={actionUser.id}
                          className="flex items-center justify-between p-3 border border-gray-200 rounded-lg hover:border-gray-300 transition-colors"
                        >
                          <div>
                            <div className="font-medium text-gray-800">{actionUser.email}</div>
                            <div className="text-sm text-gray-500 capitalize">{actionUser.role}</div>
                          </div>
                          <button
                            onClick={() => handleRemoveSavedUser(actionUser.id)}
                            disabled={localLoading}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default React.memo(ActionManagement);