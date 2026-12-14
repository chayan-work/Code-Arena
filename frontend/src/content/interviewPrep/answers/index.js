import { answers as foundations } from "./answersFoundations";
import { answers as core } from "./answersCore";
import { answers as backend } from "./answersBackend";
import { answers as systems } from "./answersSystems";

// Model answers keyed by material id. Each level's array lines up by index
// with that material's `questions` array (checked in ../index.js).
export const ANSWERS = { ...foundations, ...core, ...backend, ...systems };
