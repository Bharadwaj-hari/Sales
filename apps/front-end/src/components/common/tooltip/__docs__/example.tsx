// import React from "react";
// import Tooltip from "../Tooltip";

// export default function Example() {
//   return (
//     <div className="flex flex-col items-center justify-center min-h-screen gap-8 bg-gray-50">
//       <Tooltip
//         title="Tooltip Title"
//         content="This is the tooltip body. It is styled as requested."
//         position="top"
//       >
//         <button className="px-4 py-2 bg-blue-600 text-white rounded">
//           Hover or focus me (top)
//         </button>
//       </Tooltip>
//       <Tooltip
//         title="Another Tooltip"
//         content="Tooltip on the right."
//         position="right"
//       >
//         <button className="px-4 py-2 bg-green-600 text-white rounded">
//           Hover or focus me (right)
//         </button>
//       </Tooltip>
//       <Tooltip
//         title="Bottom Tooltip"
//         content="Tooltip on the bottom."
//         position="bottom"
//       >
//         <button className="px-4 py-2 bg-purple-600 text-white rounded">
//           Hover or focus me (bottom)
//         </button>
//       </Tooltip>
//       <Tooltip
//         title="Left Tooltip"
//         content="Tooltip on the left."
//         position="left"
//       >
//         <button className="px-4 py-2 bg-pink-600 text-white rounded">
//           Hover or focus me (left)
//         </button>
//       </Tooltip>
//     </div>
//   );
// }

import React from "react";
import Tooltip from "../Tooltip";


export default function Example() {
  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50">
      <Tooltip
        title="Tooltip on Bottom"
        content="Tooltip appears when you hover over the element."
      >
        <button className="rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-400">
          Hover or focus me
        </button>
      </Tooltip>
    </div>
  );
}
