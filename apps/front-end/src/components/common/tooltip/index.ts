// import React from 'react';
// import styled from 'styled-components';

// const TooltipContainer = styled.div`
//   font-family: Arial, sans-serif;
//   max-width: 300px;
//   border-radius: 8px;
//   box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
//   background: white;
//   padding: 16px;
// `;

// const TooltipTitle = styled.h3`
//   margin: 0 0 12px 0;
//   font-size: 16px;
//   color: #333;
// `;

// const Divider = styled.div`
//   height: 1px;
//   background: #eee;
//   margin: 8px 0;
// `;

// const TooltipContent = styled.p`
//   margin: 8px 0;
//   font-size: 14px;
//   color: #666;
// `;

// const HighlightSection = styled.div`
//   margin-top: 12px;
//   padding: 8px;
//   background: #f8f9fa;
//   border-radius: 4px;
// `;

// const HighlightText = styled.p`
//   margin: 0;
//   font-size: 13px;
//   color: #555;
// `;

// const Tooltip = ({ title, content, highlight }) => {
//   return (
//     <TooltipContainer>
//       <TooltipTitle>{title}</TooltipTitle>
//       <Divider />
//       <TooltipContent>{content}</TooltipContent>
//       {highlight && (
//         <HighlightSection>
//           <HighlightText>{highlight}</HighlightText>
//         </HighlightSection>
//       )}
//     </TooltipContainer>
//   );
// };

// // Example usage:


// export default Tooltip;


// components/Tooltip/index.ts
export { default as Tooltip } from "./Tooltip"