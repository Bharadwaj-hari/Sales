import React, { useState, useRef, useEffect } from "react";
import styled from "styled-components";
import SubFolderList, { isValidJSONObject } from "../FolderComponent/util/Minilist";
import folderImg from "../../assets/icons/folder.png";
import {
  useUploadActions,
  useUploadProgress,
  useUploading,
  useUploadedFiles,
} from "../../store/upload.store";
import { useUserInfo } from "../../store/auth.store";
import Upload from "../../../src/assets/UPLOAD_BUTTON.svg" 
interface IBulkDragDropUpload {
  mini?: boolean;
  config?:any;
}

const renderData = (data) => {
  return Object.entries(data).flatMap(([key, value]) => {
    if (Array.isArray(value)) {
      return value.map((item, index) => (
        <tr key={`${key}-${index}`}>{`${key} ${index}: ${item}`}</tr>
      ));
    }
    return <tr key={key}>{`${key}: ${value || " "}`}</tr>;
  });
};

const BulkDragDropUpload = ({ mini,config }: IBulkDragDropUpload) => {
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const extracted_data = {
    BL_AWB_Number: "VSLLCCU061",
    Date: "07-05-2025",
    Entry_Number: 321,
    Invoice_Numbers: ["90052159", "90052196"],
  };

  const userInfo=useUserInfo()
  const [files, setFiles] = useState<File[]>([]);
  const FileList = useUploadedFiles();

  const fileInputRef = useRef<HTMLInputElement>(null);

  const { uploadDocumentsAction, getUploadedDocumentsAction } = useUploadActions();
  const uploadProgress = useUploadProgress();

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation()
    const droppedFiles = Array.from(e.dataTransfer.files);
    setFiles((prev) => [...prev, ...droppedFiles]);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
     e.stopPropagation()
    e.preventDefault();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.stopPropagation()
    if (e.target.files) {
      
      const selectedFiles = Array.from(e.target.files);
      setFiles((prev) => [...prev, ...selectedFiles]);
    }
  };

  useEffect(() => {
    if (files.length > 0) {
      handleUpload();
    }
  }, [files]);

  useEffect(() => {
    
    const get = async () => await getUploadedDocumentsAction(config[0]?.id);
    get();
  }, []);

  const handleUpload = async () => {
    if (files.length === 0) return;

    await uploadDocumentsAction({
      createdBy: userInfo.id,
      materialId:config[0]?.id,
      files: files,
    });
    await getUploadedDocumentsAction(config[0]?.id);
    setFiles([]); // Clear after upload
  };

  const handleClick = () => {
    fileInputRef.current?.click();
  };
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentFiles = FileList[config[0]?.id]?.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(FileList[config[0]?.id]?.length / itemsPerPage);


  // const indexOfLastItem = currentPage * itemsPerPage;
  // const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  // const currentFiles = FileList?.slice(indexOfFirstItem, indexOfLastItem);
  // const totalPages = Math.ceil(FileList?.length / itemsPerPage);

  return (
    <>
      {(!mini && !(FileList[config[0]?.id]?.length > 0)) ? (
        <UploadContainer onDrop={handleDrop} onDragOver={handleDragOver} onClick={handleClick}>
          <p>Drag and drop multiple files here</p>
          <p>or click to select files</p>
          {uploadProgress > 0 && uploadProgress !== 100 && <ProgressBar percent={uploadProgress} />}
          <input type="file" multiple style={{ display: "none" }} ref={fileInputRef} onChange={handleFileChange} />
        </UploadContainer>
      ) : <></>

      }
      
      {!mini && FileList[config[0]?.id]?.length > 0 && <SubFolderList subfolders={FileList[config[0]?.id]} id={config[0]?.id}></SubFolderList>}

      {mini && (
        <Wrapper>
         
        <StyledBox onDrop={handleDrop} onDragOver={handleDragOver} onClick={handleClick} >
          <img src={Upload}></img>
          <input type="file" multiple style={{ display: "none" }} ref={fileInputRef} onChange={handleFileChange} />
        </StyledBox>
    
          <GridContainer onDrop={handleDrop} onDragOver={handleDragOver} onClick={handleClick}>
           
          
            {(FileList[config[0]?.id] as any)?.map((folder) => (
              <TooltipWrapper>
               
                <GridItem key={folder}>
                 
               

                   <GridItemHeader>

                    
                       <StyledImg src={folderImg} />

                  </GridItemHeader>
                  <FolderName>{folder.title}</FolderName>
                </GridItem>
              
              </TooltipWrapper>
            ))}

          
            
              
          </GridContainer>

          <PaginationContainer>
            <PaginationButton
              onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
            >
              Previous
            </PaginationButton>
            <PageIndicator>
              Page {currentPage} of {totalPages}
            </PageIndicator>
            <PaginationButton
              onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
            >
              Next
            </PaginationButton>
          </PaginationContainer>
        </Wrapper>
      )}

      {uploadProgress > 0 && uploadProgress !== 100 && <ProgressBar percent={uploadProgress} />}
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
const StyledBox = styled.div`
  width: 123px;
  height: 40px;
  s
  // position: relative;
  // top:0px;
  
  // margin:20px;

  // top: 20px;
  // right:90vh;
  
`;

const UploadContainer = styled.div`
  width: 400px;
  margin: 2rem auto;
  padding: 2rem;
  border: 2px dashed #3498db;
  border-radius: 8px;
  text-align: center;
  background-color: #f9f9f9;
  cursor: pointer;
`;

const MiniUploadContainer = styled.div`
  width: 70px;
  height: 50px;
  border: 2px dashed #3498db;
  border-radius: 8px;
  text-align: center;
  background-color: #f9f9f9;
  cursor: pointer;
  position: absolute;
  top: -80px;
  right: 100px;
`;

const ParentContainer = styled.div`
  position: relative;
  width: 100%;
  height: 100%;

  
  margin: 70px;
`;

const ProgressBar = styled.div<{ percent: number }>`
  height: 10px;
  background: #3498db;
  width: ${(props) => props.percent}%;
  margin-top: 10px;
  border-radius: 5px;
  transition: width 0.3s ease;
`;

const PaginationContainer = styled.div`
  margin-top: 20px;
  float: right;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 16px;
`;

const PaginationButton = styled.button`
  background-color: #3498db;
  color: white;
  border: none;
  padding: 8px 16px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
  transition: background-color 0.3s;

  &:hover:not(:disabled) {
    background-color: #2980b9;
  }

  &:disabled {
    background-color: #bdc3c7;
    cursor: not-allowed;
  }
`;

const PageIndicator = styled.span`
  font-size: 16px;
  font-weight: bold;
`;

const StyledImg = styled.img`
  width: 43px;
  margin: 20%;
`;

const GridContainer = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(198px, 1fr));
  gap: 20px;
  margin-top: 20px;
`;

const GridItem = styled.div`
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  padding: 15px;
  display: flex;
  height: 200px;
  flex-direction: column;
  gap: 15px;
  background-color: #F6F9FF;
  transition: all 0.2s;

  &:hover {
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
    transform: translateY(-2px);
  }
`;

const GridItemHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
`;

const TooltipWrapper = styled.div`
  position: relative;
  display: inline-block;

  &:hover .tooltip {
    opacity: 1;
    visibility: visible;
    transform: translateY(0);
    z-index: 100;
  }
`;

const FolderName = styled.div`
  font-weight: 500;
  flex-grow: 1;
`;

const Tooltip = styled.div`
  position: absolute;
  top: -50%;
  left: 0;
 
  background: #333;
  color: white;
  padding: 8px 12px;
  border-radius: 6px;
  font-size: 12px;
  white-space: nowrap;
  opacity: 0;
  visibility: hidden;
  transform: translateY(10px);
  transition: all 0.3s ease;
  z-index: 0;

  div {
    margin: 2px 0;
  }
`;

export default BulkDragDropUpload;
