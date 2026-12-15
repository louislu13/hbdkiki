import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { allRevealed, choiceFor, draw, newStory, pools, restoreStory, together } from './draw.js';
import { art, GiftScene, Invitation, MenuScene, preloadArt, usePull } from './scenes.jsx';
import { isUnlocked, unlock } from './auth.js';
import './style.css';

const storageKey = 'birthday-paper-demo-v3';
const timings = { unwrap: 1120, unfold: 1040, redraw: 580, recall: 220, arrive: 340, deliver: 1750 };

function readStory() {
  try {
    return restoreStory(JSON.parse(sessionStorage.getItem(storageKey)));
  } catch {
    return newStory();
  }
}

function Tickets({ story, onSelect, locked }) {
  const kind = story.step;
  const alternatives = story.seen[kind]
    .filter(name => name !== story[kind])
    .map(name => choiceFor(kind, name));
  const offerTogether = allRevealed(story, kind) && story[kind] !== together.name;
  if (!alternatives.length && !offerTogether) return null;

  return (
    <div className="tickets" role="group" aria-label="揀返之前抽過嘅選項">
      {alternatives.map(item => (
        <button className="ticket" key={item.name} aria-label={'揀返' + item.name}
          disabled={locked} onClick={() => onSelect(item.name)}>
          {item.ticket}
        </button>
      ))}
      {offerTogether && (
        <button className="ticket together" onClick={() => onSelect(together.name)} disabled={locked}>
          {together.name}
        </button>
      )}
    </div>
  );
}

function App() {
  const [open, setOpen] = useState(isUnlocked);
  const [failed, setFailed] = useState(false);
  const password = useRef(null);

  function submit(event) {
    event.preventDefault();
    if (unlock(password.current.value)) {
      setOpen(true);
    } else {
      setFailed(true);
      password.current.select();
    }
  }

  if (open) return <BirthdayDraw />;
  return (
    <main className="sheet lock">
      <h1>今日嘅小秘密</h1>
      <img src={art('sleep')} alt="貓仔瞓喺信封前面" />
      <form onSubmit={submit}>
        <input ref={password} type="password" autoComplete="off" enterKeyHint="go"
          aria-label="密碼" placeholder="輸入密碼" aria-invalid={failed}
          aria-describedby="password-error" onChange={() => setFailed(false)} />
        <p id="password-error" role="alert">{failed && '密碼唔啱喎，再試多次呀'}</p>
        <button className="primary" type="submit">打開</button>
      </form>
    </main>
  );
}

function BirthdayDraw() {
  const [story, setStory] = useState(readStory);
  const [motion, setMotion] = useState('');
  const lock = useRef(null);
  const heading = useRef(null);
  const scene = useRef(null);
  const firstRender = useRef(true);
  const kind = story.step;
  const done = kind === 'done';
  const gift = kind === 'gift';
  const selected = done ? null : choiceFor(kind, story[kind]);
  const initialPull = gift && !selected;
  const busy = Boolean(motion);

  useEffect(() => {
    preloadArt();
    return () => clearTimeout(lock.current);
  }, []);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    heading.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [kind]);

  function save(next, effect = '') {
    if (lock.current !== null) return;
    if (effect) {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      setMotion(effect);
      lock.current = setTimeout(() => {
        setMotion('');
        lock.current = null;
      }, reduced ? 100 : timings[effect]);
    }
    setStory(next);
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // The draw also works when session storage is disabled.
    }
  }

  function pick() {
    if (lock.current !== null || done) return;
    const effect = selected ? 'redraw' : gift ? 'unwrap' : 'unfold';
    save(draw(story), effect);
  }

  const pull = usePull(scene, pick, initialPull);
  const title = gift ? '生日快樂呀' : '去邊度食呀？';
  const nextLabel = gift ? '去揀餐廳' : selected === together ? '就咁啦' : '就食呢個';

  function advance() {
    if (!selected) return pick();
    if (gift) save({ ...story, step: 'meal' }, 'arrive');
    else save({ ...story, step: 'done' }, 'deliver');
  }

  if (done) {
    return (
      <main className={'sheet done ' + motion}>
        <Invitation gift={choiceFor('gift', story.gift)} meal={choiceFor('meal', story.meal)}
          heading={heading} />
        <button className="secondary replay" disabled={busy} onClick={() => save(newStory())}>
          再玩一次
        </button>
      </main>
    );
  }

  return (
    <main className={['sheet', kind, selected ? 'revealed' : 'waiting', motion].join(' ')}>
      <h1 ref={heading} tabIndex="-1" className="chapter-title">
        <img src={art(gift ? 'birthday' : 'dinner')} alt={title} />
      </h1>

      <section className="scene" ref={scene} aria-label={gift ? '生日禮物' : '生日餐廳'}>
        {gift ? <GiftScene item={selected} motion={motion} /> : <MenuScene item={selected} motion={motion} />}
        {!selected && (
          <button className="object-hit" disabled={busy} aria-label={gift ? '拉紅絲帶拆禮物' : '打開餐牌'}
            onClick={pick} {...pull} />
        )}
      </section>

      <div className="controls">
        {selected && <Tickets story={story} locked={busy} onSelect={name => save({ ...story, [kind]: name }, 'recall')} />}
        <button className="primary" disabled={busy} onClick={advance} {...pull}>
          {selected ? nextLabel : gift ? '拉一拉' : '揭餐牌'}
        </button>
        <div className="links">
          {!gift && (
            <button className="secondary" disabled={busy} onClick={() => save({ ...story, step: 'gift' }, 'arrive')}>
              返去睇禮物
            </button>
          )}
          {selected && pools[kind].length > 1 && (
            <button className="secondary" disabled={busy} onClick={pick}>再抽一次</button>
          )}
        </div>
      </div>

      <span className="sr" role="status">
        {!busy && selected?.name}
      </span>
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);
