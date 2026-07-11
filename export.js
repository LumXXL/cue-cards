/*
 * Cue Cards — export.js
 * Plain-text and Fountain formatting. Zero dependencies.
 */
(function () {
  function formatLine(line) {
    switch (line.type) {
      case 'heading':
        return line.text.toUpperCase();
      case 'character':
        return line.text.toUpperCase();
      case 'parenthetical': {
        const t = line.text.replace(/^\(|\)$/g, '').trim();
        return t ? `(${t})` : '';
      }
      case 'transition': {
        let t = line.text.toUpperCase().trim();
        if (!t) return '';
        if (!t.endsWith('TO:')) t = t.replace(/:$/, '') + ' TO:';
        return t;
      }
      case 'action':
      case 'dialogue':
      default:
        return line.text;
    }
  }

  // Fountain treats CHARACTER / PARENTHETICAL / DIALOGUE as one contiguous
  // block (no blank line between them); every other element gets a blank
  // line before it.
  function noBlankBefore(type, prevType) {
    if (type === 'dialogue' && (prevType === 'character' || prevType === 'parenthetical')) return true;
    if (type === 'parenthetical' && prevType === 'character') return true;
    return false;
  }

  function buildText() {
    const placed = CueState.getPlaced();
    const out = [];
    placed.forEach((scene) => {
      scene.lines.forEach((line, i) => {
        const text = formatLine(line);
        if (!text) return;
        const prevType = scene.lines[i - 1] && scene.lines[i - 1].text ? scene.lines[i - 1].type : null;
        if (out.length && !noBlankBefore(line.type, prevType)) out.push('');
        out.push(text);
      });
    });
    return out.join('\n');
  }

  function toPlainText() {
    return buildText();
  }

  function toFountain() {
    return buildText() + '\n';
  }

  function download(filename, text, mime) {
    const blob = new Blob([text], { type: mime || 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  window.CueExport = { toPlainText, toFountain, download };
})();
