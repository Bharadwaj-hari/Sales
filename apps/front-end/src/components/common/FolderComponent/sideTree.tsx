import React from 'react';
import styled from 'styled-components';

const Sidebar = styled.div`
  width: 250px;
  background: #f5f5f5;
  border-right: 1px solid #ccc;
  padding: 10px;
`;

const Folder = styled.div`
  cursor: pointer;
  padding: 6px;
  &:hover {
    background: #e0e0e0;
  }
`;

const SidebarTree = ({ onSelect }) => {
  const folders = ['Documents', 'Pictures', 'Music', 'Downloads'];

  return (
    <Sidebar>
      <h4>Folders</h4>
      {folders.map((folder) => (
        <Folder key={folder} onClick={() => onSelect([folder])}>
          📁 {folder}
        </Folder>
      ))}
    </Sidebar>
  );
};

export default SidebarTree;
