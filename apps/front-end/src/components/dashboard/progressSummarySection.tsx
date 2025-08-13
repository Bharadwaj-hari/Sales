import ProgressSummaryCard from "../common/Card/ProgressSummaryCard";
import ShoppingBagIcon from '@mui/icons-material/ShoppingBag';
import GroupIcon from '@mui/icons-material/Group';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import MessageIcon from '@mui/icons-material/Message';


export default function ProgressSummarySection() {
const cardData = [
  {
    title: "Weekly Sales",
    percent: 2.6,
    total: 714000,
    icon: <ShoppingBagIcon fontSize="large" className="text-[#1E40AF]" />,
    chart: {
      categories: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'],
      series: [22, 8, 35, 50, 82, 84, 77, 12],
    },
  },
  {
    title: "New Users",
    percent: -0.1,
    total: 1352831,
    icon: <GroupIcon fontSize="large" className="text-[#1E40AF]" />,
    chart: {
      categories: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'],
      series: [56, 47, 40, 62, 73, 30, 23, 54],
    },
  },
  {
    title: "Purchase Orders",
    percent: 2.8,
    total: 1723315,
    icon: <ShoppingCartIcon fontSize="large" className="text-[#1E40AF]" />,
    chart: {
      categories: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'],
      series: [40, 70, 50, 28, 70, 75, 7, 64],
    },
  },
  {
    title: "Messages",
    percent: 3.6,
    total: 234,
    icon: <MessageIcon fontSize="large" className="text-[#1E40AF]" />,
    chart: {
      categories: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'],
      series: [56, 30, 23, 54, 47, 40, 62, 73],
    },
  },
];


  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 w-full">
      {cardData.map((card, index) => (
        <ProgressSummaryCard key={index} {...card} />
      ))}
    </div>
  );
}
