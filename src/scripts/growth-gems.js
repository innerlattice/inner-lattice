// Brings the page's growth gems to life: each versioned gem gets its 3D plant, and
// hovering or focusing one shows its stage, version, and what the stage means.
import { getGrowth, stageColors } from '../lib/growth';
import { addFigure, configure, redraw, supported } from '../lib/growth-figures.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)');

// The angle a plant starts at: its article's slug hashed (FNV-1a), taken modulo a
// full turn in degrees. Different from one article to the next, the same every visit.
function startAngle(slug = '') {
  let hash = 0x811c9dc5;
  for (let i = 0; i < slug.length; i++) hash = Math.imul(hash ^ slug.charCodeAt(i), 0x01000193);
  return (((hash >>> 0) % 360) * Math.PI) / 180;
}
let started = false;

export function initGrowthGems() {
  if (started) return;
  started = true;
  const gems = document.querySelectorAll('.gem');
  if (!gems.length) return;

  configure({
    palette: (stage) => stageColors[stage],
    motion: () => !reduce.matches,
    hosts: '.post-item, .series-part',
  });
  reduce.addEventListener('change', redraw);

  const live = supported();
  for (const gem of gems) {
    const growth = getGrowth(gem.dataset.version);
    if (!growth) continue;
    if (!live) {
      gem.classList.add('is-flat');
      continue;
    }
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    gem.append(canvas);
    gem.classList.add('is-live');
    addFigure(canvas, 'plant', growth, `${growth.stage}|${growth.rings}`, startAngle(gem.dataset.slug));
  }
  tooltip();
}

// The tooltip stays on screen: it is clamped to the viewport's sides and flips below
// the gem when there is no room above. The gem's own label already names all of this
// for assistive technology, so the tooltip is hidden from it.
function tooltip() {
  const MARGIN = 8;
  const tip = document.createElement('div');
  tip.className = 'gem-tip';
  tip.setAttribute('aria-hidden', 'true');
  document.body.append(tip);

  const open = (gem) => {
    const growth = getGrowth(gem.dataset.version);
    if (!growth) return;
    tip.replaceChildren();
    const stage = Object.assign(document.createElement('span'), { className: 'gem-tip-stage', textContent: growth.stage });
    stage.style.setProperty('--stage', stageColors[growth.stage].mid);
    const version = Object.assign(document.createElement('span'), { className: 'gem-tip-version', textContent: `v${growth.version}` });
    tip.append(version, ' ', stage);
    const box = gem.getBoundingClientRect();
    const { width, height } = tip.getBoundingClientRect();
    const below = box.top - height - MARGIN * 2 < 0;
    const x = Math.min(Math.max(box.left + box.width / 2, width / 2 + MARGIN), innerWidth - width / 2 - MARGIN);
    tip.style.left = `${x}px`;
    tip.style.top = `${below ? box.bottom + MARGIN : box.top - MARGIN}px`;
    tip.classList.toggle('is-below', below);
    tip.classList.add('is-open');
  };
  const close = () => tip.classList.remove('is-open');
  // Only versioned gems explain themselves; a seed's row already says "forthcoming".
  const gemOf = (e) => e.target.closest?.('.gem[data-version]');

  document.addEventListener('pointerover', (e) => gemOf(e) && open(gemOf(e)));
  document.addEventListener('pointerout', (e) => gemOf(e) && close());
  document.addEventListener('focusin', (e) => gemOf(e) && open(gemOf(e)));
  document.addEventListener('focusout', (e) => gemOf(e) && close());
  document.addEventListener('keydown', (e) => e.key === 'Escape' && close());
  addEventListener('scroll', close, { passive: true });
}
