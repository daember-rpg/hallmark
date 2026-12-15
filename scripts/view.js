// Wizard markup. Pure string rendering, shared by the Foundry app and the standalone preview.
import {
  AURA_TIMINGS, AURA_AFFECTS,
  ACTION_COSTS, SHAPES, PRESETS, FREQ_PER, CONDITIONS, DURATIONS, DEGREES,
  esc, rateDamage, rateDC, suggestedTraits, defaultImg, degreeIdeas, ideaLabel, degreeTips, formulaAverage, parseDice
} from "./builder.js";

export const STEPS = [
  { label: "Concept", icon: "fa-feather" },
  { label: "Shape", icon: "fa-draw-polygon" },
  { label: "Effect", icon: "fa-bolt" },
  { label: "Review", icon: "fa-scroll" }
];

const opt = (value, label, current) =>
  `<option value="${esc(value)}"${String(value) === String(current) ? " selected" : ""}>${esc(label)}</option>`;

const composeDiceView = ({ n, d, bonus }) => `${n}d${d}${bonus ? (bonus > 0 ? `+${bonus}` : bonus) : ""}`;

const squares = (ft) => {
  const n = Math.round((Number(ft) || 0) / 5);
  return n ? `${n} square${n === 1 ? "" : "s"} · PF2e areas use 5-foot steps` : "";
};

const field = (label, inner, hint = "") => `
  <label class="hm-field">
    <span class="hm-label">${label}</span>
    ${inner}
    ${hint ? `<span class="hm-hint">${hint}</span>` : ""}
  </label>`;

const seg = (action, items, current, extra = "") => `
  <div class="hm-seg">
    ${items.map((i) => `<button type="button" class="${String(i.value) === String(current) ? "active" : ""}"
      data-action="${action}" data-value="${esc(i.value)}" ${extra}>${i.glyph ? `<span class="hm-glyph">${i.glyph}</span>` : ""}${esc(i.label)}</button>`).join("")}
  </div>`;

function stepConcept(s, ctx) {
  const lib = ctx.library || [];
  const freq = s.frequency;
  return `
    <h2 class="hm-h">Start from</h2>
    <div class="hm-presets">
      ${Object.entries(PRESETS).map(([k, p]) => `
        <button type="button" class="hm-preset ${s.preset === k ? "active" : ""}" data-action="preset" data-preset="${k}">
          <i class="fa-solid ${p.icon}"></i><b>${p.label}</b><small>${p.hint}</small>
        </button>`).join("")}
    </div>
    ${ctx.existing?.length ? `
      <div class="hm-library">
        <span class="hm-label"><i class="fa-solid fa-dragon"></i> Already on ${esc(ctx.actorName)}</span>
        <div class="hm-lib-list">
          ${ctx.existing.map((e) => `<span class="hm-lib-item ${e.id === ctx.editingId ? "active" : ""}">
            <button type="button" data-action="editExisting" data-id="${esc(e.id)}" title="Edit this ability"><i class="fa-solid fa-pen"></i> ${esc(e.name)}</button></span>`).join("")}
        </div>
      </div>` : ""}
    ${ctx.showLibrary ? `
      <div class="hm-library">
        <div class="hm-lib-head">
          <span class="hm-label"><i class="fa-solid fa-book-bookmark"></i> Your library</span>
          ${lib.length > 6 ? `<input type="text" class="hm-lib-filter" data-lib-filter placeholder="Search…">` : ""}
          <span class="hm-spacer"></span>
          <button type="button" class="hm-ghost hm-ghost-sm" data-action="importLibrary" title="Import abilities from a .json file"><i class="fa-solid fa-file-import"></i> Import</button>
          ${lib.length ? `<button type="button" class="hm-ghost hm-ghost-sm" data-action="exportLibrary" title="Download your library as a .json file"><i class="fa-solid fa-file-export"></i> Export</button>` : ""}
        </div>
        ${lib.length ? `<div class="hm-lib-list">
          ${lib.map((e) => `
            <span class="hm-lib-item" data-lib-name="${esc(e.name.toLowerCase())}">
              <button type="button" data-action="loadLibrary" data-id="${esc(e.id)}">${esc(e.name)}</button>
              <button type="button" class="hm-x" data-action="deleteLibrary" data-id="${esc(e.id)}" title="Remove from library"><i class="fa-solid fa-xmark"></i></button>
            </span>`).join("")}
        </div>` : `<p class="hm-hint">Save abilities here to reuse them on other creatures.</p>`}
      </div>` : ""}

    <h2 class="hm-h">Identity</h2>
    <div class="hm-row">
      ${field("Ability name", `<div class="hm-inline-input"><input type="text" data-field="name" value="${esc(s.name)}" placeholder="Glacial Charge"><button type="button" class="hm-ghost" data-action="randomName" title="Suggest a name"><i class="fa-solid fa-dice"></i></button></div>`)}
      ${field("Refer to the creature as", `<input type="text" data-field="subject" value="${esc(s.subject)}" placeholder="The frost wyrm">`, "Used in the generated text.")}
    </div>

    <h2 class="hm-h">Action cost</h2>
    ${seg("setCost", ACTION_COSTS, s.actionCost)}
    ${["reaction", "free"].includes(s.actionCost) ? field("Trigger", `<input type="text" data-field="trigger" value="${esc(s.trigger)}" placeholder="A creature moves adjacent to it">`) : ""}

    ${s.actionCost === "passive" ? `<p class="hm-hint hm-passive-note"><i class="fa-solid fa-infinity"></i><span>Passive — always active, no frequency. Pick <b>Aura</b> or <b>Always on</b> in the next step.</span></p>` : `
    <h2 class="hm-h">Frequency</h2>
    ${seg("setFreq", [{ value: "none", label: "At will" }, { value: "recharge", label: "Recharge" }, { value: "per", label: "Limited" }], freq.mode)}
    ${freq.mode === "recharge" ? `<div class="hm-row hm-row-tight">${field("Can't use again for", `<input type="text" data-field="frequency.recharge" value="${esc(freq.recharge)}" placeholder="1d4">`, "rounds — rolled privately when used")}</div>` : ""}
    ${freq.mode === "per" ? `<div class="hm-row hm-row-tight">
        ${field("Uses", `<input type="number" min="1" data-type="number" data-field="frequency.max" value="${esc(freq.max)}">`)}
        ${field("Per", `<select data-field="frequency.per">${FREQ_PER.map((p) => opt(p.value, p.label, freq.per)).join("")}</select>`)}
      </div>` : ""}`}

    <h2 class="hm-h">Traits</h2>
    <div class="hm-chips">
      ${s.traits.map((t) => `<span class="hm-chip">${esc(t)}<button type="button" data-action="removeTrait" data-trait="${esc(t)}"><i class="fa-solid fa-xmark"></i></button></span>`).join("")}
      <input type="text" class="hm-trait-input" list="hm-traits-${ctx.uid}" placeholder="Add trait…" data-trait-input>
      <datalist id="hm-traits-${ctx.uid}">${(ctx.traitOptions || []).map((t) => `<option value="${esc(t)}">`).join("")}</datalist>
    </div>
    ${suggestedTraits(s).length ? `<div class="hm-suggest">Suggested: ${suggestedTraits(s).map((t) =>
      `<button type="button" data-action="addTrait" data-trait="${esc(t)}">+ ${esc(t)}</button>`).join("")}</div>` : ""}

    <details class="hm-more"${s.requirements ? " open" : ""}>
      <summary>More options</summary>
      ${field("Requirements", `<input type="text" data-field="requirements" value="${esc(s.requirements)}" placeholder="The creature is flying">`)}
    </details>`;
}

function stepShapePassive(s) {
  const t = s.shape.type;
  const a = s.aura;
  const cards = [
    { value: "aura", label: "Aura", hint: "Affects creatures around it" },
    { value: "none", label: "Always on", hint: "A trait of the creature, no area" }
  ];
  return `
    <h2 class="hm-h">Passive type</h2>
    <div class="hm-shapes hm-shapes-2">
      ${cards.map((c) => `
        <button type="button" class="hm-shape ${c.value === t ? "active" : ""}" data-action="setShape" data-value="${c.value}">
          ${shapeIcon(c.value === "aura" ? "emanation" : "none")}<span>${c.label}</span><small>${c.hint}</small>
        </button>`).join("")}
    </div>
    ${t === "aura" ? `
      <div class="hm-row">
        ${field("Radius (ft)", `<input type="number" step="5" min="5" data-type="number" data-rerender data-snap data-field="aura.radius" value="${esc(a.radius)}">`, squares(a.radius))}
        ${field("Affects", `<select data-field="aura.affects">${AURA_AFFECTS.map((x) => opt(x.value, x.label, a.affects)).join("")}</select>`)}
      </div>
      <div class="hm-row hm-row-tight">
        ${field("Triggers when a creature…", `<select data-field="aura.timing">${AURA_TIMINGS.map((x) => opt(x.value, x.label, a.timing)).join("")}</select>`, a.timing === "within" ? "Good for penalties and conditions that last while inside." : "Most damaging auras use “starts its turn”.")}
      </div>
      <div class="hm-card-toggle ${a.showOnMap ? "on" : ""}">
        <label class="hm-switch">
          <input type="checkbox" data-field="aura.showOnMap" data-type="bool" data-rerender ${a.showOnMap ? "checked" : ""}>
          <span class="hm-switch-ui"></span>
          <span><b>Show on the map</b> — draws the aura around the token, colored by damage type</span>
        </label>
      </div>` : `<p class="hm-hint">Describe what it does in the Effect and Review steps — damage and saves are optional.</p>`}`;
}

function stepShape(s) {
  if (s.actionCost === "passive") return stepShapePassive(s);
  const t = s.shape.type;
  const sizeLabel = { line: "Length (ft)", cone: "Length (ft)", burst: "Radius (ft)", emanation: "Radius (ft)" }[t];
  return `
    <h2 class="hm-h">Area</h2>
    <div class="hm-shapes">
      ${SHAPES.map((sh) => `
        <button type="button" class="hm-shape ${sh.value === t ? "active" : ""}" data-action="setShape" data-value="${sh.value}">
          ${shapeIcon(sh.value)}<span>${sh.label}</span>
        </button>`).join("")}
    </div>
    <div class="hm-row">
      ${sizeLabel ? field(sizeLabel, `<input type="number" step="5" min="5" data-type="number" data-rerender data-snap data-field="shape.size" value="${esc(s.shape.size)}">`, squares(s.shape.size)) : ""}
      ${t === "line" ? field("Width (ft)", `<input type="number" step="5" min="5" data-type="number" data-snap data-field="shape.width" value="${esc(s.shape.width)}">`) : ""}
      ${["burst", "single"].includes(t) ? field("Range (ft)", `<input type="number" step="5" min="0" data-type="number" data-snap data-field="shape.range" value="${esc(s.shape.range)}">`, t === "single" ? "0 = within reach" : "") : ""}
    </div>

    ${t === "line" ? `
      <div class="hm-card-toggle ${s.movement.enabled ? "on" : ""}">
        <label class="hm-switch">
          <input type="checkbox" data-field="movement.enabled" data-type="bool" data-rerender ${s.movement.enabled ? "checked" : ""}>
          <span class="hm-switch-ui"></span>
          <span><b>Charge</b> — the creature moves along the line and hits everything in its path</span>
        </label>
        ${s.movement.enabled ? `<div class="hm-row hm-row-tight">
          ${field("Movement", `<select data-field="movement.kind">${[["stride", "Stride"], ["fly", "Fly"], ["burrow", "Burrow"], ["swim", "Swim"]].map(([v, l]) => opt(v, l, s.movement.kind)).join("")}</select>`, "It moves the full length of the line.")}
        </div>` : ""}
      </div>` : ""}`;
}

function shapeIcon(type) {
  const c = "currentColor";
  const svgs = {
    single: `<circle cx="24" cy="24" r="6" fill="${c}"/><circle cx="24" cy="24" r="14" fill="none" stroke="${c}" stroke-width="2" stroke-dasharray="4 4"/>`,
    line: `<rect x="6" y="20" width="36" height="8" rx="2" fill="${c}" opacity=".85"/><circle cx="8" cy="24" r="4" fill="${c}"/>`,
    cone: `<path d="M8 24 L42 8 Q46 24 42 40 Z" fill="${c}" opacity=".85"/>`,
    burst: `<circle cx="24" cy="24" r="16" fill="${c}" opacity=".85"/><path d="M4 44 L18 30" stroke="${c}" stroke-width="2" stroke-dasharray="3 3"/>`,
    emanation: `<circle cx="24" cy="24" r="18" fill="none" stroke="${c}" stroke-width="6" opacity=".85"/><circle cx="24" cy="24" r="5" fill="${c}"/>`,
    none: `<circle cx="24" cy="24" r="14" fill="none" stroke="${c}" stroke-width="2"/><path d="M14 34 L34 14" stroke="${c}" stroke-width="2"/>`
  };
  return `<svg viewBox="0 0 48 48" class="hm-shape-svg">${svgs[type]}</svg>`;
}

function badge(r) {
  if (!r) return "";
  return `<span class="hm-badge hm-tone-${r.tone}" title="${esc(r.detail)}">${esc(r.label)}</span>`;
}

function stepEffect(s, ctx) {
  const dmgR = rateDamage(s, ctx.level);
  const dcR = rateDC(s, ctx.level);
  const hasSave = s.save.type !== "none";
  return `
    <div class="hm-level">
      <span><i class="fa-solid fa-scale-balanced"></i> Balance for level</span>
      <input type="number" min="-1" max="24" data-type="number" data-level value="${esc(ctx.level)}">
    </div>

    <h2 class="hm-h">Saving throw</h2>
    <div class="hm-row">
      ${field("Save", `<select data-field="save.type" data-rerender>${[["none", "None"], ["fortitude", "Fortitude"], ["reflex", "Reflex"], ["will", "Will"]].map(([v, l]) => opt(v, l, s.save.type)).join("")}</select>`)}
      ${hasSave ? field(`DC ${badge(dcR)}`, `<div class="hm-inline-input"><input type="number" data-type="number" data-field="save.dc" value="${esc(s.save.dc)}"><button type="button" class="hm-ghost" data-action="suggestDC" title="Use High DC for this level"><i class="fa-solid fa-wand-magic-sparkles"></i></button></div>`, dcR ? esc(dcR.detail) : "") : ""}
    </div>
    ${hasSave ? `<label class="hm-switch">
        <input type="checkbox" data-field="save.basic" data-type="bool" data-rerender ${s.save.basic ? "checked" : ""}>
        <span class="hm-switch-ui"></span>
        <span><b>Basic save</b> — half on success, double on critical failure</span>
      </label>` : ""}

    <h2 class="hm-h">Damage ${badge(dmgR)}</h2>
    <div class="hm-damage">
      ${s.damage.map((r, i) => `
        <div class="hm-dmg-row">
          ${(() => {
            const p = parseDice(r.formula) ?? { n: 1, d: 6, bonus: 0 };
            return `<div class="hm-dice">
              <input type="number" min="1" class="hm-dice-n" data-dmg="${i}" data-part="n" value="${p.n}" title="Number of dice">
              <select class="hm-die" data-dmg="${i}" data-part="d" data-value="${p.d}" title="Die size">${[4, 6, 8, 10, 12].map((d) => opt(d, `d${d}`, p.d)).join("")}</select>
              <input type="number" class="hm-dice-b" data-dmg="${i}" data-part="b" value="${p.bonus || ""}" placeholder="+0" title="Flat bonus (optional)">
              <span class="hm-avg">avg ${Math.round(formulaAverage(composeDiceView(p)))}</span>
            </div>`;
          })()}
          <select data-field="damage.${i}.type">${(ctx.damageTypes || []).map((t) => opt(t, t, r.type)).join("")}</select>
          <label class="hm-mini"><input type="checkbox" data-type="bool" data-field="damage.${i}.persistent" ${r.persistent ? "checked" : ""}> persistent</label>
          <button type="button" class="hm-x" data-action="removeDamage" data-index="${i}" title="Remove"><i class="fa-solid fa-trash"></i></button>
        </div>`).join("")}
      <div class="hm-dmg-actions">
        <button type="button" class="hm-ghost" data-action="addDamage"><i class="fa-solid fa-plus"></i> Add damage</button>
        ${s.damage.length ? `<button type="button" class="hm-ghost" data-action="suggestDamage"><i class="fa-solid fa-wand-magic-sparkles"></i> Suggest for level</button>` : ""}
      </div>
      ${dmgR ? `<p class="hm-hint">${esc(dmgR.detail)}</p>` : ""}
    </div>

    ${hasSave ? `
      <h2 class="hm-h">Extra effects by result</h2>
      ${degreeTips(s).length ? `<div class="hm-tips">${degreeTips(s).map((t) => `<p><i class="fa-solid fa-lightbulb"></i>${esc(t)}${t.includes("incapacitation") ? ` <button type="button" class="hm-linkbtn" data-action="addTrait" data-trait="incapacitation">Add it</button>` : ""}</p>`).join("")}</div>` : ""}
      <div class="hm-degrees">
        ${DEGREES.map(({ key, label }) => {
          const d = s.degrees[key];
          const ideas = degreeIdeas(s)[key];
          return `
          <div class="hm-degree hm-degree-${key}">
            <div class="hm-degree-head">${label}</div>
            ${d.conditions.map((c, i) => {
              const valued = CONDITIONS.find((x) => x.name === c.name)?.valued;
              const base = `degrees.${key}.conditions.${i}`;
              return `
              <div class="hm-cond">
                <span class="hm-cond-name">${esc(c.name)}</span>
                ${valued ? `<select class="hm-cond-val" data-type="number" data-field="${base}.value" title="Value">${[1, 2, 3, 4].map((n) => opt(n, n, c.value || 1)).join("")}</select>` : ""}
                <select class="hm-cond-dur" data-field="${base}.duration" title="Duration">${DURATIONS.map((x) => opt(x.value, x.label, c.duration)).join("")}</select>
                <button type="button" class="hm-x" data-action="removeCondition" data-degree="${key}" data-index="${i}" title="Remove"><i class="fa-solid fa-xmark"></i></button>
              </div>`;
            }).join("")}
            <select class="hm-cond-add" data-cond-add="${key}">${opt("", "+ Add condition", "")}${CONDITIONS.filter((c) => !d.conditions.some((x) => x.name === c.name)).map((c) => opt(c.name, c.name, "")).join("")}</select>
            ${ideas.length ? `<div class="hm-ideas"><span>Ideas</span>${ideas.map((i) =>
              `<button type="button" data-action="addIdea" data-degree="${key}" data-key="${esc(i.key)}">+ ${esc(ideaLabel(i))}</button>`).join("")}</div>` : ""}
            <input type="text" data-field="degrees.${key}.note" value="${esc(d.note)}" placeholder="Other effect (optional)">
          </div>`;
        }).join("")}
      </div>` : ""}`;
}

function stepReview(s, ctx) {
  return `
    <h2 class="hm-h">Flavor</h2>
    ${field("Opening text", `<textarea data-field="flavor" rows="3" placeholder="Ice cracks beneath its claws as it lowers its head…">${esc(s.flavor)}</textarea>`, "Appears before the rules text.")}
    ${field("Closing text", `<textarea data-field="extra" rows="2" placeholder="Any extra rule or note">${esc(s.extra)}</textarea>`)}

    <h2 class="hm-h">Icon</h2>
    <div class="hm-icon-row">
      <img src="${esc(s.img || defaultImg(s))}" alt="">
      <input type="text" data-field="img" value="${esc(s.img)}" placeholder="Default: action icon">
      <button type="button" class="hm-ghost" data-action="pickImage"><i class="fa-solid fa-folder-open"></i> Browse</button>
    </div>

    <details class="hm-more"${s.override.enabled ? " open" : ""}>
      <summary>Edit the final text by hand</summary>
      <label class="hm-switch">
        <input type="checkbox" data-field="override.enabled" data-type="bool" data-rerender ${s.override.enabled ? "checked" : ""}>
        <span class="hm-switch-ui"></span>
        <span>Use my own text instead of the generated one</span>
      </label>
      ${s.override.enabled ? `<textarea class="hm-code" data-field="override.html" rows="9">${esc(s.override.html || ctx.generated || "")}</textarea>
        <p class="hm-hint">Inline tags like @Damage, @Check and @Template still work.</p>` : ""}
    </details>`;
}

export function renderSide(s, ctx) {
  const cost = ACTION_COSTS.find((c) => c.value === s.actionCost);
  const dmgR = rateDamage(s, ctx.level);
  const dcR = rateDC(s, ctx.level);
  return `
    <div class="hm-side-label">Live preview</div>
    <article class="hm-card">
      <header class="hm-card-head">
        <img src="${esc(s.img || defaultImg(s))}" alt="">
        <div>
          <div class="hm-card-name">${esc(s.name || "New Ability")} ${cost?.glyph ? `<span class="hm-glyph">${cost.glyph}</span>` : ""}</div>
          <div class="hm-card-traits">${s.traits.map((t) => `<span>${esc(t)}</span>`).join("")}</div>
        </div>
      </header>
      <div class="hm-card-body" data-preview>${ctx.preview || ""}</div>
    </article>
    ${dmgR || dcR ? `<div class="hm-ratings">` : `<div class="hm-ratings" hidden>`}
      ${dmgR ? `<div><span>Damage</span>${badge(dmgR)}</div>` : ""}
      ${dcR ? `<div><span>DC</span>${badge(dcR)}</div>` : ""}
      ${dmgR || dcR ? `<div class="hm-ratings-foot">Balanced for level ${esc(ctx.level)}</div>` : ""}
    </div>`;
}

export function renderWizard(s, ctx) {
  const step = ctx.step;
  const body = [stepConcept, stepShape, stepEffect, stepReview][step](s, ctx);
  const last = step === STEPS.length - 1;
  return `
  <div class="hm-shell">
    <nav class="hm-steps">
      ${STEPS.map((st, i) => `
        <button type="button" class="hm-step ${i === step ? "active" : ""} ${i < step ? "done" : ""}" data-action="goStep" data-step="${i}">
          <span class="hm-step-num">${i < step ? '<i class="fa-solid fa-check"></i>' : i + 1}</span>${st.label}
        </button>`).join('<span class="hm-step-line"></span>')}
    </nav>
    <div class="hm-main">
      <section class="hm-form" data-scroll>${body}</section>
      <aside class="hm-side">${renderSide(s, ctx)}</aside>
    </div>
    <footer class="hm-footer">
      <button type="button" class="hm-btn hm-btn-quiet" data-action="back" ${step === 0 ? "disabled" : ""}><i class="fa-solid fa-arrow-left"></i> Back</button>
      ${last ? "" : `<button type="button" class="hm-btn hm-btn-quiet" data-action="next">Next <i class="fa-solid fa-arrow-right"></i></button>`}
      <span class="hm-spacer"></span>
      <button type="button" class="hm-btn hm-btn-quiet" data-action="saveLibrary" title="Save to library"><i class="fa-solid fa-book-bookmark"></i><span>Library</span></button>
      <label class="hm-keep" title="Keep the wizard open after adding, to build variants">
        <input type="checkbox" data-keep-open ${ctx.keepOpen ? "checked" : ""}> Keep open
      </label>
      <button type="button" class="hm-btn hm-btn-primary" data-action="create" title="Ctrl/Cmd + Enter"><i class="fa-solid fa-feather-pointed"></i> ${ctx.editing ? "Update ability" : "Add to sheet"}</button>
    </footer>
  </div>`;
}
