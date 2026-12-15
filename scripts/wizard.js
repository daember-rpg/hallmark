import { MODULE_ID, SETTING_KEEP_OPEN } from "./constants.js";
import {
  defaultState, buildDescription, buildItemData, mockEnrich, DAMAGE_TYPES, TRAIT_FALLBACK, esc
} from "./builder.js";
import { renderWizard, renderSide, STEPS } from "./view.js";
import { applyAction, applyInput, addConditionFromSelect, setDicePart, snapFeet } from "./controller.js";
import { Library } from "./library.js";

const { ApplicationV2 } = foundry.applications.api;
const TE = () => foundry.applications?.ux?.TextEditor?.implementation ?? globalThis.TextEditor;
const FP = () => foundry.applications?.apps?.FilePicker?.implementation ?? globalThis.FilePicker;

let condIndexPromise = null;
function loadConditionIndex() {
  condIndexPromise ??= (async () => {
    const pack = game.packs.get("pf2e.conditionitems");
    if (!pack) return [];
    const idx = await pack.getIndex();
    return [...idx];
  })().catch(() => []);
  return condIndexPromise;
}

function actorLevel(actor) {
  return Number(actor?.level ?? actor?.system?.details?.level?.value ?? 1) || 1;
}

function defaultSubject(actor) {
  return actor?.name?.trim() || "The creature";
}

export class HallmarkWizard extends ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: "hallmark-{id}",
    classes: ["hallmark"],
    tag: "div",
    window: { title: "Hallmark", icon: "fa-solid fa-wand-sparkles", resizable: true },
    position: { width: 960, height: 700 },
    actions: {
      goStep: HallmarkWizard._onGoStep,
      next: HallmarkWizard._onNext,
      back: HallmarkWizard._onBack,
      create: HallmarkWizard._onCreate,
      saveLibrary: HallmarkWizard._onSaveLibrary,
      loadLibrary: HallmarkWizard._onLoadLibrary,
      deleteLibrary: HallmarkWizard._onDeleteLibrary,
      pickImage: HallmarkWizard._onPickImage,
      preset: HallmarkWizard._onStateAction,
      setCost: HallmarkWizard._onStateAction,
      setFreq: HallmarkWizard._onStateAction,
      setShape: HallmarkWizard._onStateAction,
      addTrait: HallmarkWizard._onStateAction,
      removeTrait: HallmarkWizard._onStateAction,
      addDamage: HallmarkWizard._onStateAction,
      removeDamage: HallmarkWizard._onStateAction,
      suggestDamage: HallmarkWizard._onStateAction,
      suggestDC: HallmarkWizard._onStateAction,
      addIdea: HallmarkWizard._onStateAction,
      randomName: HallmarkWizard._onStateAction,
      editExisting: HallmarkWizard._onEditExisting,
      exportLibrary: HallmarkWizard._onExportLibrary,
      importLibrary: HallmarkWizard._onImportLibrary,
      removeCondition: HallmarkWizard._onStateAction
    }
  };

  /** @param {Actor} actor  @param {Item|null} item  existing Hallmark ability to edit */
  constructor(actor, item = null, options = {}) {
    super(options);
    this.actor = actor;
    this.item = item;
    this.step = 0;
    this.level = actorLevel(actor);
    this.preview = "";
    const saved = item?.flags?.[MODULE_ID]?.state;
    this.ability = saved
      ? foundry.utils.mergeObject(defaultState(), foundry.utils.deepClone(saved), { inplace: false })
      : defaultState({ subject: defaultSubject(actor) });
    if (saved) this.step = STEPS.length - 1;
    if (!saved) applyAction(this.ability, "preset", { dataset: { preset: "breath" } }, { level: this.level });
    this.condIndex = [];
    loadConditionIndex().then((i) => { this.condIndex = i; });
  }

  get title() {
    return `Hallmark — ${this.item ? `Edit ${this.item.name}` : this.actor?.name ?? "New ability"}`;
  }

  _ctx() {
    const damageTypes = Object.keys(CONFIG.PF2E?.damageTypes ?? {}).length
      ? [...Object.keys(CONFIG.PF2E.damageTypes), "untyped"] : DAMAGE_TYPES;
    const traitOptions = Object.keys(CONFIG.PF2E?.actionTraits ?? {}).length
      ? Object.keys(CONFIG.PF2E.actionTraits).sort() : TRAIT_FALLBACK;
    return {
      uid: this.id,
      step: this.step,
      level: this.level,
      actorName: this.actor?.name,
      editing: !!this.item,
      editingId: this.item?.id,
      existing: (this.actor?.items ?? []).filter((i) => i.flags?.[MODULE_ID]?.state).map((i) => ({ id: i.id, name: i.name })),
      showLibrary: game.user.isGM,
      keepOpen: game.settings.get(MODULE_ID, SETTING_KEEP_OPEN),
      library: game.user.isGM ? Library.list() : [],
      damageTypes,
      traitOptions,
      preview: this.preview,
      generated: buildDescription({ ...this.ability, override: { enabled: false } }, { resolveCondition: this._resolve })
    };
  }

  _resolve = (name, label) => {
    const entry = this.condIndex.find((e) => e.name?.toLowerCase() === name.toLowerCase());
    return entry ? `@UUID[${entry.uuid}]{${label}}` : `<strong>${esc(label)}</strong>`;
  };

  async _renderHTML() {
    return renderWizard(this.ability, this._ctx());
  }

  _replaceHTML(result, content) {
    const prev = content.querySelector("[data-scroll]")?.scrollTop ?? 0;
    content.innerHTML = result;
    const sc = content.querySelector("[data-scroll]");
    if (sc && this._keepScroll) sc.scrollTop = prev;
    this._keepScroll = true;
  }

  async _onFirstRender(context, options) {
    await super._onFirstRender?.(context, options);
    const root = this.element;
    root.addEventListener("input", (ev) => this._onField(ev, false));
    root.addEventListener("change", (ev) => this._onField(ev, true));
    root.addEventListener("keydown", (ev) => {
      const t = ev.target;
      if (ev.key === "Enter" && (ev.ctrlKey || ev.metaKey)) {
        ev.preventDefault();
        return HallmarkWizard._onCreate.call(this);
      }
      if (ev.key === "Enter" && t.matches?.("input[type='text'], input[type='number']") && !t.matches("[data-trait-input]")) {
        ev.preventDefault();
        t.blur();
      }
      if (t.matches?.("[data-trait-input]") && ev.key === "Enter") {
        ev.preventDefault();
        this._addTraitFromInput(t);
      }
    });
  }

  async _onRender(context, options) {
    await super._onRender?.(context, options);
    for (const sel of this.element.querySelectorAll("select[data-value]")) sel.value = sel.dataset.value;
    this._enrichPreview();
  }

  _onField(ev, committed) {
    const el = ev.target;
    if (el.matches?.("[data-level]")) {
      if (el.value !== "") this.level = Number(el.value);
      if (committed) return this.render();
      return this._refreshSide();
    }
    if (el.matches?.("[data-trait-input]")) {
      if (committed) this._addTraitFromInput(el);
      return;
    }
    if (el.matches?.("[data-lib-filter]")) {
      const q = el.value.trim().toLowerCase();
      for (const item of this.element.querySelectorAll("[data-lib-name]")) item.hidden = q && !item.dataset.libName.includes(q);
      return;
    }
    if (el.matches?.("[data-keep-open]")) {
      if (committed) game.settings.set(MODULE_ID, SETTING_KEEP_OPEN, el.checked);
      return;
    }
    if (el.matches?.("[data-dmg]")) {
      if (!setDicePart(this.ability, el)) return;
      if (committed && el.tagName === "SELECT") return this.render();
      return this._refreshSide();
    }
    if (el.matches?.("[data-cond-add]")) {
      if (committed && addConditionFromSelect(this.ability, el)) this.render();
      return;
    }
    if (!el.dataset?.field) return;
    if (committed && snapFeet(el)) ui.notifications.info(`Hallmark: PF2e areas use 5-foot squares — rounded to ${el.value} feet.`);
    applyInput(this.ability, el);
    if (committed && el.dataset.rerender !== undefined) return this.render();
    if (committed && el.tagName === "SELECT") return this.render();
    this._refreshSide();
  }

  _addTraitFromInput(input) {
    const v = input.value.trim().toLowerCase();
    if (!v) return;
    if (!this.ability.traits.includes(v)) this.ability.traits.push(v);
    this.render();
  }

  _refreshSide() {
    const aside = this.element?.querySelector(".hm-side");
    if (!aside) return;
    aside.innerHTML = renderSide(this.ability, this._ctx());
    clearTimeout(this._enrichTimer);
    this._enrichTimer = setTimeout(() => this._enrichPreview(), 180);
  }

  async _enrichPreview() {
    const body = this.element?.querySelector("[data-preview]");
    if (!body) return;
    const raw = buildDescription(this.ability, { resolveCondition: this._resolve });
    let html;
    try {
      html = await TE().enrichHTML(raw, { rollData: this.actor?.getRollData?.(), relativeTo: this.actor });
    } catch (err) {
      console.warn(`${MODULE_ID} | enrichHTML failed, using fallback`, err);
      html = mockEnrich(raw);
    }
    this.preview = html;
    const target = this.element?.querySelector("[data-preview]");
    if (target) target.innerHTML = html;
  }

  // ---------- actions ----------
  static _onStateAction(event, target) {
    if (applyAction(this.ability, target.dataset.action, target, { level: this.level })) this.render();
  }

  static _onGoStep(event, target) {
    this.step = Number(target.dataset.step);
    this._keepScroll = false;
    this.render();
  }

  static _onNext() {
    this.step = Math.min(STEPS.length - 1, this.step + 1);
    this._keepScroll = false;
    this.render();
  }

  static _onBack() {
    this.step = Math.max(0, this.step - 1);
    this._keepScroll = false;
    this.render();
  }

  static async _onPickImage() {
    const Picker = FP();
    new Picker({
      type: "image",
      current: this.ability.img || "",
      callback: (path) => { this.ability.img = path; this.render(); }
    }).render({ force: true });
  }

  static async _onSaveLibrary() {
    const { replaced } = await Library.save(this.ability);
    ui.notifications.info(`Hallmark: "${this.ability.name}" ${replaced ? "updated in" : "saved to"} your library.`);
    this.render();
  }

  static _onLoadLibrary(event, target) {
    const entry = Library.get(target.dataset.id);
    if (!entry) return;
    const subject = this.ability.subject;
    this.ability = foundry.utils.mergeObject(defaultState(), entry.state, { inplace: false });
    this.ability.subject = subject;
    this.render();
  }

  static async _onDeleteLibrary(event, target) {
    await Library.remove(target.dataset.id);
    this.render();
  }

  _syncTitle() {
    const el = this.element?.querySelector(".window-title");
    if (el) el.textContent = this.title;
  }

  static _onEditExisting(event, target) {
    const item = this.actor?.items.get(target.dataset.id);
    const saved = item?.flags?.[MODULE_ID]?.state;
    if (!saved) return;
    this.item = item;
    this.ability = foundry.utils.mergeObject(defaultState(), foundry.utils.deepClone(saved), { inplace: false });
    this._syncTitle();
    this.render();
  }

  static _onExportLibrary() {
    const entries = Library.list().map(({ name, state }) => ({ name, state }));
    const json = JSON.stringify({ module: MODULE_ID, version: 1, entries }, null, 2);
    const save = foundry.utils.saveDataToFile ?? globalThis.saveDataToFile;
    save(json, "application/json", "hallmark-library.json");
  }

  static _onImportLibrary() {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json,application/json";
    input.addEventListener("change", async () => {
      const file = input.files?.[0];
      if (!file) return;
      try {
        const data = JSON.parse(await file.text());
        const entries = Array.isArray(data) ? data : data.entries;
        if (!Array.isArray(entries)) throw new Error("No entries found");
        const { added, updated } = await Library.importEntries(entries);
        ui.notifications.info(`Hallmark: imported ${added} new and updated ${updated} abilities.`);
        this.render();
      } catch (err) {
        console.error(`${MODULE_ID} | import failed`, err);
        ui.notifications.error("Hallmark: that file isn't a Hallmark library export.");
      }
    });
    input.click();
  }

  static async _onCreate() {
    if (!this.actor) return ui.notifications.warn("Hallmark: no creature selected.");
    await loadConditionIndex().then((i) => { this.condIndex = i; });
    const description = buildDescription(this.ability, { resolveCondition: this._resolve });
    const validTraits = Object.keys(CONFIG.PF2E?.actionTraits ?? {});
    const dropped = this.ability.traits.filter((t) => validTraits.length && !validTraits.includes(t));
    const data = buildItemData(this.ability, {
      description, moduleId: MODULE_ID, validTraits: validTraits.length ? validTraits : null
    });
    try {
      if (this.item) {
        await this.item.update(data);
        ui.notifications.info(`Hallmark: updated ${data.name} on ${this.actor.name}.`);
      } else {
        const [created] = await this.actor.createEmbeddedDocuments("Item", [data]);
        this._lastCreated = created;
        ui.notifications.info(`Hallmark: added ${data.name} to ${this.actor.name}.`);
      }
      if (dropped.length) ui.notifications.warn(`Hallmark: these traits aren't valid PF2e action traits and were skipped: ${dropped.join(", ")}`);
      if (game.settings.get(MODULE_ID, SETTING_KEEP_OPEN)) {
        // Stay open: the current setup becomes the starting point for a variant.
        this.item = null;
        this._syncTitle();
        this.render();
      } else this.close();
    } catch (err) {
      console.error(`${MODULE_ID} | could not save ability`, err);
      ui.notifications.error("Hallmark: could not save the ability. See the console (F12) for details.");
    }
  }
}

export function openHallmark(actor, item = null) {
  if (!actor) return ui.notifications.warn("Hallmark: select an NPC first.");
  return new HallmarkWizard(actor, item).render({ force: true });
}
