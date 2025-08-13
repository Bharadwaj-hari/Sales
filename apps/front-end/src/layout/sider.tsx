import { useState } from "react";
import Sidebar from "../components/common/Sidebar/sidebar"
import { useUserInfo } from "../store/auth.store";
import { Navigator } from "../routes/navigator.routes";
import { filterRoutesByRole } from "util/filterNavigationsByRole.helper";
import { Role } from "constants/access.config";


const Sider = () => {


    const [collapsed, setCollapsed] = useState(false);
    const userInfo = useUserInfo();
    const role = userInfo.role as Role;
    const navigations = Navigator.Navigations
    const accessibleRoutes = filterRoutesByRole(navigations, role);


    return (
        <div className={`${collapsed ? "w-16" : "w-64"} transition-all duration-300`}>
            <Sidebar
                collapsed={collapsed}
                setCollapsed={setCollapsed}
                routes={accessibleRoutes}
            />
        </div>
    )
}

export default Sider