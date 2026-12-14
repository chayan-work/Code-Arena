import { javaHashMap } from "./javaHashMap";
import { javaCollections } from "./javaCollections";
import { javaThreadsJmm } from "./javaThreadsJmm";
import { javaConcurrencyUtils } from "./javaConcurrencyUtils";
import { springCoreIoc } from "./springCoreIoc";
import { springAopTransactions } from "./springAopTransactions";
import { springBootEssentials } from "./springBootEssentials";
import { sqlQuerying } from "./sqlQuerying";
import { sqlIndexing } from "./sqlIndexing";
import { sqlTransactions } from "./sqlTransactions";
import { jpaFundamentals } from "./jpaFundamentals";
import { jpaQuerying } from "./jpaQuerying";
import { jpaPerformanceLocking } from "./jpaPerformanceLocking";
import { dsaArraysFundamentals } from "./dsaArraysFundamentals";
import { dsaArraysPatterns } from "./dsaArraysPatterns";
import { slidingWindowTemplates } from "./slidingWindowTemplates";
import { slidingWindowAdvanced } from "./slidingWindowAdvanced";
import { twoPointersArrays } from "./twoPointersArrays";
import { twoPointersAdvanced } from "./twoPointersAdvanced";
import { binarySearchFundamentals } from "./binarySearchFundamentals";
import { binarySearchOnAnswer } from "./binarySearchOnAnswer";
import { treesBinary } from "./treesBinary";
import { treesBstHeapsTries } from "./treesBstHeapsTries";

// Ordered the way they should be studied: each module's fundamentals before its toolbox.
export const SHEETS = [
    javaHashMap, javaCollections,
    javaThreadsJmm, javaConcurrencyUtils,
    springCoreIoc, springAopTransactions, springBootEssentials,
    sqlQuerying, sqlIndexing, sqlTransactions,
    jpaFundamentals, jpaQuerying, jpaPerformanceLocking,
    dsaArraysFundamentals, dsaArraysPatterns,
    slidingWindowTemplates, slidingWindowAdvanced,
    twoPointersArrays, twoPointersAdvanced,
    binarySearchFundamentals, binarySearchOnAnswer,
    treesBinary, treesBstHeapsTries
];
export const getSheet = (id) => SHEETS.find((s) => s.id === id);
