/*
 * Cue Cards — state.js
 * Single source of truth: an ordered array of scene objects.
 * Every mutation goes through the functions below, then calls notify(),
 * which persists to sessionStorage and re-renders every subscribed view.
 *
 * sessionStorage (not localStorage) is deliberate: it's per-tab, so it acts
 * as a crash-recovery buffer for whatever file THIS tab has open, without
 * clobbering another tab that has a different file open. The real source
 * of truth once a project has been saved/opened is the file on disk,
 * managed by file.js.
 */
(function () {
  const STORAGE_KEY = 'cue-cards-v1';
  const COLOURS = ['manila', 'legal', 'pink', 'blue', 'green'];

  let scenes = [];
  const listeners = [];

  function uuid() {
    return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 9);
  }

  function mkScene({ text = '', colour = 'manila', placed = false, connector = 'none' } = {}) {
    return { id: uuid(), text, colour, placed, connector, lines: [] };
  }

  function load() {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          scenes = parsed;
          return;
        }
      } catch (e) {
        console.warn('Cue Cards: could not parse saved data, starting empty.', e);
      }
    }
    scenes = [];
    save();
  }

  function save() {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(scenes));
  }

  function subscribe(fn) {
    listeners.push(fn);
  }

  function notify() {
    save();
    listeners.forEach((fn) => fn());
  }

  function getScenes() {
    return scenes;
  }

  function getPlaced() {
    return scenes.filter((s) => s.placed);
  }

  function getBank() {
    return scenes.filter((s) => !s.placed);
  }

  function findScene(id) {
    return scenes.find((s) => s.id === id);
  }

  function reset() {
    scenes = [];
    notify();
  }

  function addScene(placed) {
    const s = mkScene({ placed: !!placed });
    scenes.push(s);
    notify();
    return s;
  }

  function removeScene(id) {
    scenes = scenes.filter((s) => s.id !== id);
    notify();
  }

  function updateSceneText(id, text, { silent = false } = {}) {
    const s = findScene(id);
    if (!s) return;
    s.text = text;
    if (silent) save();
    else notify();
  }

  function setColour(id, colour) {
    const s = findScene(id);
    if (!s || !COLOURS.includes(colour)) return;
    s.colour = colour;
    notify();
  }

  function setConnector(id, connector) {
    const s = findScene(id);
    if (!s) return;
    s.connector = connector;
    notify();
  }

  // Rebuild the single ordered array from the current DOM order of the
  // grid list and the bank list. This is the only place order changes.
  function reorderAll(gridIds, bankIds) {
    const byId = Object.fromEntries(scenes.map((s) => [s.id, s]));
    gridIds.forEach((id) => { if (byId[id]) byId[id].placed = true; });
    bankIds.forEach((id) => { if (byId[id]) byId[id].placed = false; });
    scenes = [...gridIds.map((id) => byId[id]), ...bankIds.map((id) => byId[id])].filter(Boolean);
    notify();
  }

  function addLine(sceneId, type) {
    const s = findScene(sceneId);
    if (!s) return null;
    const line = { id: uuid(), type, text: '' };
    s.lines.push(line);
    notify();
    return line;
  }

  function addLines(sceneId, types) {
    const s = findScene(sceneId);
    if (!s) return;
    types.forEach((type) => s.lines.push({ id: uuid(), type, text: '' }));
    notify();
  }

  function updateLine(sceneId, lineId, text, { silent = false } = {}) {
    const s = findScene(sceneId);
    if (!s) return;
    const l = s.lines.find((x) => x.id === lineId);
    if (!l) return;
    l.text = text;
    if (silent) save();
    else notify();
  }

  function removeLine(sceneId, lineId) {
    const s = findScene(sceneId);
    if (!s) return;
    s.lines = s.lines.filter((x) => x.id !== lineId);
    notify();
  }

  function exportJSON() {
    return JSON.stringify(scenes, null, 2);
  }

  function importJSON(json) {
    const parsed = JSON.parse(json);
    if (!Array.isArray(parsed)) throw new Error('Invalid Cue Cards file: expected an array of scenes.');
    scenes = parsed;
    notify();
  }

  window.CueState = {
    COLOURS,
    load,
    save,
    subscribe,
    notify,
    getScenes,
    getPlaced,
    getBank,
    findScene,
    reset,
    addScene,
    removeScene,
    updateSceneText,
    setColour,
    setConnector,
    reorderAll,
    addLine,
    addLines,
    updateLine,
    removeLine,
    exportJSON,
    importJSON,
  };
})();
