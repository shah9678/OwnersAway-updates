'use strict';
const flipCard = document.getElementById('flip-card');
const flipLabel = document.getElementById('flip-label');
const readBoth = document.getElementById('read-both');
if (flipCard && flipLabel && readBoth && window.CSS && CSS.supports('transform-style','preserve-3d')) {
  const model = flipCard.querySelector('.artifact');
  function buildRim() {
    const w = flipCard.clientWidth, h = flipCard.clientHeight;
    if (!w || !h) return;
    const r = w * .051, depth = w * .60 / 88.9 / 2;
    model.style.setProperty('--cut', r + 'px');
    model.style.setProperty('--depth', depth + 'px');
    model.querySelectorAll('.rim').forEach(el => el.remove());
    const points = [];
    [[w-r,r,-90],[w-r,h-r,0],[r,h-r,90],[r,r,180]].forEach(([x,y,angle]) => {
      for (let k=0;k<=10;k++) {
        const a = (angle + k*9) * Math.PI / 180;
        points.push([x+r*Math.cos(a),y+r*Math.sin(a)]);
      }
    });
    const batch = document.createDocumentFragment();
    for (let i=0;i<points.length;i++) {
      const [x,y]=points[i], [nx,ny]=points[(i+1)%points.length];
      const wall=document.createElement('i');
      wall.className='rim';
      wall.style.left=(x+nx)/2+'px';
      wall.style.top=(y+ny)/2+'px';
      wall.style.width=Math.hypot(nx-x,ny-y)+.3+'px';
      wall.style.transform='translate(-50%,-50%) rotateZ('+Math.atan2(ny-y,nx-x)+'rad) rotateX(90deg)';
      batch.appendChild(wall);
    }
    model.prepend(batch);
  }
  flipCard.addEventListener('click', () => {
    const toBack = flipCard.dataset.side === 'front';
    flipCard.dataset.side = toBack ? 'back' : 'front';
    flipCard.setAttribute('aria-label', toBack ? 'Flip card to front' : 'Flip card to back');
    flipLabel.textContent = toBack ? '↻ Tap to see the front' : '↻ Tap to see the back';
  });
  document.documentElement.classList.add('has-flip');
  readBoth.open = false;
  buildRim();
  if ('ResizeObserver' in window) new ResizeObserver(buildRim).observe(flipCard);
  else window.addEventListener('resize', buildRim);
}
