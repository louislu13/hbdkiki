export const pools = {
  gift: [
    { name: '名牌 Card Holder', ticket: '卡套', art: 'cardholder', detail: '安排一日去 TST 睇' },
    { name: '等值 $15,000 金飾', ticket: '金飾', art: 'gold', detail: '款式你揀' },
    { name: 'Cartier Tank', ticket: 'Tank', art: 'watch', detail: '陪你去試戴揀款' },
  ],
  meal: [
    { name: '鐵板燒', ticket: '鐵板燒', art: 'teppan' },
    { name: '酒店 Buffet', ticket: 'Buffet', art: 'buffet' },
    { name: 'Fine Dining', ticket: 'Fine Dining', art: 'finedining' },
  ],
};

export const together = { name: '同你一齊去揀', ticket: '一齊揀' };

export function choiceFor(kind, name) {
  if (name === together.name) return together;
  return pools[kind].find(item => item.name === name);
}

export function newStory() {
  return {
    step: 'gift',
    gift: null,
    meal: null,
    used: { gift: [], meal: [] },
    seen: { gift: [], meal: [] },
  };
}

export function allRevealed(story, kind) {
  return pools[kind].every(item => story.seen[kind].includes(item.name));
}

export function restoreStory(saved) {
  const story = newStory();
  if (!saved || !['gift', 'meal', 'done'].includes(saved.step)) return story;

  for (const kind of ['gift', 'meal']) {
    const current = saved[kind];
    const used = saved.used?.[kind];
    const seen = saved.seen?.[kind] ?? used;
    if (!Array.isArray(used) || !Array.isArray(seen)) return newStory();
    const history = new Set([...seen, ...used, current]);
    story.seen[kind] = [...history].filter(name => name !== together.name && choiceFor(kind, name));
    story.used[kind] = pools[kind].filter(item => used.includes(item.name)).map(item => item.name);
    if (current === together.name && !allRevealed(story, kind)) return newStory();
    story[kind] = choiceFor(kind, current)?.name ?? null;
  }
  if (!story.gift) return newStory();
  story.step = saved.step === 'done' && !story.meal ? 'meal' : saved.step;
  return story;
}

export function draw(story) {
  const kind = story.step;
  const pool = pools[kind];
  let used = story.used[kind];
  // Recalling a ticket from a previous round also takes it off the table.
  if (pool.some(item => item.name === story[kind]) && !used.includes(story[kind])) {
    used = [...used, story[kind]];
  }
  let available = pool.filter(item => !used.includes(item.name));

  // A new round starts only when all the paper tickets have been revealed.
  if (!available.length) {
    used = [];
    available = pool.filter(item => item.name !== story[kind]);
  }
  if (!available.length) return story;
  const { name } = available[Math.floor(Math.random() * available.length)];
  return {
    ...story,
    [kind]: name,
    used: { ...story.used, [kind]: [...used, name] },
    seen: { ...story.seen, [kind]: [...new Set([...story.seen[kind], name])] },
  };
}
