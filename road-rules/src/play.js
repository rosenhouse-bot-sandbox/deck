import { mixBox, moveTo } from './boxes.js';
import { statesAt } from './states.js';
import { between, crop, layout, placeOn } from './layout.js';
import { marksFor } from './marks.js';
import { BADGE, circleAround, wordsBeside } from './mistake.js';
import { clamp, poseAt, smooth } from './motion.js';
import { createQuiz } from './quiz.js';
import { createSign, emptyPost, signAt } from './signpost.js';
import { CREAM, INK, RED } from './svg.js';

const OPEN_TIME = 0.45;
const PAINT_TIME = 0.6;
const HOP_HEIGHT = 14;

function shuffled(list) {
  const left = [...list];
  return list.map(() => left.splice(Math.floor(Math.random() * left.length), 1)[0]);
}

const oopsBadge = ({ at: [x, y] }) =>
  `<g class="oops" transform="translate(${x} ${y - BADGE.height})"><g><circle r="${BADGE.radius}" fill="${INK}"/><circle r="36" fill="${CREAM}"/><circle r="31" fill="${RED}"/><path d="M-5 -21H5L3 5H-3Z" fill="#fff"/><circle cy="14" r="5" fill="#fff"/></g></g>`;

const overlay = ({ marks, look, oops }, draw) =>
  `<svg aria-hidden="true"><g class="marks">${marks(draw)}</g>${look ? `<g class="look">${look(draw)}</g>` : ''}${oops ? oopsBadge(oops) : ''}</svg>`;

const sourceOf = ({ source }) => (source ? `${source.text} <a href="${source.href}" target="_blank" rel="noopener">${source.link}</a>` : '');

const cardOf = (name) => `./things/${name}.webp`;

const show = (svg, { x, y, width, height }) => svg.setAttribute('viewBox', `${x} ${y} ${width} ${height}`);

// Plays scenes in `section`, and draws them with `stage`.
export function createPlayer(section, stage, { sound, calm, onDone }) {
  const find = (selector) => section.querySelector(selector);
  const [heading, back, frame, choices, ask, wrong, lesson] = ['h1', '.back', '.picture', '.choices', '.ask', '.wrong', '.lesson'].map(find);
  const sign = createSign(section, { calm });
  let scene;
  let quiz;
  let buttons = [];
  let boxes;
  // These go from 0 to 1 while a picture grows to the whole scene, and while the scene makes room for the lesson.
  let opened = [];
  let ending = 0;
  let clock = 0;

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
      sound.play('pick');
      if (scene.signSpot) sign.putUp(buttons[quiz.chosen], signBox());
    } else if (phase === 'oops') {
      sound.play('oops');
      say(option.why);
      explain(option);
    } else if (phase === 'done') {
      sound.play('done');
      onDone(scene.id);
      find('.pictograms').innerHTML = scene.lesson.picture;
      lesson.hidden = false;
      find('.lesson p').textContent = scene.lesson.text;
      find('.source').innerHTML = sourceOf(scene.lesson);
    }
  }

  const pictureBox = () => mixBox(boxes.picture, boxes.finale, smooth(ending));

  function onPage(place) {
    const box = pictureBox();
    return placeOn(box, crop(box, scene, { whole: true }))(place);
  }

  // Lights only the mistake, and puts the words on the dark part.
  function explain(option) {
    const box = pictureBox();
    const [light, words] = wrong.children;
    const { x, y, radius } = circleAround(scene, option, onPage);
    words.textContent = option.why;
    moveTo(wrong, box);
    moveTo(light, { x: x - radius - box.x, y: y - radius - box.y, width: 2 * radius, height: 2 * radius });
    const at = wordsBeside({ x, y, radius }, box, { width: words.offsetWidth, height: words.offsetHeight });
    words.style.translate = `${at.x - box.x}px ${at.y - box.y}px`;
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
    const lit = Object.fromEntries(Object.keys(scene.actors).map((name) => [name, statesAt(option.states?.[name], time, clock)]));
    return { poses, lit, clock, green: time >= option.green, line: option.line, painted: clamp(time / PAINT_TIME, 0, 1), oneWay: option.oneWay && time > PAINT_TIME };
  }
  const choiceBox = (i) => ({ ...boxes.choices[i], y: boxes.choices[i].y - (quiz.tried.has(i) ? 0 : quiz.hop * HOP_HEIGHT) });
  const introMoment = () => moment(scene.intro, quiz.phase === 'intro' ? Math.min(quiz.time, scene.intro.time) : scene.intro.time);

  function drawPictures(box, whole) {
    // The chosen picture grows over the others.
    const order = scene.options.map((_, i) => i).sort((a, b) => opened[a] - opened[b]);
    const top = order.at(-1);
    order.forEach((i, z) => {
      const option = scene.options[i];
      const small = boxes.choices[i];
      const [cell, view] = between([choiceBox(i), crop(small, scene)], [box, whole], smooth(opened[i]));
      const choosing = quiz.phase === 'choose';
      const button = buttons[i];
      moveTo(button, cell);
      button.style.zIndex = z;
      button.classList.toggle('behind', opened[i] < opened[top]);
      button.classList.toggle('still', choosing && opened[i] === 0 && (quiz.showing !== i || quiz.times[i] <= option.rest + 0.05));
      show(button.firstChild, view);
      if (i !== top && opened[top] === 1) return;
      stage.draw(cell, view, quiz.phase === 'intro' ? introMoment() : { ...moment(option, quiz.times[i]), lane: choosing ? option.lane : undefined });
    });
  }

  function drawCards(box, whole) {
    buttons.forEach((button, i) => moveTo(button, choiceBox(i)));
    moveTo(frame, box);
    show(frame.firstChild, whole);
    stage.draw(box, whole, quiz.chosen === null ? introMoment() : moment(scene.options[quiz.chosen], quiz.times[quiz.chosen]));
    if (scene.signSpot) sign.move(signBox());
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
      if (quiz.phase === 'oops') explain(scene.options[quiz.chosen]);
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
      section.style.setProperty('--hop', `${quiz.hop * HOP_HEIGHT}px`);
    },
  };
}
