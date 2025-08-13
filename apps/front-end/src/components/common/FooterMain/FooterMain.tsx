import styled from "styled-components";



type FooterMainProps = {
  imageSrc: string;
  imageWidth: number;
};

const FooterMain: React.FC<FooterMainProps> = ({ imageSrc, imageWidth }) => {
  return (
    <Footer >
      <img src={imageSrc} alt="Logo" width={imageWidth} />
    </Footer>
  );
};

export default FooterMain;

const Footer = styled.div`
text-align:center;
align-items:center;
`
