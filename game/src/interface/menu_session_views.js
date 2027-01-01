/* Projects scoped startup, account and settings data into the session provider. */
const MenuSessionViews = (() => {
  const action = (name, label, targetId, enabled = true, reason) => ({
    id: 'session.' + name, label, targetId, enabled, reason
  });
  const row = (name, id, label, note, enabled = true, reason, group) => ({
    actionId: 'session.' + name, id, label, note, enabled, reason, group
  });
  const text = (id, label, value = '', options = {}) => ({ id, label, value, type: 'text', ...options });
  const select = (id, label, value, choices) => ({ id, label, value, choices, type: 'select' });
  const range = (id, label, value, min, max, unit, group) => ({
    id, label, value, min, max, unit, group, type: 'range', live: true
  });
  const toggle = (id, label, value, group) => ({ id, label, value, group, type: 'checkbox', live: true });
  const choices = pairs => pairs.map(([id, label]) => ({ id, label }));
  const form = (fields, options = {}) => ({ fields, ...options });

  function roster(data) {
    if (data.blocked) return {title:'Brasswake', blocked:true, message:data.entryStatus};
    const loadingReason = data.busy ? 'World is loading.' : undefined;
    return {
      title: 'Brasswake',
      subtitle: data.versionBadge,
      activeWorld: data.worldId,
      sectionCounts: data.sectionCounts,
      actionLayout: 'list',
      summary: 'The same lands, with a separate story and saves.',
      note: 'Characters in this world share houses, storage, named finds and learned commands. Each keeps their own bank.',
      message: data.entryStatus,
      rows: data.slots.map(slot => ({
        ...row(slot.uid ? 'play' : 'new', slot.uid ?? slot.id,
          slot.uid ? slot.name : 'New character', [slot.role, slot.detail].filter(Boolean).join(' · '), !data.busy && !slot.reason, slot.reason ?? loadingReason),
        slotRole: slot.main ? 'main' : 'supporting',
        selected: slot.selected
      })),
      actions: [
        ...(data.retry ? [action('retry', 'Try again')] : []),
        ...(data.soundSettings ? [action('soundSettings', 'Sound settings', undefined, !data.busy, loadingReason)] : []),
        action('saves', 'Your saves'), action('offline', 'Offline play'),
        action('practiceMode', 'Developer mode'),
        action('crashTesting', 'Crash testing'),
        ...(data.slots.some(slot => slot.uid) ? [action('deletePicker', 'Delete a character')] : []),
        action('deleteWorld', 'Delete this world', data.worldId, !data.busy, loadingReason)
      ]
    };
  }

  const crashFields = data => data.crashReport ? [
    text('crashReport', 'Crash report', data.crashReport, {type:'textarea',readonly:true})
  ] : [];

  function settings(data) {
    const sound = [
      toggle('mu', 'Music', !!data.sound.mu, 'sound'),
      range('muVolume', 'Music volume', data.sound.muVolume, 0, 100, '%', 'sound'),
      toggle('fx', 'Effects', !!data.sound.fx, 'sound'),
      range('fxVolume', 'Effects volume', data.sound.fxVolume, 0, 100, '%', 'sound')
    ];
    const soundGroup = { id: 'sound', label: data.soundWarning ? 'Sound · ' + data.soundWarning : 'Sound' };
    if (data.soundOnly) return {
      summary: 'To play without sound on this browser, turn off Music and Effects.',
      form: form(sound, { layout: 'settings', groups: [soundGroup] })
    };
    const rows = [];
    const session = (id, label) => row(id, id, label, undefined, true, undefined, 'Session');
    if (!data.practice) rows.push(session('saves', 'Your saves'), session('offline', 'Offline play'));
    if (data.equipment) rows.push(session('equipment', 'Equipment and skills'));
    if (!data.practice) rows.push(session('characters', 'Return to characters'));
    if (data.frameTiming) rows.push(row('frameReport', 'frame-report',
      data.recording ? 'Stop and copy report' : 'Start recording', undefined, true, undefined, 'Diagnostics'));
    const fields = [
      { ...select('units', 'Weight units', data.units,
        choices([['imperial', 'Pounds and ounces'], ['metric', 'Grams and kilograms']])),
        live: true, choiceTarget: true },
      ...sound,
      toggle('brighterNights', 'Brighter nights', !!data.brighterNights, 'environment'),
      toggle('reducedEffects', 'Reduced visual effects', !!data.reducedEffects, 'environment'),
      ...data.reveal.map(control => range(control.id, control.label, control.value, control.min, control.max,
        control.unit, 'visibility')),
      toggle('passageGuides', 'Door and stair guides', data.passageGuides !== false, 'visibility')
    ];
    if (!data.practice) {
      rows.push(row('crashReport', 'crash-report', 'Copy crash report', undefined, true, undefined, 'Diagnostics'));
      fields.push(...crashFields(data));
    }
    if (data.frameReport) fields.push(text('report', 'Frame timing report', data.frameReport, {
      type: 'textarea', readonly: true
    }));
    return {
      summary: data.context,
      subtitle: data.versionBadge,
      form: form(fields, { layout: 'settings', saveStatus: data.saveStatus, groups: [
        soundGroup, { id: 'environment', label: 'Environment' }, { id: 'visibility', label: 'Character visibility' }
      ] }),
      listKind: 'catalogue', rows
    };
  }

  function view(pageId, data) {
    if (!data) return null;
    switch (pageId) {
      case 'session.champion':
        return {
          subtitle: 'The Trials are won',
          portrait: data.artwork ? 'session-champion' : undefined,
          details: [
            'The council enters your eighth mark and restores Tallyport’s seat. Odalys had worried about sending another pupil into danger. As the clerk reads out your name, she gets to her feet in the gallery and claps.',
            'Tallyport has a voice on the council again. The harbor tower is still open if you want to follow Ilva’s travels.',
            data.journal >= 8 ? 'You have all eight pages of Ilva’s journal.' :
              `You have found ${data.journal} of the 8 pages of Ilva’s journal. The rest are still out along the road.`,
            'You have passed examinations in reading, filtering, grouping, joining, and changing records. You can revisit the lessons whenever you need a reminder. Learning continues after the Trials.',
            `Queries run · ${data.queries}\nSkills at Grandmaster · ${data.grandmasters} of ${data.skills}\nNamed rares found · ${data.rares} of ${data.totalRares}`
          ].join('\n\n'),
          note: 'The world stays open.',
          actions: [action('carryOn', 'Carry on')]
        };
      case 'start.world': return roster(data);
      case 'start.character':
        return {
          summary: [data.worldLabel, data.role].filter(Boolean).join(' · '),
          form: form([text('name', 'Name', data.name, { maxLength: 16 }),
            { id: 'path', label: 'Class', value: data.path ?? '', type: 'buttons', choices: data.paths }],
          { layout: 'details', protectDraft: true }),
          actions: [action('appearance', 'Next')]
        };
      case 'start.appearance':
        return { form: form([
          select('body', 'Body', data.body, choices([[0, 'Male'], [1, 'Female']])),
          select('skinTone', 'Skin tone', data.skinTone, data.skinTones),
          select('hairstyle', 'Hair style', data.hairstyle, data.hairstyles[data.body]),
          select('hc', 'Hair color', data.hc, data.hairColors),
          ...(data.weapon ? [select('weapon', 'Starting weapon', data.weapon,
            choices([['swords','Sword · Skill 40'],['axes','Axe · Skill 40'],['maces','Mace · Skill 40'],['archery','Bow · Skill 40']]))] : [])
        ], { layout: 'appearance', preview: true, hairstyles: data.hairstyles }),
          actionLayout: 'list',
          actions: [
            action('turn', 'Turn left', 'left'), action('walk', data.moving ? 'Stand' : 'Walk'),
            action('turn', 'Turn right', 'right'), action('begin', 'Begin')
          ]
        };
      case 'start.delete':
        return { rows: data.slots.filter(slot => slot.uid).map(slot =>
          row('deleteCharacter', slot.uid, slot.name, slot.role)) };
      case 'start.delete.warning':
        return {
          title: 'Delete ' + data.label + '?',
          summary: data.consequences,
          note: 'This cannot be undone. Back up your save first if you want a copy.',
          actions: [action('backup', 'Back up save'), action('verify', 'Continue to verification', data.ticketId), action('cancelDelete', 'Cancel')]
        };
      case 'start.delete.verify':
        return {
          summary: 'Type ' + data.phrase + ' exactly to confirm this deletion.',
          form: form([text('phrase', 'Confirmation')]),
          actions: [action('delete', 'Permanently delete ' + data.kind, data.ticketId), action('cancelDelete', 'Cancel')]
        };
      case 'settings': return settings(data);
      case 'settings.offline':
        return {
          summary: data.versions, note: data.note, form: form(crashFields(data), { offline: { title:data.title, bytes:data.bytes, total:data.total, busy:data.busy } }), actions: [
            ...(data.refreshOnline && !data.disabled ? [action('download', 'Save and refresh', 'refresh')] : []),
            ...(data.show ? [action('download', data.label, data.reopen ? 'open' : undefined, !data.disabled,
              data.disabled ? data.note : undefined)] : []),
            action('offlineHelp', 'How it works'), action('crashReport','Copy crash report')
          ]
        };
      case 'settings.offline.help':
        return {
          summary: 'Download the game while connected. Wait for “Ready for offline play” before leaving Wi-Fi. Small updates download automatically. Large updates and limited connections need your tap. Updates open the next time you start the game.',
          note: 'On iPhone, use Safari’s Share menu to add the game to your Home Screen. Open that icon and download the offline copy there. Test reopening it in airplane mode with Wi-Fi off before leaving.'
        };
      case 'settings.saves':
        return {
          summary: data.status, actions: data.blocked ? [action('backup', 'Back up progress from this tab')] : [
            ...(data.conflict ? [action('conflict', 'Choose saved version')] : []),
            action('save', 'Save now'), action('backup', 'Back up save'), action('import', 'Load save')
          ]
        };
      case 'settings.saves.backup':
        return {
          summary: data.copies?.length
            ? 'Save file exports your current progress. Choose a dated copy for an earlier version, then use Load save to restore it.'
            : 'Progress saves automatically on this device. Keep a copy to restore it later.',
          form: form([]),
          actions: [action('saveFile', 'Save file'), action('copyPage', 'Show save code'),
            ...(data.copies || []).map(at=>action('priorFile','Before update · '+new Date(at).toLocaleString(),'prior-'+at))]
        };
      case 'settings.saves.code':
        return {
          summary: 'Loading this code restores all three worlds, their characters and houses.',
          form: form([text('code', 'Save code', data.code, { type: 'textarea', readonly: true })]),
          actions: [action('copy', 'Copy')]
        };
      case 'settings.saves.import':
        return {
          summary: 'Loading a save replaces all three worlds, their characters and houses.',
          form: form([text('code', 'Save code', '', { type: 'textarea' })], { file: true, protectDraft: true }),
          actions: [action('load', 'Load')]
        };
      case 'settings.saves.conflict':
        return {
          summary: 'This device and your account have different progress. Back up both versions before choosing.',
          actions: [
            action('cloudBackup', 'Back up this device', 'local'), action('cloudBackup', 'Back up account', 'remote'),
            action('cloudChoose', 'Continue this device', 'local'), action('cloudChoose', 'Continue account', 'remote')
          ]
        };
      case 'settings.saves.recovery':
        return {
          summary: data.blocked ? data.message : 'Brasswake could not read the save on this device.',
          actions: [
            ...(data.rawBackup ? [action('rawBackup', 'Back up stored save')] : []),
            ...(data.exportProgress ? [action('saveFile', 'Back up progress from this tab')] : []),
            ...(!data.blocked && data.rawBackup ? [action('import', 'Load a v10 backup')] : []),
            action('practiceMode', 'Developer mode')
          ]
        };
      case 'dev.practice':
        return {
          summary: 'Try an activity with a temporary character. Progress clears when you leave.',
          message: data.message,
          form: form([text('filter', 'Find an activity', '', { type: 'search' })], { layout: 'practice' }),
          practiceGroups: data.groups.map(group => ({
            id: group.id, label: group.label,
            rows: group.scenarios.map(scenario => row('scenario', scenario.id, scenario.label))
          })),
          actions: [action('practiceExit', 'Exit to title')]
        };
      case 'dev.practice.options':
        return {
          title: data.label, summary: data.description,
          form: form((data.options ?? []).map(option => select(option.id, option.label,
            option.value ?? option.choices[0]?.id, option.choices))),
          actions: [action('practiceStart', 'Start practice', data.id)]
        };
      default: return null;
    }
  }

  return { view };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = MenuSessionViews;
