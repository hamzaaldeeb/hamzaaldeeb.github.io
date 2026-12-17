(function () {
  'use strict';
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;

  const quiet = window.matchMedia('(prefers-reduced-motion: reduce)');
  const clickable = 'button, a[href], [role="button"], summary, input[type="button"], input[type="submit"], input[type="reset"], .project-visual';
  let context, bubble, playing;

  function makeBubble(ctx) {
    const sound = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.095), ctx.sampleRate);
    const samples = sound.getChannelData(0);
    const duration = sound.duration;
    let phase = 0;
    for (let i = 0; i < samples.length; i++) {
      const time = i / ctx.sampleRate;
      phase += 2 * Math.PI * (370 + 290 * Math.exp(-time / 0.015)) / ctx.sampleRate;
      const attack = Math.min(time / 0.004, 1);
      const tail = Math.min((duration - time) / 0.014, 1);
      samples[i] = 0.066 * attack * attack * Math.exp(-time / 0.021) * tail * tail *
        (Math.sin(phase) + 0.16 * Math.sin(phase * 2.03));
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
