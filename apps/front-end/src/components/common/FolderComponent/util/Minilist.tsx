import React, { useState } from 'react';
import styled from 'styled-components';
import View from "../../../assets/icons/View.svg";
import Upload from "../../../assets/icons/upload.svg";
import PDFViewerFullScreenNative from '../../pdfFileView/pdfView';
import MiniUploadContainer from '../../Upload/drag.file';
import { useUploadActions } from '../../../store/upload.store';
import infoSvg from "../../../assets/info.svg.svg"
export const isValidJSONObject = (data: any): data is Record<string, any> => {
  return (
    data !== null &&
    typeof data === "object" &&
    !Array.isArray(data)
  );
};
const SubFolderList = ({ subfolders = [], id }) => {

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5; // you can change this number
  const { getSignedUrl } = useUploadActions()
  const [open, setOpen] = useState(false); // State to toggle PDF viewer
  const [pdfUrl, setPdfUrl] = useState(""); // State to store PDF URL for viewing


  const handlePrevious = () => {
    if (currentPage > 1) {
      setCurrentPage(prev => prev - 1);
    }
  };



  const handleViewClick = async (path: string) => {
    let sighedUrl = await getSignedUrl(path)
    setPdfUrl(sighedUrl.path); // Set PDF URL when 'View' is clicked
    setOpen(true); // Open the PDF viewer overlay
  };
  const extracted_data = {

    "BL_AWB_Number": "VSLLCCU061",
    "Date": "07-05-2025",
    "Entry_Number": 321,
    "Invoice_Numbers": [
      "90052159",
      "90052196"
    ],
  }


  const renderData = (data) => {
    return Object.entries(data).flatMap(([key, value]) => {
      if (Array.isArray(value)) {
        const [showAll, setShowAll] = useState(false);
        const halfLength = Math.ceil(value.length / 2);
        const itemsToShow = showAll ? value : value.slice(0, halfLength);

        return [
          ...itemsToShow.map((item, index) => (
            <div key={key}>{`${key}: ${item || " "}`}</div>
          )),
          value.length > halfLength && (
            <h3
              key={`${key}-toggle`}
              onClick={() => setShowAll(!showAll)}
              style={{ margin: '8px 0', cursor: 'pointer', textUnderlinePosition: "under" }}
            >
              {showAll ? 'Show Less' : `Show ${value.length - halfLength} More`}
            </h3>
          )
        ];
      }
      return <div key={key}>{`${key}: ${value || " "}`}</div>;
    });
  };




  return (
    <>
      {/* PDF Viewer Fullscreen Overlay */}
      {open && (
        <PDFViewerFullScreenNative
          fileUrl={pdfUrl}
          onClose={() => setOpen(false)} // Close the overlay when the user clicks "Close"
        />
      )}

      <ListContainer>
        <MiniUploadContainer
          position="absolute"
          top="-80px"
          right="100px"
          id={id}
        >
          {subfolders.map((folder, index) => (
            <FolderItem key={index}>




              <FolderName>
                <HoverImage>
                  <img src={infoSvg}></img>
                  <Tooltip className="tooltip">
                    {folder?.extracted_data?.data?.["extracted data"] && renderData(folder?.extracted_data?.data?.["extracted data"])}
                  </Tooltip>
                </HoverImage>
                {folder.title}
                {console.log()}

              </FolderName>

              <FolderActions>
                <IconButton title="Upload">
                  <img src={Upload} alt="Upload" />
                </IconButton>
                <IconButton
                  title="View"
                  onClick={() => handleViewClick(folder.filePath)} // Update the URL to the actual PDF location
                >
                  <img src={View} alt="View" />
                </IconButton>
              </FolderActions>
            </FolderItem>
          ))}

        </MiniUploadContainer>


      </ListContainer>


    </>
  );
};

// Styled Components
const IconButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  background: none;
  border: 1px solid #ddd;
  border-radius: 4px;
  cursor: pointer;
  color: #555;
  transition: all 0.2s;
  position: relative;
  z-index:999;
  &:hover {
    background-color: #e9e9e9;
    color: #333;
    border-color: #ccc;
  }

  &::after {
    content: attr(title);
    position: absolute;
    bottom: -28px;
    left: 50%;
    transform: translateX(-50%);
    background: #333;
    color: white;
    padding: 4px 8px;
    border-radius: 4px;
    font-size: 12px;
    opacity: 0;
    transition: opacity 0.2s;
    pointer-events: none;
    white-space: nowrap;
  }

  &:hover::after {
    opacity: 1;
  }
`;

const ListContainer = styled.div`
  // width: 80%;
  // position: relative;
  // left: 10%;
  // overflow: hidden;
`;

const HoverImage = styled.div`
 &:hover .tooltip {
    opacity: 1;
    visibility: visible;
    transform: translateY(0);
  }`


const FolderItem = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px;
  border: none;
  border-bottom: 1px solid transparent; /* for layout */
  background-image: radial-gradient(#e0e0e0 1px, transparent 1px);
  background-size: 6px 1px; /* Adjust spacing here */
  background-repeat: repeat-x;
  background-position: bottom left;
  
  
  position: relative;

  &:last-child {
    border-bottom: none;
  }

  // &:hover {
  //   background-color: #f0f0f0;
  // }

 
`;

const FolderName = styled.div`
  font-size: 16px;
  font-weight: 500;
  float: left;
  margin: 10px;
  position: relative;
  display:flex;
  flex-direction:row;
  gap:60px;
`;
const Tooltip = styled.div`
  position: absolute;
  top: -100%; /* Position above the element */
  left: 0;
  background: white;
  color: #333;
  padding: 8px 12px;
  border-radius: 6px;
  font-size: 13px;
  white-space: nowrap;
  opacity: 0;
  visibility: hidden;
  transform: translateY(10px);
  transition: all 0.3s ease;
  z-index: 10;
  border: 1px solid #007BFF; /* Highlighted border */
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1); /* Clean shadow */

  div {
    margin: 4px 0;
  }

  &::before {
    content: "";
    position: absolute;
    bottom: -6px;
    left: 10px;
    border-width: 6px;
    border-style: solid;
    border-color: white transparent transparent transparent;
    filter: drop-shadow(0 -1px 1px rgba(0,0,0,0.1));
  }
`;


const FolderActions = styled.div`
  display: flex;
  gap: 12px;
`;

const PaginationContainer = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  margin-top: 20px;
  gap: 10px;
`;

const PageButton = styled.button`
  padding: 6px 12px;
  background-color: #1976d2;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;

  &:disabled {
    background-color: #ccc;
    cursor: not-allowed;
  }

  &:hover:not(:disabled) {
    background-color: #115293;
  }
`;

const PageInfo = styled.span`
  font-size: 14px;
  color: #333;
`;

export default SubFolderList;
