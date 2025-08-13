import React from 'react';
import { Button, Typography} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import styled from 'styled-components';
import { themes } from '../../styles/theme';

interface ErrorPageProps {
    errorMessage: string;
}

const ErrorPage: React.FC<ErrorPageProps> = ({ errorMessage }) => {
    const navigate = useNavigate();

    return (
        <StyledContainer
            style={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: 'center',
                height: '80vh',
                textAlign: 'center',
            }}
        >
            <Typography variant="h4" color="error" gutterBottom>
                Error
            </Typography>
            <Typography variant="body1" color="textSecondary" paragraph>
                {errorMessage}
            </Typography>
            <Button
                variant="contained"
                color="primary"
                onClick={() => navigate('/')}
                size="large"
                style={{backgroundColor:`${(props) => props.theme.colors.background}`}}
            >
                go home
            </Button>
        </StyledContainer>
    );
};

export default ErrorPage;
const StyledContainer = styled.div`
&&{
display:flex;
flex-direction:column;
justify-content:center;
align-items:center;
width:80vw;
overflow:hidden;
}
`

