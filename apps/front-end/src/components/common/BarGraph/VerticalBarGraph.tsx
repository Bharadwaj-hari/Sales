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

export default function VerticalBarGraph({ title, subheader, chart, className }: Props) {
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
    xaxis: {
      categories,
      labels: {
        rotate: -45, // Better readability for long/12 months
        style: { fontSize: '11px' },
      },
    },
    yaxis: {
      labels: {
        formatter: (value: number) => fnNumber(value),
      },
    },
    dataLabels: {
      enabled: true,
      style: {
        fontSize: '12px',
        colors: ['#000000ff'],
      },
    },
    plotOptions: {
      bar: {
        horizontal: false,
        columnWidth: '45%',
        borderRadius: 4,
        dataLabels: { position: 'top' },
      },
    },
    ...chart.options,
  });

  // Dynamically expand width for readability if needed
  const barWidthPerCategory = 60;
  const totalWidth = Math.max(categories.length * barWidthPerCategory, 400);

  return (
    <div className={`bg-white rounded-xl shadow p-4 overflow-x-auto ${className ?? ''}`}>
      {(title || subheader) && (
        <div className="mb-2">
          {title && <h2 className="text-md font-semibold text-gray-800">{title}</h2>}
          {subheader && <p className="text-xs text-gray-600">{subheader}</p>}
        </div>
      )}

      <div className="relative w-full overflow-x-auto overflow-y-hidden">
        <div className="min-w-[500px] w-full">
          <Chart
            type="bar"
            series={series}
            options={chartOptions}
            height={350}
          />
        </div>
      </div>
    </div>
  );
}
