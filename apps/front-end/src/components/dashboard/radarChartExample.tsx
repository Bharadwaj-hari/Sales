import RadarChart from "../common/RadarChart/RadarChart";



export default function RadarChartExample() {
    const radarChartData = {
        colors: ['#1E40AF', '#93C5FD', '#60A5FA'],
        categories: ['Sales', 'Marketing', 'Support', 'Development', 'Design'],
        series: [
            {
                name: '2024',
                data: [80, 70, 90, 60, 75],
            },
            {
                name: '2025',
                data: [68, 85, 75, 78, 90],
            },
               {
                name: '2026',
                data: [20, 60, 35, 80, 95],
            },
        ],
        options: {
            fill: { opacity: 0.3 },
            stroke: { width: 2 },
        },
    };

    return (
            <RadarChart
                title="Department Performance"
                subheader="Comparison between 2024 and 2025"
                chart={radarChartData}
            />

    );
}
