/*
 * Cue Cards — app.js
 * View toggling, cross-view link/scroll/highlight, topbar wiring, boot sequence.
 */
(function () {
  let toastTimer;

  function toast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 2200);
  }

  function switchView(view) {
    document.querySelectorAll('.view-btn').forEach((b) => {
      const active = b.dataset.view === view;
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', String(active));
    });
    document.getElementById('board-view').classList.toggle('active', view === 'board');
    document.getElementById('script-view').classList.toggle('active', view === 'script');
  }

  function flash(el) {
    if (!el) return;
    el.classList.add('flash');
    if (window.Motion && window.Motion.animate) {
      window.Motion.animate(
        el,
        { boxShadow: ['0 0 0 5px rgba(179,64,47,0.5)', '0 0 0 0 rgba(179,64,47,0)'] },
        { duration: 0.9, easing: 'ease-out' }
      );
    }
    setTimeout(() => el.classList.remove('flash'), 700);
  }

  function jumpToScript(id) {
    switchView('script');
    requestAnimationFrame(() => {
      const block = document.querySelector(`.script-block[data-id="${id}"]`);
      if (!block) return;
      block.scrollIntoView({ behavior: 'smooth', block: 'center' });
      flash(block);
    });
  }

  function jumpToBoard(id) {
    switchView('board');
    requestAnimationFrame(() => {
      const card = document.querySelector(`.card[data-id="${id}"]`);
      if (!card) return;
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      flash(card);
    });
  }

  window.CueApp = { jumpToScript, jumpToBoard, toast };

  function wireTopbar() {
    document.querySelectorAll('.view-btn').forEach((btn) => {
      btn.addEventListener('click', () => switchView(btn.dataset.view));
    });

    document.getElementById('btn-copy-text').addEventListener('click', () => {
      const text = CueExport.toPlainText();
      navigator.clipboard.writeText(text)
        .then(() => toast('Copied script to clipboard'))
        .catch(() => toast('Clipboard blocked — check browser permissions'));
    });

    document.getElementById('btn-export-fountain').addEventListener('click', () => {
      CueExport.download('cue-cards.fountain', CueExport.toFountain(), 'text/plain');
      toast('Fountain file downloaded');
    });

    document.getElementById('btn-export-json').addEventListener('click', () => {
      CueExport.download('cue-cards.json', CueState.exportJSON(), 'application/json');
      toast('Project exported as JSON');
    });

    const fileInput = document.getElementById('file-import');
    document.getElementById('btn-import-json').addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', () => {
      const file = fileInput.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          CueState.importJSON(reader.result);
          toast('Project imported');
        } catch (err) {
          toast('Import failed: ' + err.message);
        }
        fileInput.value = '';
      };
      reader.readAsText(file);
    });
  }

  function init() {
    CueState.load();
    CueBoard.init();
    CueScript.init();
    wireTopbar();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
