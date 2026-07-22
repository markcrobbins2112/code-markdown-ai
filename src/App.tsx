import React, { useState } from 'react';
import { 
  FileText, 
  BookOpen, 
  Code, 
  Sparkles, 
  ArrowRight, 
  Check, 
  Copy, 
  FileCheck,
  Cpu,
  Bookmark,
  ChevronRight,
  ClipboardCheck,
  AlertCircle
} from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<'standards' | 'skill' | 'examples'>('standards');
  const [copiedTextId, setCopiedTextId] = useState<string | null>(null);

  const handleCopyText = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedTextId(id);
    setTimeout(() => setCopiedTextId(null), 2000);
  };

  const codeStyleRules = `- **Standard Heading Increments**: Headings must start with a level 1 title (\`# TITLE\`) and increment sequentially by exactly one level at a time (never jump directly from \`#\` to \`###\`).
- **Anchor ID & TOC Format**: All headings must be uniquely mapped with raw HTML anchor tags formatted as \`<a id="a-[sanitized-text]"></a>[TOC](#toc-[sanitized-text])\`.
- **No Leftover/Redundant Anchors**: Always ensure there is only a single \`<!-- TOC location -->\` marker block and eliminate legacy forms like \`[TOC](#table-of-contents)\`.
- **Unique Heading IDs (Serialization)**: Duplicate headings must have incremental suffixes like \`-1\`, \`-2\` to prevent linter collisions. Log entry subheadings (e.g., \`🎯 Primary Goals & Requirements\`) must append the parent's sanitized timestamp (e.g., \`a-primarygoalsrequirements20260722t071100z\`).
- **No Bare URL Links (MD034)**: Never print raw URLs directly in paragraph text. Always wrap raw URLs in angle brackets (e.g., \`<https://example.com>\`) or use standard GFM markdown links.
- **Spaces Surrounding List Items (MD030)**: Ensure there is exactly one space after a list bullet marker (\`-\`) or order number.
- **No Trailing Spaces (MD009)**: Do not leave trailing whitespaces at the end of lines.`;

  const skillText = `# AIMD Markdown Transform Skill
  
A specialized guide for programmatically or manually transforming raw, unstructured, or Obsidian-style (Wikilinked) markdown workspaces into strict, linter-compliant, and beautifully indexed GFM layouts.

## Core Transform Objectives

1. **Obsidian Wikilink Extraction & Replacement**
   - Identify all wikilinks in form \`[[TargetFile|Label]]\` or \`[[TargetFile]]\`.
   - Convert to standard Relative Markdown links: \`[Label](TargetFile.md)\` or \`[TargetFile](TargetFile.md)\`.
   - For internal section/heading targets: map to a slug-anchored link: \`[Label](#a-slugified-heading)\`.

2. **Anchor ID & Table of Contents Compilation**
   - Automatically append standard \`<a id="a-heading-id"></a>[TOC](#toc-heading-id)\` below every markdown header.
   - Recompile the \`<!-- TOC location -->\` block with indented, clean bullet lists reflecting the nesting structure of headers with exact \`a-\` and \`toc-\` prefixes.

3. **Duplicated Headers Collision Prevention (MD024)**
   - Serialize duplicate subheadings using timestamps or suffix increments (\`-1\`, \`-2\`) so linter audits pass perfectly.`;

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-slate-800 font-sans flex flex-col antialiased">
      {/* HEADER */}
      <header className="bg-white border-b border-stone-200/85 px-6 py-5 shadow-sm sticky top-0 z-20">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 text-[10px] font-extrabold tracking-wider text-amber-600 bg-amber-50 border border-amber-200/50 px-2 py-0.5 rounded-full uppercase">
                <Cpu size={10} className="text-amber-500 animate-pulse" />
                Workspace Compiler Mode
              </span>
            </div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight mt-1 flex items-center gap-2.5">
              <BookOpen className="text-amber-500" size={24} />
              AIMD Markdown Specs Studio
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Interactive Guide & Transform Engine for Strict, Compliant GFM Documentation
            </p>
          </div>
          
          <div className="flex bg-slate-100 p-1 rounded-xl">
            <button
              onClick={() => setActiveTab('standards')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'standards' 
                  ? 'bg-white text-slate-950 shadow-sm' 
                  : 'text-slate-500 hover:text-slate-950'
              }`}
            >
              <Bookmark size={13} />
              <span>Formatting Standards</span>
            </button>
            <button
              onClick={() => setActiveTab('skill')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'skill' 
                  ? 'bg-white text-slate-950 shadow-sm' 
                  : 'text-slate-500 hover:text-slate-950'
              }`}
            >
              <Sparkles size={13} />
              <span>Custom Skill Spec</span>
            </button>
            <button
              onClick={() => setActiveTab('examples')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'examples' 
                  ? 'bg-white text-slate-950 shadow-sm' 
                  : 'text-slate-500 hover:text-slate-950'
              }`}
            >
              <Code size={13} />
              <span>Transform Examples</span>
            </button>
          </div>
        </div>
      </header>

      {/* MAIN CONTAINER */}
      <main className="flex-1 max-w-6xl w-full mx-auto p-6 flex flex-col gap-6">
        
        {/* TAB 1: STANDARDS */}
        {activeTab === 'standards' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in">
            {/* Intro & Rules Checklist */}
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-white rounded-xl border border-stone-200/80 p-6 shadow-sm">
                <h2 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2 border-b border-stone-100 pb-2">
                  <FileCheck size={18} className="text-emerald-500" />
                  Strict Markdown Lint & Spec Rules
                </h2>
                
                <p className="text-sm text-slate-600 mb-6 leading-relaxed">
                  To ensure complete compatibility with structural Markdown parsers, strict documentation linters (like <code className="bg-stone-100 px-1 py-0.5 rounded text-xs font-mono text-slate-800">markdownlint</code>), and compiler hooks, the AIMD templates and workspaces enforce these guidelines:
                </p>

                <div className="space-y-4">
                  {codeStyleRules.split('\n').map((rule, idx) => {
                    const cleanRule = rule.replace(/^-\s*/, '');
                    return (
                      <div key={idx} className="flex gap-3 items-start text-sm text-slate-700 leading-relaxed">
                        <span className="w-5 h-5 flex items-center justify-center rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 text-xs font-bold mt-0.5">
                          ✓
                        </span>
                        <div>
                          {cleanRule.startsWith('**') ? (
                            <>
                              <strong className="text-slate-900">{cleanRule.substring(2, cleanRule.indexOf('**', 2))}</strong>
                              {cleanRule.substring(cleanRule.indexOf('**', 2) + 2)}
                            </>
                          ) : cleanRule}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="bg-amber-50/40 border border-amber-200/50 rounded-xl p-6">
                <h3 className="text-sm font-bold text-amber-950 mb-2 flex items-center gap-2">
                  <AlertCircle size={16} className="text-amber-500" />
                  Why standard Relative Links over Wikilinks?
                </h3>
                <p className="text-xs text-amber-800 leading-relaxed">
                  Wikilinks (e.g. <code className="bg-amber-100/50 px-1 rounded">[[My Doc]]</code>) are a proprietary format used primarily in local desktop tools like Obsidian. They fail to parse or route correctly in standard Git repositories, static sites, or generic HTML renderers. By compiling wikilinks to explicit relative paths (<code className="bg-amber-100/50 px-1 rounded">[My Doc](My Doc.md)</code>) and embedding localized anchor IDs, our workspaces remain globally viewable, highly portable, and robust across all development tools.
                </p>
              </div>
            </div>

            {/* Sidebar Overview */}
            <div className="space-y-6">
              <div className="bg-slate-900 text-slate-200 rounded-xl border border-slate-800 p-6 shadow-md">
                <h3 className="text-sm font-extrabold text-white uppercase tracking-wider mb-4 border-b border-slate-800 pb-2">
                  Active Files Compiled
                </h3>
                <p className="text-xs text-slate-400 mb-4 leading-relaxed">
                  All Markdown documentation files in this workspace have been compiled with unique heading serialization and clean table-of-contents blocks.
                </p>
                
                <div className="space-y-2">
                  {[
                    'README.md',
                    'AGENTS.md',
                    'AIMD/SPEC.md',
                    'AIMD/CODE.md',
                    'AIMD/LOG.md',
                    'AIMD/TASKS.md'
                  ].map((f, idx) => (
                    <div key={idx} className="flex items-center justify-between text-xs font-mono bg-slate-950/50 px-3 py-2 rounded border border-slate-800/60">
                      <span className="truncate">{f}</span>
                      <span className="text-[10px] text-emerald-400 font-semibold flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                        Verified
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-xl border border-stone-200 p-6 shadow-sm">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">
                  TOC Generator Script
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed mb-4">
                  The automated Table of Contents compilation utilizes our lightweight, custom parser script:
                </p>
                <div className="bg-stone-50 p-3 rounded-lg border border-stone-200/60 font-mono text-xs text-slate-800 mb-2">
                  node xmp/md-toc.js &quot;file.md&quot;
                </div>
                <span className="text-[10px] text-slate-400 italic">
                  Run inside the project root directory.
                </span>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: THE CUSTOM SKILL */}
        {activeTab === 'skill' && (
          <div className="bg-white rounded-xl border border-stone-200/80 shadow-sm overflow-hidden animate-fade-in">
            <div className="bg-stone-50 px-6 py-4 border-b border-stone-100 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <Sparkles size={16} className="text-amber-500" />
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Custom Skill Specification</span>
              </div>
              <button 
                onClick={() => handleCopyText(skillText, 'skill_copy')}
                className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-900 bg-white border border-stone-200 hover:border-stone-300 px-3 py-1.5 rounded-lg transition-all"
              >
                {copiedTextId === 'skill_copy' ? (
                  <>
                    <ClipboardCheck size={12} className="text-emerald-500" />
                    <span className="text-emerald-600 font-semibold">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy size={12} />
                    <span>Copy Skill Template</span>
                  </>
                )}
              </button>
            </div>
            
            <div className="p-8 prose prose-slate max-w-none">
              <div className="max-w-4xl mx-auto space-y-6">
                <div>
                  <h1 className="text-2xl font-black text-slate-950 tracking-tight">AIMD Markdown Transform Skill</h1>
                  <p className="text-sm text-slate-500 mt-1 font-mono">Path: /skills/markdown-transform/SKILL.md</p>
                </div>
                
                <hr className="border-stone-200" />

                <div className="space-y-4">
                  <h3 className="text-lg font-bold text-slate-900">Transformation Guidelines</h3>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    Use this custom skill in any AI project or development run to format, align, and construct a robust markdown index system.
                  </p>
                  
                  <div className="bg-slate-950 rounded-xl p-5 text-slate-300 font-mono text-xs overflow-x-auto border border-slate-900 leading-relaxed shadow-inner">
                    <p className="text-emerald-400"># [TRANSFORM RULES]</p>
                    <p className="mt-2">1. READ: Inspect every markdown header and clean duplicate lines.</p>
                    <p>2. EXTRACT WIKILINKS: Match RegExp: <span className="text-yellow-400">/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g</span></p>
                    <p>3. CONVERT LINKS: Map to standard HTML anchor slug or file path relative link.</p>
                    <p>4. INJECT ANCHOR: Prepend <span className="text-yellow-400">&lt;a id=&quot;a-[slug]&quot;&gt;&lt;/a&gt;[TOC](#toc-[slug])</span> below the header.</p>
                    <p>5. REGENERATE TOC: Parse header structure to replace block between <span className="text-yellow-400">&lt;!-- TOC location --&gt;</span> tags.</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <h3 className="text-lg font-bold text-slate-900">Integration with AI Prompts</h3>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    By saving this file inside your project as <code className="bg-stone-100 px-1 py-0.5 rounded text-xs font-mono">/skills/markdown-transform/SKILL.md</code>, any subsequent development AI model or editor agent will automatically identify and adopt these exact specifications.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: TRANSFORM EXAMPLES */}
        {activeTab === 'examples' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fade-in">
            {/* Example 1: Wikilink to Standard GFM */}
            <div className="bg-white rounded-xl border border-stone-200/80 overflow-hidden shadow-sm flex flex-col">
              <div className="px-5 py-3.5 bg-stone-50 border-b border-stone-100">
                <h3 className="text-xs font-bold text-slate-600 uppercase tracking-wider">Example A: Wikilink Conversion</h3>
              </div>
              <div className="p-5 flex-1 space-y-4 flex flex-col justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-rose-500 block mb-1">Before (Obsidian Style)</span>
                  <div className="bg-stone-50 p-3.5 rounded-lg border border-stone-100 font-mono text-xs text-slate-700">
                    Please refer to [[AIMD/CODE.md|Coding Guidelines]] for lint rules or browse our templates in [[templates/_/AIMD/CODE.md]].
                  </div>
                </div>
                
                <div className="flex justify-center my-1">
                  <span className="p-1 rounded bg-amber-50 border border-amber-200 text-amber-600">
                    <ArrowRight size={14} />
                  </span>
                </div>

                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-500 block mb-1">After (Strict Compliant GFM)</span>
                  <div className="bg-emerald-50/20 p-3.5 rounded-lg border border-emerald-100 font-mono text-xs text-slate-800">
                    Please refer to [Coding Guidelines](AIMD/CODE.md) for lint rules or browse our templates in [templates/_/AIMD/CODE.md](templates/_/AIMD/CODE.md).
                  </div>
                </div>
              </div>
            </div>

            {/* Example 2: Header Anchor Tag & TOC Binding */}
            <div className="bg-white rounded-xl border border-stone-200/80 overflow-hidden shadow-sm flex flex-col">
              <div className="px-5 py-3.5 bg-stone-50 border-b border-stone-100">
                <h3 className="text-xs font-bold text-slate-600 uppercase tracking-wider">Example B: Anchor Injection & Serialization</h3>
              </div>
              <div className="p-5 flex-1 space-y-4 flex flex-col justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-rose-500 block mb-1">Before (Simple Header)</span>
                  <div className="bg-stone-50 p-3.5 rounded-lg border border-stone-100 font-mono text-xs text-slate-700">
                    ### Primary Goals & Requirements
                  </div>
                </div>

                <div className="flex justify-center my-1">
                  <span className="p-1 rounded bg-amber-50 border border-amber-200 text-amber-600">
                    <ArrowRight size={14} />
                  </span>
                </div>

                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-500 block mb-1">After (With Anchor ID & TOC Button)</span>
                  <div className="bg-emerald-50/20 p-3.5 rounded-lg border border-emerald-100 font-mono text-xs text-slate-800">
                    ### Primary Goals & Requirements<br />
                    &lt;a id=&quot;a-primarygoalsrequirements&quot;&gt;&lt;/a&gt;[TOC](#toc-primarygoalsrequirements)
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

      </main>

      {/* FOOTER */}
      <footer className="bg-white border-t border-stone-200/80 py-4 text-center text-xs text-stone-400">
        <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row justify-between items-center gap-2">
          <span>© 2026 AIMD Specification & Formatting Suite.</span>
          <span>Verified layout • Static Client Node • Port 3000 Ingress Normal</span>
        </div>
      </footer>
    </div>
  );
}
