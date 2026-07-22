/**
 * 🛠️ AUTOMATED TABLE OF CONTENTS ENGINE & REFACTORING COMPILER
 *
 * DESIGN SPECIFICATIONS:
 * ============================================================================
 * Case 1 / Form B Link Format:  <a id="a-X"></a>[TOC](#toc-X)
 * Case 2 / Form A Index Format: - [X](#a-Y) <a id="toc-Y"></a> ^toc-Y
 * Target Destination Header:    ## X
 * Pre-Pass Collapse Drawer:     ###/#### TITLE followed by a fence (allows 1 blank line)
 * Legacy Overhaul Target:       [[#^toc-X|TOC]] ➔ Upgraded to Form B
 *
 * PIPELINE WORKFLOW (IDEMPOTENT / IN-PLACE REGENERATION):
 * ============================================================================
 * 1. Read absolute file path provided in terminal arguments (Process Parameter 1).
 * 2. Pre-Process: Auto-collapse 3rd/4th level headers & code blocks into <details>.
 * 3. Sanitize buffer: Discard previous table items and [TOC] tags line-by-line.
 * 4. Legacy parser: Convert raw inline [[#^toc-X|TOC]] blocks down to Form B signatures.
 * 5. Tokenize headings: Standardize names ("X") down to alphanumeric key slugs.
 * 6. Structural routing: Rewrite Form A arrays beneath EVERY "<!-- TOC location -->".
 * 7. Commit to disk: Overwrite the active source file layout matrix securely.
 */

// START FILENAME: md-toc.js
import fs from 'fs';
import path from 'path';

function compileMarkdownFile() {
    const src = process.argv[2];
    if (!src) {
        console.error("❌ Missing source file path argument.");
        process.exit(1);
    }

    const filepath = path.resolve(src);
    if (!fs.existsSync(filepath)) {
        console.error(`❌ File missing: \${filepath}`);
        process.exit(1);
    }

    const lines = fs.readFileSync(filepath, 'utf8').split(/\r?\n/);
    let pre = [];

    // --- PRE-PASS: COLLAPSE 3RD/4TH LEVEL HEADERS WITH TRAILING FENCES ---
    for (let i = 0; i < lines.length; i++) {
        const cur = lines[i];
        const hMatch = cur.match(/^(###|####)\s+(?!<summary>)(.+)$/i);

        if (hMatch) {
            let nextIdx = i + 1;
            // Allow checking for exactly one blank line before the code block fence opens
            if (nextIdx < lines.length && lines[nextIdx].trim() === "") {
                nextIdx++;
            }

            // Verify if the target line is the start of a code block fence
            if (nextIdx < lines.length && lines[nextIdx].trim().startsWith('```')) {
                let lang = lines[nextIdx].trim().replace(/^`+/, '').trim().toUpperCase() || "CODE";
                pre.push(cur, "<details>");
                pre.push(`<summary>🖥️ ${lang}</summary>`);
                pre.push("", lines[nextIdx]);
                i = nextIdx;

                while (i + 1 < lines.length) {
                    i++;
                    pre.push(lines[i]);
                    if (lines[i].trim() === "```") break;
                }
                pre.push("", "</details>");
                continue;
            }
        }
        pre.push(cur);
    }

    // --- STEP 1: CLEANUP & LEGACY CONVERSION SWEEP ---
    let clean = [];
    let insideTOC = false;
    let addedTOCMarker = false;
    let cleanupInsideCodeBlock = false;
    let cleanupInsideComment = false;

    for (let i = 0; i < pre.length; i++) {
        const ln = pre[i].trim();

        // Track code blocks during cleanup
        if (ln.startsWith("```")) {
            cleanupInsideCodeBlock = !cleanupInsideCodeBlock;
            clean.push(pre[i]);
            continue;
        }
        if (cleanupInsideCodeBlock) {
            clean.push(pre[i]);
            continue;
        }

        // Track comments during cleanup (ignoring single-line comments)
        if (ln.startsWith("<!--") && !ln.endsWith("-->")) {
            cleanupInsideComment = true;
            clean.push(pre[i]);
            continue;
        }
        if (cleanupInsideComment && ln.includes("-->")) {
            cleanupInsideComment = false;
            clean.push(pre[i]);
            continue;
        }
        if (cleanupInsideComment) {
            clean.push(pre[i]);
            continue;
        }

        // If we hit any Table of Contents boundaries, skip the block and make sure we have exactly one TOC marker
        if (ln === "<!-- TOC location -->" || ln === "## 🔍 Table of Contents") {
            if (!addedTOCMarker) {
                clean.push("<!-- TOC location -->");
                addedTOCMarker = true;
            }
            insideTOC = true;
            continue;
        }

        if (insideTOC) {
            // Skip typical Table of Contents lists and metadata comments
            if (ln.startsWith("- [") || ln.startsWith("<!-- Maintained") || ln === "") {
                continue;
            } else {
                insideTOC = false;
            }
        }

        // Clean up legacy/redundant [TOC] anchor lines on their own line
        if (ln.match(/^\[TOC\]\s*\([^)]*\)$/i)) {
            continue;
        }
        if (ln.match(/^<a\s+id=["']a-[^"']+["']><\/a>\[TOC\]\s*\([^)]*\)$/i)) {
            continue;
        }

        clean.push(pre[i]);
    }

    // --- STEP 2 & 3: PARSE HEADINGS & CONSTRUCT TOC PAYLOAD ---
    let meta = [], processed = [];
    let insideComment = false;
    let insideCodeBlock = false;

    let currentLogTimestamp = null;
    let usedSlugs = new Set();

    for (let i = 0; i < clean.length; i++) {
        const cur = clean[i];
        const trimmed = cur.trim();

        // Track code blocks
        if (trimmed.startsWith("```")) {
            insideCodeBlock = !insideCodeBlock;
            processed.push(cur);
            continue;
        }
        if (insideCodeBlock) {
            processed.push(cur);
            continue;
        }

        // Track multi-line comment blocks
        if (trimmed.startsWith("<!--")) {
            if (!trimmed.includes("-->")) {
                insideComment = true;
            }
            processed.push(cur);
            continue;
        }
        if (insideComment && trimmed.includes("-->")) {
            insideComment = false;
            processed.push(cur);
            continue;
        }
        if (insideComment) {
            processed.push(cur);
            continue;
        }

        const match = cur.match(/^(#{1,6})\s+(.+)$/);

        if (match) {
            const level = match[1].length;
            const txt = match[2].trim();

            // Skip the Table of Contents header itself
            if (txt.includes("Table of Contents")) {
                processed.push(cur);
                continue;
            }

            // Extract log entry timestamp if it's a level 3 heading with [YYYY-MM-DD...]
            if (level === 3) {
                const tsMatch = txt.match(/\[([^\]]+)\]/);
                if (tsMatch) {
                    currentLogTimestamp = tsMatch[1].replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
                } else {
                    currentLogTimestamp = null;
                }
            } else if (level < 3) {
                currentLogTimestamp = null;
            }

            const baseSlug = txt.toLowerCase().replace(/[^a-z0-9]/g, '');
            let slug = baseSlug;

            if (level > 3 && currentLogTimestamp) {
                slug = baseSlug + currentLogTimestamp;
            }

            // Ensure unique slugs via indexing suffix
            let finalSlug = slug;
            if (usedSlugs.has(finalSlug)) {
                let index = 1;
                while (usedSlugs.has(`${slug}-${index}`)) {
                    index++;
                }
                finalSlug = `${slug}-${index}`;
            }
            usedSlugs.add(finalSlug);

            meta.push({ level, txt, slug: finalSlug });
            processed.push(cur, `<a id="a-${finalSlug}"></a>[TOC](#toc-${finalSlug})`);
        } else {
            processed.push(cur);
        }
    }

    // Find the minimum heading level in the parsed list to establish the 0-indent baseline
    const minLevel = meta.reduce((min, h) => h.level < min ? h.level : min, 6);

    let toc = ["## 🔍 Table of Contents", "<!-- Maintained by script -->"];
    for (const h of meta) {
        const indent = " ".repeat((h.level - minLevel) * 2);
        toc.push(`${indent}- [${h.txt}](#a-${h.slug}) <a id="toc-${h.slug}"></a> ^toc-${h.slug}`);
    }

    // --- STEP 4: PLACE TOC AT LOCATION MARKERS ---
    let final = [], count = 0;
    for (let i = 0; i < processed.length; i++) {
        const ln = processed[i];
        if (count > 0 && ln.trim() === "" && final[final.length - 1]?.trim() === "<!-- TOC location -->") {
            continue;
        }
        final.push(ln);
        if (ln.trim() === "<!-- TOC location -->") {
            final.push(...toc);
            count++;
        }
    }

    fs.writeFileSync(filepath, final.join('\n'), 'utf8');
    console.log(`🚀 In-place build finished. Regenerated ${count} TOC instances.`);
}

compileMarkdownFile();
// END FILENAME: md-toc.js
