const root = document.documentElement;

// Mouse or finger? The CSS shows the mouse-over look only on html.mouse, so a tap never leaves it behind
addEventListener('pointermove', (e) => root.classList.toggle('mouse', e.pointerType !== 'touch'), { passive: true });
addEventListener('pointerdown', (e) => e.pointerType === 'touch' && root.classList.remove('mouse'), { passive: true });
// Safari on the iPhone shows the pressed look (:active) only if the page listens for touches
document.addEventListener('touchstart', () => {}, { passive: true });

const burger = document.getElementById('burger');
const menu = document.getElementById('menu');
function setMenu(open: boolean) {
  if (!burger || !menu) return;
  menu.hidden = !open;
  burger.setAttribute('aria-expanded', String(open));
}
burger?.addEventListener('click', () => setMenu(!!menu?.hidden));
menu?.addEventListener('click', (e) => (e.target as Element).closest('a') && setMenu(false));
addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || !menu || menu.hidden) return;
  setMenu(false);
  burger?.focus();
});
