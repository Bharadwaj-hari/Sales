import React from "react";
import styled from "styled-components";

// Styled Components
const Container = styled.div`

  border-radius: 8px;
  padding: 16px;
  font-family: Arial, sans-serif;
  width:100%;
  margin: 0 auto;
`;

const Header = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
`;

const Title = styled.h3`
  font-size: 16px;
  font-weight: bold;
  margin: 10px;
`;

const TimeLeft = styled.div`
  font-size: 14px;
  color: #555;
`;

const TimelineWrapper = styled.div`
  display: flex;
  align-items: flex-end;
`;

const Timeline = styled.div`
  position: relative;
  margin: 0 16px; /* Space between timeline and text */
  border-left: 2px solid #4caf50;
  flex-shrink: 0;
`;

const TimelineItem = styled.div`
  position: relative;
  padding: 8px 0;

  &::before {
    content: '';
    position: absolute;
    left: -6px;
    top: 50%;
    transform: translateY(-50%);
    width: 10px;
    height: 10px;
    background-color: #4caf50;
    border-radius: 50%;
  }
`;

const Address = styled.div`
  font-size: 14px;
  color: #333;
`;

const MapLines = () => {
  return (
    <Container>
      <Header>
        <Title>Leyland Ecomet 1615</Title>
        <TimeLeft>32.50 Mins Left</TimeLeft>
      </Header>
      <TimelineWrapper>
        <Timeline>
          <TimelineItem />
          <TimelineItem />
          <TimelineItem />
        </Timeline>
        <div>
          <Address> Near Chennai Outer</Address>
          <Address> Near Chennai Central</Address>
          <Address> Near Vishakapatnam Central</Address>
        </div>
      </TimelineWrapper>
    </Container>
  );
};

export default MapLines;
