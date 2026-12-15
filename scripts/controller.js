// Pure state mutations shared by the Foundry app and the standalone preview.
import { PRESETS, CONDITIONS, setPath, getPath, suggestDamage, suggestDC, degreeIdeas, randomName, rebaseFormula, formulaAverage, parseDice, composeDice } from "./builder.js";

// Returns true when the action was handled (caller should re-render).
export function applyAction(state, action, el, { level }) {
  const d = el.dataset;
  switch (action) {
    case "preset": {
      const p = PRESETS[d.preset];
      if (!p) return false;
      p.apply(state);
      state.preset = d.preset;
      if (state.save.type !== "none") state.save.dc = suggestDC(level);
      if (state.damage.length) state.damage[0].formula = suggestDamage(state, level);
      const t = state.damage[0]?.type;
      state.traits = t && !["bludgeoning", "piercing", "slashing", "untyped"].includes(t) ? [t] : [];
      if (state.shape.type === "aura") state.traits.push("aura");
      return true;
    }
    case "setCost":
      state.actionCost = d.value;
      // Passives use Aura / Always-on shapes; actives can't use Aura.
      if (d.value === "passive" && !["aura", "none"].includes(state.shape.type)) state.shape.type = "aura";
      if (d.value !== "passive" && state.shape.type === "aura") state.shape.type = "emanation";
      if (d.value === "passive" && state.shape.type === "aura" && !state.traits.includes("aura")) state.traits.push("aura");
      return true;
    case "setFreq":
      state.frequency.mode = d.value;
      return true;
    case "setShape":
      state.shape.type = d.value;
      if (d.value !== "line") state.movement.enabled = false;
      if (d.value === "aura" && !state.traits.includes("aura")) state.traits.push("aura");
      return true;
    case "addTrait": {
      const t = String(d.trait || "").trim().toLowerCase();
      if (t && !state.traits.includes(t)) state.traits.push(t);
      return true;
    }
    case "removeTrait":
      state.traits = state.traits.filter((t) => t !== d.trait);
      return true;
    case "addDamage":
      state.damage.push({ formula: "2d6", type: state.damage[0]?.type ?? "fire", persistent: false });
      return true;
    case "removeDamage":
      state.damage.splice(Number(d.index), 1);
      return true;
    case "suggestDamage":
      if (state.damage[0]) state.damage[0].formula = suggestDamage(state, level);
      return true;
    case "suggestDC":
      state.save.dc = suggestDC(level);
      return true;
    case "addIdea": {
      const idea = degreeIdeas(state)[d.degree]?.find((x) => x.key === d.key);
      if (!idea) return false;
      const deg = state.degrees[d.degree];
      if (idea.kind === "cond") deg.conditions.push({ name: idea.name, value: idea.value, duration: idea.duration });
      else deg.note = [deg.note?.trim(), idea.note].filter(Boolean).join(" ");
      return true;
    }
    case "randomName":
      state.name = randomName(state);
      return true;
    case "removeCondition":
      state.degrees[d.degree].conditions.splice(Number(d.index), 1);
      return true;
    default:
      return false;
  }
}

export function readInput(el) {
  if (el.dataset.type === "bool") return el.checked;
  if (el.dataset.type === "number") return el.value === "" ? null : Number(el.value);
  return el.value;
}

// PF2e measures areas on 5-foot squares: 9 ft is really 10 ft on the map.
export function snapFeet(el) {
  if (el.dataset.snap === undefined || el.value === "") return false;
  const raw = Number(el.value);
  const min = Number(el.min) || 0;
  const snapped = Math.max(min, Math.round(raw / 5) * 5);
  if (snapped === raw) return false;
  el.value = snapped;
  return true;
}

export function applyInput(state, el) {
  const path = el.dataset.field;
  const value = readInput(el);
  // Keep the damage-type trait in step with the main damage type.
  if (path === "damage.0.type") {
    const old = getPath(state, path);
    if (old && state.traits.includes(old)) state.traits = state.traits.filter((t) => t !== old);
    const physical = ["bludgeoning", "piercing", "slashing", "untyped", "bleed"];
    if (value && !physical.includes(value) && !state.traits.includes(value)) state.traits.push(value);
  }
  setPath(state, path, value);
}

// Dice count / die size / bonus fields of a damage row.
export function setDicePart(state, el) {
  const row = state.damage[Number(el.dataset.dmg)];
  if (!row) return false;
  const p = parseDice(row.formula) ?? { n: 1, d: 6, bonus: 0 };
  const v = el.value === "" ? 0 : Number(el.value);
  if (el.dataset.part === "n") p.n = Math.max(1, v || 1);
  else if (el.dataset.part === "d") p.d = v || 6;
  else p.bonus = v || 0;
  row.formula = composeDice(p);
  const avg = el.closest(".hm-dmg-row")?.querySelector(".hm-avg");
  if (avg) avg.textContent = `avg ${Math.round(formulaAverage(row.formula))}`;
  return true;
}

// Picking a condition in a degree's "Add condition" menu adds it right away.
export function addConditionFromSelect(state, el) {
  const name = el.value;
  const deg = state.degrees[el.dataset.condAdd];
  if (!name || !deg) return false;
  if (!deg.conditions.some((c) => c.name === name)) {
    const valued = CONDITIONS.find((c) => c.name === name)?.valued;
    deg.conditions.push({ name, value: valued ? 1 : null, duration: "" });
  }
  return true;
}
