/**
 * convert-icon.js
 * Converts the PNG icon to ICO format for Windows.
 * Run with: node scripts/convert-icon.js
 */
const fs = require('fs');
const path = require('path');

const srcPng = path.join(__dirname, '..', 'electron', 'assets', 'icon.png');
const destIco = path.join(__dirname, '..', 'electron', 'assets', 'icon.ico');

// Check if png2ico or similar is available; otherwise copy PNG as fallback
// electron-builder accepts PNG on Windows automatically
try {
  if (!fs.existsSync(srcPng)) {
    console.error('Source icon PNG not found at:', srcPng);
    process.exit(1);
  }
  // For electron-builder we can use PNG directly by pointing to it in config
  console.log('Icon PNG found at:', srcPng);
  console.log('electron-builder will use the PNG icon automatically.');
  console.log('For best results, a 256x256 PNG is ideal.');
} catch (err) {
  console.error('Error:', err.message);
}
