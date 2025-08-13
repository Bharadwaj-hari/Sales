import PieChart from "../../components/common/Piechart/Piechart";

const PieChartExample = () => {
  const chartData = {
    title: 'Current Status',
    subheader: 'Live stats by product category',
    chart: {
    //   colors: ['#3B82F6', '#F59E0B', '#10B981', '#EF4444'],//optional external color config
      series: [
        { label: 'Solar Panels', value: 320 },
        { label: 'Inverters', value: 180 },
        { label: 'Batteries', value: 100 },
        { label: 'Wires', value: 60 },
      ],
      options: {
        legend: {
          show: false,
        },
      },
    },
  };

  return (
    <div className="p-0 ">
      <PieChart
        title={chartData.title}
        subheader={chartData.subheader}
        chart={chartData.chart}
      />
    </div>
  );
};

export default PieChartExample;
