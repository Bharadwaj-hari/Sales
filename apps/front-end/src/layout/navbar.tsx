import { Navbar } from "../components/common/Navbar"


const Header = () => {

    return (
        <Navbar
            userImageSrc="/src/assets/userImage.webp"
            logoSrc="/src/assets/icons/vikiLogo.png"
            userName="John Doe"
        />
    )
}

export default Header