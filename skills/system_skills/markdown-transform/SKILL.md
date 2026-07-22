---
name: markdown-transform
description: Guidelines and automated transformation specifications for updating markdown files to the strict, GFM-compliant, and serialized TOC standard.
---

# Markdown Transform Skill

This skill governs the systematic conversion and formatting of markdown files into a highly robust, GFM-compliant layout featuring serialized anchors and automated, nested Table of Contents (TOC) structures.

## 🔍 Core Specifications

### 1. Header Anchor Format
Every heading (H1 through H6) in the document must be followed by a standard, relative navigation anchor on the immediate next line.
- **Format**: `<a id="a-[slug]"></a>[TOC](#toc-[slug])`
- **Slug Generation Rules**:
  - Convert all characters to lowercase.
  - Replace spaces, hyphens, and slashes with empty strings or single hyphens depending on the target system, but for strict consistency, preserve only alphanumeric characters and hyphens, removing all special characters (emojis, punctuation, brackets, parentheses).
  - Do not use multiple consecutive hyphens.
  - Example: `## 📑 AI Primary Files` becomes:
    ```markdown
    ## 📑 AI Primary Files
    <a id="a-aiprimaryfiles"></a>[TOC](#toc-aiprimaryfiles)
    ```

### 2. Table of Contents (TOC) Block
The Table of Contents must reside within a designated block, positioned directly below the main title of the document.
- **Enclosure Marker**: A single `<!-- TOC location -->` comment block.
- **Indentation & Nesting**:
  - Establish a 0-indent baseline using the minimum heading level in the document (usually H2 `##`).
  - Use exactly **2 spaces** per indentation level.
- **List Item Format**:
  - Each item must be formatted as: `- [Header Text](#a-[slug]) <a id="toc-[slug]"></a> ^toc-[slug]`
  - Example:
    ```markdown
    <!-- TOC location -->
    ## 🔍 Table of Contents
    <!-- Maintained by script -->
    - [CODE](#a-code) <a id="toc-code"></a> ^toc-code
      - [📑 AI Primary Files](#a-aiprimaryfiles) <a id="toc-aiprimaryfiles"></a> ^toc-aiprimaryfiles
    ---
    ```

### 3. Duplicate Header Serialization (MD024 Prevention)
Duplicate headings are strictly prohibited by the MD024 linter. To handle headings that naturally repeat:
- **Log Entry Subheadings**: If headings like `🎯 Primary Goals & Requirements`, `🛠️ Completed Changes in this Session`, or `🔸 Affected Files` occur repeatedly under different date-stamped parent headers (such as `### 📅 [YYYY-MM-DDTHH:MM:SSZ]`), sanitize the timestamp of the parent header and append it to the subheading slug.
  - *Example parent*: `### 📅 [2026-07-22T07:11:00Z]`
  - *Sanitized timestamp*: `20260722t071100z`
  - *Resulting subheading slug*: `a-primarygoalsrequirements20260722t071100z`
- **Other Duplicate Headings**: All other duplicate headings must have an incremental suffix appended to their slugs starting at `-1` (e.g., `a-settings`, `a-settings-1`, `a-settings-2`).

### 4. General Markdown Hygiene
- **Bullet Markers**: Use dashes (`-`) instead of asterisks (`*`) for bullet list items.
- **Spaces Surrounding List Items**: Ensure exactly one space after a bullet marker (MD030).
- **No Trailing Spaces**: Never leave trailing whitespaces at the end of lines (MD009).
- **Sequential Headings**: Headings must start with `#` and increment by exactly one level at a time (MD001 & MD002).
- **No Bare URLs**: Wrap URLs in angle brackets (e.g., `<https://example.com>`) or form markdown links (MD034).
