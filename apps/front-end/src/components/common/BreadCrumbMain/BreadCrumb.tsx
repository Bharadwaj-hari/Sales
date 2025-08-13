import React from 'react'
import { Link } from 'react-router-dom';
import styled from 'styled-components'
import { themes } from '../../../styles/theme';

interface Link {
    label: string;
    navigate: string;
}

interface BreadCrumbProps {
    links: Link[];
}

const BreadCrumb: React.FC<BreadCrumbProps> = ({links }) => {
    return (
        <BreadCrumbContainer>
            {links.map((link, index) => (
                <BreadCrumbItem key={index}>
                    {index === links.length - 1 ? (
                        <StyledLink to={link.navigate}>{` ${link.label}`}</StyledLink>
                    ) : (
                        <StyledLink to={link.navigate}>{`${link.label} > `}</StyledLink>
                    )}
                </BreadCrumbItem>
            ))}
        </BreadCrumbContainer>
    )
}

export default BreadCrumb

const BreadCrumbContainer = styled.div`
display:flex;
font-size:16px;
color:${(props) => props.theme.colors.subText};
margin-top:8px;
`

const BreadCrumbItem = styled.div`
color:${(props) => props.theme.colors.subText};
`

const StyledLink = styled(Link)`
text-decoration:none;
color:${(props) => props.theme.colors.subText};
`

