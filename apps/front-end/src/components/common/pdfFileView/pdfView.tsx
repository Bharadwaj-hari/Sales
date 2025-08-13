import React from "react";
import styled from "styled-components";

// Full-screen overlay background
const Overlay = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.75); // semi-transparent dark overlay
  z-index: 9998;
  display: flex;
  justify-content: center;
  align-items: center;
`;

// Modal wrapper for the PDF iframe
const ModalWrapper = styled.div`
  position: relative;
  width: 95%;
  height: 95%;
  background: white;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 0 20px rgba(0, 0, 0, 0.3);

  @media (max-width: 768px) {
    width: 100vw;
    height: 100vh;
    border-radius: 0;
  }
`;

// Close button at top-right corner
const CloseButton = styled.button`
  position: absolute;
  top:20px;
  right:170px;
  background: #3498db;
  color: white;
  border: none;
  padding: 8px 16px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 16px;
  z-index: 100000;

  &:hover {
    background: #2980b9;
  }

  &:focus {
    outline: none;
    box-shadow: 0 0 0 2px rgba(52, 152, 219, 0.5);
  }
`;

// Full-size PDF viewer
const Iframe = styled.iframe`
  width: 100%;
  height: 100%;
  border: none;
  
`;

interface PDFViewerProps {
  fileUrl: string;
  onClose: () => void;
}

const PDFViewerSidebar: React.FC<PDFViewerProps> = ({ fileUrl, onClose }) => {
  return (
    <Overlay>
      <ModalWrapper>
        <CloseButton onClick={onClose}>Close</CloseButton>
        <Iframe src={fileUrl} title="PDF Viewer" style={{background:"transparent"}} />
      </ModalWrapper>
    </Overlay>
  );
};

export default PDFViewerSidebar;
