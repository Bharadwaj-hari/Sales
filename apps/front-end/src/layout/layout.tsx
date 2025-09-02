import React from "react";

import Sider from "./sider.tsx";
import Header from "./navbar.tsx";

interface LayoutProps {
    children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {

    return (
        <div className="flex h-screen w-screen overflow-hidden bg-mainBackground">
            <div className="flex flex-col flex-grow overflow-y-auto">
                <Header />
                <div className="flex flex-grow overflow-hidden">
                    <Sider />
                    <div className="flex-grow p-3 overflow-y-auto h-full">
                        <div className="bg-[#EEEEEE] rounded-xl shadow-md p-6">
                            {children}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Layout;