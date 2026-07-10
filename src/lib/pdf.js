// Générateur PDF minimaliste (texte brut, police Helvetica), sans dépendance externe.
// Suffisant pour exporter des actes juridiques rédigés en texte.

const PAGE_WIDTH = 595.28; // A4 en points
const PAGE_HEIGHT = 841.89;
const MARGIN = 56;
const FONT_SIZE = 11;
const LINE_HEIGHT = 15;
const CHARS_PER_LINE = 92;

function escapePdfText(str) {
  return str.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function wrapParagraph(paragraph, maxChars) {
  if (paragraph.trim() === '') return [''];
  const words = paragraph.split(/\s+/);
  const lines = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length > maxChars && current) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function buildPageStream(pageLines, isFirstPage, title) {
  let y = PAGE_HEIGHT - MARGIN;
  const parts = ['BT'];
  if (isFirstPage) {
    parts.push('/F2 14 Tf', `${MARGIN} ${y} Td`, `(${escapePdfText(title)}) Tj`, 'ET');
    y -= 28;
    parts.push('BT');
  }
  parts.push(`/F1 ${FONT_SIZE} Tf`, `${LINE_HEIGHT} TL`, `${MARGIN} ${y} Td`);
  for (const line of pageLines) {
    parts.push(`(${escapePdfText(line)}) Tj`, 'T*');
  }
  parts.push('ET');
  return parts.join('\n');
}

export function textToPdf(title, bodyText) {
  const lines = [];
  for (const p of bodyText.split('\n')) {
    lines.push(...wrapParagraph(p, CHARS_PER_LINE));
  }

  const linesPerPage = Math.floor((PAGE_HEIGHT - MARGIN * 2 - 30) / LINE_HEIGHT);
  const pages = [];
  for (let i = 0; i < lines.length; i += linesPerPage) {
    pages.push(lines.slice(i, i + linesPerPage));
  }
  if (pages.length === 0) pages.push(['']);

  // Allocation des ID d'objets dans un ordre prévisible :
  // 1 = police normale, 2 = police titre, 3..(2+n) = flux de contenu de chaque page,
  // (3+n) = objet Pages, (4+n)..(3+2n) = objets Page, puis Catalog.
  const fontObjId = 1;
  const titleFontObjId = 2;
  const contentObjIds = pages.map((_, i) => 3 + i);
  const pagesObjId = 3 + pages.length;
  const pageObjIds = pages.map((_, i) => pagesObjId + 1 + i);
  const catalogObjId = pagesObjId + pages.length + 1;

  const objects = new Array(catalogObjId);
  objects[fontObjId - 1] = `<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>`;
  objects[titleFontObjId - 1] = `<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>`;

  pages.forEach((pageLines, idx) => {
    const stream = buildPageStream(pageLines, idx === 0, title);
    objects[contentObjIds[idx] - 1] = `<< /Length ${Buffer.byteLength(stream, 'utf8')} >>\nstream\n${stream}\nendstream`;
  });

  objects[pagesObjId - 1] = `<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>`;

  pages.forEach((_, idx) => {
    objects[pageObjIds[idx] - 1] =
      `<< /Type /Page /Parent ${pagesObjId} 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] ` +
      `/Resources << /Font << /F1 ${fontObjId} 0 R /F2 ${titleFontObjId} 0 R >> >> /Contents ${contentObjIds[idx]} 0 R >>`;
  });

  objects[catalogObjId - 1] = `<< /Type /Catalog /Pages ${pagesObjId} 0 R >>`;

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  objects.forEach((content, idx) => {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += `${idx + 1} 0 obj\n${content}\nendobj\n`;
  });
  const xrefStart = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogObjId} 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  return Buffer.from(pdf, 'latin1');
}
