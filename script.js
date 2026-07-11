/*
 * Cue Cards — script.js
 * Renders one block per PLACED scene, in the exact order of the board grid.
 * Never renders connectors — those are board-only.
 */
(function () {
  let listEl;
  let headingCounter = 0;

  const HEADING_PLACEHOLDERS = ['INT. KITCHEN, DAY', 'EXT. ROOFTOP, NIGHT', 'INT. CAR, DUSK'];
  const LINE_PLACEHOLDER = {
    action: 'Action…',
    character: 'CHARACTER NAME',
    dialogue: 'Dialogue…',
    parenthetical: 'beat',
    transition: 'CUT TO:',
  };

  function escapeHTML(str) {
    const div = document.createElement('div');
    div.textContent = str || '';
    return div.innerHTML;
  }

  function lineHTML(line) {
    let placeholder;
    if (line.type === 'heading') {
      placeholder = HEADING_PLACEHOLDERS[headingCounter % HEADING_PLACEHOLDERS.length];
      headingCounter++;
    } else {
      placeholder = LINE_PLACEHOLDER[line.type] || '';
    }
    return `
      <div class="line-row" data-line-id="${line.id}">
        <div class="line line-${line.type}" contenteditable="true" spellcheck="false" data-placeholder="${placeholder}">${escapeHTML(line.text)}</div>
        <button class="line-remove" title="Remove line">✕</button>
      </div>`;
  }

  function blockHTML(scene, index) {
    const lines = scene.lines.length
      ? scene.lines.map(lineHTML).join('')
      : '';
    return `
      <div class="script-block" data-id="${scene.id}">
        <div class="script-block-header">
          <button class="back-link" title="Back to this card on the board">← CARD</button>
          <span class="scene-number">SCENE ${index + 1}</span>
        </div>
        <div class="script-lines">${lines}</div>
        <div class="insert-row">
          <button data-type="heading">SCENE HEADING</button>
          <button data-type="action">ACTION</button>
          <button data-type="character-dialogue">CHARACTER + DIALOGUE</button>
          <button data-type="parenthetical">PARENTHETICAL</button>
          <button data-type="transition">TRANSITION</button>
        </div>
      </div>`;
  }

  function render() {
    headingCounter = 0;
    const placed = CueState.getPlaced();
    listEl.innerHTML = placed.length
      ? placed.map(blockHTML).join('')
      : '<div class="script-empty">No scenes placed on the board yet. Switch to BOARD and drag a card into the grid.</div>';
  }

  function handleClick(e) {
    const block = e.target.closest('.script-block');
    if (!block) return;
    const sceneId = block.dataset.id;

    if (e.target.closest('.back-link')) {
      window.CueApp.jumpToBoard(sceneId);
      return;
    }
    if (e.target.closest('.line-remove')) {
      const lineId = e.target.closest('.line-row').dataset.lineId;
      CueState.removeLine(sceneId, lineId);
      return;
    }
    const insertBtn = e.target.closest('.insert-row button');
    if (insertBtn) {
      const type = insertBtn.dataset.type;
      let focusOffset = 1;
      if (type === 'character-dialogue') {
        CueState.addLines(sceneId, ['character', 'dialogue']);
        focusOffset = 2;
      } else {
        CueState.addLine(sceneId, type);
      }
      const lines = listEl.querySelectorAll(`.script-block[data-id="${sceneId}"] .line`);
      const target = lines[lines.length - focusOffset];
      if (target) {
        target.focus();
        const range = document.createRange();
        range.selectNodeContents(target);
        range.collapse(false);
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
      }
      return;
    }
  }

  function handleInput(e) {
    if (e.target.classList.contains('line')) {
      if (e.target.textContent.trim() === '') e.target.innerHTML = '';
      const block = e.target.closest('.script-block');
      const lineId = e.target.closest('.line-row').dataset.lineId;
      CueState.updateLine(block.dataset.id, lineId, e.target.textContent, { silent: true });
    }
  }

  function init() {
    listEl = document.getElementById('script-list');
    listEl.addEventListener('click', handleClick);
    listEl.addEventListener('input', handleInput);
    CueState.subscribe(render);
    render();
  }

  window.CueScript = { init, render };
})();
