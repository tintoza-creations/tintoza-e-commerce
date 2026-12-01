const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const rootDir = path.resolve(__dirname, '..');
const apiDir = path.join(rootDir, 'src', 'app', 'api');
const backupApiDir = path.join(rootDir, 'src', 'app', '_api_backup_mobile');
const outDir = path.join(rootDir, 'out');
const nextDir = path.join(rootDir, '.next');

function run() {
  let movedApi = false;
  try {
    if (fs.existsSync(apiDir)) {
      if (fs.existsSync(backupApiDir)) {
        fs.rmSync(backupApiDir, { recursive: true, force: true });
      }
      fs.renameSync(apiDir, backupApiDir);
      movedApi = true;
      console.log('Temporarily moved src/app/api aside for static mobile export...');
    }

    if (fs.existsSync(outDir)) {
      fs.rmSync(outDir, { recursive: true, force: true });
    }
    if (fs.existsSync(nextDir)) {
      fs.rmSync(nextDir, { recursive: true, force: true });
    }

    console.log('Running Next.js static export build (out/)...');
    execSync('npx next build', {
      cwd: rootDir,
      stdio: 'inherit',
      env: { ...process.env, CAPACITOR_BUILD: 'true' },
    });

    console.log('Static mobile bundle ready in out/');
  } finally {
    if (movedApi && fs.existsSync(backupApiDir)) {
      fs.renameSync(backupApiDir, apiDir);
      console.log('Restored src/app/api cleanly.');
    }
  }
}

run();
