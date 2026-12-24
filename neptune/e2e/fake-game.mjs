// A stand-in for the game, so that no game file is needed. It fills the screen with the color numbered by the first byte
// of NEP000.DAT. A key press writes the key into that file and repaints. Arrows count as their scan codes. Esc quits.
export function fakeGame() {
  const code = [];
  const labels = {};
  const fixups = [];
  const op = (...bytes) => code.push(...bytes);
  const label = (name) => (labels[name] = code.length);
  const word = (name) => fixups.push({ name, at: code.push(0, 0) - 2 });
  const jump = (opcode, name) => fixups.push({ name, at: (op(opcode, 0), code.length - 1), relative: true });
  const dos = (fn) => op(0xb4, fn, 0xcd, 0x21);
  const file = (open, transfer) => {
    open(); op(0xba); word('name'); op(0xcd, 0x21, 0x89, 0xc3);
    op(0xb9, 1, 0, 0xba); word('key'); dos(transfer);
    dos(0x3e);
  };

  op(0xb8, 0x13, 0, 0xcd, 0x10); // 320×200, 256 colors
  op(0xb0, 0xb6, 0xe6, 0x43, 0xb8, 0xa9, 0x04, 0xe6, 0x42, 0x88, 0xe0, 0xe6, 0x42, 0xe4, 0x61, 0x0c, 3, 0xe6, 0x61); // beep
  file(() => op(0xb8, 0, 0x3d), 0x3f);
  label('paint');
  op(0xb8, 0, 0xa0, 0x8e, 0xc0, 0x31, 0xff, 0xb9, 0, 0xfa, 0xa0); word('key'); op(0xf3, 0xaa);
  op(0x30, 0xe4, 0xcd, 0x16, 0x3c, 27); jump(0x74, 'quit');
  op(0x3c, 0); jump(0x75, 'have'); op(0x88, 0xe0);
  label('have');
  op(0xa2); word('key');
  file(() => op(0xb4, 0x3c, 0x31, 0xc9), 0x40);
  jump(0xeb, 'paint');
  label('quit');
  op(0xe4, 0x61, 0x24, 0xfc, 0xe6, 0x61, 0xb8, 3, 0, 0xcd, 0x10, 0xcd, 0x20);
  label('key'); op(0);
  label('name'); op(...Buffer.from('NEP000.DAT\0'));

  for (const { name, at, relative } of fixups) {
    if (relative) code[at] = (labels[name] - at - 1) & 0xff;
    else [code[at], code[at + 1]] = [(labels[name] + 0x100) & 0xff, (labels[name] + 0x100) >> 8];
  }
  return Buffer.from(code);
}
