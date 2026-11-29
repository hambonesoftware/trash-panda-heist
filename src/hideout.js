const CSS = `
  .bakery-hideout {
    position: fixed; inset: 0 0 0 auto; margin: auto max(24px, 6vw) auto auto;
    box-sizing: border-box; width: min(360px, calc(100vw - 32px)); max-width: none;
    max-height: calc(100dvh - 32px); padding: 0; color: #fff1d8;
    background: rgba(18, 44, 48, .94); border: 1px solid #cc9d5d;
    border-radius: 18px; box-shadow: 0 12px 40px #0b0b14aa;
    overflow: auto; overscroll-behavior: contain;
  }
  .bakery-hideout::backdrop {
    background: linear-gradient(90deg, rgba(10, 11, 26, .06), rgba(10, 11, 26, .42));
  }
  .bakery-hideout__sheet { padding: clamp(16px, 4vw, 25px); }
  .bakery-hideout h2 {
    color: #ffd186; margin: 0 0 14px;
    font: 400 clamp(26px, 4vw, 36px)/1 var(--display, system-ui);
  }
  .bakery-hideout h3 { font-size: 17px; margin: 0 0 4px; }
  .bakery-hideout p { font-size: 13px; margin: 0; line-height: 1.4; }
  .bakery-hideout__trophy {
    display: grid; grid-template-columns: 53px 1fr; align-items: center; gap: 12px;
    padding: 12px; border: 1px solid #ad8359; border-radius: 11px; background: #202d2d;
  }
  .bakery-hideout__medallion {
    display: grid; place-items: center; width: 51px; height: 51px; border-radius: 50%;
    border: 1px dashed #d8ab6c; background: #3f3830; font-size: 29px;
  }
  .bakery-hideout__medallion[data-earned="false"] { filter: grayscale(1); }
  .bakery-hideout__trophy[data-earned="true"] { background: linear-gradient(115deg, #57402a, #283631); }
  .bakery-hideout__record { margin: 14px 0 12px; }
  .bakery-hideout__record h3 { font-size: 14px; }
  .bakery-hideout__stamps { list-style: none; padding: 0; margin: 7px 0 0; display: flex; gap: 5px; }
  .bakery-hideout__stamps li {
    border: 1px dashed #9ba295; border-radius: 6px; padding: 4px 6px; text-align: center;
    color: #eeeadc; flex: 1; font-size: 12px; white-space: nowrap;
  }
  .bakery-hideout__stamps li[data-earned="true"] { border-style: solid; border-color: #e4b66e; color: #ffda96; background: #514331; }
  .bakery-hideout__actions { display: flex; gap: 8px; }
  .bakery-hideout button {
    flex: 1; min-width: 44px; min-height: 44px; padding: 6px 9px; border-radius: 8px;
    border: 1px solid #c19862; background: #1d393d; color: #fff1d8; cursor: pointer;
    font: 700 14px/1.2 system-ui, sans-serif; touch-action: manipulation;
  }
  .bakery-hideout button[data-action="replay"] { background: #ffd186; color: #282118; }
  .bakery-hideout button:focus-visible { outline: 3px solid #fff3c1; outline-offset: 2px; }
  @media (max-width: 640px) and (orientation: portrait) {
    .bakery-hideout { inset: auto 0 0; margin: 0 auto max(10px, env(safe-area-inset-bottom)); max-height: 55dvh; }
  }
  @media (max-height: 440px) and (orientation: landscape) {
    .bakery-hideout { width: min(360px, 52vw); margin-right: max(12px, env(safe-area-inset-right)); max-height: calc(100dvh - 20px); }
    .bakery-hideout__sheet { padding: 12px; }
    .bakery-hideout h2, .bakery-hideout__record { margin-bottom: 8px; }
    .bakery-hideout__record { margin-top: 8px; }
  }
`;

const STAMPS = [['bounced', 'Awning'], ['cart', 'Cart'], ['escaped', 'Escape']];

export function createHideoutUI({ wrap = document.getElementById('wrap'), onClose, onReplay, onMute }) {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.append(style);

  const dialog = document.createElement('dialog');
  dialog.className = 'bakery-hideout';
  dialog.setAttribute('aria-labelledby', 'bakery-hideout-title');
  dialog.innerHTML = `
    <div class="bakery-hideout__sheet">
      <h2 id="bakery-hideout-title">Rooftop Hideout</h2>
      <section class="bakery-hideout__trophy" aria-labelledby="bakery-trophy-title">
        <span class="bakery-hideout__medallion" aria-hidden="true">🥐</span>
        <div><h3 id="bakery-trophy-title">Golden Croissant</h3><p class="bakery-hideout__status"></p></div>
      </section>
      <section class="bakery-hideout__record" aria-labelledby="bakery-record-title">
        <h3 id="bakery-record-title">Bakery milestones</h3>
        <ul class="bakery-hideout__stamps">
          ${STAMPS.map(([id, label]) => `<li data-stamp="${id}"><span aria-hidden="true"></span> ${label}</li>`).join('')}
        </ul>
      </section>
      <div class="bakery-hideout__actions">
        <button type="button" data-action="back" autofocus>Back</button>
        <button type="button" data-action="replay">Replay Bakery</button>
        ${onMute ? '<button type="button" data-action="mute">Toggle sound</button>' : ''}
      </div>
    </div>`;
  wrap.append(dialog);

  const back = dialog.querySelector('[data-action="back"]');
  const replay = dialog.querySelector('[data-action="replay"]');
  const trophy = dialog.querySelector('.bakery-hideout__trophy');
  const medallion = dialog.querySelector('.bakery-hideout__medallion');
  const status = dialog.querySelector('.bakery-hideout__status');
  const stamps = STAMPS.map(([id, label]) => ({ id, label, element: dialog.querySelector(`[data-stamp="${id}"]`) }));

  function close() {
    if (dialog.open) dialog.close();
  }

  back.addEventListener('click', () => { close(); onClose?.(); });
  replay.addEventListener('click', () => { close(); onReplay?.(); });
  dialog.querySelector('[data-action="mute"]')?.addEventListener('click', onMute);
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    close();
    onClose?.();
  });
  for (const eventType of ['keydown', 'keyup', 'pointerdown', 'pointerup', 'click']) {
    dialog.addEventListener(eventType, event => event.stopPropagation());
  }

  return {
    open(progress) {
      const earned = progress?.treasures?.includes('golden-croissant') ?? false;
      trophy.dataset.earned = medallion.dataset.earned = String(earned);
      status.textContent = earned
        ? (progress.storageAvailable ? 'On display and saved on this device.' : 'On display for this session. Device storage is unavailable.')
        : 'Find it on the Sunrise Bakery roof, then bring it back to the slingshot.';
      for (const { id, label, element } of stamps) {
        const earnedStamp = progress?.bakery?.best?.[id] === true;
        element.dataset.earned = String(earnedStamp);
        element.firstElementChild.textContent = earnedStamp ? '✓' : '○';
        element.setAttribute('aria-label', `${label} ${earnedStamp ? 'complete' : 'incomplete'}`);
      }
      if (!dialog.open) dialog.showModal();
    },
    close,
    destroy() { close(); dialog.remove(); style.remove(); },
    isOpen() { return dialog.open; },
  };
}
