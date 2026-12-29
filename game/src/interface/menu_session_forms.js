/* Native form controls stay mounted as registered session routes suspend and resume. */
const MenuSessionForms = (() => {
  function create(id, entry, describe, host, submit) {
    let root, fields, status, canvas, previewStatus, stopPreview, file, offlineStatus, offlineProgress;
    let bodyFields, saveStatus, active = false;
    let generation = 0, dirty = false, reading = false, revision = 0;
    const controls = new Map(), outputs = new Map(), groups = new Map();
    const valueOf = input => input.type === 'checkbox' ? input.checked
      : input.dataset.sessionField === 'path' ? input.dataset.sessionValue : input.value;
    const read = () => Object.fromEntries([...controls].map(([key, input]) => [key, valueOf(input)]));
    const node = (tag, props = {}) => Object.assign(root.ownerDocument.createElement(tag), props);

    function setStatus(value = '') {
      if (status) status.textContent = value;
    }

    function fieldGroup(id, definitions) {
      if (!id) return fields;
      if (!groups.has(id)) {
        const definition = definitions?.find(group => group.id === id);
        if (!definition) return fields;
        const group = node('fieldset', { className: 'menu-session-group' });
        group.dataset.sessionGroup = id;
        group.append(node('legend', { className: 'menu-session-legend', textContent: definition.label }));
        if (id === 'sound') {
          const credits = node('a', { href: 'art/field/credits.txt', target: '_blank',
            rel: 'noopener', textContent: 'Field recording credits' });
          credits.style.color = 'inherit';
          group.append(credits);
        }
        fields.append(group);
        groups.set(id, group);
      }
      return groups.get(id);
    }

    function showValue(field, control) {
      const output = outputs.get(field.id);
      if (!output) return;
      const text = field.type === 'checkbox' ? (control.checked ? 'On' : 'Off')
        : control.value + (field.unit ?? '');
      if (output.textContent !== text) output.textContent = text;
      if (field.type === 'range' && control.getAttribute('aria-valuetext') !== text) {
        control.setAttribute('aria-valuetext', text);
      }
    }

    async function applyPreference(field, control) {
      const target = field.choiceTarget ? control.value : field.id;
      try {
        const result = await submit('session.preference', target, read());
        if (root) setStatus(result?.reason);
      } catch {
        if (root) setStatus('The preference could not be saved.');
      }
      if (root) host.changed(entry);
    }

    function addClassButtons(field) {
      const group = node('fieldset', { className: 'menu-session-class' });
      group.dataset.sessionField = field.id;
      group.dataset.sessionValue = field.value ?? '';
      group.append(node('legend', { textContent: field.label }));
      const buttons = node('div', { className: 'menu-session-class-buttons' });
      for (const choice of field.choices) {
        const button = node('button', { type: 'button', textContent: choice.label, className: 'menu-ui-button' });
        button.dataset.sessionChoice = choice.id;
        button.setAttribute('aria-pressed', String(choice.id === group.dataset.sessionValue));
        button.addEventListener('click', () => {
          if (!active || controls.get(field.id) !== group || button.disabled ||
              !Array.from(buttons.children).includes(button) || choice.id === group.dataset.sessionValue) return;
          group.dataset.sessionValue = choice.id;
          for (const option of buttons.children) {
            option.setAttribute('aria-pressed', String(option === button));
          }
          dirty = true;
          revision++;
          host.changed(entry);
        });
        buttons.append(button);
      }
      group.append(buttons);
      fields.append(group);
      controls.set(field.id, group);
    }

    function addField(field, model) {
      const { id: key, type, label, min, max, maxLength, readonly, live } = field;
      const control = node(['textarea', 'select'].includes(type) ? type : 'input', { id: id + '-' + key });
      if (control.tagName === 'INPUT') control.type = type;
      control.dataset.sessionField = key;
      control.autocomplete = 'off';
      if (min != null) control.min = min;
      if (max != null) control.max = max;
      if (maxLength != null) control.maxLength = maxLength;
      if (key === 'phrase') control.setAttribute('aria-describedby', id + '-status');
      if (key === 'phrase' || key === 'name') control.spellcheck = false;
      if (key === 'phrase') control.autocapitalize = 'off';
      if (key === 'name') control.autocapitalize = 'words';
      control.readOnly = Boolean(readonly);
      const wrapper = node('div', { className: 'menu-session-field' });
      wrapper.dataset.sessionControl = type;
      wrapper.append(node('label', { className: 'menu-session-label', htmlFor: control.id, textContent: label }), control);
      if (type === 'range' || type === 'checkbox') {
        const value = node('span', { className: 'menu-session-value' });
        value.setAttribute('aria-hidden', 'true');
        wrapper.append(value);
        outputs.set(key, value);
      }
      const parent = key === 'body' && bodyFields ? bodyFields : fieldGroup(field.group, model.groups);
      parent.append(wrapper);
      controls.set(key, control);
      control.addEventListener('input', () => {
        showValue(field, control);
        if (live) {
          void applyPreference(field, control);
          return;
        }
        dirty = true;
        revision++;
        if (key === 'code') setStatus();
        if (key === 'code' && reading) {
          generation++;
          reading = false;
        }
        if (['filter', 'name', 'path'].includes(key)) host.changed(entry);
      });
      if (type === 'select' && !live) control.addEventListener('change', update);
      return control;
    }

    function update() {
      if (!root) return;
      const model=describe();
      if (saveStatus && model.saveStatus) {
        if (saveStatus.textContent !== model.saveStatus.text) saveStatus.textContent = model.saveStatus.text;
        saveStatus.className = 'menu-session-save-status' + (model.saveStatus.failed ? ' save-error' : '');
      }
      if(offlineStatus && model.offline){
        const {title,bytes,total,busy}=model.offline;
        if(offlineStatus.textContent!==title)offlineStatus.textContent=title;
        offlineProgress.max=total||1;
        offlineProgress.value=bytes||0;
        offlineProgress.hidden=!busy;
      }
      // A successful copy dismisses an earlier manual fallback on this page.
      const report=controls.get('crashReport');
      if(report && !model.fields.some(field=>field.id==='crashReport')){
        report.closest('.menu-session-field')?.remove();
        controls.delete('crashReport');
      }
      for (const field of model.fields ?? []) {
        if (field.type === 'buttons') {
          if (!controls.has(field.id)) addClassButtons(field);
          continue;
        }
        const existing = controls.get(field.id);
        const control = existing ?? addField(field, model);
        const value = field.readonly || field.live || !existing ? String(field.value ?? '') : control.value;
        if (field.type === 'select') {
          const choices = (field.choices ?? []).map(choice => [String(choice.id), choice.label]);
          const old = Array.from(control.options, option => [option.value, option.textContent]);
          if (JSON.stringify(old) !== JSON.stringify(choices)) {
            control.replaceChildren(...choices.map(([value, textContent]) => node('option', { value, textContent })));
          }
          const selection = choices.some(([id]) => id === value) ? value : choices[0]?.[0] ?? '';
          if (control.value !== selection) control.value = selection;
        } else if (field.type === 'checkbox') {
          control.checked = Boolean(field.value);
        } else if (control.value !== value) {
          control.value = value;
        }
        showValue(field, control);
      }
    }

    async function chooseFile() {
      const selected = file.files[0];
      if (!selected) return;
      const ticket = ++generation;
      revision++;
      reading = true;
      setStatus('Reading save file…');
      try {
        if (selected.size > 8 * 1024 * 1024) throw new Error();
        const code = (await selected.text()).trim();
        if (ticket !== generation) return;
        const result = await submit('session.checkFile', undefined, { code });
        if (ticket !== generation) return;
        if (result?.status !== 'ok') throw new Error();
        controls.get('code').value = code;
        dirty = true;
        setStatus('Save file ready. Choose Load to replace your current worlds.');
      } catch {
        if (ticket !== generation) return;
        controls.get('code').value = '';
        setStatus('That file is not a valid Brasswake save. Choose another file or paste a code.');
      } finally {
        if (ticket === generation) reading = false;
      }
    }

    async function copy() {
      const code = controls.get('code');
      if (!code?.readOnly) return { status: 'rejected', reason: 'Save code is unavailable.' };
      try {
        await code.ownerDocument.defaultView.navigator.clipboard.writeText(code.value);
        setStatus('Save code copied.');
      } catch {
        if (!root) return { status: 'stale' };
        code.focus();
        code.select();
        setStatus('Save code selected. Use your device’s Copy command.');
      }
      return { status: 'ok' };
    }

    function suspend() {
      active = false;
      stopPreview?.();
      stopPreview = undefined;
    }

    function resume() {
      active = true;
      if (canvas && !stopPreview) stopPreview = host.preview(canvas, previewStatus, entry, read);
    }

    function mount(container) {
      root = container;
      const model = describe();
      const layout = node('div', { className: 'menu-session-form' });
      layout.dataset.sessionLayout = model.layout ?? 'standard';
      root.append(layout);
      if (model.saveStatus) {
        saveStatus = node('p', { className: 'menu-session-save-status' });
        saveStatus.setAttribute('role', 'status');
        layout.append(saveStatus);
      }
      if(model.offline){
        offlineStatus=node('p');
        offlineStatus.setAttribute('role','status');
        offlineStatus.dataset.sessionOfflineStatus='';
        offlineProgress=node('progress');
        offlineProgress.setAttribute('aria-label','Offline download progress');
        layout.append(offlineStatus,offlineProgress);
      }
      if (model.file) {
        file = node('input', { id: id + '-file', type: 'file', accept: '.txt,text/plain' });
        file.addEventListener('change', chooseFile);
        const row = node('div', { className: 'menu-session-field' });
        row.dataset.sessionControl = 'file';
        row.append(node('label', { className: 'menu-session-label', htmlFor: file.id, textContent: 'Choose a save file' }), file);
        layout.append(row);
      }
      if (model.preview) {
        canvas = node('canvas', { width: 360, height: 360 });
        canvas.dataset.sessionPreview = '';
        canvas.setAttribute('aria-label', 'Your moving character preview');
        previewStatus = node('p', { textContent: 'Loading preview…' });
        previewStatus.setAttribute('role', 'status');
        const preview = node('div', { className: 'menu-session-preview' });
        preview.append(canvas, previewStatus);
        bodyFields = node('div', { className: 'menu-session-body' });
        layout.append(bodyFields, preview);
      }
      fields = node('div', { className: 'menu-session-fields' });
      status = node('p', { id: id + '-status' });
      status.setAttribute('role', 'status');
      layout.append(fields, status);
      update();
      resume();
    }

    function requestExit() {
      if (describe().protectDraft && (dirty || reading)) {
        return { status: 'confirm', key: id + '-' + revision, reason: 'Discard your unsaved entries?' };
      }
    }

    function dispose() {
      suspend();
      generation++;
      controls.clear();
      outputs.clear();
      groups.clear();
      root = fields = bodyFields = status = canvas = previewStatus = file = offlineStatus = offlineProgress = saveStatus = undefined;
    }

    return { id, mount, suspend, resume, requestExit, dispose, read, update, copy, setStatus };
  }

  return { create };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = MenuSessionForms;
