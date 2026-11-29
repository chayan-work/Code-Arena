// Shared builders for algorithm knowledge-base entries.
// P = practice problem, V = variant (always carries practice), A = full algorithm entry.

const slugify = (title) => title.toLowerCase().replace(/[^a-z0-9 -]/g, "").trim().replace(/\s+/g, "-");

export const P = (title, difficulty, why, slug) => ({
    title,
    difficulty,
    why,
    url: slug && slug.startsWith("http") ? slug : `https://leetcode.com/problems/${slug || slugify(title)}/`,
});

export const V = (name, idea, whenToUse, complexity, practice) => {
    if (!practice || practice.length === 0) throw new Error(`Variant "${name}" has no practice problem`);
    return { name, idea, whenToUse, complexity, practice };
};

export const A = (d) => ({
    slug: d.slug,
    title: d.title,
    category: d.category,
    level: d.level,
    summary: d.summary,
    visualizer: d.visualizer || "array",
    complexity: { best: d.cx[0], average: d.cx[1], worst: d.cx[2], space: d.cx[3] },
    overview: d.overview,
    why: d.why,
    realWorld: d.realWorld,
    intuition: d.intuition,
    invariant: d.invariant,
    bruteForce: { approach: d.brute[0], complexity: d.brute[1] },
    optimized: { approach: d.opt[0], complexity: d.opt[1], proof: d.opt[2] },
    patterns: d.patterns,
    variants: d.variants,
    mistakes: d.mistakes,
    revision: d.revision,
    code: { Java: d.java, Python: d.python },
});
