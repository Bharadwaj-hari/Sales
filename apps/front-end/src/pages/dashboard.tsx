import ProgressSummarySection from "../components/dashboard/progressSummarySection";
import YearlyBarGraphData from "../components/dashboard/yearlyBarGraphData";
import ActivityTimeline from "../components/dashboard/activityTimeline";
import RadarChartExample from "../components/dashboard/radarChartExample";
import VerticalBarGraphExample from "../components/dashboard/verticalBarGraphExample";
import PieChartExample from "../components/dashboard/pieChartExample";







const Dashboard = () => {

    return (
        <div className="">
            <div className="mb-6">
                <h1 className="text-xl font-semibold text-headingText">Dashboard Overview</h1>
                <p className="text-sm text-color-border mt-1">Analytics and performance summary</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                <YearlyBarGraphData />
                <ActivityTimeline />
                <div className="col-span-1 md:col-span-2 lg:col-span-3">
                    <ProgressSummarySection />
                </div>
                <div className="col-span-1 md:col-span-2 lg:col-span-3">
                    <div className="flex flex-col lg:flex-row gap-4 w-full">
                        <div className="w-full lg:w-1/3">
                            <RadarChartExample />
                        </div>
                        <div className="w-full lg:w-2/3">
                            <VerticalBarGraphExample />
                        </div>
                    </div>
                </div>
                <div className="col-span-1 md:col-span-2 lg:col-span-3">
                    <div className="flex flex-col lg:flex-row gap-4 w-full">
                        <PieChartExample />
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
