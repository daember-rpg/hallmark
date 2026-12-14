import { MODULE_ID, SETTING_LIBRARY } from "./constants.js";

export const Library = {
  list() {
    return foundry.utils.deepClone(game.settings.get(MODULE_ID, SETTING_LIBRARY)?.entries ?? []);
  },
  async save(state) {
    const entries = this.list();
    const name = state.name?.trim() || "New Ability";
    const existing = entries.find((e) => e.name === name);
    const entry = { id: existing?.id ?? foundry.utils.randomID(), name, state: foundry.utils.deepClone(state) };
    const next = existing ? entries.map((e) => (e.id === entry.id ? entry : e)) : [...entries, entry];
    next.sort((a, b) => a.name.localeCompare(b.name));
    await game.settings.set(MODULE_ID, SETTING_LIBRARY, { entries: next });
    return { entry, replaced: !!existing };
  },
  get(id) {
    return this.list().find((e) => e.id === id) ?? null;
  },
  async importEntries(entries) {
    const list = this.list();
    let added = 0, updated = 0;
    for (const raw of entries) {
      if (!raw?.state || typeof raw.state !== "object") continue;
      const name = String(raw.name ?? raw.state.name ?? "Imported Ability").trim();
      const i = list.findIndex((e) => e.name === name);
      const entry = { id: i >= 0 ? list[i].id : foundry.utils.randomID(), name, state: raw.state };
      if (i >= 0) { list[i] = entry; updated++; } else { list.push(entry); added++; }
    }
    list.sort((a, b) => a.name.localeCompare(b.name));
    await game.settings.set(MODULE_ID, SETTING_LIBRARY, { entries: list });
    return { added, updated };
  },
  async remove(id) {
    const next = this.list().filter((e) => e.id !== id);
    await game.settings.set(MODULE_ID, SETTING_LIBRARY, { entries: next });
  }
};
