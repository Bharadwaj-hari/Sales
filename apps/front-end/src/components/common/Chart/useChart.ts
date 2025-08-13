import type { ChartOptions } from './types';


export function useChart(options?: ChartOptions): ChartOptions {
  const getCssVar = (name: string) =>
    getComputedStyle(document.documentElement).getPropertyValue(name)?.trim() || '';

  const LABEL_TOTAL = {
    show: true,
    label: 'Total',
    color: 'var(--color-text)', // fallback to text color
    fontSize: '0.875rem', // ~subtitle2
    fontWeight: 500,
  };

  const LABEL_VALUE = {
    offsetY: 8,
    color: 'var(--color-headingText)',
    fontSize: '1.5rem', // ~h4
    fontWeight: 600,
  };

  const RESPONSIVE = [
    {
      breakpoint: 600,
      options: {
        plotOptions: {
          bar: {
            borderRadius: 3,
            columnWidth: '80%',
          },
        },
      },
    },
    {
      breakpoint: 900,
      options: {
        plotOptions: {
          bar: {
            columnWidth: '60%',
          },
        },
      },
    },
    ...(options?.responsive ?? []),
  ];

  return {
    ...options,

    chart: {
      toolbar: { show: false },
      zoom: { enabled: false },
      parentHeightOffset: 0,
      fontFamily: 'var(--font-family)',
      foreColor: 'var(--color-border)',
      animations: {
        enabled: true,
        speed: 360,
        animateGradually: { enabled: true, delay: 120 },
        dynamicAnimation: { enabled: true, speed: 360 },
        ...options?.chart?.animations,
      },
      ...options?.chart,
    },

    colors: options?.colors ?? [
      'var(--color-background)',
      'var(--color-info)',
      'var(--color-danger)',
      'var(--color-error)',
      'var(--color-headingText)',
    ],

    states: {
      hover: {
        filter: { type: 'darken' },
        ...options?.states?.hover,
      },
      active: {
        filter: { type: 'darken'},
        ...options?.states?.active,
      },
    },

    fill: {
      opacity: 1,
      gradient: {
        type: 'vertical',
        shadeIntensity: 0,
        opacityFrom: 0.4,
        opacityTo: 0,
        stops: [0, 100],
        ...options?.fill?.gradient,
      },
      ...options?.fill,
    },

    dataLabels: {
      enabled: false,
      ...options?.dataLabels,
    },

    stroke: {
      width: 2.5,
      curve: 'smooth',
      lineCap: 'round',
      ...options?.stroke,
    },

    grid: {
      strokeDashArray: 3,
      borderColor: 'var(--color-lightBorder)',
      padding: { top: 0, right: 0, bottom: 0, ...options?.grid?.padding },
      xaxis: { lines: { show: false }, ...options?.grid?.xaxis },
      ...options?.grid,
    },

    xaxis: {
      axisBorder: { show: false },
      axisTicks: { show: false },
      ...options?.xaxis,
    },

    yaxis: {
      tickAmount: 5,
      ...options?.yaxis,
    },

    markers: {
      size: 0,
      strokeColors: 'var(--color-primary)',
      ...options?.markers,
    },

    tooltip: {
      theme: 'light',
      fillSeriesColor: false,
      x: { show: true },
      ...options?.tooltip,
    },

    legend: {
      show: false,
      position: 'top',
      fontWeight: 500,
      fontSize: '13px',
      horizontalAlign: 'right',
      markers: { shape: 'circle', ...options?.legend?.markers },
      labels: { colors: 'var(--color-text)', ...options?.legend?.labels },
      itemMargin: { horizontal: 8, vertical: 8, ...options?.legend?.itemMargin },
      ...options?.legend,
    },

    plotOptions: {
      bar: {
        borderRadius: 4,
        columnWidth: '48%',
        borderRadiusApplication: 'end',
        ...options?.plotOptions?.bar,
      },
      pie: {
        ...options?.plotOptions?.pie,
        donut: {
          ...options?.plotOptions?.pie?.donut,
          labels: {
            show: true,
            value: { ...LABEL_VALUE, ...options?.plotOptions?.pie?.donut?.labels?.value },
            total: { ...LABEL_TOTAL, ...options?.plotOptions?.pie?.donut?.labels?.total },
            ...options?.plotOptions?.pie?.donut?.labels,
          },
        },
      },
      radialBar: {
        hollow: { margin: -8, size: '100%' },
        track: {
          margin: -8,
          strokeWidth: '50%',
          background: 'rgba(148, 153, 161, 0.16)', // var(--color-border) + alpha
          ...options?.plotOptions?.radialBar?.track,
        },
        dataLabels: {
          value: { ...LABEL_VALUE, ...options?.plotOptions?.radialBar?.dataLabels?.value },
          total: { ...LABEL_TOTAL, ...options?.plotOptions?.radialBar?.dataLabels?.total },
          ...options?.plotOptions?.radialBar?.dataLabels,
        },
        ...options?.plotOptions?.radialBar,
      },
      radar: {
        polygons: {
          fill: { colors: ['transparent'] },
          strokeColors: 'var(--color-lightBorder)',
          connectorColors: 'var(--color-lightBorder)',
          ...options?.plotOptions?.radar?.polygons,
        },
        ...options?.plotOptions?.radar,
      },
      polarArea: {
        rings: { strokeColor: 'var(--color-lightBorder)' },
        spokes: { connectorColors: 'var(--color-lightBorder)' },
        ...options?.plotOptions?.polarArea,
      },
      heatmap: {
        distributed: true,
        ...options?.plotOptions?.heatmap,
      },
      ...options?.plotOptions,
    },

    responsive: RESPONSIVE,
  };
}
