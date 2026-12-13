import { spawn } from 'child_process';
import http from 'http';
import fs from 'fs';
import path from 'path';

const PORT = 3010;
const BRAIN_DIR = 'C:\\Users\\ASUS\\.gemini\\antigravity\\brain\\81a00a38-716c-4736-a1aa-cdd8f385c342';
const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

function waitForServer(port, timeout = 35000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const check = () => {
      http.get(`http://localhost:${port}`, (res) => {
        resolve();
      }).on('error', () => {
        if (Date.now() - start > timeout) {
          reject(new Error(`Server failed to start on port ${port} within timeout`));
        } else {
          setTimeout(check, 1000);
        }
      });
    };
    check();
  });
}

function captureScreenshot(url, outputPath, width, height) {
  return new Promise((resolve, reject) => {
    const args = [
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      `--window-size=${width},${height}`,
      '--virtual-time-budget=6000',
      '--run-all-compositor-stages-before-draw',
      `--screenshot=${outputPath}`,
      url
    ];

    const proc = spawn(EDGE_PATH, args, { stdio: 'inherit' });
    proc.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`Edge exited with code ${code}`));
    });
  });
}

async function verifyTitleAndFavicon() {
  return new Promise((resolve, reject) => {
    http.get(`http://localhost:${PORT}`, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        const titleMatch = data.match(/<title>([^<]*)<\/title>/i);
        const iconMatch = data.match(/<link[^>]*rel=["'](?:icon|shortcut icon)["'][^>]*>/gi);
        console.log('--- HTML Head Verification ---');
        console.log('Rendered <title>:', titleMatch ? titleMatch[1] : 'NOT FOUND');
        console.log('Rendered icon links:', iconMatch);
        resolve();
      });
    }).on('error', reject);
  });
}

async function run() {
  console.log(`Starting Next.js production server on port ${PORT}...`);
  const server = spawn('cmd.exe', ['/c', `npx next start -p ${PORT}`], {
    cwd: path.resolve('frontend'),
    stdio: 'inherit'
  });

  try {
    await waitForServer(PORT);
    console.log(`Server ready on port ${PORT}.`);

    // Verify title and favicon link in SSR HTML
    await verifyTitleAndFavicon();

    const viewports = [
      { name: 'hero-1920x1080', w: 1920, h: 1080 },
      { name: 'hero-1440x900', w: 1440, h: 900 },
      { name: 'hero-1366x768', w: 1366, h: 768 },
      { name: 'hero-1024x768', w: 1024, h: 768 },
      { name: 'hero-390x844', w: 390, h: 844 },
      { name: 'hero-375x812', w: 375, h: 812 },
    ];

    for (const vp of viewports) {
      const outPath = path.join(BRAIN_DIR, `${vp.name}.png`);
      await captureScreenshot(`http://localhost:${PORT}/`, outPath, vp.w, vp.h);
      console.log(`Captured: ${vp.name}.png (${fs.statSync(outPath).size} bytes)`);
    }

    console.log('All requested viewport screenshots captured successfully!');
  } finally {
    console.log('Stopping server...');
    spawn('taskkill', ['/F', '/T', '/PID', server.pid.toString()]);
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
