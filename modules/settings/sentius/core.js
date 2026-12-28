/**
 * The one place this module reaches into the core system's code. Relative paths (not "/systems/…") so a Foundry
 * route prefix still resolves; the URLs match the system's own imports, so these are the same module instances
 * (and the same PENTRA config object) the system uses.
 */
export { PENTRA } from "../../config.js";
export * as CoreRules from "../../rules.js";
export * as Rolls from "../../rolls.js";
export * as CoreModels from "../../models.js";
export { PentraItem } from "../../documents.js";
export { PentraCharacterSheet, PentraNPCSheet } from "../../sheets/actor-sheet.js";
