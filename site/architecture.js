(() => {
  const explorer = document.querySelector('[data-architecture]');
  if (!explorer) return;

  const graph = explorer.querySelector('.tree-graph');
  const edges = [...explorer.querySelectorAll('[data-connection]')];
  const nodes = [...explorer.querySelectorAll('[data-node]')];
  const notes = [...explorer.querySelectorAll('[data-component]')];
  const empty = explorer.querySelector('.component-empty');
  const filters = [
    ...explorer.querySelectorAll('input[name="architecture-category"]'),
  ];
  const status = explorer.querySelector('.filter-status');
  const noCategories = explorer.querySelector('.tree-empty');
  const lines = explorer.querySelector('.tree-lines');
  const sections = [...graph.querySelectorAll('.tree-section')];
  const descriptions = [
    ...explorer.querySelectorAll('[aria-label="Diagram connections"] li'),
  ];
  const basePositions = Object.fromEntries(
    nodes.map((node) => [
      node.dataset.node,
      {
        x: Number(node.dataset.x),
        y: Number(node.dataset.y),
      },
    ]),
  );
  const originalRoutes = new Map(
    edges.map((edge) => [
      edge,
      {
        d: edge.querySelector('path').getAttribute('d'),
        label: edge.querySelector('.edge-label')?.getAttribute('transform'),
      },
    ]),
  );
  // Paint labels above every route, while retaining their edge association.
  const edgeLabels = new Map(
    edges.map((edge) => [edge, edge.querySelector('.edge-label')]),
  );
  const labelLayer = document.createElementNS(
    'http://www.w3.org/2000/svg',
    'g',
  );
  labelLayer.setAttribute('class', 'tree-labels');
  lines.append(labelLayer);
  edgeLabels.forEach((label) => {
    if (label) labelLayer.append(label);
  });
  let activeNode = null;
  let origin = null;
  const motionPreference = window.matchMedia(
    '(prefers-reduced-motion: reduce)',
  );
  const compactViewport = window.matchMedia('(min-width: 861px)');
  const mobileViewport = window.matchMedia('(max-width: 860px)');
  const mobileView = explorer.querySelector('.mobile-architecture');
  const mobilePaths = mobileView.querySelector('.mobile-paths');
  const mobileComponents = mobileView.querySelector('.mobile-components');
  const mobilePanels = new Map();
  const mobileCards = new Map();
  let mobileCategory = 'hosting';

  const mobileOrder = {
    hosting: ['ovh', 'ubuntu', 'k3s', 'apps', 'landing', 'mahjong', 'poker', 'wallet', 'traefik', 'prometheus', 'grafana'],
    delivery: ['git', 'actions', 'ghcr', 'terraform', 'argocd', 'k3s'],
    traffic: ['visitors', 'cloudflare', 'traefik', 'apps'],
    monitoring: ['k3s', 'mahjong', 'traefik', 'cloudflare', 'prometheus', 'grafana'],
  };
  const nodeById = new Map(nodes.map((node) => [node.dataset.node, node]));
  const noteById = new Map(notes.map((note) => [note.dataset.component, note]));
  const nodeName = (id) => nodeById.get(id).querySelector('.node-name').textContent.trim();

  function showMobileCategory(category) {
    mobileCategory = category;
    mobilePaths.querySelectorAll('button').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.category === category));
    });
    mobilePanels.forEach((panel, key) => { panel.hidden = key !== category; });
  }

  // Share topology with the map; use purpose-first copy in the narrow view.
  filters.forEach((filter) => {
    const category = filter.value;
    const label = filter.closest('label').querySelector('span:last-child').textContent.trim();
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.category = category;
    button.textContent = label;
    button.setAttribute('aria-controls', `mobile-path-${category}`);
    button.addEventListener('click', () => showMobileCategory(category));
    mobilePaths.append(button);

    const panel = document.createElement('section');
    panel.id = `mobile-path-${category}`;
    panel.setAttribute('aria-label', label);
    panel.className = 'mobile-path';
    const connections = edges.filter((edge) => edge.dataset.connection === category);
    const ids = new Set(connections.flatMap((edge) => [edge.dataset.from, edge.dataset.to]));
    const count = document.createElement('p');
    count.className = 'mobile-path-count';
    count.textContent = `${ids.size} components · ${connections.length} connections`;
    panel.append(count);

    mobileOrder[category].filter((id) => ids.has(id)).map((id) => nodeById.get(id)).forEach((node) => {
      const id = node.dataset.node;
      const note = noteById.get(id);
      const card = document.createElement('details');
      card.className = 'mobile-component';
      card.setAttribute('name', `architecture-${category}`);
      const summary = document.createElement('summary');
      const title = document.createElement('span');
      const name = document.createElement('strong');
      name.textContent = nodeName(id);
      const purpose = document.createElement('span');
      purpose.className = 'mobile-purpose';
      purpose.textContent = node.querySelector('.node-kind').textContent;
      title.append(name, purpose);
      const plus = document.createElement('span');
      plus.className = 'mobile-component-toggle';
      plus.setAttribute('aria-hidden', 'true');
      summary.append(title, plus);
      card.append(summary);
      const body = document.createElement('div');
      body.className = 'mobile-component-body';
      const list = document.createElement('ul');
      list.className = 'mobile-connections';
      const relationships = new Map();
      connections.filter((edge) => edge.dataset.from === id || edge.dataset.to === id).forEach((edge) => {
        const outgoing = edge.dataset.from === id;
        const other = outgoing ? edge.dataset.to : edge.dataset.from;
        const verb = outgoing ? edge.dataset.outgoing : edge.dataset.incoming;
        if (!relationships.has(verb)) relationships.set(verb, new Set());
        relationships.get(verb).add(other);
      });
      relationships.forEach((targets, verb) => {
        const item = document.createElement('li');
        const relation = document.createElement('span');
        relation.textContent = verb;
        const links = document.createElement('div');
        links.className = 'mobile-connection-targets';
        targets.forEach((other) => {
          const target = document.createElement('button');
          target.type = 'button';
          target.textContent = nodeName(other);
          target.setAttribute('aria-label', `${verb} ${nodeName(other)}`);
          target.addEventListener('click', () => openMobileComponent(other));
          links.append(target);
        });
        item.append(relation, links);
        list.append(item);
      });
      body.append(list, note.querySelector('.detail-links').cloneNode(true));
      card.append(body);
      mobileCards.set(`${category}:${id}`, card);
      panel.append(card);
    });
    mobilePanels.set(category, panel);
    mobileComponents.append(panel);
  });
  showMobileCategory(mobileCategory);
  mobileView.hidden = false;

  function openMobileComponent(id) {
    if (!mobileCards.has(`${mobileCategory}:${id}`)) {
      const category = filters.find((filter) => mobileCards.has(`${filter.value}:${id}`))?.value;
      if (!category) return;
      showMobileCategory(category);
    }
    const card = mobileCards.get(`${mobileCategory}:${id}`);
    card.open = true;
    card.querySelector('summary').focus({ preventScroll: true });
    card.scrollIntoView({ block: 'nearest', behavior: motionPreference.matches ? 'auto' : 'smooth' });
  }
  const runningAnimations = new Set();
  const motionTiming = { exit: 140, enter: 220, move: 260 };
  let filterRevision = 0;

  function stopAnimations() {
    runningAnimations.forEach((animation) => animation.cancel());
    runningAnimations.clear();
    graph.removeAttribute('aria-busy');
  }

  function animate(element, frames, duration) {
    const animation = element.animate(frames, {
      duration,
      easing: 'ease-out',
      fill: 'both',
    });
    runningAnimations.add(animation);
    const label = edgeLabels.get(element);
    if (label) {
      const companion = label.animate(frames, {
        duration,
        easing: 'ease-out',
        fill: 'both',
      });
      runningAnimations.add(companion);
      companion.finished.catch(() => {});
    }
    return animation;
  }

  async function waitForAnimations(animations) {
    await Promise.all(
      animations.map((animation) => animation.finished.catch(() => {})),
    );
  }

  async function transitionFilters() {
    const revision = ++filterRevision;
    stopAnimations();
    if (mobileViewport.matches || motionPreference.matches || typeof graph.animate !== 'function') {
      applyFilters();
      return;
    }

    const selected = new Set(
      filters.filter((input) => input.checked).map((input) => input.value),
    );
    const nextNodes = new Set();
    edges.forEach((edge) => {
      if (selected.has(edge.dataset.connection)) {
        nextNodes.add(edge.dataset.from);
        nextNodes.add(edge.dataset.to);
      }
    });
    const previous = new Map(
      nodes
        .filter((node) => !node.hidden)
        .map((node) => [node, node.getBoundingClientRect()]),
    );
    const exits = [];
    graph.setAttribute('aria-busy', 'true');
    previous.forEach((_, node) => {
      if (!nextNodes.has(node.dataset.node)) {
        exits.push(
          animate(
            node,
            [
              {
                opacity: getComputedStyle(node).opacity,
                transform: 'translateY(0)',
              },
              { opacity: 0, transform: 'translateY(-4px)' },
            ],
            motionTiming.exit,
          ),
        );
      }
    });
    // Fade old routes before changing their geometry, rather than morphing lines.
    edges
      .filter((edge) => !edge.hasAttribute('hidden'))
      .forEach((edge) => {
        exits.push(
          animate(
            edge,
            [{ opacity: getComputedStyle(edge).opacity }, { opacity: 0 }],
            motionTiming.exit,
          ),
        );
      });
    await waitForAnimations(exits);
    if (revision !== filterRevision) return;

    applyFilters();
    exits.forEach((animation) => {
      animation.cancel();
      runningAnimations.delete(animation);
    });
    const entries = [];
    nodes
      .filter((node) => !node.hidden)
      .forEach((node) => {
        const before = previous.get(node);
        if (!before) {
          entries.push(
            animate(
              node,
              [
                { opacity: 0, transform: 'translateY(4px)' },
                {
                  opacity: getComputedStyle(node).opacity,
                  transform: 'translateY(0)',
                },
              ],
              motionTiming.enter,
            ),
          );
          return;
        }
        const after = node.getBoundingClientRect();
        const dx = before.left - after.left,
          dy = before.top - after.top;
        if (dx || dy) {
          entries.push(
            animate(
              node,
              [
                { transform: `translate(${dx}px, ${dy}px)` },
                { transform: 'translate(0, 0)' },
              ],
              motionTiming.move,
            ),
          );
        }
      });
    edges
      .filter((edge) => !edge.hasAttribute('hidden'))
      .forEach((edge) => {
        entries.push(
          animate(
            edge,
            [{ opacity: 0 }, { opacity: getComputedStyle(edge).opacity }],
            motionTiming.enter,
          ),
        );
      });
    await waitForAnimations(entries);
    if (revision === filterRevision) stopAnimations();
  }

  motionPreference.addEventListener('change', () => {
    if (!motionPreference.matches) return;
    // Honor a preference change immediately, even halfway through a transition.
    filterRevision++;
    stopAnimations();
    applyFilters();
  });

  function selectNode(id, trigger = null) {
    activeNode = id;
    if (trigger) origin = trigger;
    const connected = new Set([id]);
    edges.forEach((edge) => {
      const related =
        !edge.hasAttribute('hidden') &&
        (edge.dataset.from === id || edge.dataset.to === id);
      edge.classList.toggle('is-related', related);
      edgeLabels
        .get(edge)
        ?.classList.toggle('is-muted', id !== null && !related);
      if (related) {
        connected.add(edge.dataset.from);
        connected.add(edge.dataset.to);
      }
    });
    graph.classList.toggle('has-selection', id !== null);
    nodes.forEach((node) => {
      const expanded = node.dataset.node === id;
      node.classList.toggle('is-related', connected.has(node.dataset.node));
      node.setAttribute('aria-expanded', String(expanded));
      node.querySelector('.node-prompt').firstChild.textContent = expanded
        ? 'Expanded '
        : 'Explore ';
      node.querySelector('.node-prompt span').textContent = expanded
        ? '−'
        : '+';
    });
    notes.forEach((note) => {
      note.hidden = note.dataset.component !== id;
    });
    empty.hidden = id !== null;
    fitExplorer();
    if (id && trigger && !mobileViewport.matches) revealExplorer();
  }

  function fitExplorer() {
    const viewport = graph.closest('.tree-scroll');
    if (mobileViewport.matches) {
      viewport.style.removeProperty('height');
      graph.style.removeProperty('transform');
      graph.style.removeProperty('margin-left');
      return;
    }
    const style = getComputedStyle(viewport);
    const horizontalPadding = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
    const verticalPadding = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
    const width = graph.offsetWidth;
    const height = graph.offsetHeight;
    const availableWidth = viewport.clientWidth - horizontalPadding;
    // Reserve space for filters and the description before fitting the whole model.
    const chromeHeight = explorer.offsetHeight - viewport.offsetHeight;
    const availableHeight = Math.max(80, window.innerHeight - 32 - chromeHeight - verticalPadding);
    const scale = Math.min(1, availableWidth / width, availableHeight / height);
    graph.style.transform = `scale(${scale})`;
    graph.style.marginLeft = `${Math.max(0, (availableWidth - width * scale) / 2)}px`;
    viewport.style.height = `${Math.ceil(height * scale + verticalPadding)}px`;
    viewport.scrollTop = 0;
    viewport.scrollLeft = 0;
  }

  function revealExplorer() {
    const bounds = explorer.getBoundingClientRect();
    // Only correct an obscured explorer. An immediate adjustment also cancels
    // native focus scrolling, so rapid node switching never queues page motion.
    const top = bounds.top < 15 ? bounds.top - 16
      : bounds.bottom > window.innerHeight - 15 ? bounds.bottom - window.innerHeight + 16
      : 0;
    if (top) window.scrollBy({ top, behavior: 'instant' });
  }

  function positionsFor(key) {
    const positions = structuredClone(basePositions);
    const update = (id, x, y) => {
      positions[id] = { x, y };
    };
    if (key.includes('monitoring')) {
      if (key === 'monitoring') {
        [
          ['k3s', 24, 36],
          ['mahjong', 24, 204],
          ['traefik', 24, 372],
          ['cloudflare', 24, 540],
          ['prometheus', 424, 288],
          ['grafana', 824, 288],
        ].forEach(([id, x, y]) => update(id, x, y));
      }
      return positions;
    }
    if (key === 'hosting') {
      [
        ['ovh', 24, 150],
        ['ubuntu', 224, 150],
        ['k3s', 424, 150],
        ['apps', 624, 70],
        ['traefik', 624, 280],
        ['landing', 824, 10],
        ['mahjong', 824, 150],
        ['poker', 824, 290],
        ['wallet', 824, 430],
        ['prometheus', 424, 320],
        ['grafana', 624, 440],
      ].forEach(([id, x, y]) => update(id, x, y));
    } else if (key === 'delivery') {
      [
        ['git', 24, 110],
        ['actions', 224, 110],
        ['ghcr', 424, 110],
        ['k3s', 824, 110],
        ['argocd', 624, 270],
        ['terraform', 424, 330],
      ].forEach(([id, x, y]) => update(id, x, y));
    } else if (key === 'traffic') {
      [
        ['visitors', 24, 60],
        ['cloudflare', 314, 60],
        ['traefik', 604, 60],
        ['apps', 894, 60],
      ].forEach(([id, x, y]) => update(id, x, y));
    } else if (key === 'delivery,hosting') {
      update('traefik', 552, 372);
    } else if (key === 'hosting,traffic') {
      ['visitors', 'cloudflare', 'traefik'].forEach((id) =>
        update(id, positions[id].x, 336),
      );
    }
    return positions;
  }

  function routeFor(edge, positions, key) {
    const from = edge.dataset.from;
    const to = edge.dataset.to;
    const a = positions[from];
    const b = positions[to];
    const original = originalRoutes.get(edge);
    if (key === 'monitoring') {
      return {
        'k3s:prometheus': {
          d: 'M168 94H264C344 94 344 310 424 310',
          label: 'translate(236 94)',
        },
        'mahjong:prometheus': {
          d: 'M168 262H264C344 262 344 334 424 334',
          label: 'translate(236 262)',
        },
        'traefik:prometheus': {
          d: 'M168 430H264C344 430 344 358 424 358',
          label: 'translate(236 430)',
        },
        'cloudflare:prometheus': {
          d: 'M168 598H264C344 598 344 382 424 382',
          label: 'translate(236 598)',
        },
        'prometheus:grafana': {
          d: 'M568 346H824',
          label: 'translate(696 346)',
        },
      }[`${from}:${to}`];
    }
    if (key.includes('monitoring')) return original;
    if (from === 'k3s' && ['prometheus', 'grafana'].includes(to)) {
      if (key !== 'hosting') return original;
      return to === 'prometheus'
        ? { d: 'M496 266V320' }
        : { d: 'M568 208C596 208 596 498 624 498' };
    }
    if (key === 'delivery,hosting,traffic') return original;
    if (from === 'actions' && to === 'git') {
      if (key !== 'delivery') return original;
      return {
        d: 'M296 110V84Q296 74 286 74H106Q96 74 96 84V110',
        label: 'translate(196 64)',
      };
    }
    if (from === 'git' && to === 'argocd') {
      if (key !== 'delivery') return original;
      return {
        d: 'M96 226V458Q96 468 106 468H686Q696 468 696 458V386',
        label: 'translate(260 468)',
      };
    }
    if (from === 'argocd' && to === 'k3s' && key !== 'delivery')
      return original;
    if (a.x === b.x) {
      const x = a.x + 72;
      const start = a.y + (b.y > a.y ? 116 : 0);
      const end = b.y + (b.y > a.y ? 0 : 116);
      return {
        d: `M${x} ${start}V${end}`,
        label: `translate(${x + 27} ${(start + end) / 2})`,
      };
    }
    const sx = a.x + 144,
      sy = a.y + 58,
      tx = b.x,
      ty = b.y + 58;
    const mid = (sx + tx) / 2;
    return {
      d: `M${sx} ${sy}C${mid} ${sy} ${mid} ${ty} ${tx} ${ty}`,
      label:
        Math.abs(tx - sx) < 80
          ? null
          : `translate(${mid} ${(sy + ty) / 2 - 12})`,
    };
  }

  // Compress vertical spacing only; text and line thickness stay unscaled.
  function scaleRoute(path, scale) {
    if (scale === 1) return path;
    return path.replace(/([MHVCQ])([^MHVCQ]*)/g, (_, command, values) => {
      const coordinates = values.match(/-?\d*\.?\d+/g).map(Number);
      return (
        command +
        coordinates
          .map((value, index) =>
            command === 'V' || (command !== 'H' && index % 2 === 1)
              ? value * scale
              : value,
          )
          .join(' ')
      );
    });
  }

  // Recheck after every filter/resize: labels keep a clear margin around
  // cards, headings, one another, and routes belonging to other connections.
  function placeLabels(width, height) {
    const padding = 3;
    const intersects = (a, b) =>
      a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
    const obstacles = [...nodes, ...sections]
      .filter((el) => !el.hidden)
      .map((el) => ({
        x: el.offsetLeft - padding,
        y: el.offsetTop - padding,
        w: el.offsetWidth + padding * 2,
        h: el.offsetHeight + padding * 2,
      }));
    const paths = new Map(
      edges
        .filter((edge) => !edge.hasAttribute('hidden'))
        .map((edge) => {
          const path = edge.querySelector('path'),
            length = path.getTotalLength(),
            points = [];
          for (let at = 0; at <= length; at += 2) {
            const point = path.getPointAtLength(at);
            points.push({ x: point.x, y: point.y });
          }
          return [edge, points];
        }),
    );
    const placed = [];
    [...edgeLabels]
      .sort(
        (a, b) =>
          Number(b[1]?.querySelector('rect').getAttribute('width') || 0) -
          Number(a[1]?.querySelector('rect').getAttribute('width') || 0),
      )
      .forEach(([edge, label]) => {
        if (!label || label.hasAttribute('hidden')) return;
        const [x, y] = label
          .getAttribute('transform')
          .match(/-?\d*\.?\d+/g)
          .map(Number);
        const bounds = label.querySelector('rect');
        const w = Number(bounds.getAttribute('width')),
          h = Number(bounds.getAttribute('height'));
        const candidates = [{ x, y }];
        paths
          .get(edge)
          .filter((_, index) => index % 4 === 0)
          .forEach((point) => {
            for (const dx of [0, -w / 2 + 6, w / 2 - 6]) {
              for (const dy of [0, -12, 12])
                candidates.push({ x: point.x + dx, y: point.y + dy });
            }
          });
        let best,
          bestScore = Infinity;
        for (const point of candidates) {
          const distance = (point.x - x) ** 2 + (point.y - y) ** 2;
          if (distance >= bestScore) continue;
          const box = {
            x: point.x - w / 2 - padding,
            y: point.y - h / 2 - padding,
            w: w + padding * 2,
            h: h + padding * 2,
          };
          if (
            box.x < 0 ||
            box.y < 0 ||
            box.x + box.w > width ||
            box.y + box.h > height
          )
            continue;
          const blocked =
            obstacles.some((other) => intersects(box, other)) ||
            placed.some((other) => intersects(box, other));
          if (blocked) continue;
          let crossings = 0;
          paths.forEach((points, other) => {
            if (
              other !== edge &&
              points.some(
                (p) =>
                  p.x >= box.x &&
                  p.x <= box.x + box.w &&
                  p.y >= box.y &&
                  p.y <= box.y + box.h,
              )
            )
              crossings++;
          });
          const score = crossings * 1000000 + distance;
          if (score < bestScore) {
            best = { point, box };
            bestScore = score;
          }
        }
        if (best) {
          label.setAttribute(
            'transform',
            `translate(${best.point.x} ${best.point.y})`,
          );
          placed.push(best.box);
        }
      });
  }

  function applyFilters() {
    const compact = compactViewport.matches;
    // Purpose sentences need full-height cards, including on laptop screens.
    const verticalScale = 1;
    explorer.classList.toggle('is-compact', compact);
    graph.style.setProperty('--node-height', `${116 * verticalScale}px`);
    const selected = new Set(
      filters.filter((input) => input.checked).map((input) => input.value),
    );
    const key = [...selected].sort().join(',');
    const positions = positionsFor(key);
    const visible = new Set();
    let connectionCount = 0;
    edges.forEach((edge, index) => {
      const show = selected.has(edge.dataset.connection);
      edge.toggleAttribute('hidden', !show);
      descriptions[index].hidden = !show;
      edgeLabels.get(edge)?.toggleAttribute('hidden', !show);
      if (!show) return;
      connectionCount++;
      visible.add(edge.dataset.from);
      visible.add(edge.dataset.to);
      const route = routeFor(edge, positions, key);
      edge
        .querySelector('path')
        .setAttribute('d', scaleRoute(route.d, verticalScale));
      const label = edgeLabels.get(edge);
      if (label) {
        label.toggleAttribute('hidden', !route.label);
        if (route.label) {
          const [x, y] = route.label.match(/-?\d*\.?\d+/g).map(Number);
          label.setAttribute(
            'transform',
            `translate(${x} ${y * verticalScale})`,
          );
        }
      }
    });
    nodes.forEach((node) => {
      const id = node.dataset.node;
      node.hidden = !visible.has(id);
      node.dataset.x = positions[id].x;
      node.dataset.y = positions[id].y * verticalScale;
      node.style.left = `${positions[id].x}px`;
      node.style.top = `${positions[id].y * verticalScale}px`;
    });
    const shown = [...visible].map((id) => positions[id]);
    const width = shown.length ? Math.max(...shown.map((p) => p.x + 168)) : 320;
    const height =
      key === 'delivery'
        ? 508
        : shown.length
          ? Math.max(...shown.map((p) => p.y + 146))
          : 180;
    graph.style.width = shown.length ? `${width}px` : '100%';
    graph.style.height = `${height * verticalScale}px`;
    lines.setAttribute('viewBox', `0 0 ${width} ${height * verticalScale}`);
    const captions = [
      [selected.has('hosting'), 24, 10],
      [selected.has('delivery'), 24, key === 'delivery' ? 34 : 157],
      [
        selected.has('delivery'),
        key === 'delivery' ? 424 : 376,
        key === 'delivery' ? 308 : 380,
      ],
      [
        selected.has('traffic'),
        24,
        key === 'traffic' ? 28 : key === 'hosting,traffic' ? 310 : 514,
      ],
    ];
    sections.forEach((section, index) => {
      const [show, x, y] = captions[index];
      section.hidden = !show;
      section.style.left = `${x}px`;
      section.style.top = `${y * verticalScale}px`;
    });
    placeLabels(width, height * verticalScale);
    filters.forEach((input) =>
      input
        .closest('.category-filter')
        .classList.toggle('is-selected', input.checked),
    );
    noCategories.hidden = visible.size !== 0;
    explorer.querySelector('.component-notes').hidden = visible.size === 0;
    status.textContent = `${visible.size} components · ${connectionCount} connections shown${selected.size ? '' : ' — select a category to begin'}`;
    if (activeNode && !visible.has(activeNode)) {
      activeNode = null;
      origin = null;
    }
    selectNode(activeNode);
    empty.textContent = selected.size
      ? 'Select a component for a quick look.'
      : 'Choose a category above to explore the map.';
    graph.closest('.tree-scroll').scrollLeft = 0;
  }

  nodes.forEach((node) => {
    node.addEventListener('click', () => {
      selectNode(
        activeNode === node.dataset.node ? null : node.dataset.node,
        node,
      );
    });
    node.addEventListener('keydown', (event) => {
      const shown = nodes.filter((node) => !node.hidden);
      let next;
      if (event.key === 'Home') next = shown[0];
      if (event.key === 'End') next = shown[shown.length - 1];
      const direction = {
        ArrowRight: ['x', 1],
        ArrowLeft: ['x', -1],
        ArrowDown: ['y', 1],
        ArrowUp: ['y', -1],
      }[event.key];
      if (direction) {
        const [axis, sign] = direction;
        const other = axis === 'x' ? 'y' : 'x';
        const candidates = shown.filter(
          (candidate) =>
            (Number(candidate.dataset[axis]) - Number(node.dataset[axis])) *
              sign >
            0,
        );
        const distance = (candidate) =>
          Math.abs(
            Number(candidate.dataset[axis]) - Number(node.dataset[axis]),
          ) +
          Math.abs(
            Number(candidate.dataset[other]) - Number(node.dataset[other]),
          ) *
            2;
        candidates.sort((a, b) => distance(a) - distance(b));
        next = candidates[0];
      }
      if (!direction && !['Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      next?.focus({ preventScroll: true });
    });
  });

  explorer.querySelectorAll('[data-close]').forEach((button) => {
    button.hidden = false;
    button.addEventListener('click', () => {
      selectNode(null);
      origin?.focus({ preventScroll: true });
    });
  });
  explorer.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || activeNode === null) return;
    event.preventDefault();
    selectNode(null);
    origin?.focus({ preventScroll: true });
  });

  graph.closest('.tree-scroll').addEventListener('click', (event) => {
    if (!event.target.closest('[data-node]')) selectNode(null);
  });
  filters.forEach((input) => {
    input.disabled = false;
    input.addEventListener('change', transitionFilters);
  });
  let resizeFrame;
  window.addEventListener('resize', () => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(() => {
      filterRevision++;
      stopAnimations();
      applyFilters();
    });
  });
  applyFilters();
  explorer.classList.add('is-enhanced');
  document.fonts?.ready.then(fitExplorer);

  function openComponent(id, trigger = null) {
    if (mobileViewport.matches) {
      openMobileComponent(id);
      return;
    }
    const node = nodes.find((node) => node.dataset.node === id);
    const note = notes.find((note) => note.dataset.component === id);
    if (!node || !note) return;
    filterRevision++;
    stopAnimations();
    if (node.hidden) {
      const category =
        { k3s: 'hosting', traefik: 'traffic', argocd: 'delivery' }[id] ||
        edges.find((edge) => edge.dataset.from === id || edge.dataset.to === id)
          ?.dataset.connection;
      const filter = filters.find((input) => input.value === category);
      if (filter) filter.checked = true;
      applyFilters();
    }
    selectNode(id, trigger || node);
    const heading = note.querySelector('h3');
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
    revealExplorer();
  }

  document.querySelectorAll('[data-open-component]').forEach((link) => {
    link.addEventListener('click', (event) => {
      if (
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      event.preventDefault();
      if (location.hash !== link.hash) history.pushState(null, '', link.hash);
      openComponent(link.dataset.openComponent, link);
    });
  });
  function openLinkedComponent() {
    if (location.hash.startsWith('#component-'))
      openComponent(location.hash.slice('#component-'.length));
  }
  window.addEventListener('hashchange', openLinkedComponent);
  openLinkedComponent();
})();
