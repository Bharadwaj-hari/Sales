// vite.config.ts
import { defineConfig } from "file:///D:/wiki/boilerplate/viki-boilerplate/apps/front-end/node_modules/vite/dist/node/index.js";
import react from "file:///D:/wiki/boilerplate/viki-boilerplate/apps/front-end/node_modules/@vitejs/plugin-react/dist/index.mjs";
import path2 from "path";

// vite-plugin-auto-lazy.ts
import fs from "fs";
import path from "path";
function vitePluginAutoLazy(options = {}) {
  const { dir = "src/", virtualModuleId = "virtual:lazy-components" } = options;
  const resolvedVirtualModuleId = "\0" + virtualModuleId;
  return {
    name: "vite-plugin-auto-lazy",
    resolveId(id) {
      if (id === virtualModuleId) {
        return resolvedVirtualModuleId;
      }
      return null;
    },
    load(id) {
      if (id === resolvedVirtualModuleId) {
        const directoryPath = path.resolve(dir);
        let files = [];
        try {
          files = fs.readdirSync(directoryPath).filter(
            (f) => /\.(jsx|tsx|js|ts)$/.test(f)
          );
        } catch (e) {
          this.error(`Failed to read directory: ${directoryPath}`);
          return null;
        }
        const imports = files.map((file, i) => {
          const name = path.basename(file, path.extname(file));
          return `const Comp${i} = React.lazy(() => import('/${dir.replace(/\/$/, "")}/${file}'));`;
        });
        const exports = files.map((file, i) => {
          const name = path.basename(file, path.extname(file));
          return `export const ${name} = Comp${i};`;
        });
        return `
          import React from 'react';
          ${imports.join("\n")}
          ${exports.join("\n")}
        `;
      }
      return null;
    }
  };
}

// vite.config.ts
import tailwindcss from "file:///D:/wiki/boilerplate/viki-boilerplate/apps/front-end/node_modules/@tailwindcss/vite/dist/index.mjs";
var __vite_injected_original_dirname = "D:\\wiki\\boilerplate\\viki-boilerplate\\apps\\front-end";
var vite_config_default = defineConfig({
  plugins: [
    react(),
    vitePluginAutoLazy({
      dir: "src/",
      // folder where components live
      virtualModuleId: "virtual:lazy-components"
    }),
    tailwindcss()
  ],
  resolve: {
    alias: {
      "@assets": path2.resolve(__vite_injected_original_dirname, "src/assets"),
      "@components": path2.resolve(__vite_injected_original_dirname, "src/components")
    }
  },
  server: {
    proxy: {
      "/api": {
        target: "http://localhost:3002",
        changeOrigin: true
      }
    }
  },
  optimizeDeps: {
    include: ["react-pdf", "pdfjs-dist"]
  },
  build: {
    chunkSizeWarningLimit: 600,
    // optional: silence 500KB warning
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules")) {
            if (id.includes("react") || id.includes("react-dom")) return "react";
            if (id.includes("@mui/material") || id.includes("@mui/icons-material")) return "ui";
            if (id.includes("lodash") || id.includes("axios")) return "vendor";
            if (id.includes("zustand")) return "zustand";
          }
          if (id.includes("/src/store/")) return "store";
          if (id.includes("/src/services/")) return "services";
          if (id.includes("/src/utils/")) return "utils";
          return void 0;
        }
      }
    }
  }
});
export {
  vite_config_default as default
};
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsidml0ZS5jb25maWcudHMiLCAidml0ZS1wbHVnaW4tYXV0by1sYXp5LnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJjb25zdCBfX3ZpdGVfaW5qZWN0ZWRfb3JpZ2luYWxfZGlybmFtZSA9IFwiRDpcXFxcd2lraVxcXFxib2lsZXJwbGF0ZVxcXFx2aWtpLWJvaWxlcnBsYXRlXFxcXGFwcHNcXFxcZnJvbnQtZW5kXCI7Y29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2ZpbGVuYW1lID0gXCJEOlxcXFx3aWtpXFxcXGJvaWxlcnBsYXRlXFxcXHZpa2ktYm9pbGVycGxhdGVcXFxcYXBwc1xcXFxmcm9udC1lbmRcXFxcdml0ZS5jb25maWcudHNcIjtjb25zdCBfX3ZpdGVfaW5qZWN0ZWRfb3JpZ2luYWxfaW1wb3J0X21ldGFfdXJsID0gXCJmaWxlOi8vL0Q6L3dpa2kvYm9pbGVycGxhdGUvdmlraS1ib2lsZXJwbGF0ZS9hcHBzL2Zyb250LWVuZC92aXRlLmNvbmZpZy50c1wiO2ltcG9ydCB7IGRlZmluZUNvbmZpZyB9IGZyb20gJ3ZpdGUnO1xyXG5pbXBvcnQgcmVhY3QgZnJvbSAnQHZpdGVqcy9wbHVnaW4tcmVhY3QnO1xyXG5pbXBvcnQgcGF0aCBmcm9tICdwYXRoJztcclxuaW1wb3J0IHZpdGVQbHVnaW5BdXRvTGF6eSBmcm9tICcuL3ZpdGUtcGx1Z2luLWF1dG8tbGF6eSc7XHJcbmltcG9ydCB0YWlsd2luZGNzcyBmcm9tICdAdGFpbHdpbmRjc3Mvdml0ZSdcclxuZXhwb3J0IGRlZmF1bHQgZGVmaW5lQ29uZmlnKHtcclxuICBwbHVnaW5zOiBbXHJcbiAgICByZWFjdCgpLFxyXG4gICAgdml0ZVBsdWdpbkF1dG9MYXp5KHtcclxuICAgICAgZGlyOiAnc3JjLycsIC8vIGZvbGRlciB3aGVyZSBjb21wb25lbnRzIGxpdmVcclxuICAgICAgdmlydHVhbE1vZHVsZUlkOiAndmlydHVhbDpsYXp5LWNvbXBvbmVudHMnLFxyXG4gICAgfSksXHJcbiAgICB0YWlsd2luZGNzcygpXHJcbiAgXSxcclxuXHJcbiAgcmVzb2x2ZToge1xyXG4gICAgYWxpYXM6IHtcclxuICAgICAgJ0Bhc3NldHMnOiBwYXRoLnJlc29sdmUoX19kaXJuYW1lLCAnc3JjL2Fzc2V0cycpLFxyXG4gICAgICAnQGNvbXBvbmVudHMnOiBwYXRoLnJlc29sdmUoX19kaXJuYW1lLCAnc3JjL2NvbXBvbmVudHMnKSxcclxuICAgIH0sXHJcbiAgfSxcclxuXHJcbiAgc2VydmVyOiB7XHJcbiAgICBwcm94eToge1xyXG4gICAgICAnL2FwaSc6IHtcclxuICAgICAgICB0YXJnZXQ6ICdodHRwOi8vbG9jYWxob3N0OjMwMDInLFxyXG4gICAgICAgIGNoYW5nZU9yaWdpbjogdHJ1ZSxcclxuICAgICAgfSxcclxuICAgIH0sXHJcbiAgfSxcclxuXHJcbiAgb3B0aW1pemVEZXBzOiB7XHJcbiAgICBpbmNsdWRlOiBbJ3JlYWN0LXBkZicsICdwZGZqcy1kaXN0J10sXHJcbiAgfSxcclxuXHJcbiAgYnVpbGQ6IHtcclxuICAgIGNodW5rU2l6ZVdhcm5pbmdMaW1pdDogNjAwLCAvLyBvcHRpb25hbDogc2lsZW5jZSA1MDBLQiB3YXJuaW5nXHJcbiAgICByb2xsdXBPcHRpb25zOiB7XHJcbiAgICAgIG91dHB1dDoge1xyXG4gICAgICAgIG1hbnVhbENodW5rcyhpZCkge1xyXG4gICAgICAgICAgaWYgKGlkLmluY2x1ZGVzKCdub2RlX21vZHVsZXMnKSkge1xyXG4gICAgICAgICAgICBpZiAoaWQuaW5jbHVkZXMoJ3JlYWN0JykgfHwgaWQuaW5jbHVkZXMoJ3JlYWN0LWRvbScpKSByZXR1cm4gJ3JlYWN0JztcclxuICAgICAgICAgICAgaWYgKGlkLmluY2x1ZGVzKCdAbXVpL21hdGVyaWFsJykgfHwgaWQuaW5jbHVkZXMoJ0BtdWkvaWNvbnMtbWF0ZXJpYWwnKSkgcmV0dXJuICd1aSc7XHJcbiAgICAgICAgICAgIGlmIChpZC5pbmNsdWRlcygnbG9kYXNoJykgfHwgaWQuaW5jbHVkZXMoJ2F4aW9zJykpIHJldHVybiAndmVuZG9yJztcclxuICAgICAgICAgICAgaWYgKGlkLmluY2x1ZGVzKCd6dXN0YW5kJykpIHJldHVybiAnenVzdGFuZCc7XHJcbiAgICAgICAgICB9XHJcblxyXG4gICAgICAgICAgaWYgKGlkLmluY2x1ZGVzKCcvc3JjL3N0b3JlLycpKSByZXR1cm4gJ3N0b3JlJztcclxuICAgICAgICAgIGlmIChpZC5pbmNsdWRlcygnL3NyYy9zZXJ2aWNlcy8nKSkgcmV0dXJuICdzZXJ2aWNlcyc7XHJcbiAgICAgICAgICBpZiAoaWQuaW5jbHVkZXMoJy9zcmMvdXRpbHMvJykpIHJldHVybiAndXRpbHMnO1xyXG5cclxuICAgICAgICAgIHJldHVybiB1bmRlZmluZWQ7XHJcbiAgICAgICAgfSxcclxuICAgICAgfSxcclxuICAgIH0sXHJcbiAgfSxcclxufSk7XHJcbiIsICJjb25zdCBfX3ZpdGVfaW5qZWN0ZWRfb3JpZ2luYWxfZGlybmFtZSA9IFwiRDpcXFxcd2lraVxcXFxib2lsZXJwbGF0ZVxcXFx2aWtpLWJvaWxlcnBsYXRlXFxcXGFwcHNcXFxcZnJvbnQtZW5kXCI7Y29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2ZpbGVuYW1lID0gXCJEOlxcXFx3aWtpXFxcXGJvaWxlcnBsYXRlXFxcXHZpa2ktYm9pbGVycGxhdGVcXFxcYXBwc1xcXFxmcm9udC1lbmRcXFxcdml0ZS1wbHVnaW4tYXV0by1sYXp5LnRzXCI7Y29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2ltcG9ydF9tZXRhX3VybCA9IFwiZmlsZTovLy9EOi93aWtpL2JvaWxlcnBsYXRlL3Zpa2ktYm9pbGVycGxhdGUvYXBwcy9mcm9udC1lbmQvdml0ZS1wbHVnaW4tYXV0by1sYXp5LnRzXCI7aW1wb3J0IGZzIGZyb20gJ2ZzJztcclxuaW1wb3J0IHBhdGggZnJvbSAncGF0aCc7XHJcbmltcG9ydCB0eXBlIHsgUGx1Z2luIH0gZnJvbSAndml0ZSc7XHJcblxyXG5pbnRlcmZhY2UgQXV0b0xhenlPcHRpb25zIHtcclxuICBkaXI/OiBzdHJpbmc7XHJcbiAgdmlydHVhbE1vZHVsZUlkPzogc3RyaW5nO1xyXG59XHJcblxyXG4vKipcclxuICogVml0ZSBwbHVnaW4gdGhhdCBnZW5lcmF0ZXMgYSB2aXJ0dWFsIG1vZHVsZSBleHBvcnRpbmcgYWxsIGNvbXBvbmVudHNcclxuICogaW4gYSBkaXJlY3RvcnkgYXMgUmVhY3QubGF6eSB3cmFwcGVkIGNvbXBvbmVudHMuXHJcbiAqL1xyXG5leHBvcnQgZGVmYXVsdCBmdW5jdGlvbiB2aXRlUGx1Z2luQXV0b0xhenkoXHJcbiAgb3B0aW9uczogQXV0b0xhenlPcHRpb25zID0ge31cclxuKTogUGx1Z2luIHtcclxuICBjb25zdCB7IGRpciA9ICdzcmMvJywgdmlydHVhbE1vZHVsZUlkID0gJ3ZpcnR1YWw6bGF6eS1jb21wb25lbnRzJyB9ID0gb3B0aW9ucztcclxuICBjb25zdCByZXNvbHZlZFZpcnR1YWxNb2R1bGVJZCA9ICdcXDAnICsgdmlydHVhbE1vZHVsZUlkO1xyXG5cclxuICByZXR1cm4ge1xyXG4gICAgbmFtZTogJ3ZpdGUtcGx1Z2luLWF1dG8tbGF6eScsXHJcblxyXG4gICAgcmVzb2x2ZUlkKGlkOiBzdHJpbmcpIHtcclxuICAgICAgaWYgKGlkID09PSB2aXJ0dWFsTW9kdWxlSWQpIHtcclxuICAgICAgICByZXR1cm4gcmVzb2x2ZWRWaXJ0dWFsTW9kdWxlSWQ7XHJcbiAgICAgIH1cclxuICAgICAgcmV0dXJuIG51bGw7XHJcbiAgICB9LFxyXG5cclxuICAgIGxvYWQoaWQ6IHN0cmluZykge1xyXG4gICAgICBpZiAoaWQgPT09IHJlc29sdmVkVmlydHVhbE1vZHVsZUlkKSB7XHJcbiAgICAgICAgY29uc3QgZGlyZWN0b3J5UGF0aCA9IHBhdGgucmVzb2x2ZShkaXIpO1xyXG4gICAgICAgIGxldCBmaWxlczogc3RyaW5nW10gPSBbXTtcclxuXHJcbiAgICAgICAgdHJ5IHtcclxuICAgICAgICAgIGZpbGVzID0gZnMucmVhZGRpclN5bmMoZGlyZWN0b3J5UGF0aCkuZmlsdGVyKChmKSA9PlxyXG4gICAgICAgICAgICAvXFwuKGpzeHx0c3h8anN8dHMpJC8udGVzdChmKVxyXG4gICAgICAgICAgKTtcclxuICAgICAgICB9IGNhdGNoIChlKSB7XHJcbiAgICAgICAgICB0aGlzLmVycm9yKGBGYWlsZWQgdG8gcmVhZCBkaXJlY3Rvcnk6ICR7ZGlyZWN0b3J5UGF0aH1gKTtcclxuICAgICAgICAgIHJldHVybiBudWxsO1xyXG4gICAgICAgIH1cclxuXHJcbiAgICAgICAgY29uc3QgaW1wb3J0cyA9IGZpbGVzLm1hcCgoZmlsZSwgaSkgPT4ge1xyXG4gICAgICAgICAgY29uc3QgbmFtZSA9IHBhdGguYmFzZW5hbWUoZmlsZSwgcGF0aC5leHRuYW1lKGZpbGUpKTtcclxuICAgICAgICAgIC8vIFVzaW5nIHJlbGF0aXZlIGltcG9ydHMgd2l0aCBmb3J3YXJkIHNsYXNoIGZvciBWaXRlIGNvbXBhdGliaWxpdHlcclxuICAgICAgICAgIHJldHVybiBgY29uc3QgQ29tcCR7aX0gPSBSZWFjdC5sYXp5KCgpID0+IGltcG9ydCgnLyR7ZGlyLnJlcGxhY2UoL1xcLyQvLCAnJyl9LyR7ZmlsZX0nKSk7YDtcclxuICAgICAgICB9KTtcclxuXHJcbiAgICAgICAgY29uc3QgZXhwb3J0cyA9IGZpbGVzLm1hcCgoZmlsZSwgaSkgPT4ge1xyXG4gICAgICAgICAgY29uc3QgbmFtZSA9IHBhdGguYmFzZW5hbWUoZmlsZSwgcGF0aC5leHRuYW1lKGZpbGUpKTtcclxuICAgICAgICAgIHJldHVybiBgZXhwb3J0IGNvbnN0ICR7bmFtZX0gPSBDb21wJHtpfTtgO1xyXG4gICAgICAgIH0pO1xyXG5cclxuICAgICAgICByZXR1cm4gYFxyXG4gICAgICAgICAgaW1wb3J0IFJlYWN0IGZyb20gJ3JlYWN0JztcclxuICAgICAgICAgICR7aW1wb3J0cy5qb2luKCdcXG4nKX1cclxuICAgICAgICAgICR7ZXhwb3J0cy5qb2luKCdcXG4nKX1cclxuICAgICAgICBgO1xyXG4gICAgICB9XHJcbiAgICAgIHJldHVybiBudWxsO1xyXG4gICAgfSxcclxuICB9O1xyXG59XHJcbiJdLAogICJtYXBwaW5ncyI6ICI7QUFBdVYsU0FBUyxvQkFBb0I7QUFDcFgsT0FBTyxXQUFXO0FBQ2xCLE9BQU9BLFdBQVU7OztBQ0YwVixPQUFPLFFBQVE7QUFDMVgsT0FBTyxVQUFVO0FBWUYsU0FBUixtQkFDTCxVQUEyQixDQUFDLEdBQ3BCO0FBQ1IsUUFBTSxFQUFFLE1BQU0sUUFBUSxrQkFBa0IsMEJBQTBCLElBQUk7QUFDdEUsUUFBTSwwQkFBMEIsT0FBTztBQUV2QyxTQUFPO0FBQUEsSUFDTCxNQUFNO0FBQUEsSUFFTixVQUFVLElBQVk7QUFDcEIsVUFBSSxPQUFPLGlCQUFpQjtBQUMxQixlQUFPO0FBQUEsTUFDVDtBQUNBLGFBQU87QUFBQSxJQUNUO0FBQUEsSUFFQSxLQUFLLElBQVk7QUFDZixVQUFJLE9BQU8seUJBQXlCO0FBQ2xDLGNBQU0sZ0JBQWdCLEtBQUssUUFBUSxHQUFHO0FBQ3RDLFlBQUksUUFBa0IsQ0FBQztBQUV2QixZQUFJO0FBQ0Ysa0JBQVEsR0FBRyxZQUFZLGFBQWEsRUFBRTtBQUFBLFlBQU8sQ0FBQyxNQUM1QyxxQkFBcUIsS0FBSyxDQUFDO0FBQUEsVUFDN0I7QUFBQSxRQUNGLFNBQVMsR0FBRztBQUNWLGVBQUssTUFBTSw2QkFBNkIsYUFBYSxFQUFFO0FBQ3ZELGlCQUFPO0FBQUEsUUFDVDtBQUVBLGNBQU0sVUFBVSxNQUFNLElBQUksQ0FBQyxNQUFNLE1BQU07QUFDckMsZ0JBQU0sT0FBTyxLQUFLLFNBQVMsTUFBTSxLQUFLLFFBQVEsSUFBSSxDQUFDO0FBRW5ELGlCQUFPLGFBQWEsQ0FBQyxnQ0FBZ0MsSUFBSSxRQUFRLE9BQU8sRUFBRSxDQUFDLElBQUksSUFBSTtBQUFBLFFBQ3JGLENBQUM7QUFFRCxjQUFNLFVBQVUsTUFBTSxJQUFJLENBQUMsTUFBTSxNQUFNO0FBQ3JDLGdCQUFNLE9BQU8sS0FBSyxTQUFTLE1BQU0sS0FBSyxRQUFRLElBQUksQ0FBQztBQUNuRCxpQkFBTyxnQkFBZ0IsSUFBSSxVQUFVLENBQUM7QUFBQSxRQUN4QyxDQUFDO0FBRUQsZUFBTztBQUFBO0FBQUEsWUFFSCxRQUFRLEtBQUssSUFBSSxDQUFDO0FBQUEsWUFDbEIsUUFBUSxLQUFLLElBQUksQ0FBQztBQUFBO0FBQUEsTUFFeEI7QUFDQSxhQUFPO0FBQUEsSUFDVDtBQUFBLEVBQ0Y7QUFDRjs7O0FEM0RBLE9BQU8saUJBQWlCO0FBSnhCLElBQU0sbUNBQW1DO0FBS3pDLElBQU8sc0JBQVEsYUFBYTtBQUFBLEVBQzFCLFNBQVM7QUFBQSxJQUNQLE1BQU07QUFBQSxJQUNOLG1CQUFtQjtBQUFBLE1BQ2pCLEtBQUs7QUFBQTtBQUFBLE1BQ0wsaUJBQWlCO0FBQUEsSUFDbkIsQ0FBQztBQUFBLElBQ0QsWUFBWTtBQUFBLEVBQ2Q7QUFBQSxFQUVBLFNBQVM7QUFBQSxJQUNQLE9BQU87QUFBQSxNQUNMLFdBQVdDLE1BQUssUUFBUSxrQ0FBVyxZQUFZO0FBQUEsTUFDL0MsZUFBZUEsTUFBSyxRQUFRLGtDQUFXLGdCQUFnQjtBQUFBLElBQ3pEO0FBQUEsRUFDRjtBQUFBLEVBRUEsUUFBUTtBQUFBLElBQ04sT0FBTztBQUFBLE1BQ0wsUUFBUTtBQUFBLFFBQ04sUUFBUTtBQUFBLFFBQ1IsY0FBYztBQUFBLE1BQ2hCO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFBQSxFQUVBLGNBQWM7QUFBQSxJQUNaLFNBQVMsQ0FBQyxhQUFhLFlBQVk7QUFBQSxFQUNyQztBQUFBLEVBRUEsT0FBTztBQUFBLElBQ0wsdUJBQXVCO0FBQUE7QUFBQSxJQUN2QixlQUFlO0FBQUEsTUFDYixRQUFRO0FBQUEsUUFDTixhQUFhLElBQUk7QUFDZixjQUFJLEdBQUcsU0FBUyxjQUFjLEdBQUc7QUFDL0IsZ0JBQUksR0FBRyxTQUFTLE9BQU8sS0FBSyxHQUFHLFNBQVMsV0FBVyxFQUFHLFFBQU87QUFDN0QsZ0JBQUksR0FBRyxTQUFTLGVBQWUsS0FBSyxHQUFHLFNBQVMscUJBQXFCLEVBQUcsUUFBTztBQUMvRSxnQkFBSSxHQUFHLFNBQVMsUUFBUSxLQUFLLEdBQUcsU0FBUyxPQUFPLEVBQUcsUUFBTztBQUMxRCxnQkFBSSxHQUFHLFNBQVMsU0FBUyxFQUFHLFFBQU87QUFBQSxVQUNyQztBQUVBLGNBQUksR0FBRyxTQUFTLGFBQWEsRUFBRyxRQUFPO0FBQ3ZDLGNBQUksR0FBRyxTQUFTLGdCQUFnQixFQUFHLFFBQU87QUFDMUMsY0FBSSxHQUFHLFNBQVMsYUFBYSxFQUFHLFFBQU87QUFFdkMsaUJBQU87QUFBQSxRQUNUO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBQ0YsQ0FBQzsiLAogICJuYW1lcyI6IFsicGF0aCIsICJwYXRoIl0KfQo=
