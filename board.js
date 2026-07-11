/*
 * Cue Cards — board.js
 * Renders the BANK and GRID from CueState. All mutation goes through
 * CueState mutators; this module never keeps its own copy of order.
 */
(function () {
  let gridListEl, bankListEl;
  const openConnectorIds = new Set(); // transient UI-only state, not persisted

  function escapeHTML(str) {
    const div = document.createElement('div');
    div.textContent = str || '';
    return div.innerHTML;
  }

  // Deterministic per-card tilt so the board reads like real index cards
  // pinned slightly askew, without the angle changing on every re-render.
  function tiltFor(id) {
    let h = 0;
    for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
    return ((Math.abs(h) % 240) / 100 - 1.2).toFixed(2);
  }

  function connectorHTML(scene, isFirstPlaced) {
    if (!scene.placed || isFirstPlaced) return '';
    const showSlot = scene.connector !== 'none' || openConnectorIds.has(scene.id);
    if (!showSlot) {
      return `<button class="connector-toggle" title="Add a connector">+</button>`;
    }
    const opts = [
      ['but', 'BUT'],
      ['therefore', 'THEREFORE'],
      ['and-then', 'AND THEN'],
    ].map(([val, label]) => `<option value="${val}" ${scene.connector === val ? 'selected' : ''}>${label}</option>`).join('');
    return `
      <div class="connector-slot ${scene.connector === 'and-then' ? 'is-and-then' : ''}">
        <select title="How does this scene follow the last one?">
          <option value="" disabled ${scene.connector === 'none' ? 'selected' : ''}>choose…</option>
          ${opts}
        </select>
        <button class="connector-remove" title="Remove connector">✕</button>
      </div>`;
  }

  function cardHTML(scene, isFirstPlaced) {
    return `
      <div class="card" data-id="${scene.id}" data-colour="${scene.colour}" style="--rot:${tiltFor(scene.id)}deg">
        <div class="card-top">
          ${connectorHTML(scene, isFirstPlaced)}
          <div class="card-top-right">
            <div class="card-controls">
              <button class="card-icon-btn link-btn" title="Jump to script">→</button>
              <button class="card-icon-btn delete-btn" title="Delete card">✕</button>
            </div>
            <div class="card-drag-handle" title="Drag to reorder">⠿⠿</div>
          </div>
        </div>
        <div class="card-body" contenteditable="true" spellcheck="false" data-placeholder="Type a scene note…">${escapeHTML(scene.text)}</div>
        <div class="card-footer">
          <div class="swatches">
            ${CueState.COLOURS.map((c) => `<button class="swatch ${c === scene.colour ? 'active' : ''}" data-colour="${c}" title="${c}"></button>`).join('')}
          </div>
        </div>
      </div>`;
  }

  function render() {
    const placed = CueState.getPlaced();
    const bank = CueState.getBank();

    gridListEl.innerHTML = placed.length
      ? placed.map((s, i) => cardHTML(s, i === 0)).join('')
      : '<div class="empty-hint">Drag cards here from the bank to build your order.</div>';

    bankListEl.innerHTML = bank.length
      ? bank.map((s) => cardHTML(s, false)).join('')
      : '<div class="empty-hint">Bank is empty.</div>';
  }

  function handleSortEnd() {
    const gridIds = [...gridListEl.querySelectorAll(':scope > .card')].map((el) => el.dataset.id);
    const bankIds = [...bankListEl.querySelectorAll(':scope > .card')].map((el) => el.dataset.id);
    CueState.reorderAll(gridIds, bankIds);
  }

  function handleClick(e) {
    const card = e.target.closest('.card');
    if (!card) return;
    const id = card.dataset.id;

    if (e.target.closest('.connector-toggle')) {
      openConnectorIds.add(id);
      render();
      const slot = gridListEl.querySelector(`.card[data-id="${id}"] .connector-slot`);
      if (slot && window.Motion) {
        window.Motion.animate(slot, { opacity: [0, 1], transform: ['scale(0.92)', 'scale(1)'] }, { duration: 0.16 });
      }
      return;
    }
    if (e.target.closest('.connector-remove')) {
      openConnectorIds.delete(id);
      CueState.setConnector(id, 'none');
      return;
    }
    if (e.target.closest('.swatch')) {
      CueState.setColour(id, e.target.closest('.swatch').dataset.colour);
      return;
    }
    if (e.target.closest('.link-btn')) {
      window.CueApp.jumpToScript(id);
      return;
    }
    if (e.target.closest('.delete-btn')) {
      openConnectorIds.delete(id);
      CueState.removeScene(id);
      return;
    }
  }

  function handleChange(e) {
    if (e.target.matches('.connector-slot select')) {
      const card = e.target.closest('.card');
      CueState.setConnector(card.dataset.id, e.target.value);
    }
  }

  function handleInput(e) {
    if (e.target.classList.contains('card-body')) {
      if (e.target.textContent.trim() === '') e.target.innerHTML = '';
      const card = e.target.closest('.card');
      CueState.updateSceneText(card.dataset.id, e.target.textContent, { silent: true });
    }
  }

  function init() {
    gridListEl = document.getElementById('grid-list');
    bankListEl = document.getElementById('bank-list');

    const sortableOpts = {
      group: 'cards',
      handle: '.card-drag-handle',
      draggable: '.card',
      animation: 150,
      forceFallback: true,
      fallbackTolerance: 2,
      ghostClass: 'sortable-ghost',
      chosenClass: 'sortable-chosen',
      onEnd: handleSortEnd,
    };
    new Sortable(gridListEl, sortableOpts);
    new Sortable(bankListEl, sortableOpts);

    [gridListEl, bankListEl].forEach((el) => {
      el.addEventListener('click', handleClick);
      el.addEventListener('input', handleInput);
      el.addEventListener('change', handleChange);
    });

    document.getElementById('btn-new-card').addEventListener('click', () => CueState.addScene(true));

    CueState.subscribe(render);
    render();
  }

  window.CueBoard = { init, render };
})();
