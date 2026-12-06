// Alarm sound for new SOS alerts.
// Browsers only allow sound after the person has touched the page (click, tap or key press).
// So the alarm arms itself on the first touch, including the click on "Log in", and then stays armed.
// An alert that arrives before that flashes the tab title and starts ringing the moment the page is touched.
let ctx = null;
let timer = null;
let titleTimer = null;
let ringing = false;
const listeners = new Set();
const originalTitle = document.title;
const GESTURES = ['pointerdown', 'pointerup', 'mousedown', 'click', 'keydown', 'touchend'];

export const isAlarmArmed = () => ctx?.state === 'running';
const notify = () => listeners.forEach((fn) => fn(isAlarmArmed()));
export function onAlarmArmedChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function getCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    ctx.onstatechange = () => {
      notify();
      if (isAlarmArmed() && ringing) loop();
    };
  }
  return ctx;
}

export function unlockAlarm() {
  const c = getCtx();
  if (!c) return false;
  if (c.state !== 'running') c.resume().catch(() => {});
  return isAlarmArmed();
}

// Call once when the app starts. Any click, tap or key press unlocks (or re-unlocks) the sound.
export function armAlarm() {
  const touch = () => unlockAlarm();
  GESTURES.forEach((g) => window.addEventListener(g, touch, { capture: true, passive: true }));
  document.addEventListener?.('visibilitychange', () => { if (!document.hidden && ctx && ctx.state !== 'running') ctx.resume().catch(() => {}); });
}

function beep() {
  if (!isAlarmArmed()) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'square';
  osc.frequency.setValueAtTime(880, ctx.currentTime);
  osc.frequency.setValueAtTime(660, ctx.currentTime + 0.2);
  gain.gain.value = 0.15;
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + 0.4);
}

function loop() {
  if (timer) return;
  beep();
  timer = setInterval(beep, 900);
}

function flashTitle() {
  if (titleTimer) return;
  let on = false;
  titleTimer = setInterval(() => {
    on = !on;
    document.title = on ? '\u{1F6A8} NEW SOS ALERT' : originalTitle;
  }, 800);
}

export function startAlarm() {
  ringing = true;
  flashTitle(); // still works if the browser is not letting us play sound yet
  unlockAlarm();
  if (isAlarmArmed()) loop();
}

export function stopAlarm() {
  ringing = false;
  clearInterval(timer);
  clearInterval(titleTimer);
  timer = null;
  titleTimer = null;
  document.title = originalTitle;
}
