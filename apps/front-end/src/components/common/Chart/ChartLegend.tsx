

type ChartLegendsProps = {
  labels?: string[];
  colors?: string[];
  values?: string[];
  sublabels?: string[];
  icons?: React.ReactNode[];
  className?: string;
};

export function ChartLegends({
  labels = [],
  colors = [],
  values,
  sublabels,
  icons,
  className = '',
}: ChartLegendsProps) {

    
  return (
    <div className={`flex flex-wrap gap-4 ${className}`}>
      {labels.map((label, index) => (
        <div key={label} className="flex flex-col gap-1">
          <div className="flex items-center gap-2 text-sm font-medium text-gray-700">
            {icons?.length ? (
              <span
                className="flex items-center justify-center w-5 h-5"
                style={{ color: colors[index] }}
              >
                {icons[index]}
              </span>
            ) : (
              <span
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: colors[index] }}
              />
            )}
            <span>
              {label}
              {sublabels && sublabels[index] && ` (${sublabels[index]})`}
            </span>
          </div>

          {values && values[index] && (
            <div className="text-base font-semibold text-gray-800">
              {values[index]}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
