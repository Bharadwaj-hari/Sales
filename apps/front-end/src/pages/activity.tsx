// components/ActivityTimeline.tsx
import React from "react";

type ActivityKind =
  | "created"
  | "status"
  | "assignment"
  | "dates"
  | "system"
  | "comment";

export type ActivityItem = {
  id: string | number;
  at: string; // ISO or already-formatted date string
  user: {
    name: string;
    initials?: string; // e.g. "KK"
    color?: string; // tailwind ring color e.g. "ring-emerald-500"
  };
  kind: ActivityKind;
  title?: string; // short heading next to name
  body?: string; // long text (for comments/system notes)
  meta?: string; // subtext next to the time (optional)
  link?: { href: string; label: string }; // e.g. #1155
};

export interface ActivityTimelineProps {
  items: ActivityItem[];
  /** Show newest at the bottom (default true to match the screenshot) */
  newestAtBottom?: boolean;
  /** Compact spacing */
  condensed?: boolean;
  /** Optional className passthrough */
  className?: string;
}

const Avatar: React.FC<{ initials: string; ring?: string }> = ({
  initials,
  ring = "ring-gray-300",
}) => (
  <div
    className={[
      "flex h-8 w-8 items-center justify-center rounded-full bg-gray-50 text-xs font-semibold text-gray-700 ring-2",
      ring,
    ].join(" ")}
  >
    {initials}
  </div>
);

const Dot: React.FC<{ color?: string }> = ({ color = "bg-gray-300" }) => (
  <span className={`absolute left-[14px] top-5 h-2 w-2 rounded-full ${color}`} />
);

export const ActivityTimeline: React.FC<ActivityTimelineProps> = ({
  items,
  newestAtBottom = true,
  condensed = false,
  className = "",
}) => {
  const data = newestAtBottom ? items : [...items].reverse();

  return (
    <div className={`w-full ${className}`}>
      {/* Header row */}
      <div className="mb-3 flex items-center justify-between">
        <div className="text-sm text-gray-500">
          Show everything
          <span className="ml-2 inline-flex items-center rounded-md border px-2 py-0.5 text-xs text-gray-600">
            {newestAtBottom ? "Newest at the bottom" : "Newest at the top"}
          </span>
        </div>
      </div>

      <ol className="relative ml-2 border-l border-gray-200">
        {data.map((ev, idx) => {
          const topPad = condensed ? "pt-3" : "pt-5";
          const bottomPad = condensed ? "pb-3" : "pb-5";

          // pick a subtle dot color by kind
          const dotColor =
            ev.kind === "created"
              ? "bg-emerald-500"
              : ev.kind === "status"
              ? "bg-blue-500"
              : ev.kind === "assignment"
              ? "bg-amber-500"
              : ev.kind === "dates"
              ? "bg-violet-500"
              : ev.kind === "system"
              ? "bg-gray-400"
              : "bg-sky-500";

          return (
            <li key={ev.id} className={`${topPad} ${bottomPad} pl-10`}>
              {/* timeline dot */}
              <Dot color={dotColor} />

              <div className="flex items-start gap-3">
                <Avatar
                  initials={ev.user.initials || initialsFromName(ev.user.name)}
                  ring={ev.user.color || "ring-gray-300"}
                />

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 text-sm">
                    <span className="font-semibold text-gray-800">
                      {ev.user.name}
                    </span>
                    {ev.title && (
                      <span className="text-gray-700">{ev.title}</span>
                    )}
                    {ev.link && (
                      <a
                        href={ev.link.href}
                        className="text-blue-600 underline decoration-blue-300 underline-offset-2 hover:text-blue-700"
                      >
                        {ev.link.label}
                      </a>
                    )}

                    <span className="ml-auto whitespace-nowrap text-xs text-gray-500">
                      {ev.at}
                    </span>
                  </div>

                  {ev.meta && (
                    <div className="mt-0.5 text-xs text-gray-500">{ev.meta}</div>
                  )}

                  {ev.body && (
                    <div className="mt-2 rounded-md border border-gray-200 bg-white p-3 text-sm text-gray-800">
                      {ev.body}
                    </div>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
};

// Utility: derive initials if not provided
function initialsFromName(name: string) {
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0]?.toUpperCase()).join("");
}

export default ActivityTimeline;
