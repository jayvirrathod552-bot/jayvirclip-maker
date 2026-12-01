const http = require('http');
const { exec, spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const PORT = 3000;
const URL = `http://localhost:${PORT}/dashboard`;
const PROJECT_ROOT = path.resolve(__dirname, '..');
const FRONTEND_DIR = path.resolve(PROJECT_ROOT, 'frontend');

function checkServer() {
  return new Promise((resolve) => {
    const req = http.get(URL, (res) => {
      resolve(res.statusCode === 200);
    });
    req.on('error', () => resolve(false));
    req.setTimeout(1200, () => {
      req.destroy();
      resolve(false);
    });
  });
}

function openBrowser() {
  console.log(`\n==================================================`);
  console.log(`✅ SERVER IS 100% READY & HEALTHY!`);
  console.log(`🚀 Opening browser to: ${URL}`);
  console.log(`==================================================\n`);
  
  // Windows start command
  exec(`start "" "${URL}"`);
}

function cleanStaleLocks() {
  const dirs = [
    path.resolve(PROJECT_ROOT, 'public', 'cache_videos'),
    path.resolve(FRONTEND_DIR, 'public', 'clips', '_cache'),
  ];
  for (const cacheDir of dirs) {
    if (!fs.existsSync(cacheDir)) continue;
    try {
      for (const file of fs.readdirSync(cacheDir)) {
        if (file.endsWith('.lock') || file.endsWith('.part') || file.endsWith('.ytdl')) {
          try {
            fs.unlinkSync(path.join(cacheDir, file));
          } catch {}
        }
      }
    } catch {}
  }
}

async function main() {
  cleanStaleLocks();
  console.log("Checking if Jayvir Studio server is already running...");
  const alreadyRunning = await checkServer();
  
  if (alreadyRunning) {
    console.log("Jayvir Studio server is already active and healthy!");
    openBrowser();
    process.exit(0);
  }

  console.log("Server not active. Starting Next.js server now...");
  
  // Start server
  const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  const child = spawn(npmCmd, ['run', 'dev'], {
    cwd: FRONTEND_DIR,
    stdio: 'ignore',
    detached: true,
    shell: true,
  });
  child.unref();

  console.log("Server initializing... Waiting for port 3000 to be ready...");

  const startTime = Date.now();
  const maxWaitMs = 90000; // 90 seconds max for cold boot after laptop restart

  while (Date.now() - startTime < maxWaitMs) {
    process.stdout.write(".");
    await new Promise((r) => setTimeout(r, 600));
    const isReady = await checkServer();
    if (isReady) {
      openBrowser();
      process.exit(0);
    }
  }

  console.error("\n❌ Server took longer than expected to start. Please check terminal output.");
  process.exit(1);
}

main().catch(console.error);
