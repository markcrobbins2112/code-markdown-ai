import React, { useState, useEffect, useRef } from 'react';
import { 
  FileText, 
  Save, 
  RefreshCw, 
  CheckCircle, 
  Play, 
  Code, 
  BookOpen, 
  Info, 
  Search, 
  ChevronRight, 
  Sliders, 
  AlertTriangle,
  ExternalLink,
  Cpu,
  FileCheck,
  Check,
  ClipboardCheck,
  FileCode2
} from 'lucide-react';

interface TemplateFile {
  path: string;
  name: string;
  category: string;
  content: string;
}

export default function App() {
  const [files, setFiles] = useState<TemplateFile[]>([]);
  const [selectedFile, setSelectedFile] = useState<TemplateFile | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'preview' | 'edit'>('preview');
  const [editorContent, setEditorContent] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [isRunningMerge, setIsRunningMerge] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  // Load files from Express API
  const loadFiles = async () => {
    try {
      const res = await fetch('/api/templates');
      const data = await res.json();
      if (data.success) {
        setFiles(data.files);
        // Default select README.md or the first template
        if (!selectedFile && data.files.length > 0) {
          const readme = data.files.find((f: TemplateFile) => f.path === 'README.md' || f.name === 'README.md');
          setSelectedFile(readme || data.files[0]);
          setEditorContent(readme ? readme.content : data.files[0].content);
        } else if (selectedFile) {
          // Keep current file selected but update content
          const updated = data.files.find((f: TemplateFile) => f.path === selectedFile.path);
          if (updated) {
            setSelectedFile(updated);
            setEditorContent(updated.content);
          }
        }
      }
    } catch (e) {
      console.error('Failed to load files:', e);
    }
  };

  useEffect(() => {
    loadFiles();
  }, []);

  const selectFileHandler = (file: TemplateFile) => {
    setSelectedFile(file);
    setEditorContent(file.content);
    setActiveTab('preview');
  };

  // Save edits back to disk using full-stack API
  const handleSave = async () => {
    if (!selectedFile) return;
    setIsSaving(true);
    setNotification(null);
    try {
      const res = await fetch('/api/templates/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          relativePath: selectedFile.path,
          content: editorContent
        })
      });
      const data = await res.json();
      if (data.success) {
        setNotification({ type: 'success', message: `Saved changes to ${selectedFile.name} successfully!` });
        // Reload list to sync state
        await loadFiles();
      } else {
        setNotification({ type: 'error', message: data.error || 'Failed to save changes.' });
      }
    } catch (e: any) {
      setNotification({ type: 'error', message: e.message || 'Connection error while saving.' });
    } finally {
      setIsSaving(false);
      setTimeout(() => setNotification(null), 4000);
    }
  };

  // Run a mock merger run
  const handleRunMerge = async () => {
    setIsRunningMerge(true);
    setNotification(null);
    try {
      const res = await fetch('/api/merge', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        setNotification({ type: 'success', message: data.message });
      }
    } catch (e: any) {
      setNotification({ type: 'error', message: 'Failed to run simulator.' });
    } finally {
      setIsRunningMerge(false);
      setTimeout(() => setNotification(null), 5000);
    }
  };

  // Filter templates by search input
  const filteredFiles = files.filter(f => 
    f.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    f.path.toLowerCase().includes(searchQuery.toLowerCase()) ||
    f.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Group filtered files by category
  const categories = filteredFiles.reduce((acc, file) => {
    if (!acc[file.category]) {
      acc[file.category] = [];
    }
    acc[file.category].push(file);
    return acc;
  }, {} as Record<string, TemplateFile[]>);

  // Simple, elegant Markdown Custom Renderer inside React
  const renderMarkdown = (markdown: string): React.ReactNode[] => {
    const lines = markdown.split('\n');
    const nodes: React.ReactNode[] = [];
    
    let inCodeBlock = false;
    let codeBlockContent: string[] = [];
    let codeBlockLang = '';

    let inDetails = false;
    let detailsLines: string[] = [];
    let detailsSummary = '';

    for (let idx = 0; idx < lines.length; idx++) {
      const line = lines[idx];
      const trimmed = line.trim();

      // Check for <details>
      if (trimmed.toLowerCase().startsWith('<details>')) {
        inDetails = true;
        detailsLines = [];
        detailsSummary = '';
        continue;
      }

      if (inDetails) {
        if (trimmed.toLowerCase().startsWith('</details>')) {
          inDetails = false;
          const currentSummary = detailsSummary || 'Details';
          const contentStr = detailsLines.join('\n');
          const currentIdx = idx;
          nodes.push(
            <details key={`details-${currentIdx}`} className="my-4 border border-stone-200 rounded-lg overflow-hidden bg-stone-50/20 group">
              <summary className="px-4 py-2.5 bg-stone-50/60 hover:bg-stone-100/60 font-semibold text-sm text-slate-800 cursor-pointer select-none flex items-center gap-2 list-none [&::-webkit-details-marker]:hidden">
                <span className="w-4 h-4 flex items-center justify-center text-stone-400 group-open:rotate-90 transition-transform duration-150">
                  <ChevronRight size={14} />
                </span>
                {renderTextInline(currentSummary)}
              </summary>
              <div className="px-6 py-4 bg-white prose prose-slate max-w-none text-slate-700 text-sm leading-relaxed border-t border-stone-100">
                {renderMarkdown(contentStr)}
              </div>
            </details>
          );
          continue;
        }

        const summaryMatch = trimmed.match(/<summary>(.*?)<\/summary>/i);
        if (summaryMatch) {
          detailsSummary = summaryMatch[1];
          continue;
        }

        detailsLines.push(line);
        continue;
      }

      // Handle Code Block wrapper
      if (trimmed.startsWith('```')) {
        if (inCodeBlock) {
          inCodeBlock = false;
          const currentCode = codeBlockContent.join('\n');
          const currentLang = codeBlockLang;
          codeBlockContent = [];
          const currentIdx = idx;
          nodes.push(
            <div key={`code-${currentIdx}`} className="relative my-4 group rounded-md overflow-hidden bg-slate-900 border border-slate-800 font-mono text-sm">
              <div className="flex items-center justify-between px-4 py-1.5 bg-slate-800/80 text-xs text-slate-400 border-b border-slate-700">
                <span>{currentLang || 'code'}</span>
                <button 
                  onClick={() => {
                    navigator.clipboard.writeText(currentCode);
                    setCopiedIndex(currentIdx);
                    setTimeout(() => setCopiedIndex(null), 2000);
                  }}
                  className="flex items-center gap-1.5 hover:text-white transition-colors"
                >
                  {copiedIndex === currentIdx ? (
                    <>
                      <ClipboardCheck size={12} className="text-emerald-400" />
                      <span className="text-emerald-400 font-medium">Copied!</span>
                    </>
                  ) : (
                    <>
                      <FileCheck size={12} />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="p-4 overflow-x-auto text-slate-200"><code>{currentCode}</code></pre>
            </div>
          );
          codeBlockLang = '';
          continue;
        } else {
          inCodeBlock = true;
          codeBlockLang = trimmed.substring(3) || 'text';
          continue;
        }
      }

      if (inCodeBlock) {
        codeBlockContent.push(line);
        continue;
      }

      // Check for Comments to strip or hide (Markdown comments <!-- ... -->)
      if (trimmed.startsWith('<!--') || trimmed.endsWith('-->')) {
        continue;
      }

      // Look ahead to check if the next line is a TOC anchor line:
      // e.g., <a id="a-section-1"></a>[TOC](#toc-section-1)
      let anchorId = '';
      let tocLink = '';
      const isHeading = trimmed.startsWith('#');
      if (isHeading && idx + 1 < lines.length) {
        const nextLineTrimmed = lines[idx + 1].trim();
        const anchorMatch = nextLineTrimmed.match(/^<a\s+id="([^"]+)"[^>]*><\/a>\s*\[TOC\]\(([^)]+)\)\s*$/i);
        if (anchorMatch) {
          anchorId = anchorMatch[1];
          tocLink = anchorMatch[2];
          idx++; // Consume the next line so we don't render it separately!
        }
      }

      // Headers
      const h6Match = line.match(/^######\s+(.*)/);
      if (h6Match) {
        const text = h6Match[1];
        const headingId = anchorId || text.trim();
        nodes.push(
          <div id={headingId} key={idx} className="group flex items-center justify-between mt-4 mb-2">
            <div className="flex items-center gap-2">
              <h6 className="text-sm font-bold text-slate-500 uppercase tracking-wider">{renderTextInline(text)}</h6>
              {anchorId && (
                <span className="inline-flex items-center gap-1 text-[9px] font-mono font-medium px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-600 border border-emerald-200/30 select-all" title="Anchor ID">
                  ⚓ {anchorId}
                </span>
              )}
            </div>
            {tocLink && (
              <a 
                href={tocLink} 
                className="text-[10px] text-amber-600 hover:text-amber-700 bg-amber-50 hover:bg-amber-100/80 px-1.5 py-0.5 rounded border border-amber-200/40 font-semibold transition-all flex items-center gap-1"
              >
                <span>[TOC]</span>
                <span className="text-[8px] font-mono opacity-70">({tocLink})</span>
              </a>
            )}
          </div>
        );
        continue;
      }

      const h5Match = line.match(/^#####\s+(.*)/);
      if (h5Match) {
        const text = h5Match[1];
        const headingId = anchorId || text.trim();
        nodes.push(
          <div id={headingId} key={idx} className="group flex items-center justify-between mt-5 mb-2">
            <div className="flex items-baseline gap-2">
              <h5 className="text-base font-bold text-slate-600">{renderTextInline(text)}</h5>
              {anchorId && (
                <span className="inline-flex items-center gap-1 text-[9px] font-mono font-medium px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-600 border border-emerald-200/30 select-all" title="Anchor ID">
                  ⚓ {anchorId}
                </span>
              )}
            </div>
            {tocLink && (
              <a 
                href={tocLink} 
                className="text-[10px] text-amber-600 hover:text-amber-700 bg-amber-50 hover:bg-amber-100/80 px-1.5 py-0.5 rounded border border-amber-200/40 font-semibold transition-all flex items-center gap-1"
              >
                <span>[TOC]</span>
                <span className="text-[8px] font-mono opacity-70">({tocLink})</span>
              </a>
            )}
          </div>
        );
        continue;
      }

      const h4Match = line.match(/^####\s+(.*)/);
      if (h4Match) {
        const text = h4Match[1];
        const headingId = anchorId || text.trim();
        nodes.push(
          <div id={headingId} key={idx} className="group flex items-center justify-between mt-5 mb-2">
            <div className="flex items-baseline gap-2">
              <h4 className="text-lg font-bold text-slate-700">{renderTextInline(text)}</h4>
              {anchorId && (
                <span className="inline-flex items-center gap-1 text-[9px] font-mono font-medium px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-600 border border-emerald-200/30 select-all" title="Anchor ID">
                  ⚓ {anchorId}
                </span>
              )}
            </div>
            {tocLink && (
              <a 
                href={tocLink} 
                className="text-[11px] text-amber-600 hover:text-amber-700 bg-amber-50 hover:bg-amber-100/80 px-2 py-0.5 rounded border border-amber-200/40 font-semibold transition-all flex items-center gap-1"
              >
                <span>[TOC]</span>
                <span className="text-[8px] font-mono opacity-70">({tocLink})</span>
              </a>
            )}
          </div>
        );
        continue;
      }

      const h3Match = line.match(/^###\s+(.*)/);
      if (h3Match) {
        let cleanText = h3Match[1].replace(/<a\s+[^>]*\bid=["'][^"']+["'][^>]*>(?:<\/a>)?/gi, '').trim();
        const headingId = anchorId || cleanText;
        nodes.push(
          <div id={headingId} key={idx} className="group flex items-center justify-between mt-6 mb-3 border-b border-slate-100 pb-1">
            <div className="flex items-baseline gap-2 flex-wrap">
              <h3 className="text-xl font-semibold text-slate-800 m-0">{renderTextInline(cleanText)}</h3>
              {anchorId && (
                <span className="inline-flex items-center gap-1 text-[10px] font-mono font-medium px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-600 border border-emerald-200/30 select-all" title="Anchor ID">
                  ⚓ {anchorId}
                </span>
              )}
            </div>
            {tocLink && (
              <a 
                href={tocLink} 
                className="text-xs text-amber-600 hover:text-amber-700 bg-amber-50 hover:bg-amber-100/85 px-2 py-1 rounded-md border border-amber-200/50 font-semibold transition-all flex items-center gap-1"
              >
                <span>[TOC]</span>
                <span className="text-[9px] font-mono opacity-80">({tocLink})</span>
              </a>
            )}
          </div>
        );
        continue;
      }

      const h2Match = line.match(/^##\s+(.*)/);
      if (h2Match) {
        let cleanText = h2Match[1].replace(/<a\s+[^>]*\bid=["'][^"']+["'][^>]*>(?:<\/a>)?/gi, '').trim();
        const headingId = anchorId || cleanText;
        nodes.push(
          <div id={headingId} key={idx} className="group flex items-center justify-between mt-8 mb-4 border-b border-slate-200 pb-1.5">
            <div className="flex items-baseline gap-2 flex-wrap">
              <h2 className="text-2xl font-bold text-slate-900 m-0">{renderTextInline(cleanText)}</h2>
              {anchorId && (
                <span className="inline-flex items-center gap-1 text-[11px] font-mono font-medium px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-600 border border-emerald-200/40 select-all" title="Anchor ID">
                  ⚓ {anchorId}
                </span>
              )}
            </div>
            {tocLink && (
              <a 
                href={tocLink} 
                className="text-xs text-amber-600 hover:text-amber-700 bg-amber-50 hover:bg-amber-100/85 px-2.5 py-1 rounded-md border border-amber-200/50 font-bold transition-all flex items-center gap-1"
              >
                <span>[TOC]</span>
                <span className="text-[9px] font-mono opacity-85">({tocLink})</span>
              </a>
            )}
          </div>
        );
        continue;
      }

      const h1Match = line.match(/^#\s+(.*)/);
      if (h1Match) {
        let cleanText = h1Match[1].replace(/<a\s+[^>]*\bid=["'][^"']+["'][^>]*>(?:<\/a>)?/gi, '').trim();
        const headingId = anchorId || cleanText;
        nodes.push(
          <div id={headingId} key={idx} className="group flex items-center justify-between mt-10 mb-6 border-b border-stone-200 pb-2.5 tracking-tight">
            <div className="flex items-baseline gap-2.5 flex-wrap">
              <h1 className="text-3xl font-black text-slate-900 m-0">{renderTextInline(cleanText)}</h1>
              {anchorId && (
                <span className="inline-flex items-center gap-1 text-xs font-mono font-medium px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-600 border border-emerald-200/40 select-all" title="Anchor ID">
                  ⚓ {anchorId}
                </span>
              )}
            </div>
            {tocLink && (
              <a 
                href={tocLink} 
                className="text-xs text-amber-600 hover:text-amber-700 bg-amber-50 hover:bg-amber-100/85 px-2.5 py-1 rounded-md border border-amber-200/50 font-bold transition-all flex items-center gap-1 shadow-sm"
              >
                <span>[TOC]</span>
                <span className="text-[9px] font-mono opacity-85">({tocLink})</span>
              </a>
            )}
          </div>
        );
        continue;
      }

      // Dividers
      if (trimmed === '---') {
        nodes.push(<hr key={idx} className="my-8 border-slate-200" />);
        continue;
      }

      // Blockquotes / Notes
      if (trimmed.startsWith('>')) {
        const cleanQuote = line.replace(/^>\s*/, '');
        nodes.push(
          <blockquote key={idx} className="pl-4 border-l-4 border-amber-500 bg-amber-50/50 py-2.5 my-4 rounded-r text-slate-700 text-sm leading-relaxed">
            {renderTextInline(cleanQuote)}
          </blockquote>
        );
        continue;
      }

      // Lists & Checklist Items
      if (trimmed.startsWith('- [ ]') || trimmed.startsWith('- [x]')) {
        const checked = trimmed.startsWith('- [x]');
        const text = trimmed.substring(5);
        nodes.push(
          <div key={idx} className="flex items-center gap-2.5 my-2.5 pl-2 text-slate-700">
            <input 
              type="checkbox" 
              checked={checked} 
              readOnly 
              className="h-4 w-4 rounded border-slate-300 text-amber-600 focus:ring-amber-500 accent-amber-600 cursor-not-allowed" 
            />
            <span className={checked ? 'line-through text-slate-400' : 'text-slate-700'}>
              {renderTextInline(text)}
            </span>
          </div>
        );
        continue;
      }

      if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
        const cleanBullet = line.replace(/^\s*[\-\*]\s+/, '');
        nodes.push(
          <div key={idx} className="flex gap-2 pl-4 my-2 text-slate-700 text-sm leading-relaxed">
            <span className="text-amber-500 select-none">•</span>
            <span>{renderTextInline(cleanBullet)}</span>
          </div>
        );
        continue;
      }

      // Numbered List Items
      const numMatch = line.match(/^(\d+)\.\s+(.*)/);
      if (numMatch) {
        nodes.push(
          <div key={idx} className="flex gap-2.5 pl-4 my-2 text-slate-700 text-sm leading-relaxed">
            <span className="text-amber-600 font-mono text-xs font-bold">{numMatch[1]}.</span>
            <span>{renderTextInline(numMatch[2])}</span>
          </div>
        );
        continue;
      }

      // Regular Paragraph (if line is not empty)
      if (trimmed === '') {
        nodes.push(<div key={idx} className="h-3" />);
        continue;
      }

      nodes.push(
        <p key={idx} className="text-slate-700 text-sm leading-relaxed my-3">
          {renderTextInline(line)}
        </p>
      );
    }

    return nodes;
  };

  // Convert inline text markup (Bold, Italic, Link, Placeholders)
  const renderTextInline = (text: string) => {
    // 1. Render double-curly placeholder boxes: {{Placeholder Name}}
    // Split on {{...}}
    const parts = text.split(/(\{\{[^\}]+\}\})/g);
    return parts.map((part, pIdx) => {
      if (part.startsWith('{{') && part.endsWith('}}')) {
        const placeholderName = part.substring(2, part.length - 2);
        return (
          <span 
            key={pIdx} 
            className="inline-block px-1.5 py-0.5 mx-1 font-mono text-xs font-semibold rounded bg-amber-100 text-amber-800 border border-amber-200 shadow-sm align-middle select-all hover:bg-amber-200 transition-colors cursor-help"
            title="Double-curly placeholder template item"
          >
            {placeholderName}
          </span>
        );
      }

      // Let's parse standard links [text](url) and bold **text** in a secondary pass
      return parseTextDecorations(part, pIdx);
    });
  };

  const parseTextDecorations = (text: string, parentIdx: number) => {
    // 1. Parse wiki links [[Target|Label]] or [[Target]]
    const wikiRegex = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g;
    let parts: React.ReactNode[] = [];
    let lastIndex = 0;
    let match;

    while ((match = wikiRegex.exec(text)) !== null) {
      const matchIndex = match.index;
      if (matchIndex > lastIndex) {
        parts.push(...parseStandardDecorations(text.substring(lastIndex, matchIndex), `${parentIdx}-w-${lastIndex}`));
      }

      const target = match[1].trim();
      const label = match[2] ? match[2].trim() : (target.startsWith('#') ? target.substring(1) : target);

      const isInternalAnchor = target.startsWith('#');
      const isFileLink = target.endsWith('.md') || target.includes('.md#') || files.some(f => f.name.toLowerCase() === target.toLowerCase() || f.path.toLowerCase() === target.toLowerCase());
      const uniqueKey = `wiki-${matchIndex}`;

      if (isInternalAnchor) {
        parts.push(
          <a 
            key={uniqueKey}
            href={target}
            className="text-amber-600 font-semibold underline decoration-amber-300 hover:text-amber-800 hover:decoration-amber-500 transition-colors cursor-pointer"
          >
            {label}
          </a>
        );
      } else if (isFileLink) {
        const linkPathPart = target.split('#')[0];
        const cleanedFileName = linkPathPart.split('/').pop() || '';
        const targetFileObj = files.find(f => f.name.toLowerCase() === cleanedFileName.toLowerCase() || f.path.toLowerCase() === target.toLowerCase());

        if (targetFileObj) {
          parts.push(
            <button
              key={uniqueKey}
              onClick={() => selectFileHandler(targetFileObj)}
              className="text-amber-600 font-semibold underline decoration-amber-300 hover:text-amber-800 hover:decoration-amber-500 transition-colors cursor-pointer text-left inline"
            >
              {label}
            </button>
          );
        } else {
          parts.push(
            <span key={uniqueKey} className="text-slate-400 font-mono text-xs" title="File not found in workspace">
              [[{target}]]
            </span>
          );
        }
      } else {
        parts.push(
          <a 
            key={uniqueKey}
            href={target}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-0.5 text-amber-600 font-semibold underline decoration-amber-300 hover:text-amber-800 hover:decoration-amber-500 transition-colors cursor-pointer"
          >
            {label}
            <ExternalLink size={11} className="inline opacity-70" />
          </a>
        );
      }

      lastIndex = wikiRegex.lastIndex;
    }

    if (lastIndex < text.length) {
      parts.push(...parseStandardDecorations(text.substring(lastIndex), `${parentIdx}-w-end`));
    }

    return <span key={parentIdx}>{parts}</span>;
  };

  const parseStandardDecorations = (text: string, keyPrefix: string): React.ReactNode[] => {
    const linkRegex = /\[([^\]]+)\]\(([^)]+)\)/g;
    let parts: React.ReactNode[] = [];
    let lastIndex = 0;
    let match;

    while ((match = linkRegex.exec(text)) !== null) {
      const matchIndex = match.index;
      if (matchIndex > lastIndex) {
        parts.push(applyBoldItalic(text.substring(lastIndex, matchIndex), `${keyPrefix}-std-${lastIndex}`));
      }

      const linkText = match[1];
      const linkUrl = match[2];

      const isInternalAnchor = linkUrl.startsWith('#');
      const isFileLink = linkUrl.endsWith('.md') || linkUrl.includes('.md#');
      const uniqueKey = `${keyPrefix}-link-${matchIndex}`;

      if (isInternalAnchor) {
        parts.push(
          <a 
            key={uniqueKey}
            href={linkUrl}
            className="text-amber-600 font-semibold underline decoration-amber-300 hover:text-amber-800 hover:decoration-amber-500 transition-colors cursor-pointer"
          >
            {linkText}
          </a>
        );
      } else if (isFileLink) {
        const linkPathPart = linkUrl.split('#')[0];
        const cleanedFileName = linkPathPart.split('/').pop() || '';
        const targetFileObj = files.find(f => f.name.toLowerCase() === cleanedFileName.toLowerCase());

        parts.push(
          <button
            key={uniqueKey}
            onClick={() => targetFileObj && selectFileHandler(targetFileObj)}
            className="text-amber-600 font-semibold underline decoration-amber-300 hover:text-amber-800 hover:decoration-amber-500 transition-colors cursor-pointer text-left inline"
          >
            {linkText}
          </button>
        );
      } else {
        parts.push(
          <a 
            key={uniqueKey}
            href={linkUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-0.5 text-amber-600 font-semibold underline decoration-amber-300 hover:text-amber-800 hover:decoration-amber-500 transition-colors cursor-pointer"
          >
            {linkText}
            <ExternalLink size={11} className="inline opacity-70" />
          </a>
        );
      }

      lastIndex = linkRegex.lastIndex;
    }

    if (lastIndex < text.length) {
      parts.push(applyBoldItalic(text.substring(lastIndex), `${keyPrefix}-std-end`));
    }

    return parts;
  };

  const applyBoldItalic = (text: string, keyPrefix: string): React.ReactNode => {
    // Map bold tags **
    const boldParts = text.split(/(\*\*[^*]+\*\*)/g);
    return boldParts.map((bPart, bIdx) => {
      if (bPart.startsWith('**') && bPart.endsWith('**')) {
        return <strong key={`${keyPrefix}-b-${bIdx}`} className="font-extrabold text-slate-900">{bPart.substring(2, bPart.length - 2)}</strong>;
      }
      
      // Italic tags *
      const italicParts = bPart.split(/(\*[^*]+\*)/g);
      return italicParts.map((iPart, iIdx) => {
        const italicKey = `${keyPrefix}-i-${iIdx}`;
        if (iPart.startsWith('*') && iPart.endsWith('*')) {
          return <em key={italicKey} className="italic text-slate-800">{iPart.substring(1, iPart.length - 1)}</em>;
        }
        return parseHtmlAndBlockIds(iPart, `${italicKey}-raw`);
      });
    });
  };

  const parseHtmlAndBlockIds = (text: string, keyPrefix: string): React.ReactNode => {
    const regex = /(<a\s+[^>]*\bid=["'](?:[^"']+)["'][^>]*>(?:<\/a>)?|\^[a-zA-Z0-9\-_]+)/gi;
    const parts = text.split(regex);
    
    return parts.map((part, idx) => {
      const uniqueKey = `${keyPrefix}-${idx}`;
      if (part.toLowerCase().startsWith('<a')) {
        const idMatch = part.match(/id=["']([^"']+)["']/i);
        const anchorId = idMatch ? idMatch[1] : '';
        if (anchorId) {
          const isToc = anchorId.startsWith('toc-');
          const isA = anchorId.startsWith('a-');
          return (
            <span 
              key={uniqueKey} 
              id={anchorId} 
              className={`inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 rounded border ml-1.5 align-middle select-all ${
                isToc 
                  ? 'bg-blue-50 text-blue-600 border-blue-200/50 hover:bg-blue-100' 
                  : isA
                  ? 'bg-emerald-50 text-emerald-600 border-emerald-200/50 hover:bg-emerald-100'
                  : 'bg-stone-50 text-stone-600 border-stone-200/50 hover:bg-stone-100'
              }`}
              title={`Anchor ID: ${anchorId}`}
            >
              <span className="opacity-60 text-[9px]">⚓</span>
              {anchorId}
            </span>
          );
        }
        return null;
      } else if (part.startsWith('^')) {
        const blockId = part.substring(1);
        return (
          <span 
            key={uniqueKey} 
            id={`^${blockId}`} 
            className="inline-block text-[9px] font-mono text-stone-400 bg-stone-100 border border-stone-200/60 rounded px-1.5 py-0.5 ml-1.5 align-middle select-all hover:bg-stone-200 transition-colors"
            title={`Block ID: ^${blockId}`}
          >
            ^{blockId}
          </span>
        );
      }
      return part;
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6]">
      {/* HEADER SECTION */}
      <header className="bg-white border-b border-stone-200 px-6 py-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shadow-sm z-10">
        <div>
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
            <span className="text-[10px] font-bold tracking-wider text-emerald-600 uppercase">Dev Environment Active</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Cpu size={20} className="text-amber-500" />
            AIMD Agent Framework Studio
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Full-Stack Explorer & Editor for AI Markdown Templates and Workspaces
          </p>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <button 
            onClick={handleRunMerge}
            disabled={isRunningMerge}
            className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-medium rounded-lg text-sm shadow-sm transition-all duration-150 active:scale-95 disabled:opacity-50"
          >
            <Play size={14} className={isRunningMerge ? 'animate-spin' : ''} />
            <span>{isRunningMerge ? 'Simulating...' : 'Run Merge Simulator'}</span>
          </button>
          
          <button 
            onClick={loadFiles}
            className="p-2 border border-stone-200 text-slate-600 bg-stone-50 hover:bg-stone-100 rounded-lg shadow-sm transition-all hover:text-slate-900"
            title="Refresh Files From Disk"
          >
            <RefreshCw size={15} />
          </button>
        </div>
      </header>

      {/* NOTIFICATIONS CONTAINER */}
      {notification && (
        <div className={`fixed top-4 right-4 z-50 flex items-center gap-2.5 px-4 py-3 rounded-lg border shadow-lg transition-all duration-300 animate-slide-in ${
          notification.type === 'success' 
            ? 'bg-emerald-50 border-emerald-200 text-emerald-800 shadow-emerald-100/40' 
            : 'bg-rose-50 border-rose-200 text-rose-800 shadow-rose-100/40'
        }`}>
          {notification.type === 'success' ? <CheckCircle size={16} className="text-emerald-500" /> : <AlertTriangle size={16} className="text-rose-500" />}
          <span className="text-xs font-semibold">{notification.message}</span>
        </div>
      )}

      {/* MAIN CONTAINER LAYOUT */}
      <main className="flex-1 flex flex-col lg:flex-row overflow-hidden max-w-7xl w-full mx-auto p-4 sm:p-6 gap-6">
        
        {/* SIDEBAR: File Tree & Improvements Tracker */}
        <section className="w-full lg:w-72 flex flex-col gap-5 flex-shrink-0">
          
          {/* File Search */}
          <div className="bg-white rounded-xl border border-stone-200 p-4 shadow-sm">
            <label className="text-xs font-bold text-stone-500 uppercase tracking-wider block mb-2">Search Templates</label>
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
              <input 
                type="text" 
                placeholder="Find .md templates..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg text-slate-700 placeholder-stone-400 focus:outline-none focus:border-amber-400 focus:bg-white transition-all shadow-inner"
              />
            </div>
          </div>

          {/* Document Tree Sidebar */}
          <div className="bg-white rounded-xl border border-stone-200 flex-1 flex flex-col overflow-hidden shadow-sm min-h-[280px] lg:min-h-[380px]">
            <div className="px-4 py-3 border-b border-stone-100 bg-stone-50/50">
              <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">File Explorer</span>
            </div>
            
            <div className="flex-1 overflow-y-auto p-3 space-y-4">
              {Object.keys(categories).length === 0 ? (
                <div className="py-8 text-center text-stone-400 text-xs">
                  No files matched search
                </div>
              ) : (
                Object.entries(categories).map(([category, fileList]) => (
                  <div key={category} className="space-y-1.5">
                    <h3 className="text-[10px] font-black text-stone-400 uppercase tracking-widest px-2.5">
                      {category}
                    </h3>
                    <div className="space-y-0.5">
                      {fileList.map((file) => {
                        const isSelected = selectedFile?.path === file.path;
                        return (
                          <button
                            key={file.path}
                            onClick={() => selectFileHandler(file)}
                            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-left transition-all group ${
                              isSelected 
                                ? 'bg-amber-50 text-amber-900 border-l-4 border-amber-500 pl-1.5' 
                                : 'text-slate-600 hover:bg-stone-50 hover:text-slate-900 border-l-4 border-transparent'
                            }`}
                          >
                            <div className="flex items-center gap-2 overflow-hidden mr-2">
                              <FileText size={14} className={isSelected ? 'text-amber-500' : 'text-stone-400 group-hover:text-stone-600'} />
                              <span className="text-xs font-medium truncate">{file.name}</span>
                            </div>
                            <ChevronRight size={12} className={`opacity-0 group-hover:opacity-100 transition-opacity ${isSelected ? 'text-amber-500 opacity-100' : 'text-stone-400'}`} />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Quick Info Box */}
          <div className="bg-amber-50/40 rounded-xl border border-amber-100/80 p-4 shadow-sm">
            <h4 className="text-xs font-bold text-amber-900 flex items-center gap-1.5 mb-1.5">
              <Info size={14} className="text-amber-500" />
              Improvements Logged
            </h4>
            <p className="text-[11px] leading-relaxed text-amber-800">
              Successfully migrated all templates from Obsidian-style <strong>Wikilinks (<code>[[wikilink]]</code>)</strong> to standard <strong>GFM links (<code>[text](#slug)</code>)</strong>. Standard block headers were fully converted to raw HTML <strong><code>&lt;a id="..."&gt;</code></strong> tags to guarantee native, robust markdown jump-target routing.
            </p>
          </div>
        </section>

        {/* VIEW / EDIT PREVIEW WINDOW PANEL */}
        <section className="flex-1 bg-white rounded-xl border border-stone-200 flex flex-col overflow-hidden shadow-sm min-h-[500px]">
          
          {/* TAB SELECTION & HEADER */}
          <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center px-6 py-4 border-b border-stone-100 bg-stone-50/20 gap-3">
            <div className="overflow-hidden">
              <span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase font-mono block">Selected Node</span>
              <h2 className="text-base font-bold text-slate-800 truncate flex items-center gap-2">
                <FileCode2 size={16} className="text-amber-500 flex-shrink-0" />
                {selectedFile ? selectedFile.path : 'Loading files...'}
              </h2>
            </div>

            <div className="flex bg-stone-100 p-0.5 rounded-lg self-start sm:self-center">
              <button
                onClick={() => setActiveTab('preview')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold tracking-wide transition-all ${
                  activeTab === 'preview' 
                    ? 'bg-white text-slate-900 shadow-sm' 
                    : 'text-stone-500 hover:text-stone-900'
                }`}
              >
                <BookOpen size={13} />
                <span>Rendered HTML</span>
              </button>
              <button
                onClick={() => setActiveTab('edit')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold tracking-wide transition-all ${
                  activeTab === 'edit' 
                    ? 'bg-white text-slate-900 shadow-sm' 
                    : 'text-stone-500 hover:text-stone-900'
                }`}
              >
                <Code size={13} />
                <span>Raw Markdown</span>
              </button>
            </div>
          </div>

          {/* VIEW / EDITOR FIELD */}
          <div className="flex-1 overflow-y-auto min-h-0 bg-white">
            {activeTab === 'preview' ? (
              <div className="px-8 py-6 select-text selection:bg-amber-100 prose prose-slate max-w-none">
                {selectedFile ? (
                  renderMarkdown(selectedFile.content)
                ) : (
                  <div className="flex flex-col items-center justify-center py-24 text-stone-400">
                    <RefreshCw className="animate-spin mb-3 text-stone-300" size={24} />
                    <span className="text-sm">Fetching files...</span>
                  </div>
                )}
              </div>
            ) : (
              <div className="h-full flex flex-col relative font-mono text-sm">
                <textarea
                  value={editorContent}
                  onChange={(e) => setEditorContent(e.target.value)}
                  className="flex-1 w-full p-6 text-slate-800 bg-stone-50/50 resize-none focus:outline-none focus:bg-white transition-all font-mono leading-relaxed"
                  placeholder="# Write your template content here..."
                />
                
                {/* Save Overlay Button */}
                <div className="absolute bottom-4 right-4 z-10">
                  <button
                    onClick={handleSave}
                    disabled={isSaving}
                    className="flex items-center gap-2 px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-white font-semibold rounded-lg text-xs shadow-md transition-all active:scale-95 disabled:opacity-50"
                  >
                    <Save size={13} className={isSaving ? 'animate-spin' : ''} />
                    <span>{isSaving ? 'Saving to Disk...' : 'Save Back to Disk'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

      </main>

      {/* FOOTER METADATA */}
      <footer className="bg-white border-t border-stone-200 py-3.5 px-6 text-center text-[11px] text-stone-400 flex flex-col sm:flex-row justify-between max-w-7xl w-full mx-auto gap-2">
        <span>© 2026 AIMD Studio. Dedicated CLI & Workspace Template Hub.</span>
        <span className="flex items-center justify-center gap-1">
          <Sliders size={11} />
          Active port: <strong className="text-stone-600">3000 (Ingress healthy)</strong>
        </span>
      </footer>
    </div>
  );
}
