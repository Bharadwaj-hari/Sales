export function listActionsAndUrls(roleData) {
    const actionsList = [];
  
    // Iterate over all modules and pages to extract actions
    roleData.role.module.forEach(module => {
      module.modulePageConnection.forEach(modulePage => {
        modulePage.action.forEach(action => {
          if (action.roleIsActive) {
            actionsList.push({
              action: action.action,
              modulePageUrl: modulePage.modulePageUrl
            });
          }
        });
      });
    });
  
    return actionsList;
  }