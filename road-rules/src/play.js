import { crop, layout } from './layout.js';
import { marksFor } from './marks.js';
import { clamp, mix, poseAt, smooth } from './motion.js';
import { project } from './cameras.js';
import { createQuiz } from './quiz.js';

const OPEN_TIME = 0.45;
const PAINT_TIME = 0.6;
const FLY_TIME = 450; // Milliseconds.
const SIGN_HEIGHT = 108;
const POST_HEIGHT = 78;
const HINT_TIME = 1.8;
const MOST_HINTS = 3; // For each option.

const mixBox = (a, b, k) => ({ x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), width: mix(a.width, b.width, k), height: mix(a.height, b.height, k) });

function moveTo(element, { x, y, width, height }) {
  Object.assign(element.style, { translate: `${x}px ${y}px`, width: `${width}px`, height: `${height}px` });
}

function shuffled(list, random = Math.random) {
  const left = [...list];
  return list.map(() => left.splice(Math.floor(random() * left.length), 1)[0]);
}

const oopsBadge = ({ at: [x, y] }) =>
  `<g class="oops" transform="translate(${x} ${y - 36})"><g><circle r="40" fill="#1b2338"/><circle r="36" fill="#fbf0d9"/><circle r="31" fill="#c12a2a"/><path d="M-5 -21H5L3 5H-3Z" fill="#fff"/><circle cy="14" r="5" fill="#fff"/></g></g>`;

// Plays scenes in `section`, and draws them with `stage`.
export function createPlayer(section, stage, { sound, calm, onDone }) {
  const find = (selector) => section.querySelector(selector);
  const [heading, frame, choices, ask, pointer, lesson] = ['h1', '.picture', '.choices', '.ask', '.pointer', '.lesson'].map(find);
  let scene;
  let quiz;
  let buttons = [];
  let boxes;
  let opened = [];
  let clock = 0;
  let sign;

  const isCards = () => Boolean(scene.options[0].card);
  const usesButtons = () => document.body.dataset.input === 'buttons';
  const say = (text) => heading.textContent !== text && (heading.textContent = text);

  function restart() {
    quiz = createQuiz(scene, { calm: calm(), onChange: changed });
    opened = scene.options.map(() => 1);
    lesson.hidden = true;
    sign?.remove();
    sign = null;
    say(scene.title);
    changed('intro');
  }

  function changed(phase, option) {
    section.dataset.phase = phase;
    buttons.forEach((button, i) => {
      button.classList.toggle('tried', quiz.tried.has(i));
      button.classList.toggle('chosen', i === quiz.chosen);
    });
    if (phase === 'choose') {
      sound.play('ask');
      say(scene.title);
      if (sign) takeSignAway();
    } else if (phase === 'play') {
      sound.play('pick');
      if (scene.signSpot) putSignUp(option, buttons[quiz.chosen]);
    } else if (phase === 'oops') {
      sound.play('oops');
      if (option.why) say(option.why);
    } else if (phase === 'done') {
      sound.play('done');
      onDone(scene.id);
      find('.pictograms').innerHTML = scene.lesson.picture;
      lesson.hidden = false;
      find('.lesson p').textContent = scene.lesson.text;
      find('.next').focus({ focusVisible: usesButtons() });
    }
  }

  // Where a place in the world is on the page.
  function onPage({ x, y }) {
    const view = crop(boxes.picture, scene, { whole: true });
    const scale = boxes.picture.width / view.width;
    return { x: boxes.picture.x + (x - view.x) * scale, y: boxes.picture.y + (y - view.y) * scale, scale };
  }

  function signBox() {
    const foot = project(scene.camera, ...scene.signSpot);
    const { x, y, scale } = onPage({ x: foot.x, y: foot.y - POST_HEIGHT * foot.scale });
    const size = SIGN_HEIGHT * scale;
    return { x: x - size / 2, y: y - size / 2, width: size, height: size };
  }

  function putSignUp(option, button) {
    sign = Object.assign(document.createElement('img'), { className: 'sign', src: `./things/${option.card}.webp`, alt: '' });
    section.append(sign);
    const [from, to] = [button.querySelector('img').getBoundingClientRect(), signBox()];
    moveTo(sign, to);
    const start = { translate: `${from.x + from.width / 2 - to.width / 2}px ${from.y + from.height / 2 - to.height / 2}px`, scale: from.height / to.height };
    if (!calm()) sign.animate([start, {}], { duration: FLY_TIME, easing: 'cubic-bezier(.3,.9,.4,1.05)' });
  }

  function takeSignAway() {
    const old = sign;
    sign = null;
    old.animate([{}, { opacity: 0, scale: 0.6 }], { duration: 200 }).finished.then(() => old.remove());
  }

  function buttonFor(option) {
    const item = document.createElement('li');
    const button = Object.assign(document.createElement('button'), { type: 'button', className: option.card ? 'frame card' : 'frame', ariaLabel: option.label, ariaDisabled: 'true' });
    if (option.card) button.innerHTML = `<img src="./things/${option.card}.webp" alt="" draggable="false">`;
    else {
      const draw = marksFor(scene.camera);
      button.innerHTML = `<svg aria-hidden="true"><g class="marks">${option.marks(draw)}</g>${option.look ? `<g class="look">${option.look(draw)}</g>` : ''}${option.oops ? oopsBadge(option.oops) : ''}</svg>`;
    }
    item.append(button);
    choices.append(item);
    return button;
  }

  function slot() {
    const foot = project(scene.camera, ...scene.signSpot);
    const [x, y, s] = [foot.x, foot.y - POST_HEIGHT * foot.scale, foot.scale];
    return `<path d="M${x - 3 * s} ${y}h${6 * s}V${foot.y}h${-6 * s}z" fill="#7a5230"/><path d="M${x - 3 * s} ${y}h${3.6 * s}V${foot.y}h${-3.6 * s}z" fill="#c79a5b"/>
      <g class="slot" transform="translate(${x} ${y})"><path d="M0 -56L56 0L0 56L-56 0Z" fill="#1b2338aa" stroke="#fbf0d9" stroke-width="5" stroke-dasharray="12 8"/><text y="21" text-anchor="middle">?</text></g>`;
  }

  // A tap chooses, or else skips to the choice.
  section.addEventListener('click', ({ target }) => {
    if (target.closest('.lesson, a')) return;
    const i = buttons.indexOf(target.closest('.choices button'));
    if (i < 0 || !quiz.choose(i)) quiz.hurry();
  });
  find('.again').addEventListener('click', () => {
    sound.play('pick');
    restart();
  });

  // The buttons can be used only when they can be chosen.
  function updateButtons() {
    const isNew = quiz.open && buttons.every((button) => button.ariaDisabled === 'true');
    buttons.forEach((button, i) => {
      const disabled = String(!quiz.open || quiz.tried.has(i));
      if (button.ariaDisabled !== disabled) button.ariaDisabled = disabled;
    });
    if (isNew && usesButtons()) buttons.find((button) => button.ariaDisabled === 'false').focus({ focusVisible: true });
  }

  function moment(option, time) {
    const poses = Object.fromEntries(Object.entries(scene.actors).map(([name, { at }]) => [name, poseAt(at, option.moves?.[name], time)]));
    return { poses, lights: option.lights, time, clock, green: time >= option.green, oneWay: option.oneWay && time > PAINT_TIME };
  }

  function drawPictures(whole) {
    const drawIntro = quiz.phase === 'intro';
    // The chosen picture grows over the others.
    const order = scene.options.map((_, i) => i).sort((a, b) => opened[a] - opened[b]);
    order.forEach((i, z) => {
      const option = scene.options[i];
      const open = smooth(opened[i]);
      const box = mixBox(boxes.choices[i], boxes.picture, open);
      const view = mixBox(crop(boxes.choices[i], scene), whole, open);
      const isChosen = quiz.chosen === i;
      const choosing = quiz.phase === 'choose';
      const button = buttons[i];
      moveTo(button, box);
      button.style.zIndex = z;
      button.classList.toggle('playing', choosing && quiz.showing === i);
      button.classList.toggle('still', choosing && (quiz.showing !== i || quiz.times[i] <= option.rest + 0.05));
      button.classList.toggle('mistake', isChosen && quiz.phase === 'oops');
      button.querySelector('svg').setAttribute('viewBox', `${view.x} ${view.y} ${view.width} ${view.height}`);
      const shown = drawIntro ? moment(scene.intro, Math.min(quiz.time, scene.intro.time)) : { ...moment(option, quiz.times[i]), lane: choosing ? option.lane : undefined };
      if (!drawIntro || z === order.length - 1) stage.draw(box, view, shown);
    });
  }

  function drawCards(whole) {
    const option = scene.options[quiz.chosen];
    const time = option ? quiz.times[quiz.chosen] : 0;
    const shown = option ? moment(option, time) : moment(scene.intro, Math.min(quiz.time, scene.intro.time));
    frame.querySelector('svg').setAttribute('viewBox', `${whole.x} ${whole.y} ${whole.width} ${whole.height}`);
    stage.draw(boxes.picture, whole, { ...shown, line: option?.line, painted: clamp(time / PAINT_TIME, 0, 1), slot: !option && !scene.signSpot });
    if (sign) moveTo(sign, signBox());
  }

  function hint() {
    const cards = isCards();
    const turn = Math.floor(quiz.time / HINT_TIME) - 1;
    const rounds = cards ? turn / scene.options.length : quiz.rounds;
    const i = cards ? turn % scene.options.length : quiz.showing ?? -1;
    pointer.classList.toggle('shown', quiz.open && !usesButtons() && !quiz.tried.size && i >= 0 && rounds < MOST_HINTS);
    if (quiz.phase !== 'choose') return;
    const { x, y, width, height } = boxes.choices[Math.max(0, i)];
    pointer.style.translate = `${x + width * (cards ? 0.5 : 0.82)}px ${y + height * (cards ? 0.62 : 0.72)}px`;
  }

  return {
    async open(next) {
      section.dataset.phase = 'loading';
      await stage.load(next);
      scene = { ...next, options: shuffled(next.options) };
      choices.replaceChildren();
      buttons = scene.options.map(buttonFor);
      const cards = isCards();
      frame.hidden = !cards;
      frame.innerHTML = cards ? `<svg aria-hidden="true">${scene.signSpot ? slot() : ''}${oopsBadge(scene.options.find(({ oops }) => oops).oops)}</svg>` : '';
      heading.classList.toggle('unseen', !scene.question);
      section.dataset.scene = scene.id;
      this.resize();
      restart();
    },
    resize() {
      if (!scene) return;
      const style = getComputedStyle(section);
      const insets = Object.fromEntries(['top', 'right', 'bottom', 'left'].map((side) => [side, parseFloat(style.getPropertyValue(`padding-${side}`))]));
      boxes = layout(scene, { ...stage.size(), insets });
      if (boxes.heading) moveTo(heading, boxes.heading);
      else heading.removeAttribute('style');
      moveTo(frame, boxes.picture);
      if (isCards()) buttons.forEach((button, i) => moveTo(button, boxes.choices[i]));
      if (scene.ask) {
        const { x, y } = onPage({ x: scene.ask[0], y: scene.ask[1] });
        ask.style.translate = `${x}px ${y}px`;
      }
    },
    frame(dt) {
      clock += calm() ? 0 : dt;
      quiz.step(dt);
      updateButtons();
      const target = (i) => (quiz.phase === 'intro' || quiz.chosen === i ? 1 : 0);
      opened = opened.map((value, i) => (calm() ? target(i) : clamp(value + (target(i) ? dt : -dt) / OPEN_TIME, 0, 1)));
      ask.classList.toggle('shown', Boolean(scene.ask) && (isCards() ? quiz.phase === 'choose' : quiz.phase === 'intro' && quiz.time > scene.intro.time));
      stage.clear();
      const whole = crop(boxes.picture, scene, { whole: true });
      if (isCards()) drawCards(whole);
      else drawPictures(whole);
      hint();
    },
  };
}
