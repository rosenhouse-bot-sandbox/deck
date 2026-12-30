// Browsers send no click when another finger rests on the screen, or when a finger slides a little. Small children do both.
export function clickOnTouch(root) {
  root.addEventListener(
    'touchend',
    (event) => {
      for (const { target, clientX, clientY } of event.changedTouches) {
        const under = document.elementFromPoint(clientX, clientY);
        const pressed = target.closest('a, button') ?? under;
        if (!pressed?.contains(under)) continue;
        event.preventDefault();
        pressed.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      }
    },
    { passive: false },
  );
}
