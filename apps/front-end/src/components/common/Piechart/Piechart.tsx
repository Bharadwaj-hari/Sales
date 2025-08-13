import { useEffect, useState } from 'react';
import { fnNumber } from '../../../util/formatNumber.helper';
import { useChart } from '../Chart/useChart';
import { Chart } from '../Chart/Chart';
import { ChartLegends } from '../Chart/ChartLegend';
import { getCoreColors } from 'util/getCoreColors.helper';
import type { ChartOptions } from '../Chart/types';

type Props = {
    title?: string;
    subheader?: string;
    chart: {
        colors?: string[];
        series: {
            label: string;
            value: number;
        }[];
        options?: ChartOptions;
    };
    className?: string;
};

export default function PieChart({ title, subheader, chart, className }: Props) {
    const chartSeries = chart.series.map((item) => item.value);
    const chartLabels = chart.series.map((item) => item.label);

    const [chartColors, setChartColors] = useState<string[]>([]);

    useEffect(() => {
        setChartColors(chart.colors ?? getCoreColors());
    }, [chart.colors]);

    const chartOptions = useChart({
        chart: { sparkline: { enabled: true } },
        colors: chartColors,
        labels: chartLabels,
        stroke: { width: 0 },
        dataLabels: { enabled: true, dropShadow: { enabled: false } },
        tooltip: {
            y: {
                formatter: (value: number) => fnNumber(value),
                title: { formatter: (seriesName: string) => `${seriesName}` },
            },
        },
        plotOptions: {
            pie: { donut: { labels: { show: false } } },
        },
        responsive: [
            {
                breakpoint: 640, // sm
                options: {
                    chart: { width: '90%' },
                    legend: { position: 'bottom' },
                },
            },
        ],
        ...chart.options,
    });


    return (
        <div className={`bg-white rounded-xl shadow p-4 ${className ?? ''}`}>
            {(title || subheader) && (
                <div className="mb-2 text-center">
                    {title && <h2 className="text-md font-semibold text-gray-800">{title}</h2>}
                    {subheader && <p className="text-sm text-gray-500">{subheader}</p>}
                </div>
            )}
            <div className="relative w-full mx-auto 
             max-w-[240px] 
             sm:max-w-[260px] 
             md:max-w-[220px] 
             lg:max-w-[200px] 
             xl:max-w-[250px]"
                style={{ aspectRatio: '1 / 1' }}
            >
                <Chart
                    type="donut"
                    series={chartSeries}
                    options={chartOptions}
                    className="absolute top-0 left-0 w-full h-full"
                />
            </div>
            <div className="border-t border-dashed border-gray-300 my-4" />
            <ChartLegends
                labels={chartOptions?.labels}
                colors={chartOptions?.colors}
                className="px-4 py-3 justify-center"
            />
        </div>
    );
}
