// vite.config.ts
import { defineConfig } from "file:///D:/WorkingFolder/projects/SalesPortal/apps/front-end/node_modules/vite/dist/node/index.js";
import react from "file:///D:/WorkingFolder/projects/SalesPortal/apps/front-end/node_modules/@vitejs/plugin-react/dist/index.mjs";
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
import tailwindcss from "file:///D:/WorkingFolder/projects/SalesPortal/apps/front-end/node_modules/@tailwindcss/vite/dist/index.mjs";
var __vite_injected_original_dirname = "D:\\WorkingFolder\\projects\\SalesPortal\\apps\\front-end";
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
      "@components": path2.resolve(__vite_injected_original_dirname, "src/Components"),
      "store": path2.resolve(__vite_injected_original_dirname, "src/store"),
      "Service": path2.resolve(__vite_injected_original_dirname, "src/Service"),
      "util": path2.resolve(__vite_injected_original_dirname, "src/util"),
      "Config": path2.resolve(__vite_injected_original_dirname, "src/Config")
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
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsidml0ZS5jb25maWcudHMiLCAidml0ZS1wbHVnaW4tYXV0by1sYXp5LnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJjb25zdCBfX3ZpdGVfaW5qZWN0ZWRfb3JpZ2luYWxfZGlybmFtZSA9IFwiRDpcXFxcV29ya2luZ0ZvbGRlclxcXFxwcm9qZWN0c1xcXFxTYWxlc1BvcnRhbFxcXFxhcHBzXFxcXGZyb250LWVuZFwiO2NvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9maWxlbmFtZSA9IFwiRDpcXFxcV29ya2luZ0ZvbGRlclxcXFxwcm9qZWN0c1xcXFxTYWxlc1BvcnRhbFxcXFxhcHBzXFxcXGZyb250LWVuZFxcXFx2aXRlLmNvbmZpZy50c1wiO2NvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9pbXBvcnRfbWV0YV91cmwgPSBcImZpbGU6Ly8vRDovV29ya2luZ0ZvbGRlci9wcm9qZWN0cy9TYWxlc1BvcnRhbC9hcHBzL2Zyb250LWVuZC92aXRlLmNvbmZpZy50c1wiO2ltcG9ydCB7IGRlZmluZUNvbmZpZyB9IGZyb20gJ3ZpdGUnO1xyXG5pbXBvcnQgcmVhY3QgZnJvbSAnQHZpdGVqcy9wbHVnaW4tcmVhY3QnO1xyXG5pbXBvcnQgcGF0aCBmcm9tICdwYXRoJztcclxuaW1wb3J0IHZpdGVQbHVnaW5BdXRvTGF6eSBmcm9tICcuL3ZpdGUtcGx1Z2luLWF1dG8tbGF6eSc7XHJcbmltcG9ydCB0YWlsd2luZGNzcyBmcm9tICdAdGFpbHdpbmRjc3Mvdml0ZSdcclxuZXhwb3J0IGRlZmF1bHQgZGVmaW5lQ29uZmlnKHtcclxuICBwbHVnaW5zOiBbXHJcbiAgICByZWFjdCgpLFxyXG4gICAgdml0ZVBsdWdpbkF1dG9MYXp5KHtcclxuICAgICAgZGlyOiAnc3JjLycsIC8vIGZvbGRlciB3aGVyZSBjb21wb25lbnRzIGxpdmVcclxuICAgICAgdmlydHVhbE1vZHVsZUlkOiAndmlydHVhbDpsYXp5LWNvbXBvbmVudHMnLFxyXG4gICAgfSksXHJcbiAgICB0YWlsd2luZGNzcygpXHJcbiAgXSxcclxuXHJcbiAgcmVzb2x2ZToge1xyXG4gICAgYWxpYXM6IHtcclxuICAgICAgJ0Bhc3NldHMnOiBwYXRoLnJlc29sdmUoX19kaXJuYW1lLCAnc3JjL2Fzc2V0cycpLFxyXG4gICAgICAnQGNvbXBvbmVudHMnOiBwYXRoLnJlc29sdmUoX19kaXJuYW1lLCAnc3JjL0NvbXBvbmVudHMnKSxcclxuICAgICAgJ3N0b3JlJzogcGF0aC5yZXNvbHZlKF9fZGlybmFtZSwgJ3NyYy9zdG9yZScpLFxyXG4gICAgICAnU2VydmljZSc6IHBhdGgucmVzb2x2ZShfX2Rpcm5hbWUsICdzcmMvU2VydmljZScpLFxyXG4gICAgICAndXRpbCc6IHBhdGgucmVzb2x2ZShfX2Rpcm5hbWUsICdzcmMvdXRpbCcpLFxyXG4gICAgICAnQ29uZmlnJzogcGF0aC5yZXNvbHZlKF9fZGlybmFtZSwgJ3NyYy9Db25maWcnKSxcclxuICAgIH0sXHJcbiAgfSxcclxuXHJcbiAgc2VydmVyOiB7XHJcbiAgICBwcm94eToge1xyXG4gICAgICAnL2FwaSc6IHtcclxuICAgICAgICB0YXJnZXQ6ICdodHRwOi8vbG9jYWxob3N0OjMwMDInLFxyXG4gICAgICAgIGNoYW5nZU9yaWdpbjogdHJ1ZSxcclxuICAgICAgfSxcclxuICAgIH0sXHJcbiAgfSxcclxuXHJcbiAgb3B0aW1pemVEZXBzOiB7XHJcbiAgICBpbmNsdWRlOiBbJ3JlYWN0LXBkZicsICdwZGZqcy1kaXN0J10sXHJcbiAgfSxcclxuXHJcbiAgYnVpbGQ6IHtcclxuICAgIGNodW5rU2l6ZVdhcm5pbmdMaW1pdDogNjAwLCAvLyBvcHRpb25hbDogc2lsZW5jZSA1MDBLQiB3YXJuaW5nXHJcbiAgICByb2xsdXBPcHRpb25zOiB7XHJcbiAgICAgIG91dHB1dDoge1xyXG4gICAgICAgIG1hbnVhbENodW5rcyhpZCkge1xyXG4gICAgICAgICAgaWYgKGlkLmluY2x1ZGVzKCdub2RlX21vZHVsZXMnKSkge1xyXG4gICAgICAgICAgICBpZiAoaWQuaW5jbHVkZXMoJ3JlYWN0JykgfHwgaWQuaW5jbHVkZXMoJ3JlYWN0LWRvbScpKSByZXR1cm4gJ3JlYWN0JztcclxuICAgICAgICAgICAgaWYgKGlkLmluY2x1ZGVzKCdAbXVpL21hdGVyaWFsJykgfHwgaWQuaW5jbHVkZXMoJ0BtdWkvaWNvbnMtbWF0ZXJpYWwnKSkgcmV0dXJuICd1aSc7XHJcbiAgICAgICAgICAgIGlmIChpZC5pbmNsdWRlcygnbG9kYXNoJykgfHwgaWQuaW5jbHVkZXMoJ2F4aW9zJykpIHJldHVybiAndmVuZG9yJztcclxuICAgICAgICAgICAgaWYgKGlkLmluY2x1ZGVzKCd6dXN0YW5kJykpIHJldHVybiAnenVzdGFuZCc7XHJcbiAgICAgICAgICB9XHJcblxyXG4gICAgICAgICAgaWYgKGlkLmluY2x1ZGVzKCcvc3JjL3N0b3JlLycpKSByZXR1cm4gJ3N0b3JlJztcclxuICAgICAgICAgIGlmIChpZC5pbmNsdWRlcygnL3NyYy9zZXJ2aWNlcy8nKSkgcmV0dXJuICdzZXJ2aWNlcyc7XHJcbiAgICAgICAgICBpZiAoaWQuaW5jbHVkZXMoJy9zcmMvdXRpbHMvJykpIHJldHVybiAndXRpbHMnO1xyXG5cclxuICAgICAgICAgIHJldHVybiB1bmRlZmluZWQ7XHJcbiAgICAgICAgfSxcclxuICAgICAgfSxcclxuICAgIH0sXHJcbiAgfSxcclxufSk7XHJcbiIsICJjb25zdCBfX3ZpdGVfaW5qZWN0ZWRfb3JpZ2luYWxfZGlybmFtZSA9IFwiRDpcXFxcV29ya2luZ0ZvbGRlclxcXFxwcm9qZWN0c1xcXFxTYWxlc1BvcnRhbFxcXFxhcHBzXFxcXGZyb250LWVuZFwiO2NvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9maWxlbmFtZSA9IFwiRDpcXFxcV29ya2luZ0ZvbGRlclxcXFxwcm9qZWN0c1xcXFxTYWxlc1BvcnRhbFxcXFxhcHBzXFxcXGZyb250LWVuZFxcXFx2aXRlLXBsdWdpbi1hdXRvLWxhenkudHNcIjtjb25zdCBfX3ZpdGVfaW5qZWN0ZWRfb3JpZ2luYWxfaW1wb3J0X21ldGFfdXJsID0gXCJmaWxlOi8vL0Q6L1dvcmtpbmdGb2xkZXIvcHJvamVjdHMvU2FsZXNQb3J0YWwvYXBwcy9mcm9udC1lbmQvdml0ZS1wbHVnaW4tYXV0by1sYXp5LnRzXCI7aW1wb3J0IGZzIGZyb20gJ2ZzJztcclxuaW1wb3J0IHBhdGggZnJvbSAncGF0aCc7XHJcbmltcG9ydCB0eXBlIHsgUGx1Z2luIH0gZnJvbSAndml0ZSc7XHJcblxyXG5pbnRlcmZhY2UgQXV0b0xhenlPcHRpb25zIHtcclxuICBkaXI/OiBzdHJpbmc7XHJcbiAgdmlydHVhbE1vZHVsZUlkPzogc3RyaW5nO1xyXG59XHJcblxyXG4vKipcclxuICogVml0ZSBwbHVnaW4gdGhhdCBnZW5lcmF0ZXMgYSB2aXJ0dWFsIG1vZHVsZSBleHBvcnRpbmcgYWxsIGNvbXBvbmVudHNcclxuICogaW4gYSBkaXJlY3RvcnkgYXMgUmVhY3QubGF6eSB3cmFwcGVkIGNvbXBvbmVudHMuXHJcbiAqL1xyXG5leHBvcnQgZGVmYXVsdCBmdW5jdGlvbiB2aXRlUGx1Z2luQXV0b0xhenkoXHJcbiAgb3B0aW9uczogQXV0b0xhenlPcHRpb25zID0ge31cclxuKTogUGx1Z2luIHtcclxuICBjb25zdCB7IGRpciA9ICdzcmMvJywgdmlydHVhbE1vZHVsZUlkID0gJ3ZpcnR1YWw6bGF6eS1jb21wb25lbnRzJyB9ID0gb3B0aW9ucztcclxuICBjb25zdCByZXNvbHZlZFZpcnR1YWxNb2R1bGVJZCA9ICdcXDAnICsgdmlydHVhbE1vZHVsZUlkO1xyXG5cclxuICByZXR1cm4ge1xyXG4gICAgbmFtZTogJ3ZpdGUtcGx1Z2luLWF1dG8tbGF6eScsXHJcblxyXG4gICAgcmVzb2x2ZUlkKGlkOiBzdHJpbmcpIHtcclxuICAgICAgaWYgKGlkID09PSB2aXJ0dWFsTW9kdWxlSWQpIHtcclxuICAgICAgICByZXR1cm4gcmVzb2x2ZWRWaXJ0dWFsTW9kdWxlSWQ7XHJcbiAgICAgIH1cclxuICAgICAgcmV0dXJuIG51bGw7XHJcbiAgICB9LFxyXG5cclxuICAgIGxvYWQoaWQ6IHN0cmluZykge1xyXG4gICAgICBpZiAoaWQgPT09IHJlc29sdmVkVmlydHVhbE1vZHVsZUlkKSB7XHJcbiAgICAgICAgY29uc3QgZGlyZWN0b3J5UGF0aCA9IHBhdGgucmVzb2x2ZShkaXIpO1xyXG4gICAgICAgIGxldCBmaWxlczogc3RyaW5nW10gPSBbXTtcclxuXHJcbiAgICAgICAgdHJ5IHtcclxuICAgICAgICAgIGZpbGVzID0gZnMucmVhZGRpclN5bmMoZGlyZWN0b3J5UGF0aCkuZmlsdGVyKChmKSA9PlxyXG4gICAgICAgICAgICAvXFwuKGpzeHx0c3h8anN8dHMpJC8udGVzdChmKVxyXG4gICAgICAgICAgKTtcclxuICAgICAgICB9IGNhdGNoIChlKSB7XHJcbiAgICAgICAgICB0aGlzLmVycm9yKGBGYWlsZWQgdG8gcmVhZCBkaXJlY3Rvcnk6ICR7ZGlyZWN0b3J5UGF0aH1gKTtcclxuICAgICAgICAgIHJldHVybiBudWxsO1xyXG4gICAgICAgIH1cclxuXHJcbiAgICAgICAgY29uc3QgaW1wb3J0cyA9IGZpbGVzLm1hcCgoZmlsZSwgaSkgPT4ge1xyXG4gICAgICAgICAgY29uc3QgbmFtZSA9IHBhdGguYmFzZW5hbWUoZmlsZSwgcGF0aC5leHRuYW1lKGZpbGUpKTtcclxuICAgICAgICAgIC8vIFVzaW5nIHJlbGF0aXZlIGltcG9ydHMgd2l0aCBmb3J3YXJkIHNsYXNoIGZvciBWaXRlIGNvbXBhdGliaWxpdHlcclxuICAgICAgICAgIHJldHVybiBgY29uc3QgQ29tcCR7aX0gPSBSZWFjdC5sYXp5KCgpID0+IGltcG9ydCgnLyR7ZGlyLnJlcGxhY2UoL1xcLyQvLCAnJyl9LyR7ZmlsZX0nKSk7YDtcclxuICAgICAgICB9KTtcclxuXHJcbiAgICAgICAgY29uc3QgZXhwb3J0cyA9IGZpbGVzLm1hcCgoZmlsZSwgaSkgPT4ge1xyXG4gICAgICAgICAgY29uc3QgbmFtZSA9IHBhdGguYmFzZW5hbWUoZmlsZSwgcGF0aC5leHRuYW1lKGZpbGUpKTtcclxuICAgICAgICAgIHJldHVybiBgZXhwb3J0IGNvbnN0ICR7bmFtZX0gPSBDb21wJHtpfTtgO1xyXG4gICAgICAgIH0pO1xyXG5cclxuICAgICAgICByZXR1cm4gYFxyXG4gICAgICAgICAgaW1wb3J0IFJlYWN0IGZyb20gJ3JlYWN0JztcclxuICAgICAgICAgICR7aW1wb3J0cy5qb2luKCdcXG4nKX1cclxuICAgICAgICAgICR7ZXhwb3J0cy5qb2luKCdcXG4nKX1cclxuICAgICAgICBgO1xyXG4gICAgICB9XHJcbiAgICAgIHJldHVybiBudWxsO1xyXG4gICAgfSxcclxuICB9O1xyXG59XHJcbiJdLAogICJtYXBwaW5ncyI6ICI7QUFBMFYsU0FBUyxvQkFBb0I7QUFDdlgsT0FBTyxXQUFXO0FBQ2xCLE9BQU9BLFdBQVU7OztBQ0Y2VixPQUFPLFFBQVE7QUFDN1gsT0FBTyxVQUFVO0FBWUYsU0FBUixtQkFDTCxVQUEyQixDQUFDLEdBQ3BCO0FBQ1IsUUFBTSxFQUFFLE1BQU0sUUFBUSxrQkFBa0IsMEJBQTBCLElBQUk7QUFDdEUsUUFBTSwwQkFBMEIsT0FBTztBQUV2QyxTQUFPO0FBQUEsSUFDTCxNQUFNO0FBQUEsSUFFTixVQUFVLElBQVk7QUFDcEIsVUFBSSxPQUFPLGlCQUFpQjtBQUMxQixlQUFPO0FBQUEsTUFDVDtBQUNBLGFBQU87QUFBQSxJQUNUO0FBQUEsSUFFQSxLQUFLLElBQVk7QUFDZixVQUFJLE9BQU8seUJBQXlCO0FBQ2xDLGNBQU0sZ0JBQWdCLEtBQUssUUFBUSxHQUFHO0FBQ3RDLFlBQUksUUFBa0IsQ0FBQztBQUV2QixZQUFJO0FBQ0Ysa0JBQVEsR0FBRyxZQUFZLGFBQWEsRUFBRTtBQUFBLFlBQU8sQ0FBQyxNQUM1QyxxQkFBcUIsS0FBSyxDQUFDO0FBQUEsVUFDN0I7QUFBQSxRQUNGLFNBQVMsR0FBRztBQUNWLGVBQUssTUFBTSw2QkFBNkIsYUFBYSxFQUFFO0FBQ3ZELGlCQUFPO0FBQUEsUUFDVDtBQUVBLGNBQU0sVUFBVSxNQUFNLElBQUksQ0FBQyxNQUFNLE1BQU07QUFDckMsZ0JBQU0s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
