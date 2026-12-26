export function bindMenuIconAnimation(icon, reducedMotion, entering, createAnimations) {
  const replay = icon.closest('button.menu-icon-replay');
  if (!replay) return;

  let animations = [];

  function stop() {
    animations.forEach((animation) => animation.cancel());
    animations = [];
    replay.removeAttribute('aria-disabled');
  }

  function play() {
    if (reducedMotion.matches) return;
    if (animations.length) {
      if (animations.at(-1).playState !== 'finished') return;
      stop();
    }

    animations = createAnimations();
    const end = animations.at(-1);
    if (!end) return;

    replay.setAttribute('aria-disabled', 'true');

    const finish = () => {
      if (animations.includes(end)) stop();
    };
    end.onfinish = finish;
    end.oncancel = finish;
  }

  function onMotionChange() {
    replay.disabled = reducedMotion.matches;
    if (reducedMotion.matches) stop();
  }

  replay.addEventListener('click', play);
  reducedMotion.addEventListener('change', onMotionChange);
  onMotionChange();
  if (entering) play();

  return () => {
    stop();
    replay.removeEventListener('click', play);
    reducedMotion.removeEventListener('change', onMotionChange);
  };
}
