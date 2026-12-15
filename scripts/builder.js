// Ability model: state <-> PF2e description text and item data.
// Pure JS — no Foundry globals — so the standalone preview can reuse it.
import { AREA_DAMAGE, STRIKE_DAMAGE, SPELL_DC, clampLevel } from "./tables.js";

export const DAMAGE_TYPES = [
  "acid", "bleed", "bludgeoning", "cold", "electricity", "fire", "force", "mental",
  "piercing", "poison", "slashing", "sonic", "spirit", "vitality", "void", "untyped"
];

export const TRAIT_FALLBACK = [
  "acid", "air", "arcane", "attack", "auditory", "aura", "cold", "concentrate", "darkness",
  "divine", "earth", "electricity", "emotion", "fear", "fire", "flourish", "force", "holy",
  "incapacitation", "light", "magical", "manipulate", "mental", "metal", "move", "occult",
  "poison", "primal", "sonic", "spirit", "unholy", "visual", "vitality", "void", "water", "wood"
];

export const CONDITIONS = [
  { name: "Blinded" }, { name: "Clumsy", valued: true }, { name: "Confused" },
  { name: "Dazzled" }, { name: "Deafened" }, { name: "Drained", valued: true },
  { name: "Enfeebled", valued: true }, { name: "Fatigued" }, { name: "Fleeing" },
  { name: "Frightened", valued: true }, { name: "Grabbed" }, { name: "Immobilized" },
  { name: "Off-Guard" }, { name: "Paralyzed" }, { name: "Prone" }, { name: "Restrained" },
  { name: "Sickened", valued: true }, { name: "Slowed", valued: true },
  { name: "Stunned", valued: true }, { name: "Stupefied", valued: true },
  { name: "Unconscious" }, { name: "Doomed", valued: true }
];

export const DURATIONS = [
  { value: "", label: "No duration" },
  { value: "1r", label: "1 round" },
  { value: "next", label: "Next turn" },
  { value: "1m", label: "1 minute" },
  { value: "enc", label: "Encounter" }
];

export const FREQ_PER = [
  { value: "turn", label: "turn" }, { value: "round", label: "round" },
  { value: "PT1M", label: "minute" }, { value: "PT10M", label: "10 minutes" },
  { value: "PT1H", label: "hour" }, { value: "day", label: "day" }
];

export const SHAPES = [
  { value: "single", label: "Single target", icon: "fa-crosshairs" },
  { value: "line", label: "Line", icon: "fa-arrow-right-long" },
  { value: "cone", label: "Cone", icon: "fa-wifi fa-rotate-90" },
  { value: "burst", label: "Burst", icon: "fa-burst" },
  { value: "emanation", label: "Emanation", icon: "fa-circle-dot" },
  { value: "none", label: "No area", icon: "fa-ban" }
];

export const ACTION_COSTS = [
  { value: "1", label: "1 action", glyph: "◆" },
  { value: "2", label: "2 actions", glyph: "◆◆" },
  { value: "3", label: "3 actions", glyph: "◆◆◆" },
  { value: "reaction", label: "Reaction", glyph: "⟲" },
  { value: "free", label: "Free", glyph: "◇" },
  { value: "passive", label: "Passive", glyph: "" }
];

export const DEGREES = [
  { key: "cs", label: "Critical Success" },
  { key: "s", label: "Success" },
  { key: "f", label: "Failure" },
  { key: "cf", label: "Critical Failure" }
];

export const AREA_SHAPES = ["line", "cone", "burst", "emanation", "aura"];

export const AURA_TIMINGS = [
  { value: "enters", label: "Enters or starts its turn in it", text: "enters the aura or starts its turn there" },
  { value: "starts", label: "Starts its turn in it", text: "starts its turn in the aura" },
  { value: "ends", label: "Ends its turn in it", text: "ends its turn in the aura" },
  { value: "within", label: "Is inside it (always)", text: null }
];
export const AURA_AFFECTS = [
  { value: "all", label: "All creatures", one: "A creature" },
  { value: "enemies", label: "Enemies only", one: "An enemy" },
  { value: "allies", label: "Allies only", one: "An ally" }
];
export const AURA_COLORS = {
  cold: "#7fc8ff", fire: "#ff7a33", electricity: "#b48cff", acid: "#8fd14f", poison: "#6fbf4a",
  void: "#7a5aa8", vitality: "#ffe38a", spirit: "#9ad7ff", mental: "#ff8fd1", sonic: "#e0e0e0", force: "#a3b8ff"
};

export const ft5 = (v, min = 5) => Math.max(min, Math.round((Number(v) || 0) / 5) * 5);

export const isPassive = (s) => s.actionCost === "passive";

const emptyDegrees = () => ({
  cs: { conditions: [], note: "" },
  s: { conditions: [], note: "" },
  f: { conditions: [], note: "" },
  cf: { conditions: [], note: "" }
});

export function defaultState({ subject = "The creature" } = {}) {
  return {
    version: 1,
    preset: "",
    name: "New Ability",
    subject,
    img: "",
    actionCost: "2",
    traits: [],
    trigger: "",
    requirements: "",
    frequency: { mode: "none", recharge: "1d4", max: 1, per: "PT1M" },
    shape: { type: "cone", size: 30, width: 5, range: 60 },
    movement: { enabled: false, kind: "stride", distance: "double", feet: 60 },
    aura: { radius: 10, timing: "starts", affects: "all", showOnMap: true },
    save: { type: "reflex", dc: 20, basic: true },
    damage: [{ formula: "4d6", type: "fire", persistent: false }],
    degrees: emptyDegrees(),
    flavor: "",
    extra: "",
    override: { enabled: false, html: "" }
  };
}

export const PRESETS = {
  charge: {
    label: "Charge", icon: "fa-person-running", hint: "Moves in a line, hits everything in its path",
    apply: (s) => Object.assign(s, {
      name: "Trampling Charge", actionCost: "2",
      shape: { ...s.shape, type: "line", size: 60, width: 5 },
      movement: { enabled: true, kind: "stride", distance: "double", feet: 60 },
      save: { type: "reflex", dc: s.save.dc, basic: true },
      damage: [{ formula: "4d8", type: "bludgeoning", persistent: false }],
      frequency: { ...s.frequency, mode: "recharge", recharge: "1d4" }
    })
  },
  breath: {
    label: "Breath", icon: "fa-wind", hint: "Cone, recharges in 1d4 rounds",
    apply: (s) => Object.assign(s, {
      name: "Breath Weapon", actionCost: "2",
      shape: { ...s.shape, type: "cone", size: 30 },
      movement: { ...s.movement, enabled: false },
      save: { type: "reflex", dc: s.save.dc, basic: true },
      damage: [{ formula: "4d6", type: "fire", persistent: false }],
      frequency: { ...s.frequency, mode: "recharge", recharge: "1d4" }
    })
  },
  burst: {
    label: "Blast", icon: "fa-burst", hint: "Burst at range",
    apply: (s) => Object.assign(s, {
      name: "Arcane Blast", actionCost: "2",
      shape: { ...s.shape, type: "burst", size: 20, range: 120 },
      movement: { ...s.movement, enabled: false },
      save: { type: "reflex", dc: s.save.dc, basic: true },
      damage: [{ formula: "4d6", type: "force", persistent: false }],
      frequency: { ...s.frequency, mode: "recharge", recharge: "1d4" }
    })
  },
  nova: {
    label: "Nova", icon: "fa-circle-radiation", hint: "Emanation around itself",
    apply: (s) => Object.assign(s, {
      name: "Frost Nova", actionCost: "2",
      shape: { ...s.shape, type: "emanation", size: 20 },
      movement: { ...s.movement, enabled: false },
      save: { type: "fortitude", dc: s.save.dc, basic: true },
      damage: [{ formula: "4d6", type: "cold", persistent: false }],
      frequency: { ...s.frequency, mode: "recharge", recharge: "1d4" }
    })
  },
  single: {
    label: "Single target", icon: "fa-crosshairs", hint: "One creature, at range",
    apply: (s) => Object.assign(s, {
      name: "Piercing Ray", actionCost: "2",
      shape: { ...s.shape, type: "single", range: 60 },
      movement: { ...s.movement, enabled: false },
      save: { type: "reflex", dc: s.save.dc, basic: true },
      damage: [{ formula: "4d8", type: "force", persistent: false }],
      frequency: { ...s.frequency, mode: "none" }
    })
  },
  aura: {
    label: "Aura", icon: "fa-sun", hint: "Passive, hurts those nearby",
    apply: (s) => Object.assign(s, {
      name: "Frigid Aura", actionCost: "passive",
      shape: { ...s.shape, type: "aura" },
      aura: { radius: 10, timing: "starts", affects: "all", showOnMap: true },
      movement: { ...s.movement, enabled: false },
      save: { type: "fortitude", dc: s.save.dc, basic: true },
      damage: [{ formula: "2d6", type: "cold", persistent: false }],
      frequency: { ...s.frequency, mode: "none" }
    })
  },
  blank: {
    label: "Blank", icon: "fa-file", hint: "Start from scratch",
    apply: (s) => Object.assign(s, {
      name: "New Ability", actionCost: "1",
      shape: { ...s.shape, type: "none" },
      movement: { ...s.movement, enabled: false },
      save: { type: "none", dc: s.save.dc, basic: true },
      damage: [], traits: [], degrees: emptyDegrees(),
      frequency: { ...s.frequency, mode: "none" }
    })
  }
};

// ---------- helpers ----------
export const esc = (v) => String(v ?? "")
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function getPath(obj, path) {
  return path.split(".").reduce((o, k) => (o == null ? o : o[k]), obj);
}
export function setPath(obj, path, value) {
  const keys = path.split(".");
  let o = obj;
  for (let i = 0; i < keys.length - 1; i++) {
    if (o[keys[i]] == null) o[keys[i]] = {};
    o = o[keys[i]];
  }
  o[keys[keys.length - 1]] = value;
}

const cap = (t) => (t ? t.charAt(0).toUpperCase() + t.slice(1) : t);

// Average of a dice formula like "14d8", "2d6+4", "3d10 + 1d4 - 2". Returns null if invalid.
export function formulaAverage(formula) {
  const f = String(formula ?? "").replace(/\s+/g, "");
  if (!f || !/^[+-]?(\d+d\d+|\d+)([+-](\d+d\d+|\d+))*$/i.test(f)) return null;
  let total = 0;
  for (const m of f.matchAll(/([+-]?)(\d+d\d+|\d+)/gi)) {
    const sign = m[1] === "-" ? -1 : 1;
    const term = m[2].toLowerCase();
    if (term.includes("d")) {
      const [n, d] = term.split("d").map(Number);
      if (!n || !d) return null;
      total += sign * n * (d + 1) / 2;
    } else total += sign * Number(term);
  }
  return total;
}

export const isArea = (s) => AREA_SHAPES.includes(s.shape.type);
export const isLimited = (s) => !isPassive(s) && s.frequency.mode !== "none";
export const validDamage = (s) => (s.damage || []).filter((r) => formulaAverage(r.formula) !== null);

// ---------- balance ----------
export function rateDamage(s, level) {
  const rows = validDamage(s).filter((r) => !r.persistent);
  if (!rows.length) return null;
  const L = clampLevel(level);
  const avg = rows.reduce((t, r) => t + formulaAverage(r.formula), 0);
  if (s.shape.type === "aura") {
    const target = Math.round(AREA_DAMAGE[L][1] / 2);
    const ratio = avg / target;
    const [label, tone] = ratio < 0.6 ? ["Weak", "weak"] : ratio <= 1.25 ? ["On target", "ok"]
      : ratio <= 1.6 ? ["Strong", "strong"] : ["Very strong", "extreme"];
    return {
      label, tone, avg,
      detail: `Auras hit every round, so aim for about half of at-will area damage — ~${target} at level ${L}. Yours: ~${Math.round(avg)}.`
    };
  }
  if (isArea(s)) {
    const row = AREA_DAMAGE[L];
    const limited = isLimited(s);
    const [dice, target] = limited ? [row[2], row[3]] : [row[0], row[1]];
    const ratio = avg / target;
    const [label, tone] = ratio < 0.7 ? ["Weak", "weak"] : ratio <= 1.2 ? ["On target", "ok"]
      : ratio <= 1.5 ? ["Strong", "strong"] : ["Very strong", "extreme"];
    return {
      label, tone, avg,
      detail: `${limited ? "Limited-use" : "At-will"} area damage for level ${L}: ${dice} (~${target}). Yours: ~${Math.round(avg)}.`
    };
  }
  const [ext, high, mod, low] = STRIKE_DAMAGE[L];
  let label, tone;
  if (avg > ext * 1.15) [label, tone] = ["Above extreme", "extreme"];
  else if (avg >= (ext + high) / 2) [label, tone] = ["Extreme", "strong"];
  else if (avg >= (high + mod) / 2) [label, tone] = ["High", "ok"];
  else if (avg >= (mod + low) / 2) [label, tone] = ["Moderate", "ok"];
  else [label, tone] = ["Low", "weak"];
  return {
    label, tone, avg,
    detail: `Single-target damage for level ${L}: low ~${low}, moderate ~${mod}, high ~${high}, extreme ~${ext}. Yours: ~${Math.round(avg)}.`
  };
}

export function rateDC(s, level) {
  if (s.save.type === "none") return null;
  const L = clampLevel(level);
  const dc = Number(s.save.dc);
  if (!Number.isFinite(dc)) return null;
  const [ext, high, mod] = SPELL_DC[L];
  let label, tone;
  if (dc > ext) [label, tone] = ["Above extreme", "extreme"];
  else if (dc >= ext) [label, tone] = ["Extreme", "strong"];
  else if (dc >= high) [label, tone] = ["High", "ok"];
  else if (dc >= mod) [label, tone] = ["Moderate", "ok"];
  else [label, tone] = ["Low", "weak"];
  return { label, tone, detail: `DCs for level ${L}: moderate ${mod}, high ${high}, extreme ${ext}.` };
}

export function suggestDamage(s, level) {
  const L = clampLevel(level);
  const target = s.shape.type === "aura" ? Math.round(AREA_DAMAGE[L][1] / 2) : isArea(s)
    ? (isLimited(s) ? AREA_DAMAGE[L][3] : AREA_DAMAGE[L][1])
    : STRIKE_DAMAGE[L][1];
  const first = (s.damage || [])[0];
  const m = String(first?.formula ?? "").match(/d(\d+)/i);
  const die = m ? Number(m[1]) : (isArea(s) ? 6 : 8);
  const n = Math.max(1, Math.round(target / ((die + 1) / 2)));
  return `${n}d${die}`;
}

export function suggestDC(level) {
  return SPELL_DC[clampLevel(level)][1];
}

// ---------- text ----------
const MOVE_VERB = { stride: "Strides", fly: "Flies", burrow: "Burrows", swim: "Swims" };
const DUR_TEXT = { "1r": "for 1 round", next: "until the end of its next turn", "1m": "for 1 minute", enc: "until the end of the encounter" };

function joinAnd(list) {
  if (list.length <= 1) return list.join("");
  return `${list.slice(0, -1).join(", ")} and ${list[list.length - 1]}`;
}

function freqText(f) {
  const times = f.max === 1 ? "once" : f.max === 2 ? "twice" : `${f.max} times`;
  const per = FREQ_PER.find((p) => p.value === f.per)?.label ?? "minute";
  return `${times} per ${per}`;
}

function damageTag(s) {
  const rows = validDamage(s);
  if (!rows.length) return "";
  const parts = rows.map((r) => {
    const f = String(r.formula).replace(/\s+/g, "");
    const wrapped = /[+-]/.test(f.replace(/^[+-]/, "")) ? `(${f})` : f;
    const type = r.type && r.type !== "untyped" ? r.type : "";
    const cats = [r.persistent ? "persistent" : "", type].filter(Boolean).join(",");
    return cats ? `${wrapped}[${cats}]` : wrapped;
  });
  return `@Damage[${parts.join(",")}${isArea(s) ? "|options:area-damage" : ""}]`;
}

function templateTag(s) {
  const { type, size, width } = s.shape;
  const dist = ft5(size);
  if (type === "line") return `@Template[type:line|distance:${dist}${Number(width) > 5 ? `|width:${Number(width)}` : ""}]`;
  if (["cone", "burst", "emanation"].includes(type)) return `@Template[type:${type}|distance:${dist}]`;
  return "";
}

function checkTag(s) {
  if (s.save.type === "none") return "";
  return `@Check[${s.save.type}|dc:${Number(s.save.dc) || 10}${s.save.basic ? "|basic" : ""}]`;
}

function conditionsText(conds, resolve) {
  return joinAnd((conds || []).map((c) => {
    const valued = CONDITIONS.find((x) => x.name === c.name)?.valued;
    const label = valued ? `${c.name} ${Math.max(1, Number(c.value) || 1)}` : c.name;
    const dur = DUR_TEXT[c.duration] ? ` ${DUR_TEXT[c.duration]}` : "";
    return `${resolve(c.name, label)}${dur}`;
  }));
}

const defaultResolve = (_name, label) => `<strong>${esc(label)}</strong>`;

export function anyDegreeEffects(s) {
  return DEGREES.some(({ key }) => s.degrees[key]?.conditions?.length || s.degrees[key]?.note?.trim());
}

export function buildDescription(s, { resolveCondition = defaultResolve } = {}) {
  if (s.override?.enabled && s.override.html?.trim()) return s.override.html;

  const subj = esc(s.subject?.trim() || "The creature");
  const name = esc(s.name?.trim() || "this ability");
  const dmg = damageTag(s);
  const chk = checkTag(s);
  const tmpl = templateTag(s);
  const hasSave = s.save.type !== "none";
  const out = [];

  // Header lines
  const head = [];
  if (s.frequency.mode === "per" && !isPassive(s)) head.push(`<p><strong>Frequency</strong> ${freqText(s.frequency)}</p>`);
  if (s.trigger?.trim()) head.push(`<p><strong>Trigger</strong> ${esc(s.trigger.trim())}</p>`);
  if (s.requirements?.trim()) head.push(`<p><strong>Requirements</strong> ${esc(s.requirements.trim())}</p>`);
  if (head.length) out.push(...head, "<hr />");

  // Effect clause
  const fullDegrees = hasSave && !s.save.basic;
  let clause;
  if (dmg && hasSave && s.save.basic) clause = `takes ${dmg} damage (${chk} save).`;
  else if (hasSave) clause = `must attempt a ${chk} save.`;
  else if (dmg) clause = `takes ${dmg} damage.`;
  else clause = "is affected.";

  const r = Number(s.shape.range) || 0;
  let mech = "";
  let auraHead = "";
  switch (s.shape.type) {
    case "aura": {
      const a = s.aura || {};
      auraHead = `<p>${ft5(a.radius || 10)} feet.</p>`;
      const who = AURA_AFFECTS.find((x) => x.value === a.affects)?.one ?? "A creature";
      const when = AURA_TIMINGS.find((x) => x.value === a.timing);
      mech = when?.text ? `${who} that ${when.text} ${clause}` : `${who} within the aura ${clause}`;
      break;
    }
    case "line":
      if (s.movement.enabled) {
        const dist = `${Number(s.shape.size) || 30} feet`;
        mech = `${subj} ${MOVE_VERB[s.movement.kind] ?? "Strides"} up to ${dist} in a straight line. Each creature in its path (${tmpl}) ${clause}`;
      } else mech = `Each creature in a ${tmpl} ${clause}`;
      break;
    case "cone":
    case "emanation":
      mech = `Each creature in a ${tmpl} ${clause}`;
      break;
    case "burst":
      mech = `Each creature in a ${tmpl} within ${r || 30} feet ${clause}`;
      break;
    case "single":
      mech = `${subj} targets one creature ${r ? `within ${r} feet` : "within its reach"}. The target ${clause}`;
      break;
    default:
      if (dmg && hasSave && s.save.basic) mech = `${subj} deals ${dmg} damage (${chk} save).`;
      else if (hasSave) mech = `The target must attempt a ${chk} save.`;
      else if (dmg) mech = `${subj} deals ${dmg} damage.`;
  }

  let recharge = "";
  if (s.frequency.mode === "recharge" && !isPassive(s)) {
    const dice = esc(String(s.frequency.recharge || "1d4").trim());
    recharge = ` ${subj} can't use ${name} again for [[/gmr ${dice} #Recharge ${name}]]{${dice} rounds}.`;
  }

  const flavor = s.flavor?.trim() ? `${esc(s.flavor.trim())} ` : "";
  const para = `${flavor}${mech}${recharge}`.trim();
  if (auraHead) out.push(auraHead);
  if (para) out.push(`<p>${para}</p>`);

  // Degrees of success
  if (fullDegrees) {
    const base = dmg
      ? { cs: "takes no damage", s: "takes half damage", f: `takes ${dmg} damage`, cf: "takes double damage" }
      : {};
    out.push("<hr />");
    for (const { key, label } of DEGREES) {
      const d = s.degrees[key] || {};
      const eff = conditionsText(d.conditions, resolveCondition);
      let line;
      if (base[key] && eff) line = `The creature ${base[key]} and is ${eff}.`;
      else if (base[key]) line = `The creature ${base[key]}.`;
      else if (eff) line = `The creature is ${eff}.`;
      else line = "The creature is unaffected.";
      if (d.note?.trim()) line += ` ${esc(d.note.trim())}`;
      out.push(`<p><strong>${label}</strong> ${line}</p>`);
    }
  } else if (hasSave && anyDegreeEffects(s)) {
    const who = { cs: "critically succeeds", s: "succeeds", f: "fails", cf: "critically fails" };
    const lines = [];
    for (const { key } of DEGREES) {
      const d = s.degrees[key] || {};
      const eff = conditionsText(d.conditions, resolveCondition);
      let line = eff ? `A creature that ${who[key]} is also ${eff}.` : "";
      if (d.note?.trim()) line = `${line} ${esc(d.note.trim())}`.trim();
      if (line) lines.push(line);
    }
    if (lines.length) out.push(`<p>${lines.join(" ")}</p>`);
  }

  if (s.extra?.trim()) out.push(`<p>${esc(s.extra.trim())}</p>`);
  return out.join("\n");
}

export function suggestedTraits(s) {
  const set = new Set();
  for (const r of validDamage(s)) if (r.type && !["untyped", "bludgeoning", "piercing", "slashing", "bleed"].includes(r.type)) set.add(r.type);
  if (s.movement.enabled && s.shape.type === "line") set.add("move");
  if (s.shape.type === "emanation" || s.shape.type === "aura") set.add("aura");
  for (const t of s.traits) set.delete(t);
  return [...set];
}

const ACTION_IMG = {
  "1": "systems/pf2e/icons/actions/OneAction.webp",
  "2": "systems/pf2e/icons/actions/TwoActions.webp",
  "3": "systems/pf2e/icons/actions/ThreeActions.webp",
  reaction: "systems/pf2e/icons/actions/Reaction.webp",
  free: "systems/pf2e/icons/actions/FreeAction.webp",
  passive: "systems/pf2e/icons/actions/Passive.webp"
};
export const defaultImg = (s) => ACTION_IMG[s.actionCost] ?? ACTION_IMG["1"];

// PF2e Aura rule element: draws the aura around the token on the map.
export function auraRules(s) {
  if (!isPassive(s) || s.shape.type !== "aura" || !s.aura?.showOnMap) return [];
  const type = validDamage(s)[0]?.type;
  const color = AURA_COLORS[type] ?? "#d9a94e";
  const slug = String(s.name || "aura").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "aura";
  return [{
    key: "Aura",
    slug,
    radius: ft5(s.aura.radius || 10),
    appearance: { border: { color, alpha: 0.75 }, highlight: { color, alpha: 0.12 } }
  }];
}

export function buildItemData(s, { description, moduleId, validTraits }) {
  const cost = s.actionCost;
  const actionType = ["1", "2", "3"].includes(cost) ? "action" : cost;
  const traits = validTraits ? s.traits.filter((t) => validTraits.includes(t)) : [...s.traits];
  return {
    name: s.name?.trim() || "New Ability",
    type: "action",
    img: s.img || defaultImg(s),
    system: {
      description: { value: description },
      actionType: { value: actionType },
      actions: { value: actionType === "action" ? Number(cost) : null },
      category: validDamage(s).length ? "offensive" : null,
      traits: { value: traits, rarity: "common", otherTags: [] },
      rules: auraRules(s),
      frequency: s.frequency.mode === "per" && !isPassive(s)
        ? { max: Math.max(1, Number(s.frequency.max) || 1), per: s.frequency.per }
        : null
    },
    flags: { [moduleId]: { state: JSON.parse(JSON.stringify(s)) } }
  };
}

// Approximates how PF2e renders inline tags — used for the standalone preview
// and as a fallback when Foundry's enricher is unavailable.
function replaceTag(html, tag, fn) {
  const open = `@${tag}[`;
  let out = "", i = 0;
  while (true) {
    const at = html.indexOf(open, i);
    if (at < 0) return out + html.slice(i);
    let depth = 1, j = at + open.length;
    while (j < html.length && depth) {
      if (html[j] === "[") depth++;
      else if (html[j] === "]") depth--;
      j++;
    }
    out += html.slice(i, at) + fn(html.slice(at + open.length, j - 1));
    i = j;
  }
}

export function mockEnrich(html) {
  let h = String(html);
  h = replaceTag(h, "Damage", (body) => {
    const main = body.split("|")[0];
    const parts = main.split(/,(?![^\[]*\])/).map((p) => {
      const mm = p.match(/^\(?([^\[\)]+)\)?(?:\[(.+)\])?$/);
      if (!mm) return p;
      return `${mm[1]} ${(mm[2] || "").split(",").filter(Boolean).join(" ")}`.trim();
    });
    return `<a class="hm-inline hm-inline-damage"><i class="fa-solid fa-dice-d20"></i>${parts.join(" + ")}</a>`;
  });
  h = replaceTag(h, "Check", (body) => {
    const [t, ...rest] = body.split("|");
    const dc = rest.find((r) => r.startsWith("dc:"))?.slice(3) ?? "?";
    const basic = rest.includes("basic");
    return `<a class="hm-inline hm-inline-check"><i class="fa-solid fa-dice-d20"></i>DC ${dc} ${basic ? "basic " : ""}${cap(t)}</a>`;
  });
  h = replaceTag(h, "Template", (body) => {
    const kv = Object.fromEntries(body.split("|").map((p) => p.split(":")));
    return `<a class="hm-inline hm-inline-template"><i class="fa-solid fa-ruler-combined"></i>${kv.distance}-foot ${kv.type}</a>`;
  });
  return h
    .replace(/@UUID\[[^\]]+\]\{([^}]+)\}/g, (_m, l) => `<a class="hm-inline">${l}</a>`)
    .replace(/\[\[\/gmr [^\]]*\]\]\{([^}]+)\}/g, (_m, l) =>
      `<a class="hm-inline hm-inline-roll"><i class="fa-solid fa-dice"></i>${l}</a>`);
}

// ---------- ideas for degree-of-success effects ----------
// Patterns taken from how official PF2e creatures pair saves, damage types and conditions.
const C = (name, value = null, duration = "") => ({ kind: "cond", name, value, duration });
const N = (note, label) => ({ kind: "note", note, label });

const SAVE_IDEAS = {
  reflex: { f: [C("Off-Guard", null, "next")], cf: [C("Prone")] },
  fortitude: { f: [C("Sickened", 1)], cf: [C("Slowed", 1, "1r")] },
  will: { s: [C("Frightened", 1)], f: [C("Frightened", 2)], cf: [C("Stunned", 1)] }
};

const DAMAGE_IDEAS = {
  cold: { f: [N("Its Speeds take a –10-foot status penalty for 1 round.", "–10 ft Speed")], cf: [C("Slowed", 1, "1r")] },
  fire: { f: [N("It takes 2d6 persistent fire damage.", "Persistent fire")] },
  acid: { f: [N("It takes 2d6 persistent acid damage.", "Persistent acid")] },
  electricity: { cf: [C("Stunned", 1)] },
  sonic: { f: [C("Deafened", null, "1m")] },
  mental: { f: [C("Stupefied", 1, "1m")], cf: [C("Confused", null, "1r")] },
  poison: { f: [C("Enfeebled", 1, "1m")], cf: [C("Sickened", 2)] },
  void: { f: [C("Drained", 1)], cf: [C("Drained", 2)] },
  vitality: { cf: [C("Enfeebled", 1, "1m")] },
  spirit: { cf: [C("Stupefied", 1, "1m")] },
  bludgeoning: { f: [C("Prone")], cf: [N("It is also pushed 10 feet away.", "Pushed 10 ft")] },
  force: { f: [N("It is pushed 5 feet away.", "Pushed 5 ft")], cf: [N("It is pushed 10 feet away and lands Prone.", "Pushed 10 ft + Prone")] },
  slashing: { cf: [N("It takes 1d6 persistent bleed damage.", "Persistent bleed")] },
  piercing: { cf: [N("It takes 1d6 persistent bleed damage.", "Persistent bleed")] }
};

const SHAPE_IDEAS = {
  line: { f: [C("Prone")] },
  emanation: { f: [N("It is pushed 10 feet away from the creature.", "Pushed outward")] }
};

export const INCAPACITATING = ["Stunned", "Paralyzed", "Unconscious", "Confused", "Fleeing"];

export function degreeIdeas(s) {
  const out = { cs: [], s: [], f: [], cf: [] };
  if (s.save.type === "none") return out;
  const firstType = validDamage(s)[0]?.type;
  const sources = [
    s.movement.enabled ? SHAPE_IDEAS.line : null,
    DAMAGE_IDEAS[firstType],
    SAVE_IDEAS[s.save.type],
    s.shape.type === "emanation" ? SHAPE_IDEAS.emanation : null
  ].filter(Boolean);
  for (const src of sources) for (const k of Object.keys(out)) for (const idea of src[k] || []) {
    const key = idea.kind === "cond" ? `c:${idea.name}` : `n:${idea.note}`;
    const taken = idea.kind === "cond"
      ? s.degrees[k].conditions.some((c) => c.name === idea.name)
      : s.degrees[k].note?.includes(idea.note);
    if (!taken && !out[k].some((x) => x.key === key) && out[k].length < 3) out[k].push({ ...idea, key });
  }
  return out;
}

export function ideaLabel(idea) {
  if (idea.kind === "note") return idea.label;
  const dur = { "1r": "1 round", next: "next turn", "1m": "1 minute", enc: "encounter" }[idea.duration];
  return `${idea.name}${idea.value ? ` ${idea.value}` : ""}${dur ? ` · ${dur}` : ""}`;
}

// Short design tips shown above the degree boxes.
export function degreeTips(s) {
  const tips = [];
  if (s.save.type === "none") return tips;
  if (s.save.basic) tips.push("With a basic save, extra effects usually go only on Failure and Critical Failure.");
  else tips.push("Keep Critical Success clean — rewarding a great roll matters. Build up from Success to Critical Failure.");
  const all = DEGREES.flatMap(({ key }) => s.degrees[key].conditions.map((c) => c.name));
  if (all.some((n) => INCAPACITATING.includes(n)) && !s.traits.includes("incapacitation"))
    tips.push("Stunned, Paralyzed, Confused and similar can take a hero out of the fight — consider the incapacitation trait.");
  if (all.length > 3) tips.push("Many conditions slow the table down. One strong rider per degree is usually enough.");
  return tips;
}

// ---------- names ----------
const NAME_ADJ = {
  cold: ["Glacial", "Frost", "Rime", "Hoarfrost", "Winter's"],
  fire: ["Searing", "Cinder", "Ember", "Infernal", "Blazing"],
  electricity: ["Storm", "Thunder", "Arc", "Galvanic"],
  acid: ["Caustic", "Corroding", "Bile"],
  sonic: ["Thundering", "Shrieking", "Resonant"],
  mental: ["Mind", "Dread", "Psychic"],
  poison: ["Venom", "Toxic", "Blight"],
  void: ["Withering", "Void", "Grave"],
  vitality: ["Radiant", "Sacred", "Vital"],
  spirit: ["Spectral", "Soul", "Phantom"],
  force: ["Arcane", "Kinetic", "Shattering"],
  bludgeoning: ["Crushing", "Trampling", "Battering"],
  piercing: ["Impaling", "Lancing", "Piercing"],
  slashing: ["Rending", "Cleaving", "Razor"],
  bleed: ["Bloodletting", "Crimson"]
};
const NAME_NOUN = {
  charge: ["Charge", "Rush", "Stampede", "Onslaught"],
  line: ["Lance", "Torrent", "Ray", "Beam"],
  cone: ["Breath", "Gale", "Spray", "Roar"],
  burst: ["Blast", "Eruption", "Bombard", "Meteor"],
  emanation: ["Nova", "Pulse", "Wave", "Aura"],
  single: ["Strike", "Bolt", "Gaze", "Lash"],
  aura: ["Aura", "Presence", "Mantle", "Shroud"],
  none: ["Surge", "Fury", "Wrath"]
};

export function randomName(s) {
  const type = validDamage(s)[0]?.type;
  const adj = NAME_ADJ[type] ?? ["Dread", "Fell", "Ancient"];
  const nouns = s.movement.enabled && s.shape.type === "line" ? NAME_NOUN.charge : NAME_NOUN[s.shape.type] ?? NAME_NOUN.none;
  for (let i = 0; i < 10; i++) {
    const n = `${adj[Math.floor(Math.random() * adj.length)]} ${nouns[Math.floor(Math.random() * nouns.length)]}`;
    if (n !== s.name) return n;
  }
  return s.name;
}

// Change a formula's die size while keeping its average, e.g. 18d6 -> 14d8.
export function rebaseFormula(formula, die) {
  const f = String(formula ?? "").replace(/\s+/g, "");
  const m = f.match(/^(\d+)d(\d+)(.*)$/i);
  if (!m || formulaAverage(f) === null) return formula;
  const avg = Number(m[1]) * (Number(m[2]) + 1) / 2;
  const n = Math.max(1, Math.round(avg / ((die + 1) / 2)));
  return `${n}d${die}${m[3]}`;
}

export const dieOf = (formula) => Number(String(formula ?? "").match(/d(\d+)/i)?.[1]) || null;

// Simple "NdM+K" formulas, edited as three separate fields in the wizard.
export function parseDice(formula) {
  const m = String(formula ?? "").replace(/\s+/g, "").match(/^(\d+)d(\d+)([+-]\d+)?$/i);
  return m ? { n: Number(m[1]), d: Number(m[2]), bonus: Number(m[3] ?? 0) } : null;
}
export function composeDice({ n, d, bonus }) {
  const b = Number(bonus) || 0;
  return `${Math.max(1, Number(n) || 1)}d${Number(d) || 6}${b ? (b > 0 ? `+${b}` : `${b}`) : ""}`;
}
