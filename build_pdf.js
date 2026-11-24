import fs from 'fs';
import path from 'path';
import { marked } from 'marked';
import puppeteer from 'puppeteer-core';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const WORKSPACE_DIR = 'c:\\DATA\\Project Backup\\LuckyWheeler';
const DOC_MD_PATH = path.join(WORKSPACE_DIR, 'SYSTEM_FEATURE_DOCUMENTATION.md');
const PDF_OUT_PATH = path.join(WORKSPACE_DIR, 'SYSTEM_FEATURE_DOCUMENTATION.pdf');
const ARTIFACT_PDF_PATH = 'C:\\Users\\CI2875\\.gemini\\antigravity\\brain\\c7f16237-1506-4c41-801e-55dedd3eaa9f\\SYSTEM_FEATURE_DOCUMENTATION.pdf';

async function generatePDF() {
  console.log('Reading markdown source:', DOC_MD_PATH);
  let mdContent = fs.readFileSync(DOC_MD_PATH, 'utf8');

  // Replace image paths with base64 data URIs for 100% reliable local rendering
  console.log('Embedding images as base64...');
  mdContent = mdContent.replace(/!\[(.*?)\]\(\.?\/?docs\/images\/(.*?)\)/g, (match, alt, filename) => {
    const imgPath = path.join(WORKSPACE_DIR, 'docs', 'images', filename);
    if (fs.existsSync(imgPath)) {
      const base64 = fs.readFileSync(imgPath).toString('base64');
      return `<div class="figure-container"><img src="data:image/png;base64,${base64}" alt="${alt}" /><p class="caption">${alt}</p></div>`;
    } else {
      console.warn('Image not found:', imgPath);
      return match;
    }
  });

  // Handle mermaid code blocks
  mdContent = mdContent.replace(/```mermaid\r?\n([\s\S]*?)```/g, (match, code) => {
    return `<div class="mermaid-container"><div class="mermaid">\n${code.trim()}\n</div></div>`;
  });

  // Format inline and display math before markdown parser
  // Display math $$...$$
  mdContent = mdContent.replace(/\$\$([\s\S]*?)\$\$/g, (match, formula) => {
    return `<div class="math-display"><span class="katex-math">$$${formula}$$</span></div>`;
  });
  // Inline math $\lfloor ... \rfloor$
  mdContent = mdContent.replace(/\$([^\$\n]+)\$/g, (match, formula) => {
    return `<span class="katex-inline">$${formula}$</span>`;
  });

  // Parse Markdown to HTML
  console.log('Parsing Markdown to HTML...');
  const bodyHtml = marked.parse(mdContent);

  const fullHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Lucky Wheeler - System Feature Documentation</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.8/dist/katex.min.css">
  <script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.8/dist/katex.min.js"></script>
  <script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.8/dist/contrib/auto-render.min.js"
    onload="renderMathInElement(document.body, {delimiters: [{left: '$$', right: '$$', display: true}, {left: '$', right: '$', display: false}]});"></script>
  <script src="https://cdn.jsdelivr.net/npm/mermaid@10/dist/mermaid.min.js"></script>
  <style>
    @page {
      size: A4;
      margin: 18mm 16mm 18mm 16mm;
    }

    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }

    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      font-size: 10pt;
      line-height: 1.55;
      color: #1e293b;
      margin: 0;
      padding: 0;
      background: #ffffff;
    }

    /* Cover / Header Section */
    h1:first-of-type {
      font-size: 20pt;
      color: #002868;
      border-bottom: 3px solid #f6b212;
      padding-bottom: 8px;
      margin-top: 0;
      margin-bottom: 8px;
      font-weight: 800;
      letter-spacing: -0.5px;
    }

    p {
      margin-top: 0;
      margin-bottom: 10px;
    }

    h2 {
      font-size: 13.5pt;
      color: #002868;
      margin-top: 22px;
      margin-bottom: 10px;
      border-left: 4px solid #002868;
      padding-left: 8px;
      font-weight: 700;
      page-break-after: avoid;
    }

    h3 {
      font-size: 11pt;
      color: #0f172a;
      margin-top: 14px;
      margin-bottom: 6px;
      font-weight: 700;
      page-break-after: avoid;
    }

    ul, ol {
      margin-top: 4px;
      margin-bottom: 10px;
      padding-left: 20px;
    }

    li {
      margin-bottom: 4px;
    }

    strong {
      color: #0f172a;
    }

    code {
      font-family: "Consolas", "Courier New", monospace;
      font-size: 9pt;
      background: #f1f5f9;
      color: #0284c7;
      padding: 2px 5px;
      border-radius: 4px;
      border: 1px solid #e2e8f0;
    }

    /* Visual Figures & Screenshots */
    .figure-container {
      margin: 14px 0;
      text-align: center;
      break-inside: avoid;
      page-break-inside: avoid;
    }

    .figure-container img {
      max-width: 95%;
      height: auto;
      border-radius: 6px;
      border: 1px solid #cbd5e1;
      box-shadow: 0 4px 10px rgba(0, 0, 0, 0.08);
      display: block;
      margin: 0 auto;
    }

    .caption {
      font-size: 8.5pt;
      font-style: italic;
      color: #64748b;
      margin-top: 5px;
      margin-bottom: 0;
    }

    /* Mermaid container */
    .mermaid-container {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 12px;
      margin: 14px 0;
      text-align: center;
      break-inside: avoid;
      page-break-inside: avoid;
    }

    .mermaid {
      display: flex;
      justify-content: center;
    }

    /* Tables */
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 14px 0;
      font-size: 9pt;
      break-inside: avoid;
      page-break-inside: avoid;
    }

    th, td {
      border: 1px solid #cbd5e1;
      padding: 7px 10px;
      text-align: left;
    }

    th {
      background-color: #002868;
      color: #ffffff;
      font-weight: 600;
    }

    tr:nth-child(even) {
      background-color: #f8fafc;
    }

    /* Math Formula Block */
    .math-display {
      background: #f0fdf4;
      border: 1px solid #bbf7d0;
      border-radius: 6px;
      padding: 8px 12px;
      margin: 10px 0;
      text-align: center;
      font-size: 11pt;
      color: #166534;
      break-inside: avoid;
      page-break-inside: avoid;
    }

    hr {
      border: none;
      border-top: 1px solid #e2e8f0;
      margin: 18px 0;
    }

    a {
      color: #0284c7;
      text-decoration: none;
    }
  </style>
</head>
<body>
  ${bodyHtml}

  <script>
    if (window.mermaid) {
      mermaid.initialize({
        startOnLoad: true,
        theme: 'neutral',
        flowchart: { curve: 'linear' }
      });
    }
  </script>
</body>
</html>`;

  const htmlOutPath = path.join(WORKSPACE_DIR, 'temp_doc_preview.html');
  fs.writeFileSync(htmlOutPath, fullHtml, 'utf8');
  console.log('Saved intermediate HTML to:', htmlOutPath);

  console.log('Launching Puppeteer Chrome...');
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-web-security', '--allow-file-access-from-files']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1200, height: 1600 });
  await page.goto('file:///' + htmlOutPath.replace(/\\/g, '/'), {
    waitUntil: ['load', 'networkidle0'],
    timeout: 60000
  });

  // Wait extra 3 seconds for mermaid SVGs and KaTeX to complete rendering
  await new Promise(r => setTimeout(r, 3000));

  console.log('Rendering PDF to:', PDF_OUT_PATH);
  await page.pdf({
    path: PDF_OUT_PATH,
    format: 'A4',
    printBackground: true,
    displayHeaderFooter: true,
    headerTemplate: `
      <div style="font-size: 8pt; font-family: -apple-system, sans-serif; color: #94a3b8; width: 100%; padding: 0 16mm; display: flex; justify-content: space-between;">
        <span>Anchor (Fonterra) Lucky Wheeler Platform</span>
        <span>Confidential & Proprietary</span>
      </div>
    `,
    footerTemplate: `
      <div style="font-size: 8pt; font-family: -apple-system, sans-serif; color: #94a3b8; width: 100%; padding: 0 16mm; display: flex; justify-content: space-between;">
        <span>https://spin2win.gavixapps.com/</span>
        <span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span>
      </div>
    `,
    margin: {
      top: '18mm',
      bottom: '18mm',
      left: '16mm',
      right: '16mm'
    }
  });

  await browser.close();
  console.log('PDF Generated successfully!');

  // Also copy to artifact directory for instant user viewing
  try {
    fs.copyFileSync(PDF_OUT_PATH, ARTIFACT_PDF_PATH);
    console.log('Copied PDF to artifact directory:', ARTIFACT_PDF_PATH);
  } catch (err) {
    console.error('Failed copying to artifact path:', err.message);
  }
}

generatePDF().then(() => {
  console.log('Done.');
  process.exit(0);
}).catch(err => {
  console.error('Error generating PDF:', err);
  process.exit(1);
});
