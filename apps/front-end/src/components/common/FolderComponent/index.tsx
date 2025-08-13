import React, { useEffect, useRef, useState } from 'react';
import styled, { css } from 'styled-components';
import { useNavigate } from 'react-router-dom';
import SubFolderList from './util/Minilist';
import BulkDragDropUpload from '../Upload/Upload';
import { useUploadedFiles } from '../../store/upload.store';
import folderIcon from "../../assets/folderIcon.svg"
import grid from "../../assets/gridView.svg"
import list from "../../assets/listView.svg"
import upArrow from "../../assets/up-arrow.png"
import downArrow from "../../assets/down-arrow.png"
interface IfolderNames {
  [key: string]: boolean;
}

interface UploadStateItem {
  id: number;
  uploaded: number;
  total: number;
  progress: number;
  subFolders?: any[];
}

interface UploadStates {
  [key: string]: UploadStateItem[];
}

interface FileUploadSystemProps {
  FolderConfigs: UploadStates;
  filterNames?: string[];
  showUploadButton?: boolean;
  showProgress?: boolean;
  showViewToggle?: boolean;
  showExpandControls?: boolean;
  showFolderFilter?: boolean;
  defaultViewMode?: 'grid' | 'list';
  onFolderClick?: (folderName: string) => void;
  renderCustomSubFolderContent?: (folder: string) => React.ReactNode;
  renderCustomGridItem?: (folder: string) => React.ReactNode;
  renderCustomRight?: (folder: string) => React.ReactNode

}

const FileUploadSystem = ({
  FolderConfigs,
  showUploadButton = true,
  showProgress = true,
  showViewToggle = true,
  showExpandControls = true,
  showFolderFilter = true,
  defaultViewMode = 'list',
  onFolderClick,
  renderCustomSubFolderContent,
  renderCustomGridItem,
  renderCustomRight


}: FileUploadSystemProps) => {
  const uploadStates = FolderConfigs;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [folders, setFolders] = useState(Object.keys(uploadStates));
  const [activeFolderFilter, setActiveFolderFilter] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>(defaultViewMode);

  const initialExpandedState = folders.reduce((acc, folder) => {
    acc[folder] = false;
    return acc;
  }, {} as IfolderNames);

  const [expandedFolders, setExpandedFolders] = useState(initialExpandedState);

  const toggleFolder = (folder: string) => {
    setExpandedFolders(prev => ({
      ...prev,
      [folder]: !prev[folder],
    }));
  };

  const handleFileUpload = (e, folder: string) => {
    const file = e.target.files?.[0];

  };

  const selectFilter = (folder: string) => {
    if (folder == "All") {
      setActiveFolderFilter(null)
    } else {
      setActiveFolderFilter(prev => (prev === folder ? null : folder));
    }
  };

  const toggleViewMode = () => {
    setViewMode(prev => prev === 'grid' ? 'list' : 'grid');
  };

  const toggleAllFolders = (expand: boolean) => {
    const newState = { ...expandedFolders };
    for (const folder in newState) {
      newState[folder] = expand;
    }
    setExpandedFolders(newState);
  };

  const navigate = useNavigate();




  return (
    <Container>
      <Header>
        <Title>Folders</Title>
        {showExpandControls && (
          <ViewControls>
            {/* <ToggleButton onClick={() => toggleAllFolders(true)}>Expand All</ToggleButton>
            <ToggleButton onClick={() => toggleAllFolders(false)}>Collapse All</ToggleButton> */}
            {showViewToggle && (
              <ViewToggle>


                <Icon
                  src={grid}
                  alt="Grid View"
                  active={viewMode === 'grid'}
                  onClick={() => setViewMode('grid')}
                />

                <Icon
                  src={list}
                  alt="List View"
                  active={viewMode === 'list'}
                  onClick={() => setViewMode('list')}
                />



              </ViewToggle>
            )}
          </ViewControls>
        )}
      </Header>

      {showFolderFilter && (
        <StyledCardContainer>
          {folders.map((folder, index) => (
            <StyledCard
              key={folder}
              selected={activeFolderFilter === folder}
              onClick={() => selectFilter(folder)}
            >
              {folder}
            </StyledCard>
          ))}

          <StyledCard
            key={"all Filter"}
            selected={activeFolderFilter == null}
            onClick={() => selectFilter("All")}
          >
            Reset
          </StyledCard>
        </StyledCardContainer>
      )}

      {viewMode === 'list' ? (
        <FolderAccordion>
          {folders
            .filter(folder => !activeFolderFilter || folder === activeFolderFilter)
            .map((folder) => (
              <Folder key={folder}>
                <FolderHeader onClick={() => toggleFolder(folder)}>
                  <StyledImg src={folderIcon}></StyledImg>
                  <FolderName>

                    {folder}</FolderName>

                  <>{renderCustomRight && renderCustomRight(folder)}</>

                  {uploadStates[folder].map((state) => (
                    <React.Fragment key={state.id}>
                      {showProgress && (
                        <>
                          <FileCount>{state.uploaded}/{state.total} Files</FileCount>
                          <ProgressContainer>
                            <ProgressBar>
                              <ProgressFill width={state.progress} />
                            </ProgressBar>
                            <ProgressText>{state.progress}%</ProgressText>
                          </ProgressContainer>
                        </>
                      )}
                      {showUploadButton && <UploadButton >

                        <input type="file" multiple style={{ display: "none" }} ref={fileInputRef} onClick={(e) => handleFileUpload(e, folder)} />
                      </UploadButton>}
                    </React.Fragment>
                  ))}

                  <FolderStatus>
                    {uploadStates[folder].length > 0 && (
                      <FolderToggle>{expandedFolders[folder] ?
                       
                          <Circle bgColor="#0973BA" style={{border:"1px"}}>
                            <img src={upArrow} alt="Up Arrow" />
                          </Circle>

                      : <Circle bgColor="white">
                          <img src={downArrow} alt="Down Arrow" />
                        </Circle>

                        

                      }

                      </FolderToggle>
                    )}
                  </FolderStatus>
                </FolderHeader>

                {expandedFolders[folder] && (
                  <FolderContent>
                    {renderCustomSubFolderContent ?
                      renderCustomSubFolderContent(folder) :
                      <BulkDragDropUpload config={FolderConfigs[folder]} />
                    }
                  </FolderContent>
                )}
              </Folder>
            ))}
        </FolderAccordion>
      ) : (
        <GridContainer>
          {folders
            .filter(folder => !activeFolderFilter || folder === activeFolderFilter)
            .map((folder) => (
              <GridItem key={folder} onClick={(e) => handleFileUpload(e, folder)}>
                {renderCustomGridItem ? (
                  renderCustomGridItem(folder)
                ) : (
                  <GridItemHeader>
                    <FolderName>{folder}</FolderName>
                  </GridItemHeader>
                )}
              </GridItem>
            ))}
        </GridContainer>
      )}
    </Container>
  );
};

const Circle = styled.div<{ bgColor: string }>`
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: ${({ bgColor }) => bgColor};
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  border: ${({ bgColor }) => (bgColor === 'white' ? '1px solid #ccc' : 'none')};
`;

const CircleWrapper = styled.div`
  display: flex;
  gap: 10px;
`;


const Icon = styled.img<{ active?: boolean }>`
  width: 30px;
  height: 30px;
  cursor: pointer;
  padding: 4px;
  border-radius: 4px;
  background: white;
  opacity: 0.6;
  transition: background 0.2s ease, opacity 0.2s ease;

  ${({ active }) =>
    active &&
    css`
      background: #e0f0ff; /* Light blue */
      opacity: 1;
    `}
`;
// ---------- Styled Components ----------
// (Keep all your existing styled components exactly the same)


// ---------- Styled Components ----------
const StyledImg = styled.img`

`
const Container = styled.div`
 margin-bottom: 20px;
  margin-top: 20px;
  margin-left: 20px;
  margin-right: 10px;
  border-radius:17px;
  padding:20px 20px;
  display: flex;
  flex-direction:column;
  justify-content: center;
  background-color:${(props) => props.theme.colors.primary};
  font-family:${(props) => props.theme.fontFamily};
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

  border: 1px solid #ddd;
  padding: 6px 12px;
  font-size: 12px;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s;


`;

const ViewToggle = styled(ToggleButton)`
  background-color: white;
  color: white;
  display:flex;
  gap:2px;

 
`;

const StyledCardContainer = styled.div`
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  width:100%;
  margin-bottom: 20px;
`;

const StyledCard = styled.div<{ selected?: boolean }>`
  display: flex;
  justify-content: center;
  align-items: center;
  text-align:center;
  max-width: 270px;

  padding:20px;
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
 
  border-radius: 8px;
  overflow: hidden;
`;

const GridContainer = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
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
   border: 1px solid #e0e0e0;
   border-radius:6.81px;
  // background-color: #f5f5f5;
  cursor: pointer;
  // transition: background-color 0.2s;

  // &:hover {
  //   background-color: #e0e0e0;
  // }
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
  
  display:flex;
  width: 50px;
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

export default FileUploadSystem;