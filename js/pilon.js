// pilon.js — "Pound it yourself." A wooden pilón (mortar and pestle) drawn in canvas.
// Click, tap, press Space, or swing your hand down in front of the camera to pound.
// Eight pounds turn fried plantain, garlic and chicharrón into mofongo; then the pilón
// lifts off and your mofongo sits on the plate with the topping you picked.

const stage = document.getElementById('pilon-canvas');             // the canvas
const ctx = stage.getContext('2d');                                // its drawing context
const poundBtn = document.getElementById('pound');                 // big "Pound" button
const againBtn = document.getElementById('again');                 // "Make another" button
const handBtn = document.getElementById('hand-on');                // "Use my hand" button
const status = document.getElementById('pilon-status');            // live status line
const meter = document.getElementById('pound-meter');              // the eight dots
const reveal = document.getElementById('reveal');                  // the real-plate card shown at the end
const revealName = document.getElementById('reveal-name');         // name of the picked mofongo
const revealPrice = document.getElementById('reveal-price');       // its price
const picks = document.getElementById('toppings');                 // topping buttons
const video = document.getElementById('cam');                      // hidden camera video

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches; // honor the motion setting
const POUNDS = 8;                                                  // pounds until it's mofongo

// The real mofongos on Nelly's menu, with their real prices.
const TOPPINGS = {
  chicharron: { name: 'Mofongo de Chicharrón', price: '$15' },     // fried pork
  pernil: { name: 'Mofongo de Pernil', price: '$15' },             // roast pork
  pollo: { name: 'Mofongo de Pollo', price: '$15' },               // chicken
  queso: { name: 'Mofongo de Queso', price: '$16' },               // fried cheese
  bistec: { name: 'Mofongo de Bistec', price: '$17' },             // steak
  camarones: { name: 'Mofongo de Camarones', price: '$22' },       // shrimp
};

const state = {
  topping: 'chicharron',                                           // picked topping
  pounds: 0,                                                       // pounds so far
  strikeAt: -1e9,                                                  // when the last strike started
  doneAt: 0,                                                       // when the mash was finished
  aim: { x: 0.5, y: 0.5 },                                         // where the pestle hovers (0 to 1)
  shake: 0,                                                        // camera shake strength
  hand: false,                                                     // hand tracking on?
  wristY: [],                                                      // recent wrist heights, for swing detection
  lastSwing: 0,                                                    // to avoid double pounds
};
let chunks = [], crumbs = [], dpr = 1, tracker = null;             // what's in the bowl, flying bits, pixel ratio, hand tracker

// ---------- what goes in the pilón ----------
function fill() {                                                  // a fresh bowl of ingredients
  chunks = [];                                                     // empty it
  const add = (n, color, edge, r) => {                             // add n pieces of one ingredient
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * 0.82; // random spot inside the opening
      chunks.push({ x: Math.cos(a) * d, y: Math.sin(a) * d, r: r * (0.8 + Math.random() * 0.4), color, edge, rot: Math.random() * 6 }); // one piece
    }
  };
  add(16, '#e7b04a', '#a8681c', 0.2);                              // fried green plantain chunks
  add(6, '#8c4a20', '#4e2410', 0.13);                              // chicharrón bits
  add(8, '#f4ecd4', '#c9b98e', 0.06);                              // garlic
}

// ---------- pounding ----------
function pound() {
  if (state.doneAt) return;                                        // already mofongo
  const now = performance.now();                                   // the time
  if (now - state.strikeAt < 260) return;                          // let the pestle come back up first
  state.strikeAt = now;                                            // start the strike animation
  setTimeout(impact, reduced ? 0 : 110);                           // the pestle lands a beat later
}

function impact() {
  state.pounds++;                                                  // one more pound
  state.shake = reduced ? 0 : 1;                                   // jolt the camera
  const next = [];                                                 // the bowl after this pound
  for (const c of chunks) {                                        // every piece breaks down
    c.r *= 0.8;                                                    // smaller
    c.x *= 0.92; c.y *= 0.92;                                      // pushed toward the middle
    if (c.r > 0.07 && Math.random() < 0.5) {                       // big pieces split in two
      next.push({ ...c, x: c.x + 0.05, r: c.r * 0.7, rot: c.rot + 1 }); // one half
      c.r *= 0.7; c.x -= 0.05;                                     // the other half
    }
    if (c.r > 0.025) next.push(c);                                 // tiny pieces melt into the mash
  }
  chunks = next;                                                   // keep the rest
  for (let i = 0; i < 14; i++) {                                   // crumbs fly out of the bowl
    crumbs.push({ x: 0, y: 0, vx: (Math.random() - 0.5) * 1.6, vy: -0.6 - Math.random() * 1.2, life: 1, gold: Math.random() < 0.75 }); // one crumb
  }
  updateMeter();                                                   // light up a dot
  if (state.pounds >= POUNDS) finish();                            // eighth pound: it's mofongo
  else say(state.pounds === 1 ? 'Keep going. Mofongo takes muscle.' : `${POUNDS - state.pounds} more.`); // encouragement
}

function finish() {
  state.doneAt = performance.now();                                // start the reveal
  const t = TOPPINGS[state.topping];                               // what was picked
  say(`¡Listo! ${t.name}, coming up.`);                            // done
  poundBtn.disabled = true;                                        // no more pounding
  setTimeout(() => {                                               // after the pilón lifts off
    revealName.textContent = t.name;                               // fill the real-plate card
    revealPrice.textContent = `${t.price} at Nelly's`;             // with the real price
    reveal.hidden = false;                                         // show it
    againBtn.hidden = false;                                       // and the restart button
  }, reduced ? 0 : 1300);                                          // wait for the animation
}

function reset() {
  state.pounds = 0; state.doneAt = 0;                              // back to the start
  fill(); updateMeter();                                           // fresh bowl, empty meter
  reveal.hidden = true; againBtn.hidden = true;                    // hide the end card
  poundBtn.disabled = false;                                       // pound again
  say('Fresh plantains in the pilón. Pound away.');                // ready
}

function updateMeter() {                                           // the eight dots under the stage
  [...meter.children].forEach((dot, i) => dot.classList.toggle('is-on', i < state.pounds)); // fill as many as pounds so far
}
function say(msg) { status.textContent = msg; }                    // update the live status line

// ---------- controls ----------
poundBtn.addEventListener('click', pound);                         // the big button
stage.addEventListener('pointerdown', pound);                      // click or tap the pilón itself
addEventListener('keydown', (e) => {                               // Space pounds when the stage area has focus
  if (e.code === 'Space' && document.activeElement === poundBtn) return; // the button handles its own Space
  if ((e.code === 'Space' || e.code === 'Enter') && document.activeElement === stage) { e.preventDefault(); pound(); } // Space on the canvas
});
againBtn.addEventListener('click', reset);                         // start over
stage.addEventListener('pointermove', (e) => {                     // the pestle follows the pointer
  const r = stage.getBoundingClientRect();                         // canvas position on screen
  state.aim.x = (e.clientX - r.left) / r.width;                    // 0 left, 1 right
  state.aim.y = (e.clientY - r.top) / r.height;                    // 0 top, 1 bottom
});
picks.addEventListener('click', (e) => {                           // topping buttons
  const b = e.target.closest('button[data-topping]');              // which one
  if (!b) return;                                                  // missed
  state.topping = b.dataset.topping;                               // remember it
  for (const x of picks.querySelectorAll('button')) x.setAttribute('aria-pressed', String(x === b)); // pressed states
  if (state.doneAt) {                                              // already plated: swap the topping in place
    const t = TOPPINGS[state.topping];                             // the new pick
    revealName.textContent = t.name; revealPrice.textContent = `${t.price} at Nelly's`; // update the card
  }
});

// ---------- hand tracking: swing your hand down to pound ----------
handBtn.addEventListener('click', async () => {
  if (state.hand) return stopHand();                               // second click turns it off
  handBtn.disabled = true; say('Starting the camera…');            // loading
  try {
    video.srcObject = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 640, height: 480 }, audio: false }); // front camera
    await video.play();                                            // start frames
    if (!tracker) tracker = await loadTracker();                   // load the tracker once
    state.hand = true; handBtn.textContent = 'Stop using my hand'; // switch modes
    say('Make a fist and swing it down like you mean it.');        // how to pound
  } catch { say('The camera did not start. Tapping works too.'); stopHand(); } // fallback
  finally { handBtn.disabled = false; }                            // usable again
});
function stopHand() {
  const s = video.srcObject; if (s) s.getTracks().forEach((t) => t.stop()); // release the camera
  video.srcObject = null; state.hand = false; handBtn.textContent = 'Use my hand'; // back to tapping
}
async function loadTracker() {                                     // MediaPipe Hand Landmarker
  const base = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14'; // pinned version
  const { FilesetResolver, HandLandmarker } = await import(`${base}/vision_bundle.mjs`); // the library
  const files = await FilesetResolver.forVisionTasks(`${base}/wasm`); // its WebAssembly files
  return HandLandmarker.createFromOptions(files, {                 // build it
    baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task', delegate: 'GPU' }, // hosted model
    runningMode: 'VIDEO', numHands: 1,                             // video frames, one hand
  });
}
function trackHand(now) {                                          // run once per frame while the camera is on
  if (!state.hand || video.readyState < 2) return;                 // nothing to read yet
  const lm = tracker.detectForVideo(video, now).landmarks?.[0];    // 21 points, or none
  if (!lm) return;                                                 // no hand in view
  state.aim.x = 1 - lm[9].x;                                       // mirror, so it moves like a mirror
  state.aim.y = lm[9].y;                                           // knuckles' height
  state.wristY.push([now, lm[0].y]);                               // remember the wrist height
  while (state.wristY.length && now - state.wristY[0][0] > 160) state.wristY.shift(); // keep the last 160 ms
  const [t0, y0] = state.wristY[0];                                // oldest sample
  const speed = (lm[0].y - y0) / Math.max(1, now - t0) * 1000;     // how fast the wrist is dropping (screen heights per second)
  if (speed > 1.6 && now - state.lastSwing > 380) { state.lastSwing = now; pound(); } // a fast downward swing pounds
}

// ---------- drawing ----------
function resize() {
  dpr = Math.min(devicePixelRatio || 1, 2);                        // sharp but not heavy
  const r = stage.getBoundingClientRect();                         // on-screen size
  stage.width = Math.round(r.width * dpr); stage.height = Math.round(r.height * dpr); // backing store
}
new ResizeObserver(resize).observe(stage);                         // re-measure on layout changes

function frame(now) {
  trackHand(now);                                                  // hand tracking, if on
  const W = stage.width, H = stage.height;                         // canvas size
  ctx.setTransform(1, 0, 0, 1, 0, 0);                              // reset
  drawRoom(W, H);                                                  // warm kitchen light behind
  state.shake *= 0.82;                                             // shake fades out
  const sx = (Math.random() - 0.5) * state.shake * H * 0.02;       // shake offset x
  const sy = (Math.random() - 0.5) * state.shake * H * 0.02;       // shake offset y
  ctx.translate(sx, sy);                                           // apply it

  const cx = W / 2, base = H * 0.9;                                // pilón center and floor line
  const tw = Math.min(W * 0.46, H * 0.5);                           // rim width
  const top = base - tw * 0.95;                                    // rim height
  const ry = tw * 0.13;                                            // rim ellipse depth
  const lift = state.doneAt ? easeIn(clamp((now - state.doneAt - 250) / 900, 0, 1)) : 0; // pilón lifting off at the end

  drawPlate(cx, base, tw, now);                                    // the plate (and mofongo once it's done)
  ctx.save();
  ctx.translate(0, -lift * H * 1.25);                              // lift the whole pilón away
  ctx.globalAlpha = 1 - lift * 0.4;                                // fade a little as it goes
  drawPilon(cx, base, top, tw, ry, now);                           // the pilón, its contents and the pestle
  ctx.restore();
  drawCrumbs(cx, top, tw);                                         // flying bits on top of everything
  requestAnimationFrame(frame);                                    // next frame
}

function drawRoom(W, H) {                                          // warm light on a dark wood counter
  const g = ctx.createRadialGradient(W * 0.5, H * 0.45, 0, W * 0.5, H * 0.45, Math.max(W, H) * 0.7); // pool of light
  g.addColorStop(0, '#6b3a1f'); g.addColorStop(0.5, '#3a1d0f'); g.addColorStop(1, '#170b06'); // warm to dark
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);                     // paint the room
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(0, H * 0.9, W, H * 0.1); // the counter edge
}

function drawPilon(cx, base, top, tw, ry, now) {
  const waist = top + tw * 0.55;                                   // narrow middle of the pilón
  // Body: bowl, waist, flared foot.
  const body = new Path2D();                                       // the outline
  body.moveTo(cx - tw / 2, top);                                   // rim, left
  body.bezierCurveTo(cx - tw * 0.52, top + tw * 0.28, cx - tw * 0.3, waist - tw * 0.05, cx - tw * 0.24, waist); // bowl curving in
  body.bezierCurveTo(cx - tw * 0.22, waist + tw * 0.2, cx - tw * 0.42, base - tw * 0.08, cx - tw * 0.4, base); // waist out to the foot
  body.lineTo(cx + tw * 0.4, base);                                // along the floor
  body.bezierCurveTo(cx + tw * 0.42, base - tw * 0.08, cx + tw * 0.22, waist + tw * 0.2, cx + tw * 0.24, waist); // foot back to the waist
  body.bezierCurveTo(cx + tw * 0.3, waist - tw * 0.05, cx + tw * 0.52, top + tw * 0.28, cx + tw / 2, top); // waist up to the rim
  body.closePath();                                                // sealed
  const wood = ctx.createLinearGradient(cx - tw / 2, 0, cx + tw / 2, 0); // caoba wood, lit from the left
  wood.addColorStop(0, '#2c1309'); wood.addColorStop(0.3, '#9a5530'); wood.addColorStop(0.45, '#b8703f'); // shadow, body, highlight
  wood.addColorStop(0.75, '#6d3519'); wood.addColorStop(1, '#241007');                  // falling into shadow
  ctx.fillStyle = wood; ctx.fill(body);                            // paint the wood
  ctx.save(); ctx.clip(body);                                      // grain stays inside the wood
  ctx.strokeStyle = 'rgba(35,12,4,0.35)'; ctx.lineWidth = Math.max(1, tw * 0.006); // dark grain lines
  for (let i = -6; i <= 6; i++) {                                  // thirteen grain lines
    const x = cx + i * tw * 0.075;                                 // spread across the body
    ctx.beginPath(); ctx.moveTo(x, top);                           // start at the rim
    ctx.bezierCurveTo(x + tw * 0.03 * Math.sin(i), top + tw * 0.4, x - tw * 0.04 * Math.cos(i), base - tw * 0.4, x * 0.85 + cx * 0.15, base); // wavy line down to the foot
    ctx.stroke();                                                  // draw it
  }
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(cx - tw, waist - tw * 0.03, tw * 2, tw * 0.06); // carved ring at the waist
  ctx.restore();                                                   // end the clip

  // Rim and opening.
  ellipse(cx, top, tw / 2, ry, '#c27a46');                          // the flat top of the rim
  ellipse(cx, top + ry * 0.12, tw * 0.43, ry * 0.8, '#1f0d06');     // the dark opening
  // Contents, clipped to the opening.
  ctx.save();
  ctx.beginPath(); ctx.ellipse(cx, top + ry * 0.12, tw * 0.43, ry * 0.8, 0, 0, Math.PI * 2); ctx.clip(); // stay inside the opening
  const mashed = state.pounds / POUNDS;                            // 0 to 1
  ellipse(cx, top + ry * 0.35, tw * 0.42, ry * 0.75, mixColor('#b07a2a', '#d9a441', mashed)); // the mash, getting smoother and brighter
  for (const c of chunks) {                                        // every piece still whole
    const x = cx + c.x * tw * 0.4, y = top + ry * 0.3 + c.y * ry * 0.65; // its spot in the opening
    ctx.save(); ctx.translate(x, y); ctx.rotate(c.rot);            // place and turn it
    ctx.fillStyle = c.color; ctx.strokeStyle = c.edge; ctx.lineWidth = Math.max(1, tw * 0.006); // its colors
    ctx.beginPath(); ctx.ellipse(0, 0, c.r * tw * 0.22, c.r * tw * 0.15, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); // a rough chunk
    ctx.restore();                                                 // next piece
  }
  ctx.restore();                                                   // end the clip

  // The pestle (mazo).
  const t = (now - state.strikeAt) / (reduced ? 1 : 1000);         // seconds since the strike
  const down = t < 0.11 ? easeIn(t / 0.11) : t < 0.32 ? 1 - easeOut((t - 0.11) / 0.21) : 0; // fast down, slower back up
  const hoverX = cx + clamp(state.aim.x - 0.5, -0.5, 0.5) * tw * 0.5; // follows the pointer side to side
  const hoverY = top - tw * (0.32 - clamp(state.aim.y - 0.4, -0.3, 0.3) * 0.25); // and a little up and down
  const hx = hoverX + (cx - hoverX) * down * 0.6;                  // swings toward the middle on a strike
  const hy = hoverY + (top + ry * 0.25 - hoverY) * down;           // and down into the bowl
  drawPestle(hx, hy, tw, down);                                    // draw it
  // Front lip of the rim over the pestle, so it looks like it's inside.
  ctx.save();
  ctx.beginPath(); ctx.ellipse(cx, top, tw / 2, ry, 0, 0, Math.PI); ctx.ellipse(cx, top + ry * 0.12, tw * 0.43, ry * 0.8, 0, Math.PI, 0, true); ctx.closePath(); // a crescent: front of the rim
  ctx.fillStyle = '#a9663a'; ctx.fill();                           // rim wood
  ctx.restore();
}

function drawPestle(hx, hy, tw, down) {                            // a wooden mazo, head down, handle up and to the right
  const len = tw * 0.95, head = tw * 0.12;                         // size
  const angle = -1.15 + down * 0.25;                               // tilt, straightening on the strike
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(angle + Math.PI / 2); // put the origin at the head
  const g = ctx.createLinearGradient(-head, 0, head, 0);           // round wood shading
  g.addColorStop(0, '#3a1a0b'); g.addColorStop(0.4, '#b06a3a'); g.addColorStop(1, '#4a2210'); // dark, lit, dark
  ctx.fillStyle = g;                                               // use it
  ctx.beginPath();                                                 // the pestle shape
  ctx.moveTo(-head * 0.9, 0);                                      // head, left
  ctx.quadraticCurveTo(-head, head * 1.2, 0, head * 1.25);         // rounded striking end
  ctx.quadraticCurveTo(head, head * 1.2, head * 0.9, 0);           // other side
  ctx.lineTo(head * 0.45, -len);                                   // taper up the handle
  ctx.quadraticCurveTo(0, -len - head * 0.5, -head * 0.45, -len);  // rounded handle end
  ctx.closePath(); ctx.fill();                                     // paint it
  ctx.restore();
}

function drawPlate(cx, base, tw, now) {                            // the plate, and the mofongo once it's done
  ctx.save();
  if (!state.doneAt) { ellipse(cx, base, tw * 0.5, tw * 0.07, 'rgba(0,0,0,0.35)'); ctx.restore(); return; } // before it's done: just the pilón's shadow on the counter
  ctx.globalAlpha = clamp((now - state.doneAt - 300) / 500, 0, 1); // the plate fades in as the pilón lifts
  const plate = ctx.createRadialGradient(cx, base, 0, cx, base, tw * 0.75); // white plate with a soft edge
  plate.addColorStop(0, '#ffffff'); plate.addColorStop(0.85, '#ecebe6'); plate.addColorStop(1, '#bdb8ae'); // white to rim shadow
  ellipse(cx, base - tw * 0.02, tw * 0.75, tw * 0.17, plate);       // the plate
  {                                                                // the mofongo dome, shaped by the pilón
    const dw = tw * 0.36, dh = tw * 0.42, dy = base - tw * 0.04;   // dome size and base line
    const dome = new Path2D();                                     // dome outline
    dome.moveTo(cx - dw, dy);                                      // bottom left
    dome.bezierCurveTo(cx - dw, dy - dh * 0.9, cx - dw * 0.6, dy - dh, cx, dy - dh); // up the left side
    dome.bezierCurveTo(cx + dw * 0.6, dy - dh, cx + dw, dy - dh * 0.9, cx + dw, dy); // down the right side
    dome.closePath();                                              // seal
    const g = ctx.createLinearGradient(cx - dw, 0, cx + dw, 0);    // golden mash, lit from the left
    g.addColorStop(0, '#a8701f'); g.addColorStop(0.35, '#e7b648'); g.addColorStop(1, '#9a621a'); // shadow, gold, shadow
    ctx.fillStyle = g; ctx.fill(dome);                             // paint the dome
    ctx.save(); ctx.clip(dome);                                    // texture stays on the dome
    ctx.fillStyle = 'rgba(120,70,20,0.35)';                        // flecks of chicharrón and garlic in the mash
    for (let i = 0; i < 90; i++) { const a = (i * 137.5) % 360, r = (i % 17) / 17; ctx.fillRect(cx + Math.cos(a) * dw * r, dy - dh * 0.5 + Math.sin(a) * dh * 0.5 * r, tw * 0.012, tw * 0.008); } // scattered flecks
    ctx.restore();
    drawTopping(cx, dy - dh, tw);                                  // the topping on the crown
    drawCaldo(cx + tw * 0.5, base - tw * 0.06, tw);                // the little cup of broth, like their real plate
  }
  ctx.restore();
}

function drawTopping(cx, y, tw) {                                  // a drawing of each topping, sitting on top
  const s = tw * 0.07;                                             // size unit
  const piece = (dx, dy, w, h, fill, top, rot = 0) => {            // one chunk with a crisp top face
    ctx.save(); ctx.translate(cx + dx * s, y + dy * s); ctx.rotate(rot); // place it
    ctx.fillStyle = fill; ctx.fillRect(-w * s / 2, -h * s / 2, w * s, h * s); // body
    if (top) { ctx.fillStyle = top; ctx.fillRect(-w * s / 2, -h * s / 2, w * s, h * s * 0.35); } // crispy top
    ctx.restore();
  };
  switch (state.topping) {
    case 'chicharron': piece(-1.2, 0.4, 2, 1.4, '#9a4f22', '#c7773a', -0.2); piece(0.9, 0.2, 2.2, 1.5, '#8c461d', '#c06d34', 0.15); piece(0, -0.8, 1.8, 1.3, '#a3582a', '#d08447', 0.05); break; // pork cracklings
    case 'pernil': piece(-1, 0.3, 2.4, 1.2, '#c48266', '#7d3a1a', -0.25); piece(1, 0, 2.2, 1.3, '#b9745a', '#83401c', 0.2); piece(0, -0.9, 2, 1, '#c78a6e', '#7a3818', 0); break; // roast pork with crispy skin
    case 'pollo': piece(-1, 0.3, 1.8, 1.4, '#c98b3d', '#e0a85a', -0.3); piece(1, 0.1, 1.9, 1.5, '#be7f35', '#dda152', 0.25); piece(0, -0.8, 1.7, 1.3, '#cf9545', '#e8b56a', 0); break; // fried chicken chunks
    case 'queso': piece(-0.9, 0, 2.4, 1.2, '#f2d08a', '#c9933a', -0.15); piece(1, -0.4, 2.4, 1.2, '#f4d696', '#c48c35', 0.2); break; // fried cheese
    case 'bistec': piece(-1, 0.2, 3, 0.9, '#5b2e1a', null, -0.3); piece(1, 0, 3, 0.9, '#643420', null, 0.25); // steak strips
      ctx.strokeStyle = '#f6f0e2'; ctx.lineWidth = s * 0.25; for (const dx of [-1.4, 0.2, 1.4]) { ctx.beginPath(); ctx.ellipse(cx + dx * s, y - 0.6 * s, s * 0.9, s * 0.45, 0, 0, Math.PI * 2); ctx.stroke(); } break; // onion rings
    case 'camarones': ctx.strokeStyle = '#f08a5d'; ctx.lineCap = 'round'; ctx.lineWidth = s * 0.7; // curled shrimp
      for (const [dx, dy] of [[-1.3, 0.2], [0.3, -0.5], [1.4, 0.3]]) { ctx.beginPath(); ctx.arc(cx + dx * s, y + dy * s, s * 0.9, 0.3, Math.PI * 1.6); ctx.stroke(); } break; // three C-shaped shrimp
  }
}

function drawCaldo(x, y, tw) {                                     // small steel cup of broth
  const w = tw * 0.13;                                             // cup size
  ellipse(x, y, w, w * 0.32, '#9aa3ab');                            // cup body base
  ctx.fillStyle = '#b7bec4'; ctx.fillRect(x - w, y - w * 0.7, w * 2, w * 0.7); // cup wall
  ellipse(x, y - w * 0.7, w, w * 0.32, '#d4d9dd');                  // rim
  ellipse(x, y - w * 0.66, w * 0.86, w * 0.25, '#a8642a');          // the broth
}

function drawCrumbs(cx, top, tw) {                                 // bits that fly out on each pound
  for (const c of crumbs) {
    c.x += c.vx * 0.016; c.y += c.vy * 0.016; c.vy += 3.2 * 0.016; c.life -= 0.02; // move, fall, fade
    ctx.globalAlpha = Math.max(0, c.life);                         // fading
    ctx.fillStyle = c.gold ? '#e2ab46' : '#f4ecd4';                // plantain or garlic
    ctx.beginPath(); ctx.arc(cx + c.x * tw * 0.5, top + c.y * tw * 0.5, tw * 0.012, 0, Math.PI * 2); ctx.fill(); // one crumb
  }
  ctx.globalAlpha = 1;                                             // reset
  crumbs = crumbs.filter((c) => c.life > 0);                       // drop the faded ones
}

// ---------- helpers ----------
function ellipse(x, y, rx, ry, fill) { ctx.fillStyle = fill; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); } // filled ellipse
function mixColor(a, b, t) {                                       // blend two hex colors
  const p = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16); // one channel
  const c = [0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * t)); // blend each channel
  return `rgb(${c.join(',')})`;                                    // CSS color
}
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));            // keep v between a and b
const easeIn = (t) => t * t;                                       // slow start, fast end
const easeOut = (t) => 1 - (1 - t) * (1 - t);                      // fast start, slow end

// ---------- open-now badge ----------
const badge = document.getElementById('open-badge');                // header badge
function updateBadge() {
  const ny = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/New_York' })); // New Windsor time
  const h = ny.getHours() + ny.getMinutes() / 60;                  // hours as a decimal
  const open = h >= 10 && h < 21;                                  // 10 AM to 9 PM, every day
  badge.textContent = open ? 'Open now until 9 PM' : (h < 10 ? 'Opens today at 10 AM' : 'Opens tomorrow at 10 AM'); // plain words
  badge.classList.toggle('is-open', open);                         // green dot when open
}
updateBadge(); setInterval(updateBadge, 60000);                    // now, and every minute

fill(); updateMeter(); say('Fresh plantains in the pilón. Tap it to pound.'); // ready to go
requestAnimationFrame(frame);                                      // start drawing
