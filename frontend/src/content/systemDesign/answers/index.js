import { answers as hldFoundations } from "./hldFoundations";
import { answers as hldDataStorage } from "./hldDataStorage";
import { answers as hldDistributedSystems } from "./hldDistributedSystems";
import { answers as hldScalabilityReliability } from "./hldScalabilityReliability";
import { answers as hldMessagingMicroservices } from "./hldMessagingMicroservices";
import { answers as hldSecurityObservability } from "./hldSecurityObservability";
import { answers as hldSynthesis } from "./hldSynthesis";
import { answers as lldOopPrinciples } from "./lldOopPrinciples";
import { answers as lldModelingArchitecture } from "./lldModelingArchitecture";
import { answers as lldRobustCode } from "./lldRobustCode";
import { answers as patternsCreational } from "./patternsCreational";
import { answers as patternsStructural } from "./patternsStructural";
import { answers as patternsBehavioral } from "./patternsBehavioral";
import { answers as caseStudiesHld } from "./caseStudiesHld";
import { answers as caseStudiesLld } from "./caseStudiesLld";
import { answers as interviewMastery } from "./interviewMastery";

// Model answers keyed by topic id. Each topic's arrays (beginner / intermediate /
// advanced / followUps) line up by index with its interviewQuestions; buildTopic()
// in ../schema.js throws if they ever drift out of sync.
export const ANSWERS = {
    ...hldFoundations, ...hldDataStorage, ...hldDistributedSystems, ...hldScalabilityReliability,
    ...hldMessagingMicroservices, ...hldSecurityObservability, ...hldSynthesis,
    ...lldOopPrinciples, ...lldModelingArchitecture, ...lldRobustCode,
    ...patternsCreational, ...patternsStructural, ...patternsBehavioral,
    ...caseStudiesHld, ...caseStudiesLld, ...interviewMastery
};
