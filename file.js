/*
 * Cue Cards — file.js
 * Real file save/open. Uses the File System Access API (Chrome/Edge) so
 * Save writes straight back to the same file on disk; falls back to a
 * plain download + <input type=file> upload where that API doesn't exist
 * (Safari, Firefox). Either way the project round-trips through the exact
 * JSON shape CueState.exportJSON()/importJSON() already produce/consume.
 *
 * One file per browser tab: state.js's sessionStorage buffer is per-tab,
 * so opening a second project just means opening a second tab.
 */
(function () {
  const supportsFS = 'showSaveFilePicker' in window && 'showOpenFilePicker' in window;
  const FILE_TYPES = [{ description: 'Cue Cards project', accept: { 'application/json': ['.json'] } }];
  const DEFAULT_NAME = 'Untitled';

  let fileHandle = null;
  let fileName = DEFAULT_NAME;
  let dirty = false;
  let suppressNextDirty = false; // set right before a load/reset-driven notify()

  function renderStatus() {
    const nameEl = document.getElementById('file-name');
    const dotEl = document.getElementById('file-dirty');
    if (nameEl) nameEl.textContent = fileName;
    if (dotEl) dotEl.hidden = !dirty;
    document.title = (dirty ? '• ' : '') + fileName + ' — Cue Cards';
  }

  function markClean(newName) {
    if (newName !== undefined) fileName = newName;
    dirty = false;
    renderStatus();
  }

  function markDirty() {
    if (suppressNextDirty) {
      suppressNextDirty = false;
      return;
    }
    dirty = true;
    renderStatus();
  }

  function confirmDiscardIfDirty() {
    if (!dirty) return true;
    return window.confirm('You have unsaved changes. Discard them?');
  }

  async function newProject() {
    if (!confirmDiscardIfDirty()) return;
    fileHandle = null;
    suppressNextDirty = true;
    CueState.reset();
    markClean(DEFAULT_NAME);
  }

  function loadFromText(text, name, handle) {
    suppressNextDirty = true;
    CueState.importJSON(text);
    fileHandle = handle;
    markClean(name);
  }

  async function openProject() {
    if (!confirmDiscardIfDirty()) return;

    if (supportsFS) {
      let handles;
      try {
        handles = await window.showOpenFilePicker({ types: FILE_TYPES });
      } catch (err) {
        if (err.name !== 'AbortError') CueApp.toast('Could not open file: ' + err.message);
        return;
      }
      const handle = handles[0];
      const file = await handle.getFile();
      const text = await file.text();
      try {
        loadFromText(text, handle.name, handle);
        CueApp.toast('Opened ' + handle.name);
      } catch (err) {
        CueApp.toast('That file isn’t a valid Cue Cards project.');
      }
      return;
    }

    document.getElementById('file-input').click();
  }

  function wireFallbackInput() {
    const input = document.getElementById('file-input');
    input.addEventListener('change', () => {
      const file = input.files[0];
      input.value = '';
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          loadFromText(reader.result, file.name, null);
          CueApp.toast('Opened ' + file.name);
        } catch (err) {
          CueApp.toast('That file isn’t a valid Cue Cards project.');
        }
      };
      reader.readAsText(file);
    });
  }

  async function saveProject({ forcePicker = false } = {}) {
    const json = CueState.exportJSON();

    if (supportsFS) {
      if (!fileHandle || forcePicker) {
        let handle;
        try {
          handle = await window.showSaveFilePicker({
            suggestedName: fileName === DEFAULT_NAME ? 'cue-cards-project.json' : fileName,
            types: FILE_TYPES,
          });
        } catch (err) {
          if (err.name !== 'AbortError') CueApp.toast('Could not save file: ' + err.message);
          return;
        }
        fileHandle = handle;
      }
      try {
        const writable = await fileHandle.createWritable();
        await writable.write(json);
        await writable.close();
      } catch (err) {
        CueApp.toast('Save failed: ' + err.message);
        return;
      }
      markClean(fileHandle.name);
      CueApp.toast('Saved ' + fileHandle.name);
      return;
    }

    const downloadName = fileName === DEFAULT_NAME ? 'cue-cards-project.json' : fileName;
    CueExport.download(downloadName, json, 'application/json');
    markClean(downloadName);
    CueApp.toast('Downloaded ' + downloadName + ' (your browser can’t save straight to a file)');
  }

  function wireKeyboardShortcuts() {
    window.addEventListener('keydown', (e) => {
      const mod = e.metaKey || e.ctrlKey;
      if (!mod) return;
      const key = e.key.toLowerCase();
      if (key === 's') {
        e.preventDefault();
        saveProject({ forcePicker: e.shiftKey });
      } else if (key === 'o') {
        e.preventDefault();
        openProject();
      }
    });
  }

  function warnOnUnload() {
    window.addEventListener('beforeunload', (e) => {
      if (!dirty) return;
      e.preventDefault();
      e.returnValue = '';
    });
  }

  function init() {
    document.getElementById('btn-new').addEventListener('click', newProject);
    document.getElementById('btn-open').addEventListener('click', openProject);
    document.getElementById('btn-save').addEventListener('click', () => saveProject());
    document.getElementById('btn-save-as').addEventListener('click', () => saveProject({ forcePicker: true }));
    wireFallbackInput();
    wireKeyboardShortcuts();
    warnOnUnload();

    // Any mutation that goes through CueState.notify() after boot dirties the file.
    CueState.subscribe(markDirty);

    renderStatus();
  }

  window.CueFile = { init };
})();
