// ProgressBar.tsx
import React from 'react';
import styled from 'styled-components';

type ProgressBarProps = {
  progress: number; // Value between 0 and 100
  height?: string;  // Optional height, e.g., "10px"
  status?: "pending" | "completed" | "delayed"; 
};

const Container = styled.div<{ height: string }>`
  width: 100%;
  background-color: #e0e0df;
  border-radius: 8px;
  overflow: hidden;
  height: ${(props) => props.height};
`;

const Filler = styled.div<{ progress: number, status?: string }>`
  height: 100%;
  width: ${(props) => props.progress}%;
  background-color: ${(props) => {
    switch (props.status) {
      case "completed": return "#3AB24E"; // green
      case "pending": return "#CDA71C";   // yellow
      case "delayed": return "#CF181F";   // red
      default: return "#0973BA";         // default blue
    }
  }};
  transition: width 0.3s ease-in-out;
`;

const ProgressBar: React.FC<ProgressBarProps> = ({ 
  progress, 
  height = '12px',
  status 
}) => {
  return (
    <Container height={height}>
      <Filler progress={Math.min(100, Math.max(0, progress))} status={status} />
    </Container>
  );
};


export default ProgressBar;
