// Pure state mutations shared by the Foundry app and the standalone preview.
import { PRESETS, setPath, suggestDamage, suggestDC } from "./builder.js";

// Returns true when the action was handled (caller should re-render).
export function applyAction(state, action, el, { level }) {
  const d = el.dataset;
  switch (action) {
    case "preset": {
      const p = PRESETS[d.preset];
      if (!p) return false;
      p.apply(state);
      if (state.save.type !== "none") state.save.dc = suggestDC(level);
      if (state.damage.length) state.damage[0].formula = suggestDamage(state, level);
      const t = state.damage[0]?.type;
      state.traits = t && !["bludgeoning", "piercing", "slashing", "untyped"].includes(t) ? [t] : [];
      return true;
    }
    case "setCost":
      state.actionCost = d.value;
      return true;
    case "setFreq":
      state.frequency.mode = d.value;
      return true;
    case "setShape":
      state.shape.type = d.value;
      if (d.value !== "line") state.movement.enabled = false;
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
    case "addCondition": {
      const box = el.closest(".hm-degree");
      const name = box?.querySelector("[data-cond-name]")?.value;
      if (!name) return false;
      const raw = box.querySelector("[data-cond-value]")?.value;
      const value = raw ? Math.max(1, Number(raw)) : null;
      const duration = box.querySelector("[data-cond-duration]")?.value ?? "";
      state.degrees[d.degree].conditions.push({ name, value, duration });
      return true;
    }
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

export function applyInput(state, el) {
  setPath(state, el.dataset.field, readInput(el));
}
