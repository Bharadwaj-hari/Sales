import { Divider } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { Chart } from '../Chart/Chart';
import { useChart } from '../Chart/useChart';
import type { ChartOptions } from '../Chart/types';
import { ChartLegends } from '../Chart/ChartLegend';


interface RadarChartProps {
    title?: string;
    subheader?: string;
    className?: string;
    chart: {
        colors?: string[];
        categories: string[];
        series: {
            name: string;
            data: number[];
        }[];
        options?: ChartOptions;
    };
}

export default function RadarChart({
  title,
  subheader,
  chart,
  className = '',
}: RadarChartProps) {
  const theme = useTheme();

  const chartColors = chart.colors ?? [
    theme.palette.primary.main,
    theme.palette.warning.main,
    theme.palette.info.main,
  ];

  const chartOptions = useChart({
    colors: chartColors,
    stroke: { width: 2 },
    fill: { opacity: 0.48 },
    xaxis: {
      categories: chart.categories,
      labels: {
        style: {
          colors: chart.categories.map(() => theme.palette.text.secondary),
        },
      },
    },
    ...chart.options,
  });

  return (
    <div className={`bg-white shadow rounded-xl px-4 py-4 w-full max-w-4xl mx-auto ${className}`}>
      {(title || subheader) && (
        <div className="mb-2 text-center">
          {title && <h3 className="text-md font-semibold text-headingText">{title}</h3>}
          {subheader && <p className="text-xs text-gray-500">{subheader}</p>}
        </div>
      )}

      <div className="relative w-full flex justify-center items-center">
        <Chart
          type="radar"
          series={chart.series}
          options={chartOptions}
          height={300}
          width="110%"
        />
      </div>

      <Divider sx={{ borderStyle: 'dashed', marginTop: 2, marginBottom: 2 }} />

      <ChartLegends
        labels={chart.series.map((s) => s.name)}
        colors={chartColors}
        className="justify-center"
      />
    </div>
  );
}
