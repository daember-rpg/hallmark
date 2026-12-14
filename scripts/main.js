import { MODULE_ID, SETTING_LIBRARY, SETTING_KEEP_OPEN } from "./constants.js";
import { HallmarkWizard, openHallmark } from "./wizard.js";

const ICON = "fa-solid fa-wand-sparkles";
const toEl = (html) => (html instanceof HTMLElement ? html : html?.[0] ?? null);
const isNPC = (actor) => actor?.type === "npc";

Hooks.once("init", () => {
  game.settings.register(MODULE_ID, SETTING_LIBRARY, {
    scope: "world", config: false, type: Object, default: { entries: [] }
  });
  game.settings.register(MODULE_ID, SETTING_KEEP_OPEN, {
    scope: "client", config: false, type: Boolean, default: false
  });
  const mod = game.modules.get(MODULE_ID);
  if (mod) mod.api = { open: openHallmark, HallmarkWizard };
});

// ---- NPC sheet: header button ----
function injectSheetButton(app) {
  if (!game.user.isGM) return;
  const actor = app.actor ?? app.document;
  if (!isNPC(actor)) return;
  const root = toEl(app.element);
  const header = root?.querySelector(".window-header");
  if (!header || header.querySelector(".hallmark-open")) return;
  const btn = document.createElement("a");
  btn.className = "header-button control hallmark-open";
  btn.setAttribute("data-tooltip", "Create a unique ability with Hallmark");
  btn.innerHTML = `<i class="${ICON}"></i><span>Hallmark</span>`;
  btn.addEventListener("click", (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    openHallmark(actor);
  });
  const anchor = header.querySelector(".header-button, [data-action='close'], .close");
  if (anchor) anchor.before(btn); else header.append(btn);
}
for (const hook of ["renderActorSheet", "renderActorSheetV2", "renderNPCSheetPF2e"]) Hooks.on(hook, injectSheetButton);

// ---- Hallmark-made abilities: "Edit in Hallmark" on the item sheet ----
function injectItemButton(app) {
  if (!game.user.isGM) return;
  const item = app.item ?? app.document;
  if (!item?.flags?.[MODULE_ID]?.state || !isNPC(item.actor)) return;
  const root = toEl(app.element);
  const header = root?.querySelector(".window-header");
  if (!header || header.querySelector(".hallmark-edit")) return;
  const btn = document.createElement("a");
  btn.className = "header-button control hallmark-edit";
  btn.innerHTML = `<i class="${ICON}"></i><span>Edit in Hallmark</span>`;
  btn.addEventListener("click", (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    openHallmark(item.actor, item);
    app.close();
  });
  const anchor = header.querySelector(".header-button, [data-action='close'], .close");
  if (anchor) anchor.before(btn); else header.append(btn);
}
for (const hook of ["renderItemSheet", "renderItemSheetV2", "renderActionSheetPF2e"]) Hooks.on(hook, injectItemButton);

// ---- Token HUD: quick access during combat ----
Hooks.on("renderTokenHUD", (hud, html) => {
  if (!game.user.isGM) return;
  const actor = hud.object?.actor;
  if (!isNPC(actor)) return;
  const root = toEl(html);
  const col = root?.querySelector(".col.right");
  if (!col || col.querySelector(".hallmark-hud")) return;
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "control-icon hallmark-hud";
  btn.setAttribute("data-tooltip", "Hallmark: new ability");
  btn.innerHTML = `<i class="${ICON}"></i>`;
  btn.addEventListener("click", (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    openHallmark(actor);
  });
  col.append(btn);
});

// ---- Actors sidebar: right-click entry ----
function contextEntry(options) {
  const getActor = (li) => {
    const el = toEl(li);
    const id = el?.dataset?.entryId ?? el?.dataset?.documentId;
    return game.actors.get(id);
  };
  options.push({
    name: "Hallmark: New Ability",
    label: "Hallmark: New Ability",
    icon: `<i class="${ICON}"></i>`,
    condition: (li) => game.user.isGM && isNPC(getActor(li)),
    callback: (li) => openHallmark(getActor(li))
  });
}
Hooks.on("getActorContextOptions", (_app, options) => contextEntry(options));
Hooks.on("getActorDirectoryEntryContext", (_app, options) => contextEntry(options));
