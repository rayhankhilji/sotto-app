/**
 * Motion for the page. Everything is already drawn in its final state by the build; this script plays each
 * demo in the app's own springs. No data is bundled: the demos read the DOM. With reduced motion, the hero
 * and the agent switcher still respond, with cross-fades instead of movement.
 */
import { arms, phrases } from "./geometry.ts";
import { at, cssEasing, MORPH, POP, SNAPPY, type Spring, settle } from "./spring.ts";

const motion = !matchMedia("(prefers-reduced-motion: reduce)").matches;
const q = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) =>
  root.querySelector<T>(sel);
const qa = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => [
  ...root.querySelectorAll<T>(sel),
];
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const EASE = { pop: cssEasing(POP), snappy: cssEasing(SNAPPY) };
const OUT = "cubic-bezier(0.22, 1, 0.36, 1)";
const EXIT = "cubic-bezier(0.4, 0, 1, 1)";

// ---------- springs on one requestAnimationFrame loop ----------

interface Tween {
  s: Spring;
  from: number;
  to: number;
  v0: number;
  t0: number;
  x: number;
  v: number;
  set: (x: number) => void;
  done?: () => void;
}
const tweens = new Set<Tween>();
const hooks = new Set<(now: number) => void>();
const settles = new Map<Spring, number>();
let raf = 0;

function frame(now: number): void {
  raf = 0;
  for (const tw of tweens) {
    let span = settles.get(tw.s);
    if (span === undefined) {
      span = settle(tw.s) + 0.05;
      settles.set(tw.s, span);
    }
    const t = (now - tw.t0) / 1000;
    if (t >= span) {
      tweens.delete(tw);
      tw.x = tw.to;
      tw.v = 0;
      tw.set(tw.to);
      tw.done?.();
      continue;
    }
    const [d, v] = at(tw.s, tw.from - tw.to, tw.v0, t);
    tw.x = tw.to + d;
    tw.v = v;
    tw.set(tw.x);
  }
  for (const h of hooks) h(now);
  if (tweens.size > 0 || hooks.size > 0) raf = requestAnimationFrame(frame);
}
const kick = () => {
  if (!raf) raf = requestAnimationFrame(frame);
};

/** Springs a value to `to`, starting from wherever it is now and keeping its velocity (interruptible). */
function springTo(tw: Tween, to: number, s: Spring = tw.s): Promise<void> {
  tw.done?.();
  return new Promise((resolve) => {
    Object.assign(tw, { s, from: tw.x, v0: tw.v, to, t0: performance.now(), done: resolve });
    tweens.add(tw);
    kick();
  });
}
function value(x: number, set: (x: number) => void, s: Spring = SNAPPY): Tween {
  set(x);
  return { s, from: x, to: x, v0: 0, t0: 0, x, v: 0, set };
}
function hook(fn: (now: number) => void): () => void {
  hooks.add(fn);
  kick();
  return () => hooks.delete(fn);
}

/** One-shot transform/opacity animation on the compositor. */
function play(el: Element, frames: Keyframe[], ms: number, easing: string, delay = 0): Promise<unknown> {
  return el.animate(frames, { duration: ms, easing, delay, fill: "both" }).finished.catch(() => undefined);
}

// ---------- the instrument: pill ⇄ sheet as one shape ----------

interface Instrument {
  /** 0 is the pill, 1 the open sheet. */
  morph: Tween;
  label(text: string, instant?: boolean): void;
  open(page: HTMLElement): Promise<void>;
  close(instant?: boolean): Promise<void>;
  layout(): void;
  refit(): Promise<void>;
  shift: { x: number; y: number };
}

function instrument(inst: HTMLElement): Instrument {
  const body = q(".i-body", inst);
  const shade = q(".i-shade-sheet", inst);
  const pillShade = q(".i-shade-pill", inst);
  const lead = q(".i-lead", inst);
  const labelBox = q(".i-label", inst);
  const keys = q(".i-keys", inst);
  if (!body || !shade || !labelBox) throw new Error("instrument markup changed");
  const center = inst.dataset.anchor === "center";
  let W = 0;
  let H = 0;
  const shift = { x: 0, y: 0 };
  const meter = q(".i-meter", inst);
  const pillWidth = () => {
    const text = labelBox.lastElementChild as HTMLElement | null;
    const m = meter && inst.classList.contains("listening") ? meter.offsetWidth + 6 : 0;
    return 14 + m + 8 + 10 + (text?.offsetWidth ?? 0) + 14;
  };
  let p = 1;
  let pw: Tween | undefined;
  const draw = () => {
    if (!pw || !W) return;
    const w = pw.x;
    const side = (1 - p) * (W - w);
    const top = (1 - p) * (H - 36);
    const r = 18 + 2 * Math.min(1, Math.max(0, p));
    body.style.clipPath = center
      ? `inset(${top}px ${side / 2}px 0px ${side / 2}px round ${r}px)`
      : `inset(${top}px ${side}px 0px 0px round ${r}px)`;
    const k = Math.min(1, Math.max(0, p));
    shade.style.transform = `scale(${(w + (W - w) * p) / W}, ${(36 + (H - 36) * p) / H})`;
    shade.style.opacity = String(k * k);
    if (pillShade) {
      pillShade.style.opacity = String(1 - k);
      pillShade.style.width = `${w}px`;
    }
    inst.style.transform =
      shift.x || shift.y ? `translate(${shift.x * (1 - p)}px, ${shift.y * (1 - p)}px)` : "";
    // A centred pill keeps its contents centred with it.
    if (center && lead) lead.style.transform = `translateX(${side / 2}px)`;
  };
  pw = value(pillWidth(), () => draw());
  const width = pw;
  const morph = value(
    1,
    (x) => {
      p = x;
      draw();
    },
    MORPH,
  );
  const layout = () => {
    W = body.offsetWidth;
    H = body.offsetHeight;
    draw();
  };
  const content = [q(".i-top", inst), q(".i-main", inst), q(".i-more", inst), keys].filter(
    (x): x is HTMLElement => !!x,
  );

  return {
    morph,
    shift,
    layout,
    refit: () => springTo(width, pillWidth()),
    label(text, instant = false) {
      const old = labelBox.lastElementChild as HTMLElement | null;
      if (old?.textContent === text) return;
      const next = document.createElement("span");
      next.textContent = text;
      labelBox.append(next);
      if (old) {
        old.style.position = "absolute";
        if (instant || !motion) old.remove();
        else
          play(old, [{}, { transform: "translateY(-8px)", opacity: 0 }], 160, EXIT).then(() => old.remove());
      }
      if (!instant && motion) play(next, [{ transform: "translateY(8px)", opacity: 0 }, {}], 220, OUT);
      if (p < 0.5) springTo(width, pillWidth());
      else width.x = pillWidth();
    },
    async open(page) {
      inst.classList.add("open");
      layout();
      const lines = qa(".ln", page).slice(0, 14);
      for (const el of content) el.style.opacity = "1";
      for (const el of content) if (el !== q(".i-main", inst)) play(el, [{ opacity: 0 }, {}], 200, OUT, 90);
      lines.forEach((ln, i) => {
        play(ln, [{ opacity: 0, transform: "translateY(4px)" }, {}], 300, EASE.snappy.easing, 90 + i * 14);
      });
      const main = q(".i-main", page);
      const more = q(".i-more", inst);
      if (main && more) {
        main.scrollTop = 0;
        const edge = main.clientHeight - 24;
        const hidden = qa(".ln", main).filter(
          (ln) => ln.offsetTop + 10 > edge && ln.textContent?.trim(),
        ).length;
        main.classList.toggle("fades", hidden > 0);
        more.textContent = hidden ? `${hidden} more ${hidden === 1 ? "line" : "lines"} ↓` : "";
      }
      await springTo(morph, 1);
      await wait(Math.max(0, 90 + lines.length * 14 + 200 - 420));
      page.classList.add("on");
    },
    async close(instant = false) {
      layout();
      width.x = pillWidth();
      if (instant) {
        for (const el of content) el.style.opacity = "0";
        morph.x = 0;
        morph.v = 0;
        morph.set(0);
        inst.classList.remove("open");
        return;
      }
      await Promise.all(content.map((el) => play(el, [{ opacity: 1 }, { opacity: 0 }], 140, EXIT)));
      for (const el of content) el.style.opacity = "0";
      inst.classList.remove("open");
      await springTo(morph, 0);
    },
  };
}

// ---------- hero: the hairpin, the words riding it, the sheet growing from the point ----------

function hero(): void {
  const root = q(".hero");
  const stage = q(".stage");
  const svg = q<SVGSVGElement>("svg.arms");
  const inst = q(".hero-inst");
  const switcher = q(".switcher");
  if (!root || !stage || !svg || !inst || !switcher) return;
  const paths = qa<SVGPathElement>(".arm", svg);
  const texts = qa<SVGTextPathElement>("textPath", svg);
  const grad = q("#fade-g", svg);
  const pages = qa(".i-page", inst);
  const buttons = qa<HTMLButtonElement>(".sw", switcher);
  const heard = qa("[data-heard]", root);
  const dot = q(".i-dot", inst);
  const ui = instrument(inst);
  const lens = [0, 0];
  let current = 0;
  let gen = 0;
  let visible = true;
  let size = "";

  const page = () => pages[current] ?? pages[0];
  const wide = () => stage.clientWidth > 760;
  const fontPx = () => (wide() ? 21 : 15);

  /** Points the hairpin at the dot in the pill: same spot on desktop; on phones the pill moves to it. */
  const layout = () => {
    const W = stage.clientWidth;
    const H = stage.clientHeight;
    ui.layout();
    const dotX = inst.offsetLeft + 18;
    const dotY = inst.offsetTop + inst.offsetHeight - 18;
    const ax = wide() ? dotX : W * 0.52;
    const ay = wide() ? dotY : 132;
    ui.shift.x = ax - dotX;
    ui.shift.y = ay - dotY;
    const d = wide() ? arms(ax, ay, ay - 100, Math.min(H - 24, ay + 150)) : arms(ax, ay, 34, 238);
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    paths[0]?.setAttribute("d", d.upper);
    paths[1]?.setAttribute("d", d.lower);
    grad?.setAttribute("x1", String(ax * (wide() ? 0.62 : 0.72)));
    grad?.setAttribute("x2", String(ax - 16));
    paths.forEach((path, i) => {
      lens[i] = path.getTotalLength();
    });
    ui.morph.set(ui.morph.x);
  };

  const show = (i: number) => {
    current = i;
    pages.forEach((pg, j) => {
      pg.hidden = j !== i;
    });
    heard.forEach((h, j) => {
      h.hidden = j !== i;
    });
    buttons.forEach((b, j) => {
      b.setAttribute("aria-pressed", String(j === i));
      b.style.setProperty("--p", "0");
    });
  };

  /** Static phrases on the arms: the final frame, used with reduced motion. */
  const still = () => {
    const said = buttons[current]?.dataset.said ?? "";
    const [a = "", b = ""] = phrases(said, Math.floor(((lens[0] ?? 600) * 0.86) / (fontPx() * 0.5)));
    texts.forEach((tp, i) => {
      tp.textContent = i === 0 ? a : b;
      tp.setAttribute("startOffset", String((lens[i] ?? 0) * 0.07));
    });
  };

  if (!motion) {
    switcher.hidden = false;
    layout();
    still();
    buttons.forEach((b, i) => {
      b.addEventListener("click", async () => {
        await play(inst, [{}, { opacity: 0 }], 120, "linear");
        show(i);
        still();
        play(inst, [{ opacity: 0 }, {}], 120, "linear");
      });
    });
    return;
  }

  root.classList.add("live");
  switcher.hidden = false;

  /** One phrase spoken onto an arm, word by word, drifting toward the point. Resolves when it has been said. */
  let beat = 58;
  const speak = (arm: number, text: string, my: number) => {
    const tp = texts[arm];
    const len = lens[arm] ?? 0;
    if (!tp) return { said: Promise.resolve(), gone: Promise.resolve() };
    tp.textContent = "";
    const words = text.split(" ").map((w, i) => {
      const t = document.createElementNS("http://www.w3.org/2000/svg", "tspan");
      t.textContent = i === 0 ? w : ` ${w}`;
      t.classList.add("off");
      tp.append(t);
      return t;
    });
    const start = len * 0.09;
    const t0 = performance.now();
    let slideAt = Number.POSITIVE_INFINITY;
    let from = 0;
    const gone = new Promise<void>((resolve) => {
      const off = hook((now) => {
        if (my !== gen) {
          off();
          resolve();
          return;
        }
        let x = start + ((now - t0) / 1000) * 46;
        if (now >= slideAt) {
          const k = Math.min(1, (now - slideAt) / 780);
          x = from + (len + 8 - from) * k * k * k;
          if (k >= 1) {
            off();
            tp.textContent = "";
            if (dot) play(dot, [{}, { transform: "scale(1.45)" }, {}], 300, OUT);
            resolve();
          }
        } else from = x;
        tp.setAttribute("startOffset", x.toFixed(1));
      });
    });
    const said = (async () => {
      for (const w of words) {
        if (my !== gen) return;
        w.classList.remove("off");
        await wait(beat);
      }
      await wait(240);
      slideAt = performance.now();
    })();
    return { said, gone };
  };

  const STAGES: Record<string, (app: string, repo: string) => string> = {
    lexicon: (_a, repo) => `Reading ${repo}`,
    intent: () => "Choosing terms",
    render: (app) => `Writing for ${app}`,
    fidelity: () => "Checking your words",
  };

  const run = async (i: number) => {
    const my = ++gen;
    const alive = () => my === gen;
    show(i);
    const pg = page();
    if (!pg) return;
    pg.classList.remove("on");
    const d = pg.dataset;
    ui.label(d.repo ?? "", true);
    await ui.close(true);
    layout();
    const said = buttons[i]?.dataset.said ?? "";
    const max = Math.floor(((lens[0] ?? 600) * 0.82) / (fontPx() * 0.5));
    const list = phrases(said, max);
    beat = Math.min(64, Math.max(34, (4600 - list.length * 240) / said.split(" ").length));
    const listenMs = said.split(" ").length * beat + list.length * 240 + 900;
    const total = listenMs + 1300 + 900 + 5200;
    const t0 = performance.now();
    const bar = buttons[i];
    const offBar = hook((now) => {
      if (!alive()) return offBar();
      bar?.style.setProperty("--p", Math.min(1, (now - t0) / total).toFixed(3));
    });

    let last: Promise<void> = Promise.resolve();
    for (const [k, ph] of list.entries()) {
      const { said: done, gone } = speak(k % 2, ph, my);
      await done;
      if (!alive()) return;
      last = gone;
    }
    await last;
    if (!alive()) return;

    inst.classList.add("thinking");
    for (const s of (d.stages ?? "").split(",")) {
      const text = STAGES[s]?.(d.app ?? "", d.repo ?? "");
      if (!text) continue;
      ui.label(text);
      await wait(320);
      if (!alive()) return;
    }
    inst.classList.remove("thinking");
    ui.label(d.fid ?? "");
    await ui.open(pg);
    if (!alive()) return;
    await wait(5200);
    if (!alive()) return;

    ui.label(`inserted into ${d.app ?? "your agent"}`);
    await ui.close();
    inst.classList.add("flash");
    await wait(900);
    inst.classList.remove("flash");
    if (!alive()) return;
    while (!visible) {
      await wait(250);
      if (!alive()) return;
    }
    run((i + 1) % pages.length);
  };

  buttons.forEach((b, i) => {
    b.addEventListener("click", () => run(i));
  });
  new IntersectionObserver(([e]) => {
    visible = !!e?.isIntersecting;
  }).observe(stage);
  new ResizeObserver(() => {
    const now = `${stage.clientWidth}x${stage.clientHeight}`;
    if (now !== size) {
      size = now;
      layout();
    }
  }).observe(stage);
  for (const tp of texts) tp.textContent = "";
  document.fonts.ready.then(() => run(0));
}

// ---------- it sees what you're building ----------

function sees(): void {
  const root = q(".sees");
  const term = q(".term");
  const inst = q(".sees-inst");
  const words = q(".heard");
  if (!root || !term || !inst || !words) return;
  const pg = q(".i-page", inst);
  const chips = qa(".chip", term);
  const inner = words.firstElementChild as HTMLElement | null;
  if (!pg || !inner || !motion) return;
  root.classList.add("live");
  const ui = instrument(inst);
  const text = inner.textContent ?? "";
  inner.textContent = "";
  const spans = text.split(" ").map((w, i) => {
    const s = document.createElement("span");
    s.textContent = i === 0 ? w : ` ${w}`;
    s.style.opacity = "0";
    inner.append(s);
    return s;
  });
  let gen = 0;
  // The meter: a ring buffer of levels at 30 Hz, the newest entering at the wide end and flowing to the point.
  const bars = qa("i", q(".i-meter", inst) ?? inst);
  const levels = bars.map(() => 0);
  let energy = 0;
  const meterOn = () => {
    let last = 0;
    return hook((now) => {
      if (now - last < 33) return;
      last = now;
      energy *= 0.86;
      levels.unshift(energy * (0.7 + 0.3 * Math.sin(now / 47)));
      levels.pop();
      bars.forEach((b, i) => {
        const e = 1 - (0.82 * i) / 12;
        b.style.transform = `scaleY(${Math.max(2, 20 * e * (levels[i] ?? 0)) / 20})`;
      });
    });
  };

  const run = async () => {
    const my = ++gen;
    const alive = () => my === gen;
    pg.classList.remove("on");
    inst.classList.add("listening");
    for (const b of bars) for (const a of b.getAnimations()) a.cancel();
    ui.label("", true);
    await ui.close(true);
    inst.style.opacity = "0";
    words.style.opacity = "0";
    for (const s of spans) s.style.opacity = "0";
    inner.style.transform = "";
    await wait(250);
    inst.style.opacity = "1";
    await play(
      inst,
      [
        { transform: "translateY(14px) scale(0.72)", opacity: 0 },
        { transform: "none", opacity: 1 },
      ],
      EASE.pop.ms,
      EASE.pop.easing,
    );
    const box = term.getBoundingClientRect();
    const pill = inst.getBoundingClientRect();
    const tx = pill.left + pill.width / 2 - box.left;
    const ty = pill.bottom - 18 - box.top;
    const labels = [
      inst.dataset.repo ?? "pool-hall",
      "pool-hall · three.js",
      "pool-hall · three.js · last turn",
    ];
    await Promise.all(
      chips.map(async (chip, k) => {
        await wait(k * 260);
        if (!alive()) return;
        const src = q(`[data-src="${chip.dataset.from}"]`, term);
        const r = src?.getBoundingClientRect();
        if (!r) return;
        src?.classList.add("lit");
        const cw = chip.offsetWidth;
        const sx = r.left - box.left + Math.min(r.width, 240) / 2 - cw / 2;
        const sy = r.top - box.top + Math.min(r.height, 60) / 2 - 12;
        chip.style.opacity = "1";
        const x = value(0, () => undefined, POP);
        const place = (k2: number) => {
          chip.style.transform = `translate(${sx + (tx - cw / 2 - sx) * k2}px, ${sy + (ty - 12 - sy) * k2}px) scale(${1 - 0.3 * k2})`;
        };
        x.set = place;
        place(0);
        await wait(200);
        await springTo(x, 1, POP);
        src?.classList.remove("lit");
        play(chip, [{ opacity: 1 }, { opacity: 0 }], 140, EXIT);
        ui.label(labels[k] ?? "");
      }),
    );
    if (!alive()) return;
    await wait(300);
    words.style.opacity = "1";
    play(
      words,
      [
        { transform: "translateY(6px) scale(0.9)", opacity: 0 },
        { transform: "none", opacity: 1 },
      ],
      EASE.snappy.ms,
      EASE.snappy.easing,
    );
    const room = words.clientWidth - 24;
    const offMeter = meterOn();
    for (const s of spans) {
      if (!alive()) return offMeter();
      energy = 0.5 + 0.5 * (((s.textContent ?? "").length % 6) / 5);
      s.style.opacity = "1";
      play(s, [{ transform: "translateY(3px)", opacity: 0 }, {}], 120, OUT);
      const over = s.offsetLeft + s.offsetWidth - room;
      if (over > 0) inner.style.transform = `translateX(${-over}px)`;
      await wait(70);
    }
    await wait(500);
    offMeter();
    if (!alive()) return;
    // Release: the bars converge into the point and the words shrink into the pill.
    const dot = q(".i-dot", inst);
    const dx = dot?.getBoundingClientRect().left ?? 0;
    bars.forEach((b, i) => {
      play(
        b,
        [{}, { transform: `translateX(${dx - b.getBoundingClientRect().left}px) scaleY(0)` }],
        EASE.snappy.ms,
        EASE.snappy.easing,
        i * 10,
      );
    });
    await play(words, [{}, { transform: "translateY(10px) scale(0.92)", opacity: 0 }], 200, EXIT);
    words.style.opacity = "0";
    await wait(130);
    const moving = [dot, q(".i-label", inst)].filter((x): x is HTMLElement => !!x);
    const before = moving.map((el) => el.getBoundingClientRect().left);
    inst.classList.remove("listening");
    moving.forEach((el, i) => {
      const shift = (before[i] ?? 0) - el.getBoundingClientRect().left;
      play(el, [{ transform: `translateX(${shift}px)` }, {}], EASE.snappy.ms, EASE.snappy.easing);
    });
    ui.refit();
    inst.classList.add("thinking");
    for (const label of ["Reading the session", "Writing for Claude Code", "Checking your words"]) {
      ui.label(label);
      await wait(360);
      if (!alive()) return;
    }
    inst.classList.remove("thinking");
    ui.label("your words kept");
    await ui.open(pg);
  };

  let played = false;
  new IntersectionObserver(
    ([e]) => {
      if (e?.isIntersecting && !played) {
        played = true;
        run();
      } else if (e && !e.isIntersecting && e.boundingClientRect.top > 0) played = false;
    },
    { threshold: 0.6 },
  ).observe(term);
}

// ---------- one thought, every agent ----------

function retarget(): void {
  const inst = q(".rt-inst");
  if (!inst) return;
  const main = q(".rt-main", inst);
  const tablist = q(".rt-tabs", inst);
  const still = q(".rt-static", inst);
  const profile = q(".rt-profile", inst);
  const note = q(".rt-note", inst);
  if (!main || !tablist || !still || !profile || !note) return;
  const bodies = qa(".rt-body", main);
  const tabs = qa<HTMLButtonElement>("button", tablist);
  tablist.hidden = false;
  still.hidden = true;
  main.style.minHeight = `${Math.max(...bodies.map((b) => b.offsetHeight)) + 26}px`;
  let active = 0;
  let auto = true;
  const flip = value(1, () => undefined, MORPH);

  const select = (i: number, user: boolean) => {
    if (user) auto = false;
    if (i === active) return;
    const old = bodies[active];
    const next = bodies[i];
    if (!old || !next) return;
    const was = new Map<string, DOMRect>();
    for (const ln of qa("[data-k]", old)) was.set(ln.dataset.k ?? "", ln.getBoundingClientRect());
    old.classList.remove("on");
    old.setAttribute("aria-hidden", "true");
    next.classList.add("on");
    next.removeAttribute("aria-hidden");
    active = i;
    tabs.forEach((t, j) => {
      t.setAttribute("aria-selected", String(j === i));
      t.tabIndex = j === i ? 0 : -1;
    });
    profile.textContent = next.dataset.profile ?? "";
    note.textContent = tabs[i]?.dataset.note ?? "";
    if (!motion) return;
    play(note, [{ opacity: 0 }, {}], 200, OUT);
    const moves: { el: HTMLElement; dx: number; dy: number }[] = [];
    for (const ln of qa(".ln", next)) {
      const from = was.get(ln.dataset.k ?? "");
      const now = ln.getBoundingClientRect();
      if (from && ln.dataset.k) moves.push({ el: ln, dx: from.left - now.left, dy: from.top - now.top });
      else if (ln.textContent?.trim()) {
        play(ln, [{ opacity: 0, transform: "translateY(4px)" }, {}], 260, OUT, 140);
      }
    }
    flip.x = 0;
    flip.v = 0;
    flip.set = (k) => {
      for (const m of moves)
        m.el.style.transform = k >= 1 ? "" : `translate(${m.dx * (1 - k)}px, ${m.dy * (1 - k)}px)`;
    };
    springTo(flip, 1, MORPH);
  };

  tabs.forEach((t, i) => {
    t.tabIndex = i === 0 ? 0 : -1;
    t.addEventListener("click", () => select(i, true));
    t.addEventListener("keydown", (e) => {
      const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!step) return;
      const n = (active + step + tabs.length) % tabs.length;
      select(n, true);
      tabs[n]?.focus();
    });
  });
  if (!motion) return;
  let timer = 0;
  new IntersectionObserver(
    ([e]) => {
      clearInterval(timer);
      if (e?.isIntersecting) {
        timer = window.setInterval(() => {
          if (auto) select((active + 1) % tabs.length, false);
        }, 3200);
      }
    },
    { threshold: 0.45 },
  ).observe(inst);
}

// ---------- reveals and sweeps on entry ----------

function reveals(): void {
  const once = (els: Element[], cls: string, threshold: number) => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.classList.add(cls);
          io.unobserve(e.target);
        }
      },
      { threshold },
    );
    for (const el of els) io.observe(el);
  };
  if (!CSS.supports("animation-timeline: view()")) once(qa(".rv, .said-big"), "in", 0.2);
  once(qa(".download"), "in", 0.5);
  for (const el of qa(".words-inst")) {
    new IntersectionObserver(
      ([e], io) => {
        if (!e?.isIntersecting) return;
        el.classList.add("on");
        io.disconnect();
      },
      { threshold: 0.6 },
    ).observe(el);
  }
}

hero();
sees();
retarget();
reveals();
