import { getCoreColors } from "util/getCoreColors.helper";

type TimelineItem = {
  id: string;
  title: string;
  description?: string;
  time?: string | number | null;
};

type TimelineProps = {
  title?: string;
  subheader?: string;
  items: TimelineItem[];
  className?: string;
};



const formatTime = (timestamp: string | number | null): string => {
  if (!timestamp) return '';
  const date = new Date(timestamp);
  return date.toLocaleString();
};


export default function Timeline({ title, subheader, items, className = '' }: TimelineProps) {

  
  return (
    <div className={`bg-white rounded-xl w-full shadow p-4 ${className}`}>
      {(title || subheader) && (
        <div className="mb-4">
          {title && <h2 className="text-md font-semibold text-gray-800">{title}</h2>}
          {subheader && <p className="text-xs text-gray-500">{subheader}</p>}
        </div>
      )}

      <ol className="relative pl-6">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;

          return (
            <li key={item.id} className="mb-6 relative">
              <div
                className={`absolute left-[-15px] top-1 w-3 h-3 rounded-full border-2 border-white shadow bg-coreColorOne`}
              />
              {!isLast && (
                <span className="absolute left-[-10px] top-4  h-full w-0.5 bg-gray-300"></span>
              )}

              <div className="ml-2">
                <h3 className="text-sm font-semibold text-gray-800">{item.title}</h3>
                {item.description && (
                  <p className="text-xs text-gray-600">{item.description}</p>
                )}
                {item.time && (
                  <time className="block text-xs text-gray-400 mt-0.5">
                    {formatTime(item.time)}
                  </time>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
