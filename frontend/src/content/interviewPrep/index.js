import { materials as foundations } from "./materialsFoundations";
import { materials as core } from "./materialsCore";
import { materials as backend } from "./materialsBackend";
import { materials as systems } from "./materialsSystems";

export const MATERIALS = [...foundations, ...core, ...backend, ...systems];
export const MATERIAL_BY_ID = Object.fromEntries(MATERIALS.map((x) => [x.id, x]));

export * from "./dsa";
export * from "./curriculum";
export * from "./playbook";
