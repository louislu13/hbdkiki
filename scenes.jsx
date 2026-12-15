import React, { useLayoutEffect, useRef } from 'react';
import { together } from './draw.js';

export const art = name => import.meta.env.BASE_URL + 'art/comic/' + name + '.webp';
const upcoming = [
  'noodles', 'tug', 'cardholder', 'gold', 'watch', 'fish', 'teppan', 'buffet', 'finedining',
  'stub', 'dinner', 'promise', 'pencil', 'loose',
];

export function preloadArt() {
  for (const name of upcoming) {
    const image = new Image();
    image.src = art(name);
    image.decode().catch(() => {});
  }
}

// The gift stage uses a 600 x 610 drawing grid. The two red ends meet at
// the cat's paws. Each hand-drawn pose has a slightly different grip point.
function stretchRibbon(scene, amount, dx = 0, dy = 0) {
  const canvas = scene.querySelector('canvas');
  if (!canvas) return;

  const reach = amount < 0;
  const tense = amount > 0.42;
  scene.dataset.pull = reach ? 'reach' : tense ? 'tense' : 'hold';
  const pull = Math.max(0, amount);
  scene.style.setProperty('--pull', pull);
  const pawX = (reach ? 239 : tense ? 327 : 317) + pull * 12;
  const pawY = (tense ? 286 : 293) - pull * 5;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.clearRect(0, 0, 600, 610);
  ctx.strokeStyle = '#f42c27';
  ctx.lineCap = 'round';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(146, 197);
  ctx.quadraticCurveTo(209, 247 - 12 * pull, pawX, pawY);
  ctx.moveTo(258, 281);
  ctx.quadraticCurveTo(282, 293 - 9 * pull, pawX, pawY + 2);
  ctx.stroke();

  // The loose ribbon below the parcel follows the finger even on a short tug.
  ctx.beginPath();
  ctx.moveTo(257, 419);
  ctx.bezierCurveTo(259, 494, 177 + dx * 0.3, 511, 220 + dx * 0.4, 536 + dy * 0.4);
  ctx.bezierCurveTo(250 + dx, 555 + dy, 300 + dx, 510 + dy, 337 + dx, 557 + dy);
  ctx.quadraticCurveTo(344 + dx, 566 + dy, 362 + dx, 565 + dy);
  ctx.stroke();
}

export function usePull(scene, onOpen, enabled) {
  const gesture = useRef(null);

  useLayoutEffect(() => {
    if (enabled) stretchRibbon(scene.current, 0);
  }, [scene, enabled]);

  if (!enabled) return {};

  function start(event) {
    if (!event.isPrimary || event.button !== 0 || gesture.current) return;
    const stage = scene.current;
    gesture.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      scale: 600 / stage.getBoundingClientRect().width,
      reduced: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    if (!gesture.current.reduced) stretchRibbon(stage, -1);
  }

  function move(event) {
    const drag = gesture.current;
    if (!drag || drag.id !== event.pointerId || drag.reduced) return;
    const dx = (event.clientX - drag.x) * drag.scale;
    const dy = (event.clientY - drag.y) * drag.scale;
    const distance = Math.hypot(dx, dy);
    if (distance < 5) return;
    const damping = 1 / (1 + distance / 62);
    stretchRibbon(scene.current, Math.min(1, distance / 115), dx * damping, dy * damping);
  }

  function finish(event) {
    if (gesture.current?.id !== event.pointerId) return;
    gesture.current = null;
    stretchRibbon(scene.current, 0);
    if (event.type === 'pointerup') onOpen();
  }

  return {
    onPointerDown: start,
    onPointerMove: move,
    onPointerUp: finish,
    onPointerCancel: finish,
    onLostPointerCapture: finish,
  };
}

function LittlePicture({ item, className }) {
  return <img className={className} src={art(item.art || 'letter')} alt="" />;
}

export function GiftScene({ item, motion }) {
  const wrapped = !item || motion === 'unwrap';
  return (
    <div className="gift-stage">
      <img className="flags" src={art('flags')} alt="" />
      <img className="secret" src={art('letter')} alt="" />
      {item && (
        <div className="prize">
          <LittlePicture item={item} className="present" />
          <strong>{item.name}</strong>
        </div>
      )}
      {wrapped && (
        <>
          <div className="parcel">
            <img className="parcel-top" src={art('box')} alt="" />
            <img className="parcel-bottom" src={art('box')} alt="" />
          </div>
          <canvas className="ribbon" width="1200" height="1220" aria-hidden="true" />
        </>
      )}
      <div className="box-cat" role="img" aria-label={item ? '貓仔跌咗入紙箱' : '貓仔拉實條紅絲帶'} />
      <img className="cupcake" src={art('cupcake')} alt="" />
      {item && <>
        <img className="loose" src={art('loose')} alt="" />
        <span className="aside">個箱係我嘅。</span>
      </>}
    </div>
  );
}

export function MenuScene({ item, motion }) {
  return (
    <div className="menu-stage">
      <div className="book" role="img" aria-label={item ? '貓仔偷偷拉走一條麵' : '貓仔匿咗喺餐牌後面'} />
      {item ? <LittlePicture item={item} className="dish" /> : <img className="dish" src={art('fish')} alt="" />}
      {item && (
        <div className="restaurant">
          <strong>{item === together ? '同你\n一齊去揀' : item.name.replace(' ', '\n')}</strong>
        </div>
      )}
      {(!item || motion === 'unfold' || motion === 'redraw') && (
        <div className="leaf" aria-hidden="true">{!item || motion === 'unfold' ? '餐牌' : ''}</div>
      )}
    </div>
  );
}

export function Invitation({ gift, meal, heading }) {
  return (
    <article className="invitation">
      <div className="paper">
        <h1 tabIndex="-1" ref={heading}>
          <img src={art('promise')} alt="約定你" />
        </h1>
        <div className="promise">
          <div>
            <strong>{gift === together ? '生日禮物' : gift.name}</strong>
            <span>{gift === together ? together.name : gift.detail}</span>
          </div>
          <LittlePicture item={gift} className="sketch" />
        </div>
        <div className="promise">
          <div>
            <strong>{meal === together ? '生日餐廳' : meal.name}</strong>
            <span>{meal === together ? together.name : '訂位我搞掂'}</span>
          </div>
          <LittlePicture item={meal} className="sketch" />
        </div>
        <p>生日快樂呀，今日你話事！</p>
      </div>
      <img className="pocket" src={art('sleep')} alt="貓仔攤喺紙箱上面瞓着咗" />
      <div className="delivery" aria-hidden="true">
        <img className="sealed" src={art('letter')} alt="" />
        <div className="box-cat" />
      </div>
    </article>
  );
}
