// Browsers send no click when another finger rests on the screen, or when a finger slides a little. Small children do both.
export function clickOnTouch(root) {
  root.addEventListener(
    'touchend',
    (event) => {
      for (const { target, clientX, clientY } of event.changedTouches) {
        const pressed = target.closest('a, button, section');
        if (!pressed?.contains(document.elementFromPoint(clientX, clientY))) continue;
        event.preventDefault();
        pressed.click();
      }
    },
    { passive: false },
  );
}
