import { Chart } from '../Chart/Chart';
import { fnShortenNumber, fnPercent, fnNumber } from '../../../util/formatNumber.helper';
import type { ChartOptions } from '../Chart/types';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';

type Props = {
    icon: React.ReactNode;
    title: string;
    total: number;
    percent: number;
    chart: {
        series: number[];
        categories: string[];
        options?: ChartOptions;
    };
    className?: string;
};

export default function ProgressSummaryCard({
    icon,
    title,
    total,
    percent,
    chart,
    className = '',
}: Props) {
    const chartOptions: ChartOptions = {
        chart: { sparkline: { enabled: true } },
        colors: ['#1E40AF'],
        stroke: {
            width: 3,
            curve: 'smooth',
        },
        xaxis: { categories: chart.categories },
        grid: {
            padding: { top: 6, left: 6, right: 6, bottom: 6 },
        },
        tooltip: {
            y: {
                formatter: (value: number) => fnNumber(value),
                title: { formatter: () => '' },
            },
        },
        ...chart.options,
    };

    return (
        <div
            className={`relative w-full h-full overflow-hidden px-4 py-3 rounded-xl shadow bg-white ${className}`}
        >
            <div className="w-10 h-10 flex items-center justify-center text-blue-600 text-xl mb-1">
                {icon}
            </div>

            <div className="absolute top-4 right-4 flex items-center gap-1 text-sm font-semibold">
                {percent >= 0 ? (
                    <TrendingUpIcon fontSize="small" className="text-green-600" />
                ) : (
                    <TrendingDownIcon fontSize="small" className="text-red-500" />
                )}
                <span className="text-gray-700">
                    {percent >= 0 ? '+' : ''}
                    {fnPercent(percent)}
                </span>
            </div>

            <div className="flex justify-between items-end mt-3 gap-2">
                <div className="flex-grow min-w-0">
                    <div className="text-xs font-medium text-gray-500 mb-1">{title}</div>
                    <div className="text-xl font-semibold text-gray-600">{fnShortenNumber(total)}</div>
                </div>
                <div className="flex-shrink-0">
                    <Chart
                        type="line"
                        series={[{ data: chart.series }]}
                        options={chartOptions}
                        height={60}
                        width={84}
                    />
                </div>
            </div>
        </div>
    );
}
