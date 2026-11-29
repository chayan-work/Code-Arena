// Content audit: every catalog slug has an entry, every variant has practice problems.
// Run: node frontend/validate-algorithms.mjs
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { register } from "node:module";

// The app imports extensionless modules (webpack); teach Node's ESM loader the same.
register("data:text/javascript," + encodeURIComponent(`
export async function resolve(specifier, context, next) {
    try { return await next(specifier, context); }
    catch (e) { if (specifier.startsWith(".")) return next(specifier + ".js", context); throw e; }
}`));

const root = dirname(fileURLToPath(import.meta.url));
const src = join(root, "src/content/algorithms");
const catalog = JSON.parse(readFileSync(join(src, "catalog.json"), "utf8"));
const { algorithmDetails } = await import(join(src, "details/index.js"));

const problems = [];
const bySlug = new Map();
for (const a of algorithmDetails) {
    if (bySlug.has(a.slug)) problems.push(`duplicate entry: ${a.slug}`);
    bySlug.set(a.slug, a);
    for (const f of ["overview", "why", "realWorld", "intuition", "invariant", "summary"]) if (!a[f] || a[f].length < 30) problems.push(`${a.slug}: weak field ${f}`);
    if (!a.code.Java || !a.code.Python) problems.push(`${a.slug}: missing code`);
    if (a.variants.length < 3) problems.push(`${a.slug}: fewer than 3 variants`);
    if (a.mistakes.length < 2 || a.revision.length < 3 || a.patterns.length < 3) problems.push(`${a.slug}: thin lists`);
    for (const v of a.variants) {
        if (!v.practice?.length) problems.push(`${a.slug} / ${v.name}: NO PRACTICE`);
        for (const p of v.practice ?? []) if (!/^https?:\/\//.test(p.url) || !p.why) problems.push(`${a.slug} / ${v.name}: bad problem ${p.title}`);
    }
}
for (const c of catalog.categories) for (const s of c.algorithms) if (!bySlug.has(s)) problems.push(`catalog slug without entry: ${c.id}/${s}`);
const listed = new Set(catalog.categories.flatMap((c) => c.algorithms));
for (const s of bySlug.keys()) if (!listed.has(s)) problems.push(`entry not in any category: ${s}`);

const variants = algorithmDetails.reduce((n, a) => n + a.variants.length, 0);
const unique = new Set(algorithmDetails.flatMap((a) => a.variants.flatMap((v) => v.practice.map((p) => p.url))));
console.log(`${algorithmDetails.length} algorithms, ${variants} variants, ${unique.size} unique practice problems`);
if (problems.length) { console.log(problems.join("\n")); process.exit(1); }
console.log("OK: every variant has practice problems");
