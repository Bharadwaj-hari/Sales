// src/pages/NotFound.tsx
import React from "react";
import { Link, Navigate } from "react-router-dom";
import { useUserInfo } from "../../../store/auth.store";
import styled from "styled-components"; // Import styled-components

// Styled Components for styling the page
const Container = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100vh;
  background-color: #f4f4f4;
`;

const Card = styled.div`
  background-color: white;
  padding: 30px;
  border-radius: 10px;
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
  text-align: center;
  width: 500px;
`;

const Title = styled.h1`
  font-size: 36px;
  color: #ff4c4c;
`;

const Message = styled.p`
  font-size: 18px;
  color: #666;
`;

const StyledLink = styled(Link)`
  display: inline-block;
  margin-top: 20px;
  padding: 10px 20px;
  background-color: #007bff;
  color: white;
  text-decoration: none;
  border-radius: 5px;
  &:hover {
    background-color: #0056b3;
  }
`;

const NotFound: React.FC = () => {
  const userInfo = useUserInfo();

  if (userInfo.id === "") {
    return <Navigate to={"/Login"} />;
  }

  return (
    <Container>
      <Card>
        <Title>404 - Page Not Found</Title>
        <Message>The page you are looking for does not exist.</Message>
        <StyledLink to="/">Go to Home</StyledLink>
      </Card>
    </Container>
  );
};

export default NotFound;
