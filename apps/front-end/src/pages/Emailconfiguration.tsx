import React, { useState, useEffect, useMemo, act } from "react";
import { Plus, Edit2, Trash2, Save, X, Search, Users, Loader2, ChevronDown } from "lucide-react";
import { User } from "../store/store.interface";
import { useUsers, useUserActions } from "../store/user.store";
import { useActionStore } from "../store/action.store";
import { ActionItem, ActionFormData } from "../Service/action.service";
import { toast } from "react-toastify";
import { FaCheckCircle } from "react-icons/fa";

interface ActionManagementProps { }

interface ActionLevel {
  id: string;
  name: string;
  users: (User | string)[];
}

interface ActionAssignment {
  actionId: string;
  levels: ActionLevel[];
}

interface PendingAssignment {
  action: ActionItem;
  levels: ActionLevel[];
}

// Interface for team emails
interface TeamEmails {
  scm: string;
  ppc: string;
}

const ActionManagement: React.FC<ActionManagementProps> = () => {
  // Store hooks
  const users = useUsers();
  const { getAllUsers } = useUserActions();
  const {
    actions,
    assignedActions,
    loading,
    loadActions,
    loadAssignedActions,
    createBulkActions,
    updateAction,
    deleteAction,
    saveAssignments,
    getAssignedAction,
    getActionName
  } = useActionStore();

  // Local state
  const [searchQuery, setSearchQuery] = useState("");
  const [filteredUsers, setFilteredUsers] = useState<User[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [formData, setFormData] = useState<ActionFormData>({
    action: "",
    label: "",
    description: ""
  });
  const [bulkActionsInput, setBulkActionsInput] = useState("");
  const [levelSearchQueries, setLevelSearchQueries] = useState<{ [levelId: string]: string }>({});

  // Action assignment state
  const [showActionPopup, setShowActionPopup] = useState(false);
  const [selectedActionForAssignment, setSelectedActionForAssignment] = useState<ActionItem | null>(null);
  const [assignmentLevels, setAssignmentLevels] = useState<ActionLevel[]>([
    { id: "level1", name: "Level 1", users: [] }
  ]);
  const [showActionsDropdown, setShowActionsDropdown] = useState(false);
  const [pendingAssignments, setPendingAssignments] = useState<PendingAssignment[]>([]);

  // New state for team emails (for Order Creation)
  const [teamEmails, setTeamEmails] = useState<TeamEmails>({
    scm: "",
    ppc: ""
  });

  // Initialize data
  useEffect(() => {
    const initializeData = async () => {
      try {
        await getAllUsers();
        await loadActions();
        await loadAssignedActions();
      } catch (error) {
        console.error("Failed to initialize data:", error);
      }
    };

    initializeData();
  }, [getAllUsers, loadActions, loadAssignedActions]);

  // Simple email validation
  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const getFilteredUsersForLevel = (levelId: string): User[] => {
    const searchQuery = levelSearchQueries[levelId] || '';
    if (!searchQuery.trim()) return [];
    return users.filter(user => user.email.toLowerCase().includes(searchQuery.toLowerCase()));
  };

  // Auto show dropdown when popup opens and no action is selected
  useEffect(() => {
    if (showActionPopup && !selectedActionForAssignment) {
      setShowActionsDropdown(true);
    }
  }, [showActionPopup, selectedActionForAssignment]);

  // Check if selected action is "Order Creation"
  const isOrderCreationAction = selectedActionForAssignment?.id === "Order Creation";

  // Parse comma-separated emails into user objects
  const parseEmails = (emailString: string): User[] => {
    if (!emailString.trim()) return [];

    return emailString.split(',')
      .map(email => email.trim())
      .filter(email => email.length > 0 && validateEmail(email))
      .map((email, index) => ({
        id: `email-${Date.now()}-${index}`,
        email: email,
        name: email.split('@')[0],
        role: 'email'
      }));
  };



  const parseTeamEmails = (emails: TeamEmails): string[] => {
    const allEmails: string[] = [];

    // Add SCM emails if provided
    if (emails.scm.trim()) {
      const scmEmails = emails.scm.split(',')
        .map(email => email.trim())
        .filter(email => {
          const isValid = email.length > 0 && validateEmail(email);
          if (!isValid && email.length > 0) {
            console.warn(`Invalid SCM email: ${email}`);
          }
          return isValid;
        });
      allEmails.push(...scmEmails);
    }

    // Add PPC emails if provided
    if (emails.ppc.trim()) {
      const ppcEmails = emails.ppc.split(',')
        .map(email => email.trim())
        .filter(email => {
          const isValid = email.length > 0 && validateEmail(email);
          if (!isValid && email.length > 0) {
            console.warn(`Invalid PPC email: ${email}`);
          }
          return isValid;
        });
      allEmails.push(...ppcEmails);
    }


    return allEmails;
  };



  const saveActionAssignmentToState = () => {
    if (!selectedActionForAssignment) return;

    let levelsToSave: ActionLevel[];

    if (isOrderCreationAction) {
      // Parse SCM and PPC emails separately
      const scmEmails = teamEmails.scm.split(',')
        .map(email => email.trim())
        .filter(email => email.length > 0 && validateEmail(email));

      const ppcEmails = teamEmails.ppc.split(',')
        .map(email => email.trim())
        .filter(email => email.length > 0 && validateEmail(email));

      // Don't require both teams to have emails - allow one team to be empty
      if (scmEmails.length === 0 && ppcEmails.length === 0) {
        toast.error("Please enter at least one valid email address for SCM or PPC team");
        return;
      }

      // Create user objects with correct team roles
      const scmUsers = scmEmails.map(email => ({
        id: `email-${email}-${Date.now()}`,
        email: email,
        name: email.split('@')[0],
        role: 'scm_team'
      }));

      const ppcUsers = ppcEmails.map(email => ({
        id: `email-${email}-${Date.now()}`,
        email: email,
        name: email.split('@')[0],
        role: 'ppc_team'
      }));

      // Combine all users - preserve both teams even if one is empty
      const allUsers = [...scmUsers, ...ppcUsers];

      // For frontend display, we'll still use levels but with proper team identification
      levelsToSave = [{
        id: `order-creation-level-${Date.now()}`,
        name: "Order Creation Teams",
        users: allUsers
      }];


    } else {
      // For other actions, use the existing logic
      const invalidLevels = assignmentLevels.filter(level => level.users.length === 0);
      if (invalidLevels.length > 0) {
        toast.error("Each level must have at least one user");
        return;
      }
      levelsToSave = assignmentLevels;
    }




    // Save to pending assignments state
    const newPendingAssignment: PendingAssignment = {
      action: selectedActionForAssignment,
      levels: levelsToSave,
    };

    setPendingAssignments(prev => {
      const filtered = prev.filter(pa => pa.action.id !== selectedActionForAssignment.id);
      return [...filtered, newPendingAssignment];
    });

    toast.success(`Assignment saved for ${selectedActionForAssignment.label || selectedActionForAssignment.name}`);

    // Reset for next action assignment
    setShowActionsDropdown(false);
    setSelectedActionForAssignment(null);
    setAssignmentLevels([{ id: `level-${Date.now()}`, name: "Level 1", users: [] }]);
    setTeamEmails({ scm: "", ppc: "" });
    setLevelSearchQueries({});

  };
  // Update the preview display to handle both User objects and email strings
  const teamEmailsPreview = useMemo(() => {
    const emails = parseTeamEmails(teamEmails);
    return emails.map((email, index) => ({
      id: `preview-${index}`,
      email: email,
      name: email.split('@')[0],
      role: email.includes('scm') ? 'scm_team' : email.includes('ppc') ? 'ppc_team' : 'team_member'
    }));
  }, [teamEmails]);

  // Update the display logic in your JSX to handle both User objects and strings
  {
    teamEmailsPreview.length > 0 && (
      <div className="mt-4 p-3 bg-gray-50 rounded border">
        <p className="text-xs font-medium text-gray-700 mb-2">Emails to be added:</p>
        <div className="space-y-2">
          {teamEmails.scm.trim() && (
            <div>
              <p className="text-xs font-medium text-gray-600">SCM Team:</p>
              <div className="flex flex-wrap gap-1 mt-1">
                {parseEmails(teamEmails.scm).map((user, index) => (
                  <span key={user.id} className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">
                    {user.email}
                  </span>
                ))}
              </div>
            </div>
          )}
          {teamEmails.ppc.trim() && (
            <div>
              <p className="text-xs font-medium text-gray-600">PPC Team:</p>
              <div className="flex flex-wrap gap-1 mt-1">
                {parseEmails(teamEmails.ppc).map((user, index) => (
                  <span key={user.id} className="text-xs bg-purple-100 text-purple-800 px-2 py-1 rounded">
                    {user.email}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    )
  }


  // Handle team email input change
  const handleTeamEmailChange = (team: keyof TeamEmails, value: string) => {
    setTeamEmails(prev => ({
      ...prev,
      [team]: value
    }));
  };

  // Action Management Functions
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleAddActions = () => {
    setShowActionPopup(true);
    setSelectedActionForAssignment(null);
    setShowActionsDropdown(true);
    setAssignmentLevels([{ id: `level-${Date.now()}`, name: "Level 1", users: [] }]);
    setTeamEmails({ scm: "", ppc: "" }); // Reset team emails
  };

  const handleEditAssignment = (action: ActionItem) => {


    setSelectedActionForAssignment(action);
    setShowActionPopup(true);
    setShowActionsDropdown(false);

    // Check if this action has pending assignments first
    const existingPendingAssignment = pendingAssignments.find(pa => pa.action.id === action.id);
    if (existingPendingAssignment) {

      setAssignmentLevels(existingPendingAssignment.levels);
      // For Order Creation, populate team emails from levels
      if (action.id === "Order Creation" && existingPendingAssignment.levels[0]?.users) {
        const users = existingPendingAssignment.levels[0].users;
        const scmEmails = users.filter(user => user.role === 'scm_team').map(user => user.email).join(', ');
        const ppcEmails = users.filter(user => user.role === 'ppc_team').map(user => user.email).join(', ');
        setTeamEmails({ scm: scmEmails, ppc: ppcEmails });
      }
      return;
    }

    // Check if the action has teamEmails data (converted from backend storage)
    if (action.teamEmails && action.teamEmails.length > 0) {


      // For Order Creation, populate team emails directly from teamEmails
      if (action.id === "Order Creation") {
        const scmTeam = action.teamEmails.find(team => team.teamName === "SCM Team");
        const ppcTeam = action.teamEmails.find(team => team.teamName === "PPC Team");

        setTeamEmails({
          scm: scmTeam ? scmTeam.emails.join(', ') : "",
          ppc: ppcTeam ? ppcTeam.emails.join(', ') : ""
        });

      }

      // Convert teamEmails back to levels format for UI (for consistency)
      const levelsFromTeamEmails = action.teamEmails.map(team => {
        const users = team.emails.map(email => {
          const existingUser = users.find(u => u.email === email);
          if (existingUser) {
            return existingUser;
          } else {
            return {
              id: `email-${email}`,
              email: email,
              name: email.split('@')[0],
              role: team.teamName === "SCM Team" ? 'scm_team' : 'ppc_team'
            };
          }
        });

        return {
          id: `level-${team.id || Date.now()}`,
          name: team.teamName,
          users: users
        };
      });


      setAssignmentLevels(levelsFromTeamEmails);
      return;
    }

    // Check if it has existing assignments from store (fallback for old data)
    const existingAssignment = getAssignedAction(action.id);


    if (existingAssignment) {
      // Map backend user IDs to full user objects
      const resolvedLevels = existingAssignment.levels.map(level => ({
        ...level,
        users: level.users.map(userOrId =>
          typeof userOrId === "string"
            ? users.find(u => u.id === userOrId) || { id: userOrId, email: "Unknown user" }
            : userOrId
        ),
      }));


      setAssignmentLevels(resolvedLevels);

      // For Order Creation, extract team emails from levels
      if (action.id === "Order Creation" && resolvedLevels[0]?.users) {
        const users = resolvedLevels[0].users;
        const scmEmails = users.filter(user => user.role === 'scm_team').map(user => user.email).join(', ');
        const ppcEmails = users.filter(user => user.role === 'ppc_team').map(user => user.email).join(', ');
        setTeamEmails({ scm: scmEmails, ppc: ppcEmails });
      }
    } else {

      setAssignmentLevels([{ id: `level-${Date.now()}`, name: "Level 1", users: [] }]);
      setTeamEmails({ scm: "", ppc: "" }); // Reset team emails
    }
  };

  const handleActionSelect = (action: ActionItem) => {
    setSelectedActionForAssignment(action);
    setShowActionsDropdown(false);

    // Check if this action already has assignments in pending state first
    const existingPendingAssignment = pendingAssignments.find(pa => pa.action.id === action.id);
    if (existingPendingAssignment) {
      setAssignmentLevels(existingPendingAssignment.levels);
      // For Order Creation, extract team emails from levels
      if (action.id === "Order Creation" && existingPendingAssignment.levels[0]?.users) {
        const users = existingPendingAssignment.levels[0].users;
        const scmEmails = users.filter(user => user.role === 'scm_team').map(user => user.email).join(', ');
        const ppcEmails = users.filter(user => user.role === 'ppc_team').map(user => user.email).join(', ');
        setTeamEmails({ scm: scmEmails, ppc: ppcEmails });
      }
      return;
    }

    // Then check if it has existing assignments from store
    const existingAssignment = getAssignedAction(action.id);
    if (existingAssignment) {
      setAssignmentLevels(existingAssignment.levels);
      // For Order Creation, extract team emails from levels
      if (action.id === "Order Creation" && existingAssignment.levels[0]?.users) {
        const users = existingAssignment.levels[0].users;
        const scmEmails = users.filter(user => user.role === 'scm_team').map(user => user.email).join(', ');
        const ppcEmails = users.filter(user => user.role === 'ppc_team').map(user => user.email).join(', ');
        setTeamEmails({ scm: scmEmails, ppc: ppcEmails });
      }
    } else {
      // Initialize with one level
      setAssignmentLevels([{ id: `level-${Date.now()}`, name: "Level 1", users: [] }]);
      setTeamEmails({ scm: "", ppc: "" }); // Reset team emails for new assignment
    }
  };
  const handleAddLevel = () => {
    if (isOrderCreationAction) return; // Don't allow adding levels for Order Creation

    const newLevel: ActionLevel = {
      id: `level-${Date.now()}`,
      name: `Level ${assignmentLevels.length + 1}`,
      users: []
    };
    setAssignmentLevels(prev => [...prev, newLevel]);
  };

  const handleRemoveLevel = (levelId: string) => {
    if (assignmentLevels.length > 1) {
      const updatedLevels = assignmentLevels.filter(level => level.id !== levelId);
      const renumbered = updatedLevels.map((level, index) => ({
        ...level,
        name: `Level ${index + 1}`,
      }));
      setAssignmentLevels(renumbered);
    }
  };

  // Update handleUserSelect to clear the specific level's search
  const handleUserSelect = (user: User, levelId: string) => {
    setAssignmentLevels(prev =>
      prev.map(level =>
        level.id === levelId
          ? { ...level, users: [...level.users, user] }
          : level
      )
    );
    setLevelSearchQueries(prev => ({ ...prev, [levelId]: "" }));
  };

  // Add a new handler for level-specific search
  const handleLevelSearchChange = (levelId: string, value: string) => {
    setLevelSearchQueries(prev => ({ ...prev, [levelId]: value }));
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


  const closeActionPopup = () => {
    setShowActionPopup(false);
    setSelectedActionForAssignment(null);
    setAssignmentLevels([]);
    setTeamEmails({ scm: "", ppc: "" }); // Reset team emails
    setLevelSearchQueries({});
    setPendingAssignments([]);
  };

  const goBackToActionSelection = () => {
    setSelectedActionForAssignment(null);
    setAssignmentLevels([{ id: `level-${Date.now()}`, name: "Level 1", users: [] }]);
    setTeamEmails({ scm: "", ppc: "" }); // Reset team emails
    setLevelSearchQueries({});
    setShowActionsDropdown(false);
  };

  const saveAllAssignments = async () => {
    if (pendingAssignments.length === 0) return;

    try {
      // Transform actions according to backend expectations
      const transformedAssignments = pendingAssignments.map(assignment => {
        if (assignment.action.id === "Order Creation") {
          // For Order Creation, use teams structure
          const allUsers = assignment.levels.flatMap(level => level.users);

          const scmEmails = allUsers
            .filter(user => typeof user !== 'string' && user.role === 'scm_team')
            .map(user => typeof user === 'string' ? user : user.email);

          const ppcEmails = allUsers
            .filter(user => typeof user !== 'string' && user.role === 'ppc_team')
            .map(user => typeof user === 'string' ? user : user.email);


          const teams = [
            {
              name: "SCM Team",
              users: scmEmails.map(email => ({ email: email }))
            },
            {
              name: "PPC Team",
              users: ppcEmails.map(email => ({ email: email }))
            }
          ];

          return {
            action: assignment.action.id,
            teams: teams
          };
        } else {
          // For REGULAR actions, use levels structure


          const levels = assignment.levels.map((level, index) => {
            // Extract user IDs for levels (backend expects user IDs for levels)
            const userIds = level.users.map(user => {
              if (typeof user === 'string') {
                // If it's already a string (user ID), use it directly
                return user;
              } else {
                // If it's a User object, use the ID
                return user.id;
              }
            });



            return {
              name: level.name,
              users: userIds  // Backend expects user IDs for levels
            };
          });



          return {
            action: assignment.action.id,
            levels: levels  // Use levels for regular actions
          };
        }
      });
      // Call the store action with transformed data
      await saveAssignments(transformedAssignments);

      // Reset UI
      setPendingAssignments([]);
      await loadActions();
      await loadAssignedActions();
      closeActionPopup();

      toast.success("Assignments saved successfully!");
    } catch (error) {
      console.error("Failed to save action assignments:", error);
      toast.error("Failed to save assignments. Check console for details.");
    }
  };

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
        const label = action.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()).join(' ');
        return { action: actionCode, label: label, description: `Triggered when ${action.toLowerCase()} occurs` };
      });
  };

  const saveBulkActions = async () => {
    const actionsToCreate = parseBulkActions(bulkActionsInput);
    if (actionsToCreate.length === 0) {
      toast('Please enter at least one valid action');
      return;
    }
    try {
      await createBulkActions(actionsToCreate);
      setBulkActionsInput("");
      setIsAdding(false);
    } catch (error) {
      console.error('Failed to create actions:', error);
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
    try {
      await updateAction(editingId, formData);
      setEditingId(null);
      setFormData({ action: "", label: "", description: "" });
    } catch (error) {
      console.error('Failed to update action:', error);
    }
  };

  const cancelEdit = () => {
    setEditingId(null);
    setFormData({ action: "", label: "", description: "" });
  };

  const handleDeleteAction = async (id: string) => {
    if (!confirm('Are you sure you want to delete this action?')) return;
    try {
      await deleteAction(id);
      setPendingAssignments(prev => prev.filter(pa => pa.action.id !== id));
    } catch (error) {
      console.error('Failed to delete action:', error);
    }
  };

  // Add this function to handle removing individual emails from the preview
  const handleRemoveEmailFromPreview = (emailToRemove: string, team: keyof TeamEmails) => {
    setTeamEmails(prev => {
      const currentEmails = prev[team].split(',')
        .map(email => email.trim())
        .filter(email => email.length > 0);

      const updatedEmails = currentEmails.filter(email => email !== emailToRemove);

      return {
        ...prev,
        [team]: updatedEmails.join(', ')
      };
    });
  };

  // Get preview of parsed actions
  const parsedActionsPreview = useMemo(() => parseBulkActions(bulkActionsInput), [bulkActionsInput]);


  // Show ALL actions, including those with levels OR teamEmails
  const actionsToShow = actions.filter(action =>
    (action.levels && action.levels.some(level => level.users && level.users.length > 0)) ||
    (action.teamEmails && action.teamEmails.length > 0)
  );
  if (loading && actions.length === 0) {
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
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold text-gray-800">Email Management</h2>
        {isAdding ? (
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={bulkActionsInput}
              onChange={(e) => setBulkActionsInput(e.target.value)}
              placeholder="Enter actions (comma separated)..."
              className="w-80 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
              disabled={loading}
            />
            <button
              onClick={saveBulkActions}
              disabled={loading || parsedActionsPreview.length === 0}
              className="flex items-center gap-2 bg-[#0080F7] text-white px-3 py-2 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 transition-colors"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Save ({parsedActionsPreview.length})
            </button>
            <button
              onClick={cancelAddActions}
              disabled={loading}
              className="flex items-center gap-2 bg-gray-500 text-white px-3 py-2 rounded-lg hover:bg-gray-600 disabled:bg-gray-400 transition-colors"
            >
              <X className="w-4 h-4" />
              Cancel
            </button>
          </div>
        ) : (
          <button
            onClick={handleAddActions}
            disabled={loading}
            className="flex items-center gap-2 bg-[#0080F7] text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Actions
          </button>
        )}
      </div>

      <div className="p-6 bg-white rounded-2xl">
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
          <div className="grid grid-cols-3 gap-4 px-4 py-2 border-b border-gray-300">
            <div className="font-semibold text-gray-700">Action</div>
            <div className="font-semibold text-gray-700">Levels & Users</div>
            <div></div>
          </div>
          {actionsToShow.map((action) => {
            const assignedAction = getAssignedAction(action.id);
            const isEditing = editingId === action.id;
            const hasAssignment = !!assignedAction;
            const isPending = pendingAssignments.some(pa => pa.action.id === action.id);
            const isOrderCreation = action.id === "Order Creation";

            return (
              <div key={action.id} className="p-1 border border-gray-200 hover:border-blue-300 transition-colors">
                {isEditing ? (
                  <div className="space-y-4">{/* Edit form remains the same */}</div>
                ) : (
                  <div className="grid grid-cols-3 gap-4 items-start">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-medium text-gray-800">
                          {action.label || action.name}
                        </h3>
                      </div>
                      <p className="text-xs text-gray-500">{action.description}</p>
                    </div>

                    <div>
                      {/* Show levels for regular actions */}
                      {!isOrderCreation && action.levels && action.levels.length > 0 ? (
                        <div className="flex flex-col gap-3">
                          {/* Sort levels by name to ensure Level 1 comes first */}
                          {action.levels
                            .slice() // Create a copy to avoid mutating the original array
                            .sort((a, b) => {
                              // Extract numbers from level names for proper numerical sorting
                              const getLevelNumber = (name) => {
                                const match = name.match(/Level\s+(\d+)/);
                                return match ? parseInt(match[1]) : 0;
                              };
                              return getLevelNumber(a.name) - getLevelNumber(b.name);
                            })
                            .map((level) => (
                              <div key={level.id} className="flex flex-row items-start gap-4 p-2">
                                <div className="min-w-[120px] text-gray-700">{level.name}</div>
                                <div className="flex flex-row flex-wrap gap-2 items-center">
                                  {level.users.length > 0 ? (
                                    level.users.map((user) => (
                                      <span key={user.id} className="text-xs text-gray-800 bg-blue-50 px-2 py-0.5 rounded-full">
                                        {user.email}
                                        {user.role && user.role !== 'email' && (
                                          <span className="ml-1 text-gray-500">({user.role})</span>
                                        )}
                                      </span>
                                    ))
                                  ) : (
                                    <span className="text-gray-400 text-xs italic">No users</span>
                                  )}
                                </div>
                              </div>
                            ))}
                        </div>
                      ) : /* Show team emails for Order Creation */
                        isOrderCreation && action.teamEmails && action.teamEmails.length > 0 ? (
                          <div className="flex flex-col gap-3">
                            {action.teamEmails.map((team) => (
                              <div key={team.id} className="flex flex-row items-start gap-4 p-2">
                                <div className="min-w-[120px] text-gray-700">{team.teamName}</div>
                                <div className="flex flex-row flex-wrap gap-2 items-center">
                                  {team.emails.length > 0 ? (
                                    team.emails.map((email, index) => (
                                      <span key={`${team.id}-${index}`} className="text-xs text-gray-800 bg-blue-50 px-2 py-0.5 rounded-full">
                                        {email}
                                      </span>
                                    ))
                                  ) : (
                                    <span className="text-gray-400 text-xs italic">No emails</span>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-gray-500 text-sm italic">No assignments</p>
                        )}
                    </div>

                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => handleEditAssignment(action)}
                        disabled={loading}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors disabled:opacity-50"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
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
                        disabled={loading}
                      >
                        <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                      </button>
                    )}
                    <h3 className="text-lg font-semibold text-gray-800">
                      {selectedActionForAssignment
                        ? `Assign Users - ${selectedActionForAssignment.label || selectedActionForAssignment.name}`
                        : 'Add'}
                    </h3>
                  </div>
                  <button
                    onClick={closeActionPopup}
                    className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                    disabled={loading}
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
                        <h4 className="font-medium text-gray-700 mb-4">Action</h4>
                        <div className="relative">
                          <button
                            onClick={() => setShowActionsDropdown(!showActionsDropdown)}
                            className="w-full flex items-center justify-between p-3 border border-gray-300 rounded-lg bg-white hover:border-blue-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-colors"
                          >
                            <span className="text-gray-500">Choose an action...</span>
                            <ChevronDown className={`w-5 h-5 text-gray-400 transition-transform ${showActionsDropdown ? 'transform rotate-180' : ''}`} />
                          </button>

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
                                    </div>
                                    <div className="text-sm text-gray-600 mt-1">{action.description}</div>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>

                      {pendingAssignments.length > 0 && (
                        <div className="flex items-center gap-3 mt-4">
                          <button
                            onClick={closeActionPopup}
                            disabled={loading}
                            className="flex-1 bg-[#7E7E7E] text-white py-3 px-4 rounded-lg disabled:bg-gray-400 transition-colors flex items-center justify-center gap-2"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={saveAllAssignments}
                            disabled={loading}
                            className="flex-1 bg-[#0080F7] text-white py-3 px-4 rounded-lg disabled:bg-gray-400 transition-colors flex items-center justify-center gap-2"
                          >
                            {loading ? (
                              <>
                                <Loader2 className="w-4 h-4 animate-spin" />
                                Saving All...
                              </>
                            ) : (
                              <>Save</>
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    // Level Assignment - Different UI for Order Creation vs Other Actions
                    <div className="space-y-6">
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                        <h4 className="font-medium text-gray-800 mb-1">
                          {selectedActionForAssignment.label || selectedActionForAssignment.name}
                        </h4>
                        <p className="text-sm text-gray-600">{selectedActionForAssignment.description}</p>
                      </div>

                      {isOrderCreationAction ? (
                        // TEAM EMAIL INPUTS FOR ORDER CREATION
                        <div className="space-y-4">
                          <div className="border border-gray-200 rounded-lg p-4">
                            <h5 className="font-medium text-gray-800 mb-3">Team Email Configuration</h5>

                            {/* SCM Team Input */}
                            <div className="mb-4">
                              <label className="block text-sm font-medium text-gray-700 mb-2">
                                SCM Team Emails
                              </label>
                              <textarea
                                value={teamEmails.scm}
                                onChange={(e) => handleTeamEmailChange('scm', e.target.value)}
                                placeholder="scmteam@company.com"
                                className="w-full h-20 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors resize-none"
                                disabled={loading}
                              />
                              <p className="text-xs text-gray-500 mt-1">
                                Enter SCM team email addresses separated by commas
                              </p>
                            </div>

                            {/* PPC Team Input */}
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-2">
                                PPC Team Emails
                              </label>
                              <textarea
                                value={teamEmails.ppc}
                                onChange={(e) => handleTeamEmailChange('ppc', e.target.value)}
                                placeholder="e.g., ppc-team@company.com, ppc-manager@company.com"
                                className="w-full h-20 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors resize-none"
                                disabled={loading}
                              />
                              <p className="text-xs text-gray-500 mt-1">
                                Enter PPC team email addresses separated by commas
                              </p>
                            </div>

                            {/* Show parsed email preview */}
                            {teamEmailsPreview.length > 0 && (
                              <div className="mt-4 p-3 bg-gray-50 rounded border">
                                <p className="text-xs font-medium text-gray-700 mb-2">Emails to be added:</p>
                                <div className="space-y-2">
                                  {teamEmails.scm.trim() && (
                                    <div>
                                      <p className="text-xs font-medium text-gray-600">SCM Team:</p>
                                      <div className="flex flex-wrap gap-1 mt-1">
                                        {parseEmails(teamEmails.scm).map((user, index) => (
                                          <div key={user.id} className="flex items-center gap-1 bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs">
                                            <span>{user.email}</span>
                                            <button
                                              onClick={() => handleRemoveEmailFromPreview(user.email, 'scm')}
                                              className="hover:text-blue-600 transition-colors ml-1"
                                              disabled={loading}
                                              type="button"
                                            >
                                              <X className="w-3 h-3" />
                                            </button>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                  {teamEmails.ppc.trim() && (
                                    <div>
                                      <p className="text-xs font-medium text-gray-600">PPC Team:</p>
                                      <div className="flex flex-wrap gap-1 mt-1">
                                        {parseEmails(teamEmails.ppc).map((user, index) => (
                                          <div key={user.id} className="flex items-center gap-1 bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs">
                                            <span>{user.email}</span>
                                            <button
                                              onClick={() => handleRemoveEmailFromPreview(user.email, 'ppc')}
                                              className="hover:text-blue-600 transition-colors ml-1"
                                              disabled={loading}
                                              type="button"
                                            >
                                              <X className="w-3 h-3" />
                                            </button>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      ) : (
                        // EXISTING LEVEL-BASED UI FOR OTHER ACTIONS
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
                                      disabled={loading}
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  )}
                                </div>
                              </div>

                              {level.users.length > 0 && (
                                <div className="mb-4">
                                  <div className="flex flex-wrap gap-2">
                                    {level.users.map(user => (
                                      <div key={user.id} className="flex items-center gap-2 bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm">
                                        <span>{user.email}</span>
                                        <button
                                          onClick={() => handleRemoveUser(user.id, level.id)}
                                          className="hover:text-blue-600 transition-colors"
                                          disabled={loading}
                                        >
                                          <X className="w-3 h-3" />
                                        </button>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}

                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Add Users</label>
                                <div className="relative mb-2">
                                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                                  <input
                                    type="text"
                                    value={levelSearchQueries[level.id] || ""}
                                    onChange={e => handleLevelSearchChange(level.id, e.target.value)}
                                    placeholder="Search by email..."
                                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
                                    disabled={loading}
                                  />
                                </div>

                                {levelSearchQueries[level.id] && getFilteredUsersForLevel(level.id).length > 0 && (
                                  <div className="border border-gray-200 rounded-lg bg-white shadow-lg max-h-40 overflow-y-auto">
                                    {getFilteredUsersForLevel(level.id).map(user => (
                                      <button
                                        key={user.id}
                                        onClick={() => handleUserSelect(user, level.id)}
                                        className="w-full px-4 py-3 text-left hover:bg-gray-50 border-b border-gray-100 last:border-b-0 transition-colors disabled:opacity-50"
                                        disabled={loading || level.users.some(u => u.id === user.id)}
                                      >
                                        <div className="font-medium text-gray-800">{user.email}</div>
                                        <div className="text-sm text-gray-500 capitalize">{user.role}</div>
                                      </button>
                                    ))}
                                  </div>
                                )}

                                {levelSearchQueries[level.id] && getFilteredUsersForLevel(level.id).length === 0 && (
                                  <div className="px-3 py-2 text-sm text-gray-500 text-center border border-gray-200 rounded-lg">
                                    No users found
                                  </div>
                                )}
                              </div>
                            </div>
                          ))}

                          {/* Add Level Button - Only show for non-Order Creation actions */}
                          {!isOrderCreationAction && (
                            <div className="flex justify-center gap-2">
                              <button
                                onClick={handleAddLevel}
                                className="flex items-center gap-2 text-blue-600 hover:text-blue-700 transition-colors border border-dashed border-gray-300 rounded-lg hover:border-blue-300 px-4 py-2"
                                disabled={loading}
                              >
                                <Plus className="w-4 h-4" />
                                Add Level
                              </button>

                              <button
                                onClick={saveActionAssignmentToState}
                                disabled={loading || (isOrderCreationAction ? parseTeamEmails(teamEmails).length === 0 : assignmentLevels.some(level => level.users.length === 0))}
                                className="bg-[#0080F7] text-white py-2 px-4 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
                              >
                                <FaCheckCircle />
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default React.memo(ActionManagement);