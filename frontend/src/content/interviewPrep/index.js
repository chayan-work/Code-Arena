import { materials as foundations } from "./materialsFoundations";
import { materials as core } from "./materialsCore";
import { materials as backend } from "./materialsBackend";
import { materials as systems } from "./materialsSystems";

import { ANSWERS } from "./answers";

const LEVELS = ["basic", "intermediate", "advanced", "scenario"];

// Attach the model answers to each material and fail loudly (at build/test time)
// if a question and its answer ever drift out of alignment.
function withAnswers(material) {
    const answers = ANSWERS[material.id] || {};
    LEVELS.forEach((level) => {
        const qs = (material.questions[level] || []).length;
        const as = (answers[level] || []).length;
        if (qs !== as) {
            throw new Error(`Interview answers out of sync for "${material.id}" (${level}): ${qs} questions, ${as} answers`);
        }
    });
    return { ...material, answers };
}

export const MATERIALS = [...foundations, ...core, ...backend, ...systems].map(withAnswers);
export const MATERIAL_BY_ID = Object.fromEntries(MATERIALS.map((x) => [x.id, x]));

export * from "./dsa";
export * from "./curriculum";
export * from "./playbook";
