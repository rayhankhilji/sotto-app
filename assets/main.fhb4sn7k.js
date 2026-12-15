var I=[{id:"pool-hall",title:"Pool hall lighting",utterance:"ok so the pool hall scene, the lighting's all wrong, it's kind of flat? I want it like those late night pool halls where the only light is the lamps over the tables and everything else just falls off into dark, bit smoky so you can see the beams of light coming down, and the felt should kind of glow green under the lamps. um and it has to run smooth on my laptop",agent:"claude-code",repo:{name:"pool-hall",stack:["three.js","vite","typescript"]},lastAgentTurn:"",stages:["lexicon","intent","render","fidelity"],kind:"prompt",renders:{"claude-code":{prompt:`<goal>
Rework the pool hall scene's lighting so the only light comes from the lamps over the tables, in the browser.
</goal>

<in_my_words>
- Late night pool halls where the only light is the lamps over the tables.
- Everything else just falls off into dark.
- Bit smoky so you can see the beams of light coming down.
- The felt should kind of glow green under the lamps.
</in_my_words>

<approach>
- Frame budget: pick a target frame rate and device, add an on-screen frame-time readout, profile the worst view, and cap pixel ratio and effect quality to stay within budget.
</approach>

<constraints>
- It has to run smooth on my laptop.
- Keep it in the existing three.js, Vite and TypeScript scene.
</constraints>

<done_when>
- Looking across the room, only the table lamps light the scene and the rest falls off into dark.
- Standing at a table, you can see beams of light coming down through the smoke.
- The felt glows green under the lamps.
</done_when>

When you report back, show the checks you ran and what they returned.`,profile:"claude-code/xml@1",fidelity:{specificsPreserved:!0,untracedClaims:[],ungroundedTerms:[]}},codex:{prompt:`## Goal
Rework the pool hall scene's lighting so the only light comes from the lamps over the tables, in the browser.

- Late night pool halls where the only light is the lamps over the tables.
- Everything else just falls off into dark.
- Bit smoky so you can see the beams of light coming down.
- The felt should kind of glow green under the lamps.

## Constraints
- Frame budget: pick a target frame rate and device, add an on-screen frame-time readout, profile the worst view, and cap pixel ratio and effect quality to stay within budget.
- It has to run smooth on my laptop.
- Keep it in the existing three.js, Vite and TypeScript scene.

## Done when
- Looking across the room, only the table lamps light the scene and the rest falls off into dark.
- Standing at a table, you can see beams of light coming down through the smoke.
- The felt glows green under the lamps.

Implementation details I haven't specified are your call.`,profile:"codex/md@1",fidelity:{specificsPreserved:!0,untracedClaims:[],ungroundedTerms:[]}},cursor:{prompt:`Rework the pool hall scene's lighting so the only light comes from the lamps over the tables, in the browser.

- Late night pool halls where the only light is the lamps over the tables.
- Everything else just falls off into dark.
- Bit smoky so you can see the beams of light coming down.
- The felt should kind of glow green under the lamps.

## Approach
- Frame budget: pick a target frame rate and device, add an on-screen frame-time readout, profile the worst view, and cap pixel ratio and effect quality to stay within budget.

## Constraints
- It has to run smooth on my laptop.
- Keep it in the existing three.js, Vite and TypeScript scene.

## Done when
- Looking across the room, only the table lamps light the scene and the rest falls off into dark.
- Standing at a table, you can see beams of light coming down through the smoke.
- The felt glows green under the lamps.`,profile:"cursor/md@1",fidelity:{specificsPreserved:!0,untracedClaims:[],ungroundedTerms:[]}},"gemini-cli":{prompt:`## Constraints
- Frame budget: pick a target frame rate and device, add an on-screen frame-time readout, profile the worst view, and cap pixel ratio and effect quality to stay within budget.
- It has to run smooth on my laptop.
- Keep it in the existing three.js, Vite and TypeScript scene.

## Done when
- Looking across the room, only the table lamps light the scene and the rest falls off into dark.
- Standing at a table, you can see beams of light coming down through the smoke.
- The felt glows green under the lamps.

## Task
Rework the pool hall scene's lighting so the only light comes from the lamps over the tables, in the browser.

- Late night pool halls where the only light is the lamps over the tables.
- Everything else just falls off into dark.
- Bit smoky so you can see the beams of light coming down.
- The felt should kind of glow green under the lamps.`,profile:"gemini-cli/md@1",fidelity:{specificsPreserved:!0,untracedClaims:[],ungroundedTerms:[]}}},terms:[{term:"frame budget",entryId:"graphics/frame-budget",settles:"Performance is a hard target measured in frame time, and features are scaled to fit it.",replaces:"run smooth",gloss:"The time available to produce one frame (16.7 ms at 60 fps), split between simulation and rendering."}],intent:{outcome:"Rework the pool hall scene's lighting so the only light comes from the lamps over the tables, in the browser.",specifics:["late night pool halls where the only light is the lamps over the tables","everything else just falls off into dark","bit smoky so you can see the beams of light coming down","the felt should kind of glow green under the lamps"],constraints:["It has to run smooth on my laptop.","Keep it in the existing three.js, Vite and TypeScript scene."],avoid:[],doneWhen:["Looking across the room, only the table lamps light the scene and the rest falls off into dark.","Standing at a table, you can see beams of light coming down through the smoke.","The felt glows green under the lamps."],keep:[],suggestions:[],scope:"normal"}},{id:"pool-hall-followup",title:"Still too bright",utterance:"no it's still way too bright, the back walls are all lit up, I want the corners basically black, keep the lamps exactly how they are though",agent:"claude-code",repo:{name:"pool-hall",stack:["three.js","vite","typescript"]},lastAgentTurn:"I replaced the hemisphere light with one SpotLight per table lamp (angle 0.5, penumbra 0.4, decay 2) and added shadow maps. I kept the AmbientLight at 0.6 so the room isn't pitch black. Run npm run dev to see it.",stages:["lexicon","intent","render","fidelity"],kind:"prompt",renders:{"claude-code":{prompt:`It's still way too bright, the back walls are all lit up. Make the room darker so the only visible light comes from the table lamps and the corners fall to near black.

- The corners basically black.
- Keep the lamps exactly how they are.
- Leave the lamp SpotLights as they are.

Keep the lamp SpotLights, angle, penumbra and decay on the lamps and the shadow maps. Show me the same view before and after: the back walls are no longer lit up and the corners read as basically black. The pools of light under each table lamp look the same as before.

Ideas I haven't decided on (ask before building them):
- The AmbientLight at 0.6 is probably what lights the back walls, so lowering it is the first thing to try.`,profile:"claude-code/xml@1",fidelity:{specificsPreserved:!0,untracedClaims:[],ungroundedTerms:[]}},codex:{prompt:`It's still way too bright, the back walls are all lit up. Make the room darker so the only visible light comes from the table lamps and the corners fall to near black.

- The corners basically black.
- Keep the lamps exactly how they are.
- Leave the lamp SpotLights as they are.

Keep the lamp SpotLights, angle, penumbra and decay on the lamps and the shadow maps. Show me the same view before and after: the back walls are no longer lit up and the corners read as basically black. The pools of light under each table lamp look the same as before.

Ideas I haven't decided on (ask before building them):
- The AmbientLight at 0.6 is probably what lights the back walls, so lowering it is the first thing to try.`,profile:"codex/md@1",fidelity:{specificsPreserved:!0,untracedClaims:[],ungroundedTerms:[]}},cursor:{prompt:`It's still way too bright, the back walls are all lit up. Make the room darker so the only visible light comes from the table lamps and the corners fall to near black.

- The corners basically black.
- Keep the lamps exactly how they are.
- Leave the lamp SpotLights as they are.

Keep the lamp SpotLights, angle, penumbra and decay on the lamps and the shadow maps. Show me the same view before and after: the back walls are no longer lit up and the corners read as basically black. The pools of light under each table lamp look the same as before.

Ideas I haven't decided on (ask before building them):
- The AmbientLight at 0.6 is probably what lights the back walls, so lowering it is the first thing to try.`,profile:"cursor/md@1",fidelity:{specificsPreserved:!0,untracedClaims:[],ungroundedTerms:[]}},"gemini-cli":{prompt:`It's still way too bright, the back walls are all lit up. Make the room darker so the only visible light comes from the table lamps and the corners fall to near black.

- The corners basically black.
- Keep the lamps exactly how they are.
- Leave the lamp SpotLights as they are.

Keep the lamp SpotLights, angle, penumbra and decay on the lamps and the shadow maps. Show me the same view before and after: the back walls are no longer lit up and the corners read as basically black. The pools of light under each table lamp look the same as before.

Ideas I haven't decided on (ask before building them):
- The AmbientLight at 0.6 is probably what lights the back walls, so lowering it is the first thing to try.`,profile:"gemini-cli/md@1",fidelity:{specificsPreserved:!0,untracedClaims:[],ungroundedTerms:[]}}},terms:[],intent:{outcome:"Make the room darker so the only visible light comes from the table lamps and the corners fall to near black.",specifics:["the corners basically black","keep the lamps exactly how they are"],constraints:["Leave the lamp SpotLights as they are."],avoid:[],doneWhen:["Show me the same view before and after: the back walls are no longer lit up and the corners read as basically black.","The pools of light under each table lamp look the same as before."],keep:["the lamp SpotLights","angle, penumbra and decay on the lamps","the shadow maps"],suggestions:["The AmbientLight at 0.6 is probably what lights the back walls, so lowering it is the first thing to try."],scope:"minimal",symptom:"it's still way too bright, the back walls are all lit up"}},{id:"platformer-jump",title:"Platformer jump",utterance:"the jump feels bad, I keep missing my jump right at the edge of a platform, like I press it and nothing happens, and it's floaty, I want it snappy like Celeste",agent:"cursor",repo:{name:"moss-runner",stack:["phaser","typescript","vite"]},lastAgentTurn:"",stages:["lexicon","intent","render","fidelity"],kind:"prompt",renders:{"claude-code":{prompt:`<goal>
Fix the jump so it feels snappy like Celeste, in the Phaser game.
</goal>

<in_my_words>
- I keep missing my jump right at the edge of a platform.
- I press it and nothing happens.
- It's floaty.
- I want it snappy like Celeste.
</in_my_words>

<approach>
- Coyote time and jump buffering: add a short coyote window after leaving ground and a short jump buffer before landing, and tune them by playing the ledges that felt unfair.
</approach>

<constraints>
- Work within the existing Phaser, TypeScript and Vite project.
</constraints>

<done_when>
- Pressing jump just as you run off a platform edge still jumps.
- Show me the jump arc before and after, so the floatiness difference is visible.
</done_when>

When you report back, show the checks you ran and what they returned.`,profile:"claude-code/xml@1",fidelity:{specificsPreserved:!0,untracedClaims:[],ungroundedTerms:[]}},codex:{prompt:`## Goal
Fix the jump so it feels snappy like Celeste, in the Phaser game.

- I keep missing my jump right at the edge of a platform.
- I press it and nothing happens.
- It's floaty.
- I want it snappy like Celeste.

## Constraints
- Coyote time and jump buffering: add a short coyote window after leaving ground and a short jump buffer before landing, and tune them by playing the ledges that felt unfair.
- Work within the existing Phaser, TypeScript and Vite project.

## Done when
- Pressing jump just as you run off a platform edge still jumps.
- Show me the jump arc before and after, so the floatiness difference is visible.`,profile:"codex/md@1",fidelity:{specificsPreserved:!0,untracedClaims:[],ungroundedTerms:[]}},cursor:{prompt:`Fix the jump so it feels snappy like Celeste, in the Phaser game.

- I keep missing my jump right at the edge of a platform.
- I press it and nothing happens.
- It's floaty.
- I want it snappy like Celeste.

## Approach
- Coyote time and jump buffering: add a short coyote window after leaving ground and a short jump buffer before landing, and tune them by playing the ledges that felt unfair.

## Constraints
- Work within the existing Phaser, TypeScript and Vite project.

## Done when
- Pressing jump just as you run off a platform edge still jumps.
- Show me the jump arc before and after, so the floatiness difference is visible.`,profile:"cursor/md@1",fidelity:{specificsPreserved:!0,untracedClaims:[],ungroundedTerms:[]}},"gemini-cli":{prompt:`## Constraints
- Coyote time and jump buffering: add a short coyote window after leaving ground and a short jump buffer before landing, and tune them by playing the ledges that felt unfair.
- Work within the existing Phaser, TypeScript and Vite project.

## Done when
- Pressing jump just as you run off a platform edge still jumps.
- Show me the jump arc before and after, so the floatiness difference is visible.

## Task
Fix the jump so it feels snappy like Celeste, in the Phaser game.

- I keep missing my jump right at the edge of a platform.
- I press it and nothing happens.
- It's floaty.
- I want it snappy like Celeste.`,profile:"gemini-cli/md@1",fidelity:{specificsPreserved:!0,untracedClaims:[],ungroundedTerms:[]}}},terms:[{term:"coyote time and jump buffering",entryId:"graphics/coyote-time",settles:"Jump input is judged with small grace windows instead of exact frames.",replaces:"missing my jump right at the edge of a platform",gloss:"Platformer forgiveness: allow a jump shortly after leaving a ledge, and remember a jump pressed shortly before landing."}],intent:{outcome:"Fix the jump so it feels snappy like Celeste, in the Phaser game.",specifics:["I keep missing my jump right at the edge of a platform","I press it and nothing happens","it's floaty","I want it snappy like Celeste"],constraints:["Work within the existing Phaser, TypeScript and Vite project."],avoid:[],doneWhen:["Pressing jump just as you run off a platform edge still jumps.","Show me the jump arc before and after, so the floatiness difference is visible."],keep:[],suggestions:[],scope:"minimal"}},{id:"share-question",title:"Share a list",utterance:"let people share a list with someone else",agent:"codex",repo:{name:"listkeeper",stack:["next","typescript","postgres"]},lastAgentTurn:"",stages:["lexicon","intent","question"],kind:"question",question:{question:"What should the other person be able to do with the shared list?",options:["Only view it, through a link","View and edit it together, as an invited person with an account","Either, chosen by the person sharing"],why:"Link sharing, invited collaborators and per-list permissions need different data models and screens."}}];var w=[{agent:"claude-code",label:"Claude",app:"Claude Code"},{agent:"codex",label:"Codex",app:"Codex"},{agent:"cursor",label:"Cursor",app:"Cursor"},{agent:"gemini-cli",label:"Gemini",app:"Gemini CLI"}];function b(e){return typeof e==="object"&&e!==null&&!Array.isArray(e)}function c(e,t){if(typeof e!=="string")throw Error(`${t}: expected a string`);return e}function u(e,t){if(!Array.isArray(e))throw Error(`${t}: expected a list`);return e.map((a,n)=>c(a,`${t}[${n}]`))}var _=["claude-code","codex","cursor","gemini-cli","other"];function F(e,t){let a=_.find((n)=>n===e);if(!a)throw Error(`${t}: unknown agent ${String(e)}`);return a}function O(e,t){if(!b(e)||!b(e.fidelity))throw Error(`${t}: malformed render`);return{prompt:c(e.prompt,`${t}.prompt`),profile:c(e.profile,`${t}.profile`),fidelity:{specificsPreserved:e.fidelity.specificsPreserved===!0,untracedClaims:u(e.fidelity.untracedClaims,`${t}.fidelity.untracedClaims`),ungroundedTerms:u(e.fidelity.ungroundedTerms,`${t}.fidelity.ungroundedTerms`)}}}function D(e,t){if(!b(e))throw Error(`${t}: malformed term`);let a={term:c(e.term,`${t}.term`),entryId:c(e.entryId,`${t}.entryId`),settles:c(e.settles,`${t}.settles`)};if(e.replaces!==void 0)a.replaces=c(e.replaces,`${t}.replaces`);if(e.gloss!==void 0)a.gloss=c(e.gloss,`${t}.gloss`);return a}function A(e){if(!Array.isArray(e))throw Error("examples: expected a list");return e.map((t,a)=>{let n=`examples[${a}]`;if(!b(t)||!b(t.repo))throw Error(`${n}: malformed example`);let r={id:c(t.id,`${n}.id`),title:c(t.title,`${n}.title`),utterance:c(t.utterance,`${n}.utterance`),agent:F(t.agent,`${n}.agent`),repo:{name:c(t.repo.name,`${n}.repo.name`),stack:u(t.repo.stack,`${n}.repo.stack`)},lastAgentTurn:c(t.lastAgentTurn,`${n}.lastAgentTurn`),stages:u(t.stages,`${n}.stages`)};if(t.kind==="question"){if(!b(t.question))throw Error(`${n}.question: malformed`);return{...r,kind:"question",question:{question:c(t.question.question,`${n}.question.question`),options:u(t.question.options,`${n}.question.options`),why:c(t.question.why,`${n}.question.why`)}}}if(t.kind!=="prompt"||!b(t.renders)||!b(t.intent)||!Array.isArray(t.terms))throw Error(`${n}: malformed prompt example`);let o={};for(let l of w)o[l.agent]=O(t.renders[l.agent],`${n}.renders.${l.agent}`);let s=t.intent;return{...r,kind:"prompt",renders:o,terms:t.terms.map((l,f)=>D(l,`${n}.terms[${f}]`)),intent:{outcome:c(s.outcome,`${n}.intent.outcome`),specifics:u(s.specifics,`${n}.intent.specifics`),constraints:u(s.constraints,`${n}.intent.constraints`),avoid:u(s.avoid,`${n}.intent.avoid`),doneWhen:u(s.doneWhen,`${n}.intent.doneWhen`),keep:u(s.keep,`${n}.intent.keep`),suggestions:u(s.suggestions,`${n}.intent.suggestions`),scope:s.scope==="minimal"||s.scope==="ambitious"?s.scope:"normal"}}})}function P(e,t){let a=e.toLowerCase(),n=t.map((s)=>({term:s,at:a.indexOf(s.term.toLowerCase())})).filter((s)=>s.at>=0).sort((s,l)=>s.at-l.at),r=[],o=0;for(let{term:s,at:l}of n){if(l<o)continue;if(l>o)r.push({text:e.slice(o,l)});r.push({text:e.slice(l,l+s.term.length),term:s}),o=l+s.term.length}if(o<e.length)r.push({text:e.slice(o)});return r}var q=/[\p{L}\p{N}']+/gu,V=new Set(["um","uh","like","kind","of","just","so","really","basically"]),C=(e)=>e.toLowerCase().replace(/['’]/g,"'");function T(e,t){let a=[...e.matchAll(q)].map((r)=>({w:C(r[0]),start:r.index,end:r.index+r[0].length})),n=[];for(let r of t){let o=[...r.matchAll(q)].map((s)=>C(s[0]));if(o.length===0)continue;for(let s=0;s<a.length;s++){if(a[s]?.w!==o[0])continue;let l=s,f=1,k=0;while(f<o.length&&l+1<a.length){let p=a[l+1];if(!p)break;if(p.w===o[f])f++,l++,k=0;else if(k<2&&V.has(p.w))l++,k++;else break}let x=a[s],i=a[l];if(f===o.length&&x&&i){n.push([x.start,i.end]);break}}}return n.sort((r,o)=>r[0]-o[0])}function R(e,t){let n=e.renders[t]?.fidelity;if(!n?.specificsPreserved||n.untracedClaims.length>0||n.ungroundedTerms.length>0)return{ok:!1,text:"One of your phrases changed. Check before sending."};let r=e.terms.length,o=r===0?"No terms added":`${r} ${r===1?"term":"terms"} added`,s=e.intent.specifics.length;return{ok:!0,text:`${o} · ${s} ${s===1?"phrase":"phrases"} kept`}}var G={"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"},h=(e)=>e.replace(/[&<>"']/g,(t)=>G[t]??t),v=(e)=>w.find((t)=>t.agent===e)?.app??"your agent";function U(e,t=""){return`<svg class="mark ${t}" width="${e}" height="${e}" viewBox="0 0 64 64" aria-hidden="true"><path d="M8 19 L45.5 30.6 M8 45 L45.5 33.4" fill="none" stroke="currentColor" stroke-width="5.5" stroke-linecap="round"/><circle class="pt" cx="55" cy="32" r="4.75"/></svg>`}function N(e){let t=e.kind==="prompt"?T(e.utterance,e.intent.specifics):[],a=[],n=0,r=(o)=>o.split(/(\s+)/).map((s)=>s.trim()?`<span class="w">${h(s)}</span>`:s).join("");for(let[o,s]of t){if(o<n)continue;a.push(r(e.utterance.slice(n,o))),a.push(`<span class="kept">${r(e.utterance.slice(o,s))}</span>`),n=s}return a.push(r(e.utterance.slice(n))),a.join("")}function Q(e,t){let a=e.replaces?`<span class="g-k">You said</span><span class="g-v said">“${h(e.replaces)}”</span>`:"",n=e.gloss?`<span class="g-def">${h(e.gloss)}</span>`:"";return`<span class="gloss" role="tooltip" id="${t}"><span class="g-term">${h(e.term)}</span>${n}<span class="g-k">Settles</span><span class="g-v">${h(e.settles)}</span>${a}</span>`}function Y(e,t){let a=e.renders[t];if(!a)return"";let n=0;return P(a.prompt,e.terms).map((o)=>{if(!o.term)return h(o.text);let s=`g-${e.id}-${n++}`;return`<span class="term" tabindex="0" aria-describedby="${s}"><span class="t">${h(o.text)}</span>${Q(o.term,s)}</span>`}).join("").split(`
`).map((o,s)=>`<span class="ln" style="--i:${Math.min(s,12)}">${o||" "}</span>`).join("")}function J(e){return w.map((t)=>`<button type="button" class="chip" role="radio" aria-checked="${t.agent===e}" data-target="${t.agent}">${t.label}</button>`).join("")}function j(e,t){if(e.kind==="question"){let a=e.question;return`<div class="question"><p class="q">${h(a.question)}</p><p class="why">${h(a.why)}</p><ol class="opts">${a.options.map((n,r)=>`<li><span class="kc">${r+1}</span>${h(n)}</li>`).join("")}</ol><p class="q-note">Sotto asks one question, and only when two readings would build different things.</p></div>`}return`<pre class="prompt" aria-label="Compiled prompt for ${h(v(t))}">${Y(e,t)}</pre>`}function E(e,t){if(e.kind==="question"){let r=e.question.options.map((s,l)=>String(l+1));return`<span class="fid">Answer with ${r.length>1?`${r.slice(0,-1).join(", ")} or ${r.at(-1)}`:r[0]??"1"}, then it compiles</span>`}let a=R(e,t),n=e.terms.length>0?'<span class="sig" aria-hidden="true">●</span> ':"";return`<span class="fid${a.ok?"":" bad"}">${n}${h(a.text)}</span><span class="keys" aria-hidden="true"><span class="kc">↩</span> Insert <span class="kc">⌘↩</span> Insert and send</span>`}function X(e){let t=e.repo.stack.length>0?` · ${e.repo.stack.map(h).join(", ")}`:"";return`${h(v(e.agent))} · ${h(e.repo.name)}${t}`}var Z=(e)=>e.kind==="prompt"&&T(e.utterance,e.intent.specifics).length>0;function H(e,t){let a=e.lastAgentTurn?`<div class="agent-said"><span class="label">${h(v(e.agent))} just said</span><p>${h(e.lastAgentTurn)}</p></div>`:"";return`<div class="said-pane">
      <div class="pane-head"><span class="label">You said</span><span class="ctx">${X(e)}</span></div>
      ${a}
      <p class="utterance">${N(e)}</p>
      <p class="legend"${Z(e)?"":" hidden"}><span class="kept-swatch" aria-hidden="true"></span>Kept word for word</p>
    </div>
    <div class="card" data-kind="${e.kind}">
      <div class="card-head">
        <div class="status" aria-live="polite">${U(18)}<span class="status-text">${e.kind==="question"?"One question":"Compiled"}</span></div>
        <div class="chips" role="radiogroup" aria-label="Target agent"${e.kind==="question"?" hidden":""}>${J(t)}</div>
      </div>
      <div class="well">${j(e,t)}</div>
      <div class="card-foot">${E(e,t)}</div>
    </div>`}var K=A(I),m=document.querySelector("#demo"),L=document.querySelector(".tabs"),S=document.querySelector(".replay"),z=window.matchMedia("(prefers-reduced-motion: reduce)"),M=K[0];if(m&&L&&S&&M){let e=M,t=e.agent,a=[],n=(i,p)=>{a.push(window.setTimeout(i,p))},r=(i)=>({lexicon:"Finding terms",intent:"Working out what you mean",question:"One question",render:`Writing for ${v(t)}`,fidelity:"Checking your words are kept"})[i],o=(i)=>{let p=m.querySelector(".status-text");if(p)p.textContent=i},s=()=>{for(let i of a)window.clearTimeout(i);a=[],m.classList.remove("is-listening","is-compiling","is-settling");for(let i of m.querySelectorAll(".utterance .w.on"))i.classList.remove("on");o(e.kind==="question"?"One question":"Compiled")},l=()=>{if(s(),z.matches)return;let i=[...m.querySelectorAll(".utterance .w")],p=Math.max(24,Math.min(70,2600/Math.max(i.length,1)));m.classList.add("is-listening"),o("Listening"),i.forEach((g,y)=>{n(()=>g.classList.add("on"),120+y*p)});let d=120+i.length*p+220;n(()=>{m.classList.replace("is-listening","is-compiling")},d);for(let g of e.stages){let y=r(g);if(!y)continue;n(()=>o(y),d),d+=300}n(()=>{m.classList.replace("is-compiling","is-settling"),o(e.kind==="question"?"One question":"Compiled")},d),n(s,d+900)},f=()=>{m.innerHTML=H(e,t)},k=(i)=>{if(e.kind!=="prompt"||i===t)return;s(),t=i;for(let g of m.querySelectorAll(".chip"))g.setAttribute("aria-checked",String(g.dataset.target===i));let p=m.querySelector(".well"),d=m.querySelector(".card-foot");if(p)p.innerHTML=j(e,t);if(d)d.innerHTML=E(e,t)};L.addEventListener("click",(i)=>{let p=i.target.closest(".tab"),d=K.find((g)=>g.id===p?.dataset.example);if(!p||!d||d===e)return;for(let g of L.querySelectorAll(".tab"))g.setAttribute("aria-selected",String(g===p));s(),e=d,t=d.agent,f(),l()}),m.addEventListener("click",(i)=>{let p=i.target.closest(".chip");if(p?.dataset.target)k(p.dataset.target)}),m.addEventListener("keydown",(i)=>{if(!i.target.closest(".chip")||i.key!=="ArrowLeft"&&i.key!=="ArrowRight")return;let d=w.map((B)=>B.agent),g=d.indexOf(t),y=d[(g+(i.key==="ArrowRight"?1:d.length-1))%d.length];if(!y)return;i.preventDefault(),k(y),m.querySelector(`.chip[data-target="${y}"]`)?.focus()}),S.hidden=!1,S.addEventListener("click",l);let x=new IntersectionObserver((i)=>{if(i.some((p)=>p.isIntersecting))x.disconnect(),l()},{threshold:0.45});x.observe(m)}
