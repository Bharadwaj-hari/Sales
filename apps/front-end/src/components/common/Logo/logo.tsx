import React from "react";
import { useNavigate } from "react-router-dom";
import styles from "./logo.module.css";
import styled, { useTheme } from "styled-components";
import SalesPortalLOgo from "../../../assets/SalesPortalLogo.png"

const Logo: React.FC<{ size?: number,imageSrc:string }> = ({ size = 40,imageSrc }) => {

  const navigate = useNavigate();  
  return (
    <LogoContainer  onClick={() => navigate("/")}>
        <img 
          src={SalesPortalLOgo} 
          alt="Logo" 
          width={size} 
          height={size}
        />
    </LogoContainer>
  );
};

const LogoContainer = styled.div`
height: 50px;
  width: 100%;
  display: flex;
  justify-content: left;
  align-items: center;
  cursor: pointer;
`;

export default Logo;