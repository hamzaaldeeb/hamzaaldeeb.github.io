(function () {
  'use strict';
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;

  const quiet = window.matchMedia('(prefers-reduced-motion: reduce)');
  const clickable = 'button, a[href], [role="button"], summary, input[type="button"], input[type="submit"], input[type="reset"], .project-visual';
  let context, bubble, playing;

  function makeBubble(ctx) {
    const sound = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.165), ctx.sampleRate);
    const samples = sound.getChannelData(0);
    let phase = 0;
    let releasePhase = 0;
    for (let i = 0; i < samples.length; i++) {
      const time = i / ctx.sampleRate;
      const swell = Math.sin(Math.PI * Math.min(time / 0.038, 1) / 2) ** 2;
      const tail = Math.min((sound.duration - time) / 0.026, 1) ** 2;
      // The resonant tone rises as the bubble opens, then rings out in the water.
      const pitch = 275 + 590 * (1 - Math.exp(-Math.pow(time / 0.077, 3)));
      phase += 2 * Math.PI * pitch / ctx.sampleRate;
      const releaseTime = Math.max(0, time - 0.059);
      releasePhase += 2 * Math.PI * (440 + 560 * (1 - Math.exp(-releaseTime / 0.023))) / ctx.sampleRate;
      const release = (1 - Math.exp(-releaseTime / 0.006)) * Math.exp(-releaseTime / 0.018);
      samples[i] = tail * (
        0.092 * swell * Math.exp(-time / 0.053) * (Math.sin(phase) + 0.12 * Math.sin(phase * 1.92)) +
        0.015 * release * Math.sin(releasePhase)
      );
    }
    return sound;
  }

  function pop() {
    if (quiet.matches || document.hidden) return;
    try {
      if (!context) context = new Audio();
      if (context.state !== 'running') context.resume().catch(function () {});
      if (!bubble) bubble = makeBubble(context);
      if (playing) playing.stop();
      const source = context.createBufferSource();
      source.buffer = bubble;
      source.connect(context.destination);
      source.onended = function () {
        source.disconnect();
        if (playing === source) playing = null;
      };
      source.start();
      playing = source;
    } catch (_) { /* Sound should never interfere with the button's action. */ }
  }

  document.addEventListener('click', function (event) {
    if (!event.isTrusted || !(event.target instanceof Element)) return;
    const control = event.target.closest(clickable);
    if (control && !control.closest(':disabled, [aria-disabled="true"], [inert]')) pop();
  }, { capture: true, passive: true });

  // These custom controls handle Enter and Space directly without a trusted click.
  document.addEventListener('keydown', function (event) {
    if (!event.isTrusted || event.repeat || !(event.target instanceof Element)) return;
    if (event.key !== 'Enter' && event.key !== ' ') return;
    if (event.target.matches('h2[role="button"], .project-card[data-open-gallery][role="button"]')) pop();
  }, { capture: true, passive: true });
})();
