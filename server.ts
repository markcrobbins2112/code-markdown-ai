import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import { execSync } from 'child_process';

const app = express();
const PORT = 3000;

app.use(express.json());

// Helper to recursively find markdown files
function getMarkdownFiles(dir, baseDir = dir) {
  let results: Array<{ path: string; name: string; category: string; content: string }> = [];
  if (!fs.existsSync(dir)) return results;

  const list = fs.readdirSync(dir);
  for (const file of list) {
    if (file === 'node_modules' || file === '.git' || file === 'dist') continue;
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);

    if (stat.isDirectory()) {
      results = results.concat(getMarkdownFiles(fullPath, baseDir));
    } else if (file.endsWith('.md')) {
      const relativePath = path.relative(baseDir, fullPath);
      const content = fs.readFileSync(fullPath, 'utf8');
      
      // Categorize based on path
      let category = 'Root';
      if (relativePath.includes('AIMD/')) {
        category = 'AIMD Framework';
      } else if (relativePath.includes('templates/')) {
        if (relativePath.includes('AIMD/')) {
          category = 'Template (AIMD)';
        } else {
          category = 'Template (Root)';
        }
      }

      results.push({
        path: relativePath,
        name: file,
        category,
        content
      });
    }
  }
  return results;
}

// 1. API route to list all Markdown files in both active workspace and template folders
app.get('/api/templates', (req, res) => {
  try {
    const activeFiles = getMarkdownFiles(path.join(process.cwd(), 'AIMD'), process.cwd());
    const rootMd = fs.readdirSync(process.cwd())
      .filter(f => f.endsWith('.md'))
      .map(f => {
        const fullPath = path.join(process.cwd(), f);
        return {
          path: f,
          name: f,
          category: 'Active Workspace',
          content: fs.readFileSync(fullPath, 'utf8')
        };
      });

    const templateFiles = getMarkdownFiles(path.join(process.cwd(), 'templates'), process.cwd());

    const allFiles = [...rootMd, ...activeFiles, ...templateFiles];
    res.json({ success: true, files: allFiles });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 2. API route to save an updated Markdown template back to disk
app.post('/api/templates/save', (req, res) => {
  try {
    const { relativePath, content } = req.body;
    if (!relativePath || content === undefined) {
      return res.status(400).json({ success: false, error: 'Missing relativePath or content' });
    }

    // Security check: ensure path does not escape the workspace
    const resolvedPath = path.resolve(process.cwd(), relativePath);
    if (!resolvedPath.startsWith(process.cwd())) {
      return res.status(403).json({ success: false, error: 'Forbidden path resolution' });
    }

    fs.writeFileSync(resolvedPath, content, 'utf8');
    console.log(`Saved template updates to disk: ${relativePath}`);
    res.json({ success: true, message: 'Template successfully updated.' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 3. API route to run the merge compilation (since they are in Linux, we simulate AutoIt logic and compile TOCs)
app.post('/api/merge', (req, res) => {
  try {
    const sWorkingDir = process.cwd();
    const sBaseSrcDir = path.join(sWorkingDir, 'templates', '_');
    
    let iCopiedCount = 0;
    let iSkippedCount = 0;
    const skippedFiles: string[] = [];

    // Define source/destination pairs
    const pairs = [
      { src: sBaseSrcDir, dst: sWorkingDir },
      { src: path.join(sBaseSrcDir, 'AIMD'), dst: path.join(sWorkingDir, 'AIMD') }
    ];

    for (const pair of pairs) {
      if (fs.existsSync(pair.src)) {
        if (!fs.existsSync(pair.dst)) {
          fs.mkdirSync(pair.dst, { recursive: true });
        }
        
        const files = fs.readdirSync(pair.src);
        for (const file of files) {
          const srcFile = path.join(pair.src, file);
          const stat = fs.statSync(srcFile);
          if (stat.isDirectory()) continue; // skip subdirectories

          const dstFile = path.join(pair.dst, file);
          if (fs.existsSync(dstFile)) {
            skippedFiles.push(path.relative(sWorkingDir, dstFile));
            iSkippedCount++;
          } else {
            fs.copyFileSync(srcFile, dstFile);
            iCopiedCount++;
          }
        }
      }
    }

    // Find all active markdown files in workspace
    const mdFiles: string[] = [];
    if (fs.existsSync(sWorkingDir)) {
      const rootFiles = fs.readdirSync(sWorkingDir).filter(f => f.endsWith('.md'));
      mdFiles.push(...rootFiles.map(f => path.join(sWorkingDir, f)));
    }
    const aimdDir = path.join(sWorkingDir, 'AIMD');
    if (fs.existsSync(aimdDir)) {
      const aimdFiles = fs.readdirSync(aimdDir).filter(f => f.endsWith('.md'));
      mdFiles.push(...aimdFiles.map(f => path.join(aimdDir, f)));
    }

    let compiledCount = 0;
    for (const mdFile of mdFiles) {
      try {
        execSync(`node xmp/md-toc.js "${mdFile}"`);
        compiledCount++;
      } catch (err) {
        console.error(`Failed to compile markdown file: ${mdFile}`, err);
      }
    }

    let message = `Successfully Copied: ${iCopiedCount} files. Skipped (Already Existed): ${iSkippedCount} files.`;
    if (iSkippedCount > 0) {
      message += `\n\nSkipped files (collisions):\n${skippedFiles.map(f => ` - ${f}`).join('\n')}`;
    }
    message += `\n\nGenerated anchor IDs and compiled Tables of Contents for ${compiledCount} active workspace markdown files using xmp/md-toc.js.`;

    res.json({
      success: true,
      message,
      copiedCount: iCopiedCount,
      skippedCount: iSkippedCount,
      skippedFiles
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Vite Middleware for serving assets/React app
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
