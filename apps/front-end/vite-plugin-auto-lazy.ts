import fs from 'fs';
import path from 'path';
import type { Plugin } from 'vite';

interface AutoLazyOptions {
  dir?: string;
  virtualModuleId?: string;
}

/**
 * Vite plugin that generates a virtual module exporting all components
 * in a directory as React.lazy wrapped components.
 */
export default function vitePluginAutoLazy(
  options: AutoLazyOptions = {}
): Plugin {
  const { dir = 'src/', virtualModuleId = 'virtual:lazy-components' } = options;
  const resolvedVirtualModuleId = '\0' + virtualModuleId;

  return {
    name: 'vite-plugin-auto-lazy',

    resolveId(id: string) {
      if (id === virtualModuleId) {
        return resolvedVirtualModuleId;
      }
      return null;
    },

    load(id: string) {
      if (id === resolvedVirtualModuleId) {
        const directoryPath = path.resolve(dir);
        let files: string[] = [];

        try {
          files = fs.readdirSync(directoryPath).filter((f) =>
            /\.(jsx|tsx|js|ts)$/.test(f)
          );
        } catch (e) {
          this.error(`Failed to read directory: ${directoryPath}`);
          return null;
        }

        const imports = files.map((file, i) => {
          const name = path.basename(file, path.extname(file));
          // Using relative imports with forward slash for Vite compatibility
          return `const Comp${i} = React.lazy(() => import('/${dir.replace(/\/$/, '')}/${file}'));`;
        });

        const exports = files.map((file, i) => {
          const name = path.basename(file, path.extname(file));
          return `export const ${name} = Comp${i};`;
        });

        return `
          import React from 'react';
          ${imports.join('\n')}
          ${exports.join('\n')}
        `;
      }
      return null;
    },
  };
}
