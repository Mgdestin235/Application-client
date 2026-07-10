// Générateur RTF minimal (ouvrable directement dans Microsoft Word / LibreOffice),
// utilisé comme substitut sans dépendance à un export .docx.

function escapeRtfChars(str) {
  let out = '';
  for (const ch of str) {
    const code = ch.codePointAt(0);
    if (ch === '\\') out += '\\\\';
    else if (ch === '{') out += '\\{';
    else if (ch === '}') out += '\\}';
    else if (code > 126) out += `\\u${code}?`;
    else out += ch;
  }
  return out;
}

function escapeRtf(str) {
  return str.split('\n').map(escapeRtfChars).join('\\par\n');
}

export function textToRtf(title, bodyText) {
  const header = `{\\rtf1\\ansi\\deff0\\uc1{\\fonttbl{\\f0 Helvetica;}}\\fs24\n`;
  const titleBlock = `{\\b\\fs32 ${escapeRtf(title)}}\\par\\par\n`;
  const body = escapeRtf(bodyText);
  return Buffer.from(`${header}${titleBlock}${body}\\par\n}`, 'utf8');
}
