import { Navigate } from "react-router-dom";
import { useUserInfo } from "store/auth.store";


interface IComponent {
  Component: any;
  redirectUrl: string;
  Layout: any;
  role: string;
  
}

const ProtectedRoute = ({
  Component,
  redirectUrl,
  Layout,
  role
}: IComponent): JSX.Element => {
  const userInfo = useUserInfo(); // Fetch user info from the store

  // Check if the user's role matches the required role
  if (role === "" || role !== userInfo.role) {
    return <Navigate to={redirectUrl} />;
  }
 
  return (
    <Layout>
      {/* <Chatbot />  */}
      <Component />
    </Layout>
  );
};

export default ProtectedRoute;
