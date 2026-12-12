// ブラウザ起動ヘルパー: playwright-core と既存の Chrome / Edge を使ってヘッドレス Chromium を起動する。
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

export function findBrowserExecutable() {
  const envPath = process.env.CHROME_PATH || process.env.PLAYWRIGHT_CHROME_PATH;
  if (envPath && fs.existsSync(envPath)) return envPath;

  const localAppData = process.env.LOCALAPPDATA || '';
  const candidates =
    process.platform === 'win32'
      ? [
          'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
          'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
          localAppData ? path.join(localAppData, 'Google', 'Chrome', 'Application', 'chrome.exe') : '',
          'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
          'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
        ]
      : process.platform === 'darwin'
        ? [
            '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
            '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
          ]
        : [
            '/usr/bin/google-chrome',
            '/usr/bin/chromium',
            '/usr/bin/chromium-browser',
            '/usr/bin/microsoft-edge',
          ];

  for (const p of candidates) {
    if (p && fs.existsSync(p)) return p;
  }
  return undefined;
}

export async function launchHeadlessBrowser(extraArgs = []) {
  const executablePath = findBrowserExecutable();
  const args = ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', ...extraArgs];
  const launchOptions = executablePath ? { executablePath, args } : { channel: 'chrome', args };
  const browser = await chromium.launch(launchOptions);
  return {
    browser,
    executablePath: executablePath ?? '(channel:chrome)',
    glBackend: 'swiftshader',
  };
}
