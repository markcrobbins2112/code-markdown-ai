import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';

// 1. Get folder argument passed from command line
const args = process.argv.slice(2);
if (args.length < 1) {
    console.error("Error: Please provide a template folder name. Example: npm run merge -- my-template");
    process.exit(1);
}

const templateName = args[0];
const autoItScriptPath = 'C:\\_o\\__\\code-markdown-ai\\code-markdown-ai-merge.au3';

// 2. Locate the AutoIt3 executable automatically
const autoItExePaths = [
    'C:\\Program Files (x86)\\AutoIt3\\AutoIt3.exe',
    'C:\\Program Files\\AutoIt3\\AutoIt3.exe'
];

const autoItExe = autoItExePaths.find(fs.existsSync);

if (!autoItExe) {
    console.error("Error: AutoIt3.exe could not be found on this system. Please check your AutoIt installation path.");
    process.exit(1);
}

console.log(`Running AutoIt template merge for: "${templateName}"...`);

// 3. Spawn the AutoIt process, routing output to your current terminal
const child = spawn(autoItExe, [autoItScriptPath, templateName], {
    stdio: 'inherit',
    cwd: process.cwd() // Ensures @WorkingDir inside AutoIt resolves correctly to your active workspace
});

child.on('error', (err) => {
    console.error('Failed to start AutoIt process:', err);
    process.exit(1);
});

child.on('close', (code) => {
    process.exit(code);
});
