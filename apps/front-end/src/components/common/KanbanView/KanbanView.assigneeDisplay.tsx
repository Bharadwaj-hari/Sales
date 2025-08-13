// src/components/CommonUI/AssigneeDisplay.tsx

import React from 'react';
import { AssigneeDisplayProps } from './types';


const AssigneeDisplay: React.FC<AssigneeDisplayProps> = ({
  assignee,
  size = 'md',
  showName = false,
  className = ''
}) => {
  const avatarSizeClasses = {
    sm: 'h-5 w-5 text-xs',
    md: 'h-6 w-6 text-sm',
    lg: 'h-8 w-8 text-base',
  };

  const nameSizeClasses = {
    sm: 'text-xs',
    md: 'text-sm',
    lg: 'text-base',
  };

  return (
    <div className={`flex items-center ${className}`}>
      <img
        className={`inline-block rounded-full ring-2 ring-white ${avatarSizeClasses[size]}`}
        src={assignee.avatarUrl || `https://ui-avatars.com/api/?name=${assignee.name.split(' ').join('+')}&background=random&color=fff`}
        alt={assignee.name}
        title={assignee.name}
      />
      {showName && (
        <span className={`ml-2 text-gray-700 ${nameSizeClasses[size]}`}>
          {assignee.name}
        </span>
      )}
    </div>
  );
};

export default AssigneeDisplay;
