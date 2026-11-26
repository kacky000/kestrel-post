// Title, mission board, pause and debrief screens (plain DOM over the canvas).

const MISSIONS = [
  { key: 'rings', n: 1, name: 'Corrie Ring Run', text: 'Nine gold rings up the valley on a half tank. Clock runs from the first ring; land at Kestrel to post the time.' },
  { key: 'mail', n: 2, name: 'Gannet Mail', text: 'Take the island post over the ridge to Gannet Strip and stop on its runway. Fuel for one try.' },
  { key: 'drop', n: 3, name: 'Ridge Supply', text: 'Three crates, three hill huts. Fly low and slow over the smoke, drop with Space, then come home.' },
  { key: 'free', n: 4, name: 'Sunset Patrol', text: 'Full tank, no clock. Fly the isles and practise landings at either strip.' },
  { key: 'storm', n: 5, name: 'Squall Medevac', text: 'Dusk, rain and a gusting crosswind. Get the doctor into Gannet before the squall closes it.' },
];

export class Screens {
  constructor(root, onPick) {
    this.root = root;
    this.onPick = onPick;
    this.title = root.querySelector('#title-screen');
    this.list = root.querySelector('#mission-list');
    this.pause = root.querySelector('#pause-screen');
    this.debrief = root.querySelector('#debrief-screen');
    this.selected = 0;
    MISSIONS.forEach((m, i) => {
      const b = document.createElement('button');
      b.className = 'mission';
      b.innerHTML = `<span class="num">${m.n}</span><span class="name">${m.name}</span><span class="text">${m.text}</span>`;
      b.addEventListener('click', () => this.onPick(m.key));
      b.addEventListener('mouseenter', () => this.highlight(i));
      this.list.appendChild(b);
    });
    this.highlight(0);
    root.querySelector('#debrief-retry').addEventListener('click', () => this.onPick(this.lastKey));
    root.querySelector('#debrief-menu').addEventListener('click', () => this.showTitle());
  }

  highlight(i) {
    this.selected = (i + MISSIONS.length) % MISSIONS.length;
    [...this.list.children].forEach((b, k) => b.classList.toggle('on', k === this.selected));
  }

  // Arrow keys and Enter on the mission board.
  key(code) {
    if (!this.title.hidden) {
      if (code === 'ArrowDown' || code === 'KeyS') this.highlight(this.selected + 1);
      if (code === 'ArrowUp' || code === 'KeyW') this.highlight(this.selected - 1);
      if (code === 'Enter' || code === 'Space') this.onPick(MISSIONS[this.selected].key);
      if (/^Digit[1-5]$/.test(code)) this.onPick(MISSIONS[Number(code.slice(5)) - 1].key);
      return true;
    }
    if (!this.debrief.hidden) {
      if (code === 'Enter' || code === 'KeyR') this.onPick(this.lastKey);
      if (code === 'Escape') this.showTitle();
      return true;
    }
    return false;
  }

  hideAll() {
    this.title.hidden = true;
    this.pause.hidden = true;
    this.debrief.hidden = true;
  }

  showTitle() {
    this.hideAll();
    this.title.hidden = false;
  }

  showPause(on) {
    this.pause.hidden = !on;
  }

  showDebrief(key, result) {
    this.lastKey = key;
    this.hideAll();
    this.debrief.hidden = false;
    this.debrief.classList.toggle('failed', !result.success);
    this.debrief.querySelector('#debrief-kicker').textContent = `${result.title.toUpperCase()} · DEBRIEF`;
    this.debrief.querySelector('#debrief-headline').textContent = result.headline;
    const rows = this.debrief.querySelector('#debrief-rows');
    rows.innerHTML = '';
    for (const [k, v] of result.rows) {
      const tr = document.createElement('tr');
      tr.innerHTML = `<th>${k}</th><td>${v}</td>`;
      rows.appendChild(tr);
    }
    this.debrief.querySelector('#debrief-score').textContent = result.score > 0 ? `${result.score} pts` : '—';
  }
}

export { MISSIONS };
