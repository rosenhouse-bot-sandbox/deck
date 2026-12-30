import { mixBox, moveTo } from './boxes.js';
import { lamps } from './lamps.js';
import { crop, layout } from './layout.js';
import { marksFor } from './marks.js';
import { clamp, poseAt, smooth } from './motion.js';
import { createQuiz } from './quiz.js';
import { createSign, emptyPost, signAt } from './signpost.js';
import { CREAM, INK, RED } from './svg.js';

const OPEN_TIME = 0.45;
const PAINT_TIME = 0.6;
const HINT_TIME = 1.8;
const MOST_HINTS = 3; // For each option.

function shuffled(list) {
  const left = [...list];
  return list.map(() => left.splice(Math.floor(Math.random() * left.length), 1)[0]);
}

const oopsBadge = ({ at: [x, y] }) =>
  `<g class="oops" transform="translate(${x} ${y - 36})"><g><circle r="40" fill="${INK}"/><circle r="36" fill="${CREAM}"/><circle r="31" fill="${RED}"/><path d="M-5 -21H5L3 5H-3Z" fill="#fff"/><circle cy="14" r="5" fill="#fff"/></g></g>`;

const overlay = ({ marks, look, oops }, draw) =>
  `<svg aria-hidden="true"><g class="marks">${marks(draw)}</g>${look ? `<g class="look">${look(draw)}</g>` : ''}${oops ? oopsBadge(oops) : ''}</svg>`;

const cardOf = (name) => `./things/${name}.webp`;

const show = (svg, { x, y, width, height }) => svg.setAttribute('viewBox', `${x} ${y} ${width} ${height}`);

// Plays scenes in `section`, and draws them with `stage`.
export function createPlayer(section, stage, { sound, calm, onDone }) {
  const find = (selector) => section.querySelector(selector);
  const [heading, back, frame, choices, ask, pointer, lesson] = ['h1', '.back', '.picture', '.choices', '.ask', '.pointer', '.lesson'].map(find);
  const sign = createSign(section, { calm });
  let scene;
  let quiz;
  let buttons = [];
  let boxes;
  // These go from 0 to 1 while a picture grows to the whole scene, and while the scene makes room for the lesson.
  let opened = [];
  let ending = 0;
  let clock = 0;
  let hasChosen = false;

  const isCards = () => Boolean(scene.options[0].card);
  const usesButtons = () => document.body.dataset.input === 'buttons';
  const say = (text) => heading.textContent !== text && (heading.textContent = text);

  function restart() {
    quiz = createQuiz(scene, { calm: calm(), onChange: changed });
    opened = scene.options.map(() => 1);
    ending = 0;
    lesson.hidden = true;
    sign.takeDown();
    changed('intro');
  }

  function changed(phase, option) {
    section.dataset.phase = phase;
    buttons.forEach((button, i) => {
      button.ariaDisabled = String(quiz.tried.has(i));
      button.classList.toggle('chosen', i === quiz.chosen);
    });
    if (phase === 'intro') {
      say(scene.title);
      if (scene.sound) sound.play(scene.sound);
    } else if (phase === 'choose') {
      sound.play('ask');
      say(scene.title);
      sign.takeDown();
    } else if (phase === 'play') {
      hasChosen = true;
      sound.play('pick');
      if (scene.signSpot) sign.putUp(buttons[quiz.chosen], signBox());
    } else if (phase === 'oops') {
      sound.play('oops');
      say(option.why);
    } else if (phase === 'done') {
      sound.play('done');
      onDone(scene.id);
      find('.pictograms').innerHTML = scene.lesson.picture;
      lesson.hidden = false;
      find('.lesson p').textContent = scene.lesson.text;
    }
  }

  const pictureBox = () => mixBox(boxes.picture, boxes.finale, smooth(ending));

  function onPage({ x, y }) {
    const box = pictureBox();
    const view = crop(box, scene, { whole: true });
    const scale = box.width / view.width;
    return { x: box.x + (x - view.x) * scale, y: box.y + (y - view.y) * scale, scale };
  }

  function signBox() {
    const place = signAt(scene.camera, scene.signSpot);
    const { x, y, scale } = onPage(place);
    const size = place.size * scale;
    return { x: x - size / 2, y: y - size / 2, width: size, height: size };
  }

  function buttonFor(option) {
    const item = document.createElement('li');
    const button = Object.assign(document.createElement('button'), { type: 'button', className: option.card ? 'frame card' : 'frame', ariaLabel: option.label });
    button.innerHTML = option.card ? `<img src="${cardOf(option.card)}" alt="" draggable="false">` : overlay(option, marksFor(scene.camera));
    item.append(button);
    choices.append(item);
    return button;
  }

  // What can be pressed is inert until it was seen, and then a controller gets it.
  function allow(group, isOpen) {
    if (group.inert === !isOpen) return;
    group.inert = !isOpen;
    if (isOpen && usesButtons()) group.querySelector('.next, [aria-disabled=false]').focus({ focusVisible: true });
  }

  function moment(option, time) {
    const poses = Object.fromEntries(Object.entries(scene.actors).map(([name, { at }]) => [name, poseAt(at, option.moves?.[name], time)]));
    const lit = Object.fromEntries(Object.keys(scene.actors).map((name) => [name, lamps(option.lights?.[name], time, clock)]));
    return { poses, lit, clock, green: time >= option.green, line: option.line, painted: clamp(time / PAINT_TIME, 0, 1), oneWay: option.oneWay && time > PAINT_TIME };
  }
  const introMoment = () => moment(scene.intro, quiz.phase === 'intro' ? Math.min(quiz.time, scene.intro.time) : scene.intro.time);

  function drawPictures(box, whole) {
    // The chosen picture grows over the others.
    const order = scene.options.map((_, i) => i).sort((a, b) => opened[a] - opened[b]);
    const top = order.at(-1);
    order.forEach((i, z) => {
      const option = scene.options[i];
      const grown = smooth(opened[i]);
      const cell = mixBox(boxes.choices[i], box, grown);
      const view = mixBox(crop(boxes.choices[i], scene), whole, grown);
      const choosing = quiz.phase === 'choose';
      const button = buttons[i];
      moveTo(button, cell);
      button.style.zIndex = z;
      button.classList.toggle('still', choosing && opened[i] === 0 && (quiz.showing !== i || quiz.times[i] <= option.rest + 0.05));
      show(button.firstChild, view);
      if (i !== top && opened[top] === 1) return;
      stage.draw(cell, view, quiz.phase === 'intro' ? introMoment() : { ...moment(option, quiz.times[i]), lane: choosing ? option.lane : undefined });
    });
  }

  function drawCards(box, whole) {
    moveTo(frame, box);
    show(frame.firstChild, whole);
    stage.draw(box, whole, quiz.chosen === null ? introMoment() : moment(scene.options[quiz.chosen], quiz.times[quiz.chosen]));
    if (scene.signSpot) sign.move(signBox());
  }

  // Until the first choice, a hand shows a finger what it can press.
  function hint() {
    const cards = isCards();
    const turn = Math.floor(quiz.time / HINT_TIME) - 1;
    const rounds = cards ? turn / scene.options.length : quiz.rounds;
    const i = cards ? turn % scene.options.length : quiz.showing ?? -1;
    pointer.classList.toggle('shown', quiz.open && !usesButtons() && !hasChosen && i >= 0 && rounds < MOST_HINTS);
    if (quiz.phase !== 'choose') return;
    const { x, y, width, height } = boxes.choices[Math.max(0, i)];
    pointer.style.translate = `${x + width * (cards ? 0.5 : 0.1)}px ${y + height * (cards ? 0.62 : 0.66)}px`;
  }

  // A tap chooses, or else skips to the choice.
  section.addEventListener('click', ({ target }) => {
    if (target.closest('.lesson, a')) return;
    const i = buttons.indexOf(target.closest('.choices button'));
    if (i < 0 || !quiz.choose(i)) quiz.hurry();
  });
  // A picture that a controller points at shows what it means.
  choices.addEventListener('focusin', ({ target }) => usesButtons() && quiz.point(buttons.indexOf(target)));
  find('.again').addEventListener('click', () => {
    sound.play('pick');
    restart();
  });

  return {
    // Returns the textures of a scene, for `open`.
    async load({ options, ...next }) {
      const cards = options.filter(({ card }) => card).map(({ card }) => Object.assign(new Image(), { src: cardOf(card) }).decode());
      const [textures] = await Promise.all([stage.load(next), ...cards]);
      return textures;
    },
    open(next, textures) {
      stage.open(next, textures);
      scene = { ...next, options: shuffled(next.options) };
      choices.replaceChildren();
      buttons = scene.options.map(buttonFor);
      frame.hidden = !isCards();
      frame.innerHTML = isCards() ? `<svg aria-hidden="true">${scene.signSpot ? emptyPost(scene.camera, scene.signSpot) : ''}${oopsBadge(scene.options.find(({ oops }) => oops).oops)}</svg>` : '';
      section.dataset.scene = scene.id;
      restart();
      this.resize();
    },
    resize() {
      if (!scene) return;
      const style = getComputedStyle(section);
      const insets = Object.fromEntries(['top', 'right', 'bottom', 'left'].map((side) => [side, parseFloat(style.getPropertyValue(`padding-${side}`))]));
      boxes = layout(scene, { ...stage.size(), insets });
      moveTo(heading, boxes.heading);
      moveTo(back, boxes.back);
      moveTo(lesson, boxes.board);
      if (isCards()) buttons.forEach((button, i) => moveTo(button, boxes.choices[i]));
      if (!scene.ask) return;
      const { x, y } = onPage({ x: scene.ask[0], y: scene.ask[1] });
      ask.style.translate = `${x}px ${y}px`;
    },
    skip: () => quiz.hurry(),
    frame(dt) {
      clock += calm() ? 0 : dt;
      quiz.step(dt);
      allow(choices, quiz.open);
      allow(lesson, quiz.phase === 'done' && quiz.seen);
      const toward = (value, isOne) => (calm() ? Number(isOne) : clamp(value + (isOne ? dt : -dt) / OPEN_TIME, 0, 1));
      opened = opened.map((value, i) => toward(value, quiz.phase === 'intro' || quiz.chosen === i));
      ending = toward(ending, quiz.phase === 'done');
      ask.classList.toggle('shown', Boolean(scene.ask) && (isCards() ? quiz.phase === 'choose' : quiz.phase === 'intro' && quiz.time > scene.intro.time));
      stage.clear();
      const box = pictureBox();
      const whole = crop(box, scene, { whole: true });
      if (isCards()) drawCards(box, whole);
      else drawPictures(box, whole);
      hint();
    },
  };
}
