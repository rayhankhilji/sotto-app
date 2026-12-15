/**
 * The interactive demo. The page is complete without this script (the build renders the final state);
 * this adds example switching, retargeting and a replay of the moment: words arrive, Sotto compiles,
 * the prompt settles and the added terms get their highlighter pass.
 */
import data from "./data/examples.json";
import { type Example, parseExamples, TARGET_ORDER } from "./examples.ts";
import { appName, cardBodyHtml, cardFootHtml, demoHtml } from "./render.ts";

const examples = parseExamples(data);
const demo = document.querySelector<HTMLElement>("#demo");
const tabs = document.querySelector<HTMLElement>(".tabs");
const replay = document.querySelector<HTMLButtonElement>(".replay");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const firstExample = examples[0];
if (demo && tabs && replay && firstExample) {
  let current: Example = firstExample;
  let target: string = current.agent;
  let timers: number[] = [];

  const later = (fn: () => void, ms: number) => {
    timers.push(window.setTimeout(fn, ms));
  };

  const stageLabel = (stage: string): string | undefined =>
    ({
      lexicon: "Finding terms",
      intent: "Working out what you mean",
      question: "One question",
      render: `Writing for ${appName(target)}`,
      fidelity: "Checking your words are kept",
    })[stage];

  const setStatus = (text: string) => {
    const el = demo.querySelector(".status-text");
    if (el) el.textContent = text;
  };

  const finish = () => {
    for (const t of timers) window.clearTimeout(t);
    timers = [];
    demo.classList.remove("is-listening", "is-compiling", "is-settling");
    for (const w of demo.querySelectorAll(".utterance .w.on")) w.classList.remove("on");
    setStatus(current.kind === "question" ? "One question" : "Compiled");
  };

  const play = () => {
    finish();
    if (reduceMotion.matches) return;
    const words = [...demo.querySelectorAll<HTMLElement>(".utterance .w")];
    const step = Math.max(24, Math.min(70, 2600 / Math.max(words.length, 1)));
    demo.classList.add("is-listening");
    setStatus("Listening");
    words.forEach((w, i) => {
      later(() => w.classList.add("on"), 120 + i * step);
    });
    let t = 120 + words.length * step + 220;
    later(() => {
      demo.classList.replace("is-listening", "is-compiling");
    }, t);
    for (const stage of current.stages) {
      const label = stageLabel(stage);
      if (!label) continue;
      later(() => setStatus(label), t);
      t += 300;
    }
    later(() => {
      demo.classList.replace("is-compiling", "is-settling");
      setStatus(current.kind === "question" ? "One question" : "Compiled");
    }, t);
    later(finish, t + 900);
  };

  const renderAll = () => {
    demo.innerHTML = demoHtml(current, target);
  };

  const retarget = (next: string) => {
    if (current.kind !== "prompt" || next === target) return;
    finish();
    target = next;
    for (const chip of demo.querySelectorAll<HTMLButtonElement>(".chip")) {
      chip.setAttribute("aria-checked", String(chip.dataset.target === next));
    }
    const well = demo.querySelector<HTMLElement>(".well");
    const foot = demo.querySelector<HTMLElement>(".card-foot");
    if (well) well.innerHTML = cardBodyHtml(current, target);
    if (foot) foot.innerHTML = cardFootHtml(current, target);
  };

  tabs.addEventListener("click", (event) => {
    const tab = (event.target as Element).closest<HTMLButtonElement>(".tab");
    const next = examples.find((e) => e.id === tab?.dataset.example);
    if (!tab || !next || next === current) return;
    for (const t of tabs.querySelectorAll(".tab")) t.setAttribute("aria-selected", String(t === tab));
    finish();
    current = next;
    target = next.agent;
    renderAll();
    play();
  });

  demo.addEventListener("click", (event) => {
    const chip = (event.target as Element).closest<HTMLButtonElement>(".chip");
    if (chip?.dataset.target) retarget(chip.dataset.target);
  });

  // Keep an open term explanation inside the viewport: terms can sit anywhere in a wrapped line.
  const place = (event: Event) => {
    const term = (event.target as Element).closest<HTMLElement>(".term");
    const gloss = term?.querySelector<HTMLElement>(".gloss");
    if (!gloss) return;
    gloss.style.removeProperty("--nudge");
    const over = gloss.getBoundingClientRect().right - (document.documentElement.clientWidth - 12);
    if (over > 0) gloss.style.setProperty("--nudge", `${-Math.ceil(over)}px`);
  };
  demo.addEventListener("mouseover", place);
  demo.addEventListener("focusin", place);

  // Arrow keys move between chips, like a native segmented control.
  demo.addEventListener("keydown", (event) => {
    const chip = (event.target as Element).closest<HTMLButtonElement>(".chip");
    if (!chip || (event.key !== "ArrowLeft" && event.key !== "ArrowRight")) return;
    const order: string[] = TARGET_ORDER.map((t) => t.agent);
    const i = order.indexOf(target);
    const next = order[(i + (event.key === "ArrowRight" ? 1 : order.length - 1)) % order.length];
    if (!next) return;
    event.preventDefault();
    retarget(next);
    demo.querySelector<HTMLButtonElement>(`.chip[data-target="${next}"]`)?.focus();
  });

  replay.hidden = false;
  replay.addEventListener("click", play);

  // Play once, the first time the demo is properly in view.
  const seen = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        seen.disconnect();
        play();
      }
    },
    { threshold: 0.45 },
  );
  seen.observe(demo);
}
