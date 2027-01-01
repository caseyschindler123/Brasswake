/* Map workspaces and travel choices. Fare and movement stay with their current game owners. */
const MenuTravel = (() => {
  function mapStock(facts) {
    if (facts.stock) return facts;
    const { chart, atlas, r, regionName } = facts;
    const reason = quote => ({ owned: 'Already owned.', maps: 'Collect all eight regional maps.',
      gold: 'Not enough gold in your purse.' })[quote.reason];
    return {
      ...facts,
      stock: chart ? [{ id: 'region-' + r, name: regionName + ' map', price: chart.cost,
        owned: chart.reason === 'owned', reason: reason(chart) }] : [],
      atlas: atlas ? { id: 'grand-atlas', note: 'Grand Atlas · ' + atlas.cost.toLocaleString('en-US') + ' gold',
        reason: reason(atlas) } : null
    };
  }

  function create(host) {
    const map = [
      ['map', 'Map', ['map', 'guide-sketch', 'regionmap'], ['M025', 'M027', 'M028', 'M029']],
      ['map.chart', 'Regional chart', ['regionchart'], ['M034']],
      ['map.atlas', 'Grand Atlas', ['homeatlas', 'atlasdisplay'], ['M032']],
      ['map.hunting', 'Hunting directory', ['hunt-directory'], ['M035']]
    ];
    return host.bind('I', [
      ...map.map(([id, title, entryPoints, fixtures]) => ({
        id, title, entryPoints, fixtures, family: id === 'map.hunting' ? 'fieldGuide' : 'activity',
        states: ['available', 'empty', 'locked'], slots: id === 'map.hunting' ? [] : ['workspace'],
        actions: [['destination', 'Open destination'], ['waypoint', 'Set waypoint'],
          ['discipline', 'Choose hunting discipline'], ['hunt', 'Mark hunting ground']],
        project(live) {
          return { title: live.title, subtitle: id === 'map' ? undefined : live.regionName, summary: live.description ?? live.advice,
            note: live.note, workspace: live.workspace, workspaceLabel: live.workspaceLabel, listKind: 'catalogue',
            actionLayout: 'list',
            rows: (live.sites ?? []).map(site => ({
              id: site.id, label: site.name, icon: site.icon, note: [site.kind, site.danger, site.quarry?.join(', '), site.detail].filter(Boolean).join(' · '),
              enabled: !site.reason && !site.active, reason: site.reason ?? (site.active ? 'Waypoint set.' : undefined),
              actionId: id === 'map.hunting' ? 'hunt' : 'destination'
            })),
            actions: [
              ...(live.disciplines ?? []).map(choice => ({ id: 'discipline', targetId: choice.id,
                label: [choice.label, choice.equipped ? 'Equipped' : '', choice.selected ? 'Selected' : '']
                  .filter(Boolean).join(' · ') })),
              ...(live.waypoint ? [{ id: 'waypoint', targetId: live.waypoint.id,
                label: live.waypoint.active ? 'Clear waypoint' : 'Set waypoint' }] : [])
            ] };
        }
      })),
      {
        id: 'map.location', title: 'Location', family: 'report', slots: ['workspace'],
        entryPoints: ['map-location', 'landmark', 'poi', 'roadsign'], fixtures: ['M026', 'M030'],
        states: ['available', 'empty'], actions: [],
        project(live) {
          return { title: live.signType ? ServicePlaces.types[live.signType]?.name||live.title : live.title, subtitle: live.signType?undefined:live.regionName, summary: live.signType ? undefined : live.description,
            workspace: live.signType && { id: JSON.stringify([live.signType,live.title,live.description]), atSummary:true,
              mount(slot){
                const doc=slot.ownerDocument, board=doc.createElement("span"), legend=doc.createElement("span");
                board.className="shop-placard";
                const name=doc.createElement('strong');
                name.textContent=live.title.replace(/^Bank · /,'');
                legend.append(name);
                for(const offer of live.offerings||[live.description]){
                  const line=doc.createElement('span');
                  line.textContent=offer;
                  legend.append(line);
                }
                const marks=doc.createElement('span');
                marks.className='shop-marks';
                for(const kind of live.signTypes?.length?live.signTypes:[live.signType])
                  marks.append(ServicePlaces.image(doc,kind));
                board.append(marks,legend);
                slot.replaceChildren(board);
              },dispose(){} },
            note: live.note, listKind: live.rows?.length ? 'catalogue' : undefined, rows: live.rows };
        }
      },
      {
        id: 'map.document', title: 'Map document', family: 'report',
        entryPoints: ['bagregionalmap', 'baggrandatlas'], fixtures: ['map.document'],
        states: ['owned', 'unplaced'], slots: ['dock'], actions: [['read-survey', 'Read map', 'primary']],
        project(live) {
          return { title: live.title, summary: live.description, detailIcon: live.icon,
            dock: live.surveyId ? { actions: [{ id: 'read-survey', targetId: live.surveyId }] } : undefined };
        }
      },
      {
        id: 'map.cartographer', title: 'Cartographer', family: 'merchant', entryPoints: ['cartographer'], fixtures: ['M033'],
        states: ['stock', 'owned', 'locked'], actions: [['chart', 'Inspect chart'], ['buy-chart', 'Buy chart'],
          ['buy-atlas', 'Buy Grand Atlas', 'primary'], ['service', 'Open service'],
          ['consult', 'Consult chart'], ['hunt', 'Where can I hunt?']], slots: ['dock'],
        project(live, entry) {
          const offers = mapStock(live);
          return { title: live.name, subtitle: 'Cartographer', listKind: 'catalogue', priceLabel: 'Price',
            balance: Number.isSafeInteger(live.gold) ? { label: 'Purse', amount: live.gold } : undefined,
            rows: offers.stock.map(chart => ({ id: chart.id, label: chart.name, icon: chart.icon, price: chart.price,
              note: chart.owned ? 'Owned' : chart.note, actionId: 'buy-chart', detailsActionId: 'chart',
              enabled: !chart.owned && !chart.reason, reason: chart.owned ? 'Already owned.' : chart.reason })),
            actionLayout: 'list',
            actions: [
              ...(live.r ? [{ id: 'consult', targetId: String(live.r) }] : []),
              ...(live.hunting ? [{ id: 'hunt', targetId: String(live.r) }] : []),
              ...host.services(entry).map(service => ({ id: 'service', targetId: service.id,
                label: service.label, icon: service.icon, enabled: service.enabled, reason: service.reason }))
            ],
            dock: offers.atlas ? { summary: offers.atlas.note, actions: [{ id: 'buy-atlas', targetId: offers.atlas.id,
              enabled: !offers.atlas.reason, reason: offers.atlas.reason }] } : undefined };
        },
        run(id, target, entry, live) {
          return id === 'service' ? host.performService(target, entry) : host.command(id, target, entry, live);
        }
      },
      {
        id: 'travel.ferry', title: 'Ferry', family: 'directory', entryPoints: ['ferry'], fixtures: ['M031'],
        states: ['available', 'unavailable'], actions: [
          ['board', 'Board ferry', 'primary'], ['stay-ashore', 'Stay ashore']
        ],
        project(live) {
          const { trip } = live;
          const fare = trip?.cost
            ? 'The fare is ' + trip.cost.toLocaleString('en-US') + ' gold.'
            : 'It’s a free crossing.';
          return {
            title: live.name ?? 'Ferryman', layout: 'sheet', surface: 'conversation', actionLayout: 'choices',
            summary: trip ? 'I can take you to ' + trip.name + ' whenever you’re ready. ' + fare : live.reason,
            actions: trip ? [
              { id: 'board', targetId: trip.ticket, label: 'Board for ' + trip.name,
                enabled: !trip.reason, reason: trip.reason },
              { id: 'stay-ashore', targetId: trip.ticket }
            ] : []
          };
        }
      }
    ]);
  }

  return { create };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = MenuTravel;
