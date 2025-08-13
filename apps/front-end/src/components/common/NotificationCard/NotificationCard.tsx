// NotificationPage.tsx
import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import styled from 'styled-components';
import { Button } from '@mui/material';
import { themes } from '../../../styles/theme';

interface NotificationPageProps {
    imageSrc: string;
    mainText: string;
    subText: string;
    buttonText: string;
    buttonRoute: string;
}



const NotificationPage: React.FC = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const state = location.state as NotificationPageProps;

    if (!state) {
        return <div>Invalid access</div>;
    }

    return (
        <PageWrapper>
            <NotificationCard>
                <img width={150} height={150} src={state.imageSrc} alt="Notification" style={{ marginBottom: '2px' }} />
                <MainText>{state.mainText}</MainText>
                <SubText>{state.subText}</SubText>
                <StyledButton  onClick={() => navigate(state.buttonRoute)}>
                    {state.buttonText}
                </StyledButton>
            </NotificationCard>
        </PageWrapper>
    );
};

export default NotificationPage;

const PageWrapper = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 20px;
  min-height:80vh;
  background-color: #f8f9fa;
`;

const NotificationCard = styled.div`
  background-color: #ffffff;
  border-radius: 10px;
  width:32vw !important;
  height:50vh !important;
  padding:30px 80px;
  text-align: center;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  position:fixed;
`;

const MainText = styled.h2`
font-size:16px;
font-family:${(props) => props.theme.fontFamily};
`;

const SubText = styled.p`
font-size:10px;
font-family:${(props) => props.theme.fontFamily};
`;

const StyledButton = styled(Button)`
&&{
background-color:${(props) => props.theme.colors.background};
color:${(props) => props.theme.colors.primary};
padding:3px 15px;
margin:0 auto;
text-transform:none;
};
`
