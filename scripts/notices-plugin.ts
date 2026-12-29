import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';
import { buildViewer } from './pufu-viewer-plugin';

export const licenseFile = 'licenses/vite.json';
type Entry = { name: string; version: string; text?: string };

function read(path: string) {
  return readFileSync(path, 'utf8').trim();
}

// The MCP app is embedded by esbuild in a Worker, outside Vite's client graph.
function viewerEntries(): Entry[] {
  const dirs = new Set<string>();
  for (const output of Object.values(buildViewer().metafile.outputs)) {
    for (const [path, input] of Object.entries(output.inputs)) {
      if (!input.bytesInOutput || !path.includes('node_modules/')) continue;
      const dir = path.match(/^(.*node_modules\/(?:@[^/]+\/)?[^/]+)\//)?.[1];
      if (!dir) throw new Error('Missing viewer package directory');
      dirs.add(dir);
    }
  }
  return [...dirs].map((dir) => {
    const { name, version } = JSON.parse(read(join(dir, 'package.json')));
    return { name, version, text: read(join(dir, 'LICENSE')) };
  });
}

function notice({ name, version, text }: Entry) {
  const key = name + '@' + version;
  if (key === '@resvg/resvg-wasm@2.6.2') {
    text = [
      'Copyright (c) 2021-present, yisibl(一丝)',
      'The unmodified WASM and JavaScript are available in source form under MPL-2.0.',
      'Source: https://github.com/thx/resvg-js/tree/9ca058462ac529120c8cc84ddcd6fef644cc5406',
      read('licenses/MPL-2.0.txt'),
      read('licenses/resvg-wasm-2.6.2.txt'),
    ].join('\n');
  }
  if (key === 'use-composed-ref@1.4.0') text = read('licenses/use-composed-ref.txt');
  if (!text?.trim()) throw new Error('Missing license for ' + key);
  return key + '\n\n' + text;
}

export function noticesPlugin(): Plugin {
  return {
    name: 'pufu-distribution-notices',
    apply: 'build',
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        if (this.environment.name !== 'client') return;
        const asset = bundle[licenseFile];
        if (asset?.type !== 'asset') throw new Error('Missing Vite dependency licenses');
        const entries: Entry[] = JSON.parse(String(asset.source));
        const notices = new Set([...entries, ...viewerEntries()].map(notice));
        const source = [
          'Pufu Lens',
          read('LICENSE'),
          'Brand assets: see /licenses/BRAND.txt',
          'Noto Sans CJK JP: see /fonts/OFL.txt',
          'Third-party notices for the web client and MCP viewer',
          ...[...notices].sort(),
          read('licenses/icons.txt'),
        ].join('\n\n');
        delete bundle[licenseFile];
        this.emitFile({ type: 'asset', fileName: 'licenses/THIRD_PARTY_NOTICES.txt', source });
      },
    },
  };
}
