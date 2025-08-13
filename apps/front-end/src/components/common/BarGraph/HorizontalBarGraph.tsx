import { fnNumber } from '../../../util/formatNumber.helper';
import { useChart } from '../Chart/useChart';
import { Chart } from '../Chart/Chart';
import type { ChartOptions } from '../Chart/types';
import { useEffect, useState } from 'react';
import { getCoreColors } from 'util/getCoreColors.helper';

type Props = {
  title?: string;
  subheader?: string;
  chart: {
    colors?: string[];
    categories?: string[];
    series: {
      name: string;
      data: number[];
    }[];
    options?: ChartOptions;
  };
  className?: string;
};

export default function HorizontalBarGraph({ title, subheader, chart, className }: Props) {
  const categories = chart.categories ?? [];
  const series = chart.series ?? [];
  const [chartColors, setChartColors] = useState<string[]>([]);

  useEffect(() => {
    setChartColors(chart.colors ?? getCoreColors());
  }, [chart.colors]);

  const chartOptions = useChart({
    colors: chartColors,
    stroke: { width: 0, colors: ['transparent'] },
    tooltip: {
      shared: true,
      intersect: false,
      y: {
        formatter: (value: number) => fnNumber(value),
        title: { formatter: (seriesName: string) => `${seriesName}: ` },
      },
    },
    xaxis: { categories },
    dataLabels: {
      enabled: true,
      offsetX: -6,
      style: {
        fontSize: '12px',
        colors: ['#FFFFFF'],
      },
    },
    plotOptions: {
      bar: {
        horizontal: true,
        borderRadius: 4,
        dataLabels: { position: 'top' },
        // Optional: Add padding between bars if needed
        // barHeight: '100%', <- don't use this!
        // barHeight: undefined <- let Apex handle
      },
    },
    ...chart.options,
  });

  // Calculate enough height so each (category × series) gets fixed height
  const fixedBarHeight = 20;
  const categoryGap = 20;
  const totalBars = categories.length * series.length;
  const calculatedHeight = totalBars * fixedBarHeight + categories.length * categoryGap + 40;

  return (
    <div className={`bg-white rounded-xl shadow p-4 ${className ?? ''}`}>
      {(title || subheader) && (
        <div className="mb-0">
          {title && <h2 className="text-md font-semibold text-gray-800">{title}</h2>}
          {subheader && <p className="text-xs text-gray-600">{subheader}</p>}
        </div>
      )}
      <Chart
        type="bar"
        className='mt-[-20px]'
        series={series}
        options={chartOptions}
        height={calculatedHeight}
        sx={{ py: 2.5, pl: 1, pr: 2.5 }}
      />
    </div>
  );
}
