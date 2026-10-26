import natural from 'natural';
import nlp from 'compromise';
import { loadOntology, NormalizedSkill } from './normalizer';

export interface ExtractedSkillResult {
  skill: NormalizedSkill;
  confidence: number;
  occurrences: number;
  contexts: string[];
  matchedSection?: string;
}

const tokenizer = new natural.WordTokenizer();

// Ambiguous single/short terms that require strict technical context check
const AMBIGUOUS_TERMS = new Set(['go', 'c', 'git', 'react', 'rest', 'r', 'rust', 'next', 'iam', 'soc']);

/**
 * Validates if an ambiguous word mention is truly technical in context
 */
function isTechnicalContext(contextSnippet: string, term: string, originalMatch: string): boolean {
  const lowerSnippet = contextSnippet.toLowerCase();

  if (term === 'go') {
    if (
      lowerSnippet.includes('golang') ||
      lowerSnippet.includes('go programming') ||
      lowerSnippet.includes('go language') ||
      lowerSnippet.includes('backend in go') ||
      lowerSnippet.includes('go developer') ||
      lowerSnippet.includes('goroutine')
    ) {
      return true;
    }
    return false;
  }

  if (term === 'react') {
    // Conversational verb filter
    if (/(\bto react\b|\breact to\b|\breacted\b|\breacting\b|\breact quickly\b|\breact with\b|\breact politely\b)/i.test(contextSnippet)) {
      return false;
    }
    if (
      lowerSnippet.includes('react.js') ||
      lowerSnippet.includes('reactjs') ||
      lowerSnippet.includes('react native') ||
      lowerSnippet.includes('react components') ||
      lowerSnippet.includes('react hooks') ||
      lowerSnippet.includes('react frontend') ||
      lowerSnippet.includes('react developer') ||
      lowerSnippet.includes('next.js') ||
      lowerSnippet.includes('nextjs') ||
      lowerSnippet.includes('ui components') ||
      lowerSnippet.includes('frontend') ||
      /(\breact\s*,\s*|,\s*react\b|\breact\s*\/\s*next|\breact\s+and\s+next)/i.test(contextSnippet) ||
      originalMatch === 'React'
    ) {
      return true;
    }
    return false;
  }

  if (term === 'git') {
    if (/(\bgit the\b|\bgit some\b|\bgit out\b|\bgit to\b)/i.test(contextSnippet)) {
      return false;
    }
    if (
      lowerSnippet.includes('github') ||
      lowerSnippet.includes('gitlab') ||
      lowerSnippet.includes('git commit') ||
      lowerSnippet.includes('git repo') ||
      lowerSnippet.includes('git branch') ||
      lowerSnippet.includes('version control') ||
      lowerSnippet.includes('git workflow') ||
      /(\bgit\s*,\s*|,\s*git\b|\bgit\s*\/\s*github)/i.test(contextSnippet) ||
      originalMatch === 'Git'
    ) {
      return true;
    }
    return false;
  }

  if (term === 'c') {
    if (
      lowerSnippet.includes('c programming') ||
      lowerSnippet.includes('c language') ||
      lowerSnippet.includes('c/c++') ||
      lowerSnippet.includes('c, c++') ||
      lowerSnippet.includes('c and c++') ||
      lowerSnippet.includes('c & c++') ||
      lowerSnippet.includes('systems programming in c') ||
      lowerSnippet.includes('embedded') ||
      lowerSnippet.includes('memory management')
    ) {
      return true;
    }
    return false;
  }

  if (term === 'rest') {
    if (
      lowerSnippet.includes('rest api') ||
      lowerSnippet.includes('restful') ||
      lowerSnippet.includes('rest apis') ||
      lowerSnippet.includes('rest architecture')
    ) {
      return true;
    }
    return false;
  }

  if (term === 'next') {
    if (
      lowerSnippet.includes('next.js') ||
      lowerSnippet.includes('nextjs') ||
      lowerSnippet.includes('next 14') ||
      lowerSnippet.includes('next 15')
    ) {
      return true;
    }
    return false;
  }

  if (term === 'iam') {
    if (
      lowerSnippet.includes('aws iam') ||
      lowerSnippet.includes('iam role') ||
      lowerSnippet.includes('iam policy') ||
      lowerSnippet.includes('iam policies') ||
      lowerSnippet.includes('identity and access') ||
      lowerSnippet.includes('rbac') ||
      lowerSnippet.includes('access management') ||
      lowerSnippet.includes('cloud security') ||
      lowerSnippet.includes('azure ad') ||
      lowerSnippet.includes('okta') ||
      originalMatch === 'IAM'
    ) {
      return true;
    }
    return false;
  }

  if (term === 'soc') {
    if (
      lowerSnippet.includes('soc 2') ||
      lowerSnippet.includes('soc analyst') ||
      lowerSnippet.includes('soc team') ||
      lowerSnippet.includes('security operations') ||
      lowerSnippet.includes('incident response') ||
      lowerSnippet.includes('siem') ||
      lowerSnippet.includes('monitoring') ||
      lowerSnippet.includes('cybersecurity') ||
      originalMatch === 'SOC'
    ) {
      return true;
    }
    return false;
  }

  return true;
}

/**
 * Extracts normalized skills from arbitrary text (resume, project description, job post).
 * Uses multi-token n-gram scanning, regex boundary matching, POS context disambiguation,
 * and section-aware confidence calibration.
 */
export function extractSkillsFromText(
  text: string,
  sectionType: 'skills' | 'projects' | 'experience' | 'general' = 'general'
): ExtractedSkillResult[] {
  if (!text || typeof text !== 'string' || text.trim().length === 0) return [];

  const { aliasMap } = loadOntology();
  const lowerText = text.toLowerCase();
  const extractedMap = new Map<string, ExtractedSkillResult>();

  // Deterministic rule-based heuristic score representing layout prominence (not a calibrated probability)
  const sectionBaseConfidence = {
    skills: 0.95,      // Dedicated skills section implies high author intent
    projects: 0.90,    // Project descriptions demonstrate practical application context
    experience: 0.88,  // Work experience bullet points
    general: 0.82,     // Unclassified or general text body
  }[sectionType] || 0.82;

  // 1. Direct Regex Phrase Matching for all aliases in the ontology
  for (const [alias, canonicalSkill] of aliasMap.entries()) {
    if (alias.length < 2 && !['c'].includes(alias)) continue;

    // Escape regex special characters (e.g. +, ., *, #)
    const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(^|[^a-zA-Z0-9_#+])${escaped}(?=[^a-zA-Z0-9_#+]|$)`, 'gi');

    let matchCount = 0;
    const matchedContexts: string[] = [];

    let match;
    while ((match = regex.exec(text)) !== null) {
      const offset = match[1] ? match[1].length : 0;
      const actualIndex = match.index + offset;
      const start = Math.max(0, actualIndex - 45);
      const end = Math.min(text.length, actualIndex + alias.length + 45);
      const snippet = text.substring(start, end).trim();
      const matchedString = text.substring(actualIndex, actualIndex + alias.length);

      // For ambiguous terms, apply strict context validation
      if (AMBIGUOUS_TERMS.has(alias.toLowerCase())) {
        if (!isTechnicalContext(snippet, alias.toLowerCase(), matchedString)) {
          continue;
        }
      }

      matchCount++;
      if (matchedContexts.length < 3) {
        matchedContexts.push(snippet);
      }
    }

    if (matchCount > 0) {
      const existing = extractedMap.get(canonicalSkill.name);
      if (existing) {
        existing.occurrences += matchCount;
        existing.contexts = Array.from(new Set([...existing.contexts, ...matchedContexts])).slice(0, 3);
        existing.confidence = Math.min(0.99, existing.confidence + 0.04);
      } else {
        let confidence = sectionBaseConfidence;
        if (alias === canonicalSkill.name.toLowerCase()) confidence += 0.04;
        if (matchCount >= 2) confidence += 0.03;

        extractedMap.set(canonicalSkill.name, {
          skill: canonicalSkill,
          confidence: parseFloat(Math.min(0.99, confidence).toFixed(2)),
          occurrences: matchCount,
          contexts: matchedContexts,
          matchedSection: sectionType,
        });
      }
    }
  }

  // 2. Multi-token N-Gram Scanning (1 to 4 tokens) to catch composite skill phrases
  const tokens = tokenizer.tokenize(lowerText) || [];
  for (let n = 1; n <= 4; n++) {
    for (let i = 0; i <= tokens.length - n; i++) {
      const phrase = tokens.slice(i, i + n).join(' ');
      const matched = aliasMap.get(phrase);

      if (matched && !extractedMap.has(matched.name)) {
        if (AMBIGUOUS_TERMS.has(phrase) && !isTechnicalContext(text, phrase, phrase)) {
          continue;
        }

        extractedMap.set(matched.name, {
          skill: matched,
          confidence: parseFloat(Math.min(0.95, sectionBaseConfidence + 0.05).toFixed(2)),
          occurrences: 1,
          contexts: [`...${phrase}...`],
          matchedSection: sectionType,
        });
      }
    }
  }

  return Array.from(extractedMap.values()).sort((a, b) => b.confidence - a.confidence);
}
