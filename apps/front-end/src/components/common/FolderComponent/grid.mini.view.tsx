import React, { useEffect, useState } from 'react';
import styled from 'styled-components';

import { useLocation } from 'react-router-dom';
import BulkDragDropUpload from '../Upload/Upload';
import MiniUploadContainer from '../Upload/drag.file';

interface IfolderNames {
  [key: string]: boolean;
}

interface rootProps {
  FolderConfigs: UploadStates;
}

interface UploadStateItem {
  id: number;
  uploaded: number;
  total: number;
  progress: number;
}

interface UploadStates {
  [key: string]: UploadStateItem[];
}

const GridMiniView = () => {
  const location = useLocation();
  const state = location.state;
  
  return (
    <>
     <Wrapper>
    <Container>
       
       <BulkDragDropUpload mini={true} config={state.config} ></BulkDragDropUpload>
        
     
    </Container>
    </Wrapper>
    </>
  );
};

const Wrapper = styled.div`
  margin-bottom: 20px;
  margin-top: 20px;
  margin-left: 20px;
  margin-right: 10px;
  border-radius:5px;
  padding:20px 20px;
  display: flex;
  flex-direction:column;
  justify-content: center;
  background-color:${(props) => props.theme.colors.primary};
  font-family:${(props) => props.theme.fontFamily};
`;

// ---------- Styled Components ----------

const Container = styled.div`
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
  font-family: Arial, sans-serif;
`;

const Header = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
`;

const Title = styled.h2`
  margin: 0;
  color: #333;
  font-size: 20px;
`;

const ViewControls = styled.div`
  display: flex;
  gap: 10px;
`;

const ToggleButton = styled.button`
  background-color: #f0f0f0;
  color: #333;
  border: 1px solid #ddd;
  padding: 6px 12px;
  font-size: 12px;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    background-color: #e0e0e0;
  }
`;

const ViewToggle = styled(ToggleButton)`
  background-color: #1976d2;
  color: white;

  &:hover {
    background-color: #145ea8;
  }
`;

const StyledCardContainer = styled.div`
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  margin-bottom: 20px;
`;

const StyledCard = styled.div<{ selected?: boolean }>`
  display: flex;
  justify-content: center;
  align-items: center;
  width: 100px;
  height: 30px;
  background-color: ${({ theme, selected }) =>
    selected ? theme.colors.background : theme.colors.background2};
  color: white;
  box-shadow: 1px 1px 5px rgba(0, 0, 0, 0.1);
  border-radius: 10px;
  margin: 10px;
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 1px 3px 7px rgba(0, 0, 0, 0.15);
  }
`;

const FolderAccordion = styled.div`
  width: 100%;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  overflow: hidden;
`;

const GridContainer = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 20px;
  margin-top: 20px;
`;

const GridItem = styled.div`
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  padding: 15px;
  display: flex;
  flex-direction: column;
  gap: 15px;
  transition: all 0.2s;
  background-color: #f9f9f9;

  &:hover {
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
    transform: translateY(-2px);
  }
`;

const GridItemHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  cursor: pointer;
`;

const Folder = styled.div`
  width: 100%;
  border-bottom: 1px solid #e0e0e0;
  padding: 10px;

  &:last-child {
    border-bottom: none;
  }
`;

const FolderHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 30px;
  padding: 12px 16px;
  background-color: #f5f5f5;
  cursor: pointer;
  transition: background-color 0.2s;

  &:hover {
    background-color: #e0e0e0;
  }
`;

const FolderName = styled.div`
  font-weight: 500;
  flex-grow: 1;
`;

const FolderStatus = styled.div`
  display: flex;
  align-items: center;
`;

const FolderToggle = styled.div`
  font-size: 18px;
  width: 20px;
  text-align: center;
`;

const FolderContent = styled.div`
  width: 100%;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 20px;
  background-color: white;
`;

const FlexColumDiv = styled.div`
  display: flex;
  flex-direction: column;
  width: 300px;
`;

const FileCount = styled.div`
  font-size: 14px;
  color: #555;
`;

const ProgressContainer = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  width: 50%;
`;

const ProgressBar = styled.div`
  flex: 1;
  height: 6px;
  background-color: #e0e0e0;
  border-radius: 3px;
  overflow: hidden;
`;

const ProgressFill = styled.div<{ width: number }>`
  height: 100%;
  width: ${({ width }) => width}%;
  background-color: ${({ theme }) => theme.colors.background};
  border-radius: 3px;
  transition: width 0.3s ease;
`;

const ProgressText = styled.div`
  font-size: 12px;
  color: #666;
  min-width: 30px;
`;

const UploadButton = styled.button`
  background-color: #1976d2;
  color: white;
  border: none;
  padding: 6px 12px;
  font-size: 12px;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    background-color: #145ea8;
    transform: translateY(-1px);
  }

  &:active {
    transform: translateY(0);
  }
`;

export default GridMiniView;