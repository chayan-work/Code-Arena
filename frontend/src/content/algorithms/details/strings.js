import { A, V, P } from "./helpers";

export const strings = [
A({
 slug: "kmp", title: "KMP (Knuth-Morris-Pratt)", category: "Strings", level: "Advanced",
 summary: "Pattern matching that never moves backwards in the text, using a failure (LPS) table.",
 cx: ["O(n + m)", "O(n + m)", "O(n + m)", "O(m)"],
 overview: "KMP finds every occurrence of a pattern in a text in linear time. It precomputes, for each prefix of the pattern, the length of the longest proper prefix that is also a suffix (the LPS or failure table). On a mismatch it uses that table to slide the pattern forward without re-reading matched text.",
 why: "Naive matching restarts from scratch after each mismatch and degrades to O(n·m). The LPS table captures exactly how much of the previous match is still valid.",
 realWorld: "Text editors' find, DNA sequence search, intrusion-detection signatures, and any streaming search where the input cannot be rewound.",
 intuition: "If you matched 'abcab' and then fail, the trailing 'ab' is also a prefix of the pattern, so you already have 2 characters matched. KMP jumps straight to that state instead of starting over.",
 invariant: "lps[i] = length of the longest proper prefix of pattern[0..i] that is also its suffix; the text pointer never decreases.",
 brute: ["Try the pattern at every text offset and compare character by character.", "O(n·m)"],
 opt: ["Build lps in O(m); scan the text once, on mismatch set j = lps[j-1] instead of resetting.", "O(n + m) time, O(m) space", "Each mismatch only reduces j, and j increases at most once per text character, so total moves are bounded by 2n."],
 patterns: ["Find all occurrences of a pattern", "Smallest period / repeated substring", "Longest prefix that is also a suffix", "Matching inside a stream"],
 variants: [
  V("Single-pattern search", "Build lps then scan the text, reporting j == m matches and falling back via lps.", "Locate (all) occurrences of one pattern.", "O(n + m)", [P("Find the Index of the First Occurrence in a String", "Easy", "The direct implementation.", "find-the-index-of-the-first-occurrence-in-a-string"), P("Repeated String Match", "Medium", "How many repeats of A contain B.")]),
  V("Failure function as a string property", "The final lps value reveals the shortest repeating unit: period = n - lps[n-1].", "Repeated pattern detection, shortest palindrome prefix.", "O(n)", [P("Repeated Substring Pattern", "Easy", "Check n % (n - lps) == 0."), P("Shortest Palindrome", "Hard", "lps on s + '#' + reverse(s).")]),
  V("Longest happy prefix (border)", "The answer is simply lps[n-1].", "Longest prefix that is also a suffix.", "O(n)", [P("Longest Happy Prefix", "Hard", "Direct lps application.")]),
  V("Matching on a different alphabet (arrays / linked structures)", "The same automaton works for any sequence with equality, such as integer arrays or tree-serialized strings.", "Subtree/sequence containment.", "O(n + m)", [P("Subtree of Another Tree", "Easy", "Serialize and use KMP/substring match."), P("Linked List in Binary Tree", "Medium", "Match a list as the pattern along tree paths.")]),
 ],
 mistakes: ["Resetting j to 0 on mismatch instead of lps[j-1].", "Building lps with off-by-one on the fallback loop.", "Forgetting to continue after a full match (use j = lps[j-1])."],
 revision: ["lps = longest proper prefix that is also a suffix.", "Mismatch: j = lps[j-1] while j > 0.", "Text index never moves back.", "period = n - lps[n-1]."],
 java: `int[] buildLps(String p) {
    int[] lps = new int[p.length()];
    for (int i = 1, len = 0; i < p.length(); ) {
        if (p.charAt(i) == p.charAt(len)) lps[i++] = ++len;
        else if (len > 0) len = lps[len - 1];
        else lps[i++] = 0;
    }
    return lps;
}
int indexOf(String t, String p) {
    if (p.isEmpty()) return 0;
    int[] lps = buildLps(p);
    for (int i = 0, j = 0; i < t.length(); ) {
        if (t.charAt(i) == p.charAt(j)) { i++; j++; if (j == p.length()) return i - j; }
        else if (j > 0) j = lps[j - 1];
        else i++;
    }
    return -1;
}`,
 python: `def build_lps(p):
    lps, length, i = [0] * len(p), 0, 1
    while i < len(p):
        if p[i] == p[length]:
            length += 1; lps[i] = length; i += 1
        elif length:
            length = lps[length - 1]
        else:
            i += 1
    return lps

def index_of(t, p):
    if not p: return 0
    lps, j = build_lps(p), 0
    for i, c in enumerate(t):
        while j and c != p[j]:
            j = lps[j - 1]
        if c == p[j]: j += 1
        if j == len(p): return i - j + 1
    return -1`,
}),
A({
 slug: "rabin-karp", title: "Rabin-Karp", category: "Strings", level: "Advanced",
 summary: "Rolling hash that compares substrings in O(1), verifying only on hash hits.",
 cx: ["O(n + m)", "O(n + m)", "O(n·m)", "O(1)"],
 overview: "Rabin-Karp hashes the pattern and every length-m window of the text with a polynomial rolling hash. Sliding the window by one character updates the hash in O(1). Equal hashes trigger a character-by-character check to rule out collisions.",
 why: "It generalizes naturally to many patterns or to 2D patterns, and underlies fast duplicate-substring detection with binary search.",
 realWorld: "Plagiarism detection, deduplicating chunks in backup systems (content-defined chunking), and rsync-style block matching.",
 intuition: "Instead of comparing two strings letter by letter, compare their fingerprints. Moving the window is cheap: subtract the outgoing letter's contribution, shift, add the incoming one.",
 invariant: "hash(window) = sum(s[i+k] * B^(m-1-k)) mod M, updated incrementally as the window slides.",
 brute: ["Compare the pattern with every window character by character.", "O(n·m)"],
 opt: ["Maintain a rolling hash; only compare strings when hashes match.", "O(n + m) expected, O(n·m) with adversarial collisions", "A good base and large (or double) modulus make collisions extremely unlikely, so verification is rare."],
 patterns: ["Search many patterns at once", "Longest duplicate substring (binary search + hash)", "Detect repeated DNA/sequence chunks", "2D pattern matching"],
 variants: [
  V("Single-pattern rolling hash", "Compute the pattern hash, slide it across the text, verify on equality.", "Substring search where an O(1) window update is convenient.", "O(n + m) expected", [P("Find the Index of the First Occurrence in a String", "Easy", "Implement with a rolling hash.", "find-the-index-of-the-first-occurrence-in-a-string"), P("Repeated DNA Sequences", "Medium", "Hash every 10-letter window and count.")]),
  V("Hash + binary search on length", "If a duplicate of length L exists then one of length L-1 exists, so binary search L and test each with a rolling hash set.", "Longest duplicate substring / common substring.", "O(n log n)", [P("Longest Duplicate Substring", "Hard", "The canonical binary search + Rabin-Karp."), P("Maximum Length of Repeated Subarray", "Medium", "Binary search with hashed windows (DP also works).")]),
  V("Multi-pattern matching", "Store all pattern hashes of the same length in a set and test each window against the set.", "Dictionary of equal-length patterns.", "O(n + total pattern length)", [P("Repeated DNA Sequences", "Medium", "A set of window hashes is multi-pattern matching."), P("Distinct Echo Substrings", "Hard", "Compare halves of each window via hashes.")]),
  V("Double hashing / collision defence", "Use two moduli (or a 61-bit mod) to make adversarial or accidental collisions negligible.", "Whenever false positives are costly.", "O(n) with 2x constant", [P("Shortest Palindrome", "Hard", "Hash prefix vs reversed suffix to find the longest palindromic prefix.")]),
 ],
 mistakes: ["Negative values after subtraction before applying modulo.", "Using a small modulus or power-of-two modulus.", "Skipping the verification step on equal hashes.", "Wrong power B^(m-1) when removing the outgoing character."],
 revision: ["Rolling update: h = (h - out*B^(m-1))*B + in (mod M).", "Verify on hash equality.", "Binary search + hash for longest repeated substring.", "Prefer double hashing for safety."],
 java: `int search(String t, String p) {
    int n = t.length(), m = p.length();
    if (m > n) return -1;
    final long MOD = 1_000_000_007L, B = 256;
    long hp = 0, ht = 0, pow = 1;
    for (int i = 0; i < m; i++) {
        hp = (hp * B + p.charAt(i)) % MOD;
        ht = (ht * B + t.charAt(i)) % MOD;
        if (i > 0) pow = pow * B % MOD;
    }
    for (int i = 0; ; i++) {
        if (hp == ht && t.regionMatches(i, p, 0, m)) return i;
        if (i + m >= n) return -1;
        ht = ((ht - t.charAt(i) * pow % MOD + MOD) * B + t.charAt(i + m)) % MOD;
    }
}`,
 python: `def search(t, p):
    n, m, MOD, B = len(t), len(p), 1_000_000_007, 256
    if m > n: return -1
    hp = ht = 0
    pow_ = pow(B, m - 1, MOD)
    for i in range(m):
        hp = (hp * B + ord(p[i])) % MOD
        ht = (ht * B + ord(t[i])) % MOD
    for i in range(n - m + 1):
        if hp == ht and t[i:i + m] == p:
            return i
        if i + m < n:
            ht = ((ht - ord(t[i]) * pow_) * B + ord(t[i + m])) % MOD
    return -1`,
}),
A({
 slug: "z-algorithm", title: "Z Algorithm", category: "Strings", level: "Advanced",
 summary: "For each position, the length of the longest substring starting there that matches a prefix of the string.",
 cx: ["O(n)", "O(n)", "O(n)", "O(n)"],
 overview: "The Z array stores z[i] = length of the longest common prefix between s and the suffix s[i..]. It is computed in linear time by maintaining a window [l, r) of the rightmost match and reusing earlier z-values inside it.",
 why: "Z gives the same power as KMP but with a more direct meaning: 'how much of the prefix starts here?' It is often easier to reason about and adapt.",
 realWorld: "Pattern search in logs, finding periodicity in sequences, and bioinformatics prefix matching.",
 intuition: "If you already know a long stretch s[l..r) equals the prefix, then inside that stretch the z-values mirror the prefix's own z-values. Only past r do you need to compare characters.",
 invariant: "[l, r) is the rightmost segment that matches a prefix of s; z-values inside it can be bootstrapped from z[i - l].",
 brute: ["For each i compare characters with the start until mismatch.", "O(n²)"],
 opt: ["Maintain [l, r); for i < r start from min(r - i, z[i - l]) then extend by comparison.", "O(n)", "Characters are compared only beyond r, and r only moves right, so total comparisons are linear."],
 patterns: ["Pattern search via pattern + '#' + text", "Count/locate prefix matches", "Smallest period", "Prefix-suffix overlap questions"],
 variants: [
  V("Pattern search with a separator", "Compute Z on pattern + '$' + text; any index with z == m is a match.", "Find all occurrences of a pattern.", "O(n + m)", [P("Find the Index of the First Occurrence in a String", "Easy", "Z on concatenation.", "find-the-index-of-the-first-occurrence-in-a-string"), P("Repeated String Match", "Medium", "Search B inside repeated A.")]),
  V("Z-array as a property", "z[i] tells how much of the prefix survives at i, which yields periods and borders.", "Smallest repeating unit, prefix/suffix equality.", "O(n)", [P("Repeated Substring Pattern", "Easy", "i divides n and z[i] + i == n."), P("Sum of Scores of Built Strings", "Hard", "The answer is the sum of the Z array plus n.", "sum-of-scores-of-built-strings")]),
  V("Prefix and suffix Z arrays together", "Compute Z on the pattern against the text forwards and backwards; combining the two tells how long a prefix and suffix match around every window, enabling 'almost equal' matching.", "Match with at most one mismatch.", "O(n + m)", [P("Find the Occurrence of First Almost Equal Substring", "Hard", "Z on prefix and reversed suffix; allow one mismatch in the middle.", "find-the-occurrence-of-first-almost-equal-substring")]),
 ],
 mistakes: ["Forgetting to cap the start by r - i.", "Not using a separator, so matches spill across pattern/text boundary.", "Indexing z[0] — it is conventionally n or ignored."],
 revision: ["z[i] = LCP of s and s[i:].", "Reuse z[i-l] while inside [l, r).", "Search = Z(pattern + '#' + text).", "Period p works if p | n and z[p] = n - p."],
 java: `int[] zArray(String s) {
    int n = s.length();
    int[] z = new int[n];
    for (int i = 1, l = 0, r = 0; i < n; i++) {
        if (i < r) z[i] = Math.min(r - i, z[i - l]);
        while (i + z[i] < n && s.charAt(z[i]) == s.charAt(i + z[i])) z[i]++;
        if (i + z[i] > r) { l = i; r = i + z[i]; }
    }
    return z;
}`,
 python: `def z_array(s):
    n = len(s)
    z, l, r = [0] * n, 0, 0
    for i in range(1, n):
        if i < r:
            z[i] = min(r - i, z[i - l])
        while i + z[i] < n and s[z[i]] == s[i + z[i]]:
            z[i] += 1
        if i + z[i] > r:
            l, r = i, i + z[i]
    return z`,
}),
A({
 slug: "trie-matching", title: "Trie (Prefix Tree)", category: "Strings", level: "Core",
 summary: "Index strings by shared prefixes so prefix lookups cost O(length), not O(words).",
 cx: ["O(L)", "O(L)", "O(L)", "O(total chars)"],
 overview: "A trie stores strings in a tree where each edge is a character and the path from the root spells a prefix. Insert, exact search, and prefix search all cost O(L) for a word of length L, independent of how many words are stored.",
 why: "Hash sets answer 'is this exact word present?' but cannot answer prefix questions, autocomplete, or 'does any word start with ...?' efficiently.",
 realWorld: "Autocomplete in search boxes and IDEs, spell-checkers, IP routing tables (binary tries), and T9 keyboards.",
 intuition: "Words that start the same share the same road until they fork. To check a prefix you simply walk that road; if it ends early, no such prefix exists.",
 invariant: "Node at depth d corresponds to the prefix of length d; an 'end' flag marks complete words.",
 brute: ["Scan every stored word and test startsWith.", "O(W·L) per query"],
 opt: ["Walk character by character down the tree, creating nodes on insert.", "O(L) per operation", "All words with a given prefix live in one subtree, so prefix queries visit only relevant nodes."],
 patterns: ["Autocomplete / prefix counting", "Dictionary search on a grid (DFS + trie pruning)", "Longest common prefix", "XOR maximization with a binary trie"],
 variants: [
  V("Basic trie (insert / search / startsWith)", "Each node has children by character and an end flag.", "Dictionary and prefix membership.", "O(L) per op", [P("Implement Trie (Prefix Tree)", "Medium", "The base structure.")]),
  V("Wildcard search", "On '.', branch over all children via DFS while matching the remaining pattern.", "Dictionary with '.' wildcard queries.", "O(26^k · L) worst", [P("Design Add and Search Words Data Structure", "Medium", "DFS fan-out on wildcard.")]),
  V("Trie + backtracking on a grid", "Build a trie of the words, DFS from every cell, and prune as soon as the current path is not a prefix.", "Find many words in a board.", "O(cells · 4^L) worst, pruned heavily", [P("Word Search II", "Hard", "The canonical trie + DFS pruning problem.")]),
  V("Trie with payload (counts / top results)", "Store a count or best items at each node to serve suggestions or sum by prefix.", "Autocomplete, prefix sums.", "O(L) per op", [P("Map Sum Pairs", "Medium", "Prefix aggregate stored in nodes."), P("Search Suggestions System", "Medium", "Top 3 lexicographic words per prefix."), P("Design Search Autocomplete System", "Hard", "Frequencies stored per node.", "design-search-autocomplete-system")]),
  V("Binary trie (bitwise)", "Insert numbers as bit strings; to maximize XOR walk toward the opposite bit at each level.", "Maximum XOR pair, XOR queries.", "O(32·n)", [P("Maximum XOR of Two Numbers in an Array", "Medium", "Greedy opposite-bit walk.")]),
  V("Replace words by shortest prefix", "Query each word's path and stop at the first end-of-word node.", "Root-dictionary replacement.", "O(total chars)", [P("Replace Words", "Medium", "Return the first end flag on the path."), P("Longest Word in Dictionary", "Medium", "Only follow nodes whose every prefix is a word.")]),
 ],
 mistakes: ["Confusing 'prefix exists' with 'word exists' (missing end flag).", "Not removing found words in Word Search II, causing duplicate results.", "Using a 26-slot array for huge alphabets (use a map)."],
 revision: ["Node = prefix; end flag = word.", "startsWith needs no end flag.", "Trie + DFS prunes dead prefixes.", "Binary trie solves maximum XOR."],
 java: `class Trie {
    private final Trie[] next = new Trie[26];
    private boolean end;

    void insert(String w) {
        Trie node = this;
        for (char c : w.toCharArray()) {
            int i = c - 'a';
            if (node.next[i] == null) node.next[i] = new Trie();
            node = node.next[i];
        }
        node.end = true;
    }
    boolean search(String w) { Trie n = find(w); return n != null && n.end; }
    boolean startsWith(String p) { return find(p) != null; }
    private Trie find(String s) {
        Trie node = this;
        for (char c : s.toCharArray()) {
            node = node.next[c - 'a'];
            if (node == null) return null;
        }
        return node;
    }
}`,
 python: `class Trie:
    def __init__(self):
        self.children, self.end = {}, False

    def insert(self, word):
        node = self
        for c in word:
            node = node.children.setdefault(c, Trie())
        node.end = True

    def _find(self, s):
        node = self
        for c in s:
            node = node.children.get(c)
            if node is None:
                return None
        return node

    def search(self, word):
        n = self._find(word)
        return n is not None and n.end

    def starts_with(self, prefix):
        return self._find(prefix) is not None`,
}),
A({
 slug: "manacher", title: "Manacher's Algorithm", category: "Strings", level: "Advanced",
 summary: "Longest palindromic substring in linear time by reusing mirrored palindrome radii.",
 cx: ["O(n)", "O(n)", "O(n)", "O(n)"],
 overview: "Manacher computes, for every center, the radius of the longest palindrome around it. A separator trick (inserting '#') unifies odd and even lengths. Radii inside a known large palindrome are copied from their mirror positions.",
 why: "Expanding around every center is O(n²) in the worst case (e.g. 'aaaa...'). Manacher keeps total work linear.",
 realWorld: "Bioinformatics (palindromic DNA sites), text analysis, and as a building block in string-contest problems.",
 intuition: "Inside a big palindrome, the left half is the mirror of the right half, so the palindromes you already measured on the left tell you a lower bound for the right.",
 invariant: "[center, right] is the palindrome reaching furthest right; p[i] >= min(right - i, p[mirror]).",
 brute: ["Expand around each of the 2n-1 centers.", "O(n²)"],
 opt: ["Transform with separators, keep the furthest-reaching palindrome, copy mirrored radii, expand only when reaching beyond it.", "O(n)", "The right edge only moves forward, giving amortized linear expansions."],
 patterns: ["Longest palindromic substring", "Count all palindromic substrings", "Palindrome partitioning pre-computation", "Shortest palindrome by appending"],
 variants: [
  V("Longest palindromic substring", "Take the center with the largest radius from the p array.", "Return the longest palindrome.", "O(n)", [P("Longest Palindromic Substring", "Medium", "Expand-around-center is fine first; then upgrade to Manacher.")]),
  V("Count palindromic substrings", "Each center contributes (p[i] + 1) / 2 palindromes in the transformed string.", "Count of all palindromic substrings.", "O(n)", [P("Palindromic Substrings", "Medium", "Sum the radii."), P("Count Different Palindromic Subsequences", "Hard", "Contrast with the DP view for subsequences.", "count-different-palindromic-subsequences")]),
  V("Palindrome checks over many ranges", "With radii precomputed, ask whether s[l..r] is a palindrome in O(1) by comparing the center radius.", "Palindrome partitioning pre-processing.", "O(n) build, O(1) query", [P("Palindrome Partitioning", "Medium", "Precompute is-palindrome for pruning."), P("Palindrome Partitioning II", "Hard", "Min cuts DP with O(1) palindrome check.", "palindrome-partitioning-ii")]),
  V("Palindromic prefix/suffix extension", "Find the longest palindromic prefix (or suffix) using radii that touch the string boundary.", "Shortest palindrome by prepending, append-to-make palindrome.", "O(n)", [P("Shortest Palindrome", "Hard", "Longest palindromic prefix."), P("Longest Palindromic Subsequence", "Medium", "Subsequence vs substring: the contrast problem.")]),
 ],
 mistakes: ["Forgetting separators, so even palindromes are missed.", "Not updating the center/right after expansion.", "Mixing indices in the transformed vs original string."],
 revision: ["Insert '#' between characters.", "p[i] = min(right - i, p[mirror]) then expand.", "Original length = p[i] in the transformed string.", "Update center/right when expansion passes right."],
 java: `String longestPalindrome(String s) {
    StringBuilder t = new StringBuilder("^");
    for (char c : s.toCharArray()) t.append('#').append(c);
    t.append("#$");
    int n = t.length(), center = 0, right = 0, best = 0, bestCenter = 0;
    int[] p = new int[n];
    for (int i = 1; i < n - 1; i++) {
        if (i < right) p[i] = Math.min(right - i, p[2 * center - i]);
        while (t.charAt(i + 1 + p[i]) == t.charAt(i - 1 - p[i])) p[i]++;
        if (i + p[i] > right) { center = i; right = i + p[i]; }
        if (p[i] > best) { best = p[i]; bestCenter = i; }
    }
    int start = (bestCenter - best) / 2;
    return s.substring(start, start + best);
}`,
 python: `def longest_palindrome(s):
    t = "^#" + "#".join(s) + "#$"
    n = len(t)
    p, center, right = [0] * n, 0, 0
    for i in range(1, n - 1):
        if i < right:
            p[i] = min(right - i, p[2 * center - i])
        while t[i + 1 + p[i]] == t[i - 1 - p[i]]:
            p[i] += 1
        if i + p[i] > right:
            center, right = i, i + p[i]
    best = max(p)
    c = p.index(best)
    start = (c - best) // 2
    return s[start:start + best]`,
}),
];
