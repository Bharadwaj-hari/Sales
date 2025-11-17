
import {
    FaCog, FaCubes, FaDraftingCompass, FaHome, FaTags, FaUser, FaColumns, FaRegCalendarAlt, FaCheckCircle, FaRegPlusSquare,FaCloudUploadAlt, FaProjectDiagram,
    FaMapMarkedAlt,
    FaWindowRestore,
    FaRoute,
    FaThLarge
} from "react-icons/fa";
import { Role } from '../constants/access.config';
import Approval from '../assets/approve.png';
import { Email } from "@mui/icons-material";
import { UserCheck2Icon } from "lucide-react";

export interface Route {
    key: string,
    path: string,
    label: any,
    disabled?: boolean,
    icon: string | React.ReactNode,
    children?: Route[]
}

const fontStyle = { fontFamily: 'Poppins, sans-serif' };





const navigations: Route[] = [
   /* {
        key: "1",
        path: "/",
        label: <span style={fontStyle}>Dashboard</span>,
        icon: <FaHome />,
    },
    {
        key: "11",
        path: "/CommonComponents",
        label: <span style={fontStyle}>Common</span>,
        icon: <FaThLarge />,
    },
    // {
    //     key: "5",
    //     path: "/KanbanBoard",
    //     label: <span style={fontStyle}>Kanban Board</span>,
    //     icon: <FaColumns />,
    // },
    {
        key: "6",
        path: "/Calender",
        label: <span style={fontStyle}>Calendar View</span>,
        icon: <FaRegCalendarAlt />,
    },
    {
        key: "10",
        path: "/GanttView",
        label: <span style={fontStyle}>Gantt Chart</span>,
        icon: <FaProjectDiagram />,
    },
    // {
    //     key: "7",
    //     path: "/FileUploadView",
    //     label: <span style={fontStyle}>File Upload View</span>,
    //     icon: <FaCloudUploadAlt />,
    // },
    {
        key: "8",
        path: "/TrackingView",
        label: <span style={fontStyle}>Tracking View</span>,
        icon: <FaRoute />
    },
    // {
    //     key: "9",
    //     path: "/PopUpView",
    //     label: <span style={fontStyle}>Popup Samples</span>,
    //     icon: <FaWindowRestore />
    // },
    // 
    
    {
        key: "4",
        path: "/RawMaterials",
        label: <span style={fontStyle}>Configuration</span>,
        icon: <FaCog />,
        children: [
            {
                key: "5-1",
                path: "/RawMaterials",
                label: <span style={fontStyle}>BOM</span>,
                icon: <FaCubes style={{ fontSize: 16 }} />
            },
            {
                key: "5-2",
                path: "/Products",
                label: <span style={fontStyle}>Products</span>,
                icon: <FaTags style={{ fontSize: 16 }} />
            },
            {
                key: "5-3",
                path: "/Plants",
                label: <span style={fontStyle}>Plants</span>,
                icon: <FaMapMarkedAlt style={{ fontSize: 16 }} />
            },
            {
                key: '5-4',
                path: '/UnitConfiguration',
                label: <span style={fontStyle}>Units</span>,
                icon: <FaDraftingCompass style={{ fontSize: 16 }} />
            }
        ],
    },
    
    */
   {
        key: "1",
        path: "/",
        label: <span style={fontStyle}>Orders</span>,
        icon: <FaUser />,
    },
   
       {
        key: "2",
        path: "/Approvals",
        label: <span style={fontStyle}>Approvals</span>,
        icon: < FaCheckCircle/>,
    },
     {
        key: "3",
        path: "/Users",
        label: <span style={fontStyle}>User Management</span>,
        icon: <FaUser />,
    },

    {
        key: "4",
        path: "/Customers",
        label: <span style={fontStyle}>Customer Management</span>,
        icon: <UserCheck2Icon />,
    },
   
   {
        key: "5",
        path: "/Emails",
        label: <span style={fontStyle}>Email Configuration</span>,
        icon: <Email />,
    },
    {
        key: "6",
        path: "/PriceBreakup",
        label: <span style={fontStyle}>Price Breakup</span>,
         icon: <UserCheck2Icon />,
    },


    
    
]

export const Navigator = {
    Navigations: navigations
}
