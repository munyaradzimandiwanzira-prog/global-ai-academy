// End-to-end: the 3D Kids Zone (local only). Plays Launch Lab, Robo Maze and Bridge Builder in 3D,
// checks Simple mode, the 3D/Simple switch, reduced motion and phone layout.
// Needs WebGL in headless Chromium (SwiftShader). Run: npm run build && bash scripts/dev-mock.sh > /tmp/dev.log 2>&1 &
//   then  node tests/e2e-kids-3d.mjs play   and   node tests/e2e-kids-3d.mjs modes
const mode = process.argv[2] ?? 'play';
if (mode === 'modes') await import('./e2e-kids-3d-modes.mjs'); else await import('./e2e-kids-3d-play.mjs');
