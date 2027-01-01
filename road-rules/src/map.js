import { drawLand, mapLayout, road } from './land.js';
import { license, star } from './license.js';
import { clamp, mix, smooth } from './motion.js';
import { CREAM, GREEN, YELLOW } from './svg.js';

const DRIVE_TIME = 1500; // Milliseconds.
const CONFETTI = 60;
const PAPERS = [YELLOW, GREEN, CREAM, '#cf3a2b', '#62a9c0'];

const confetti = () =>
  `<div class="confetti">${Array.from({ length: CONFETTI }, (_, i) => `<i style="left: ${(i * 61.8) % 100}%; background: ${PAPERS[i % PAPERS.length]}; animation-delay: ${(i * 0.37) % 2}s"></i>`).join('')}</div>`;

export function createMap(section, { scenes, progress, calm }) {
  const frame = section.querySelector('.land');
  let layout;
  let route;
  let ground;
  let car;
  let at;
  let hasWon;
  let lengths;
  let drive;
  let isNew = true;

  const medal = (scene) => `<img src="./things/stop-${scene.picture}.webp" alt="" draggable="false">`;
  const stopLink = (scene) => {
    const [x, y] = layout.stops[scene.id];
    const done = progress.has(scene.id);
    const badge = `<svg class="badge" viewBox="-16 -16 32 32" aria-hidden="true">${star(11, '#fff')}</svg>`;
    return `<li style="translate: ${x}px ${y}px"><a href="#${scene.id}" data-id="${scene.id}" aria-label="${scene.name}${done ? ', finished' : ''}">${medal(scene)}${done ? badge : ''}</a></li>`;
  };
  function licenseCard() {
    const finished = scenes.filter(({ id }) => progress.has(id)).length;
    const { x, y, width } = hasWon ? layout.prize : layout.license;
    return `<svg class="license" style="translate: ${x}px ${y}px; --unit: ${width / 100}px" viewBox="0 0 100 66" role="img" aria-label="${finished} of ${scenes.length} stops finished">${license(scenes.length, finished)}</svg>`;
  }

  // The car waits on the road beside its stop.
  const parked = (id) => {
    const i = scenes.findIndex((scene) => scene.id === id);
    return lengths[i] + layout.stop * (i ? -0.72 : 0.72);
  };
  function placeCar(length, direction = 1) {
    const { x, y } = route.getPointAtLength(length);
    const ahead = route.getPointAtLength(length + 2 * direction);
    car.style.translate = `${x}px ${y}px`;
    car.style.scale = ahead.x < x ? '-1 1' : '1 1';
    ground.scrollTo(x - ground.clientWidth / 2, y - ground.clientHeight / 2);
  }

  function draw() {
    const size = { width: frame.clientWidth, height: frame.clientHeight };
    if (!at || !size.width) return;
    layout = mapLayout(size);
    const next = scenes.find(({ id }) => id === at);
    frame.style.setProperty('--stop', `${layout.stop}px`);
    frame.style.setProperty('--unit', `${layout.unit}px`);
    frame.innerHTML = `<div class="ground"><div style="width: ${layout.size.width}px; height: ${layout.size.height}px">
        ${drawLand(layout)}
        <ul>${scenes.map(stopLink).join('')}</ul>
        <img class="car" src="./things/car-side.webp" alt="">
      </div></div>
      ${hasWon ? `<div class="prize">${licenseCard()}${calm() ? '' : confetti()}</div>` : licenseCard()}
      <a class="go" href="#${at}" aria-label="${hasWon ? 'Play again' : `Next: ${next.name}`}">${hasWon ? '' : medal(next)}<svg aria-hidden="true"><use href="#${hasWon ? 'again' : 'forward'}" /></svg></a>`;
    frame.querySelector(`[data-id=${at}]`).classList.add('next');
    [ground, car] = ['.ground', '.car'].map((selector) => frame.querySelector(selector));
    const places = Object.values(layout.stops);
    const path = (last) => {
      const element = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      element.setAttribute('d', road(places, last));
      return element;
    };
    route = path(places.length - 1);
    lengths = places.map((_, i) => (i ? path(i).getTotalLength() : 0));
    placeCar(parked(at));
  }

  // A small screen slides over the state, so that the player knows that there is more of it.
  function lookAround() {
    const { scrollLeft } = ground;
    ground.scrollLeft = ground.scrollWidth;
    ground.scrollTo({ left: scrollLeft, behavior: 'smooth' });
  }
  function show(id, { won = false } = {}) {
    at = id;
    hasWon = won;
    draw();
    if (isNew && ground && !calm()) lookAround();
    isNew = false;
  }
  frame.addEventListener('click', ({ target }) => {
    if (target.closest('.prize')) show(at);
  });

  return {
    // `won` shows the finished license.
    show,
    resize: draw,
    // The pictures of this stop are on their way.
    wait: (id) => frame.querySelector(`[data-id=${id}]`)?.classList.add('loading'),
    driveTo(from, id, onArrive) {
      show(id);
      if (calm()) return onArrive();
      const begin = performance.now();
      const step = (now) => {
        const passed = clamp((now - begin) / DRIVE_TIME, 0, 1);
        const [start, end] = [parked(from), parked(id)];
        placeCar(mix(start, end, smooth(passed)), Math.sign(end - start) || 1);
        if (passed < 1) drive = requestAnimationFrame(step);
        else onArrive();
      };
      step(begin);
    },
    stop: () => cancelAnimationFrame(drive),
  };
}
