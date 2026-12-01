import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { extractRawTextFromBuffer, parseResumeText } from '../ai/resumeParser';
import { getOrComputeResumeEmbedding } from '../ai/embeddingService';
import { normalizeSkillName } from '../ai/normalizer';
import { db } from '../db/database';
import { PoolClient } from 'pg';
import crypto from 'crypto';

export interface SkillPersistenceResult {
  uniqueExtractedCount: number;
  persistedCount: number;
  newlyAddedCount: number;
  updatedCount: number;
}

/**
 * Sanitizes confidence value:
 * - Preserves valid confidence values, including 0.
 * - Defaults to 0.8 only when missing, null, or invalid.
 * - Constrains to the valid [0, 1] range.
 */
export function sanitizeConfidence(confidence: any): number {
  if (typeof confidence === 'number' && !isNaN(confidence)) {
    return Math.max(0, Math.min(1, parseFloat(confidence.toFixed(2))));
  }
  return 0.8;
}

/**
 * Calibrates proficiency level without fabricating:
 * - If explicitly provided in valid 1-5 range, respects it.
 * - If candidate demonstrates repeated practical application (occurrences >= 3 in experience/projects), assigns 4.
 * - Otherwise defaults to the schema neutral standard of 3 (proficiency INTEGER DEFAULT 3).
 */
export function determineProficiency(item: any): number {
  if (typeof item?.proficiency === 'number' && item.proficiency >= 1 && item.proficiency <= 5) {
    return Math.round(item.proficiency);
  }
  const occurrences = typeof item?.occurrences === 'number' ? item.occurrences : 1;
  const inWorkOrProjects = item?.matchedSection === 'experience' || item?.matchedSection === 'projects';
  if (occurrences >= 3 && inWorkOrProjects) {
    return 4;
  }
  return 3;
}

/**
 * Persists extracted skills to PostgreSQL user_skills table atomically.
 * - Deduplicates input skills case-insensitively and maps to canonical ontology.
 * - Resolves existing canonical skills by ID or case-insensitive name.
 * - Safely inserts new skills with ON CONFLICT ((LOWER(name))) DO NOTHING.
 * - Re-queries skill ID to handle concurrent uploads cleanly without arbitrary fallbacks.
 * - Accurately tracks newly added vs updated user-skill relationships.
 */
export async function persistExtractedSkills(
  client: PoolClient,
  userId: string,
  extractedSkills: any[]
): Promise<SkillPersistenceResult> {
  const result: SkillPersistenceResult = {
    uniqueExtractedCount: 0,
    persistedCount: 0,
    newlyAddedCount: 0,
    updatedCount: 0,
  };

  if (!Array.isArray(extractedSkills) || extractedSkills.length === 0) {
    return result;
  }

  // 1. Deduplicate and normalize skills case-insensitively
  const uniqueSkillsMap = new Map<string, any>();
  for (const item of extractedSkills) {
    if (!item) continue;
    const rawName = item.skill?.name || (typeof item === 'string' ? item : null);
    if (!rawName || typeof rawName !== 'string' || !rawName.trim()) continue;

    const normalized = normalizeSkillName(rawName);
    const canonicalName = normalized ? normalized.name : rawName.trim();
    const key = canonicalName.toLowerCase();

    const existing = uniqueSkillsMap.get(key);
    if (!existing) {
      uniqueSkillsMap.set(key, {
        ...item,
        confidence: sanitizeConfidence(item.confidence),
        proficiency: determineProficiency(item),
        skill: {
          id: normalized?.id || item.skill?.id,
          name: canonicalName,
          category: normalized?.category || item.skill?.category || 'General',
          difficulty: normalized?.difficulty || item.skill?.difficulty || 'Intermediate',
        },
      });
    } else {
      // Merge confidence: take the higher valid confidence (handles confidence = 0 safely)
      const conf1 = sanitizeConfidence(existing.confidence);
      const conf2 = sanitizeConfidence(item.confidence);
      existing.confidence = Math.max(conf1, conf2);
      existing.occurrences = (existing.occurrences || 1) + (item.occurrences || 1);
      existing.proficiency = Math.max(existing.proficiency, determineProficiency(item));
    }
  }

  result.uniqueExtractedCount = uniqueSkillsMap.size;

  for (const item of uniqueSkillsMap.values()) {
    const canonicalName = item.skill.name;
    let resolvedSkillId: string | null = null;

    // 2. Look up existing canonical skill by ID or case-insensitive name
    const searchRes = await client.query(
      'SELECT id, name FROM skills WHERE id = $1 OR LOWER(name) = LOWER($2) LIMIT 1',
      [item.skill.id || null, canonicalName]
    );

    if (searchRes.rows.length > 0) {
      resolvedSkillId = searchRes.rows[0].id;
    } else {
      // 3. Safe atomic insertion using ON CONFLICT ((LOWER(name))) DO NOTHING
      const newSkillId = crypto.randomUUID();
      const aliasesJson = JSON.stringify([canonicalName]);
      await client.query(`
        INSERT INTO skills (id, name, category, aliases, difficulty)
        VALUES ($1, $2, $3, $4, $5)
        ON CONFLICT ((LOWER(name))) DO NOTHING
      `, [newSkillId, canonicalName, item.skill.category || 'General', aliasesJson, item.skill.difficulty || 'Intermediate']);

      // 4. Resolve skill ID again (handles concurrent insertions of the same skill)
      const recheck = await client.query(
        'SELECT id, name FROM skills WHERE LOWER(name) = LOWER($1) LIMIT 1',
        [canonicalName]
      );
      if (recheck.rows.length > 0) {
        resolvedSkillId = recheck.rows[0].id;
      } else {
        console.error(`[Resume Pipeline] Failed to resolve skill "${canonicalName}" after insertion.`);
        continue; // Skip without throwing or using arbitrary fallback ID
      }
    }

    // 5. Save to user_skills table with ON CONFLICT resolution and atomic xmax check
    const upsertRes = await client.query(`
      INSERT INTO user_skills (id, user_id, skill_id, proficiency, confidence, evidence_source)
      VALUES ($1, $2, $3, $4, $5, 'resume')
      ON CONFLICT (user_id, skill_id) DO UPDATE SET
        confidence = GREATEST(user_skills.confidence, EXCLUDED.confidence),
        proficiency = GREATEST(user_skills.proficiency, EXCLUDED.proficiency),
        evidence_source = 'resume'
      RETURNING (xmax = 0) AS is_new
    `, [
      crypto.randomUUID(),
      userId,
      resolvedSkillId,
      item.proficiency,
      item.confidence,
    ]);

    result.persistedCount++;
    if (upsertRes.rows[0]?.is_new) {
      result.newlyAddedCount++;
    } else {
      result.updatedCount++;
    }
  }

  return result;
}

/**
 * Persists extracted education entries to PostgreSQL educations table atomically.
 * Preserves existing education records if extraction contains no valid entries.
 */
export async function persistExtractedEducation(
  client: PoolClient,
  userId: string,
  educationList: any[]
): Promise<number> {
  const validEntries = (Array.isArray(educationList) ? educationList : []).filter(
    (edu) => edu && typeof edu.institution === 'string' && edu.institution.trim().length > 0
  );

  // If extraction contains NO valid education entries, preserve existing data
  if (validEntries.length === 0) {
    return 0;
  }

  // Replace existing education records only when valid entries are provided
  await client.query('DELETE FROM educations WHERE user_id = $1', [userId]);

  let count = 0;
  for (const edu of validEntries) {
    const institution = edu.institution.trim();
    const degree = (typeof edu.degree === 'string' && edu.degree.trim()) ? edu.degree.trim() : 'Degree / Qualification';
    const field = (typeof edu.field === 'string' && edu.field.trim()) ? edu.field.trim() : 'General Studies';
    const startYear = typeof edu.start_year === 'number' ? edu.start_year : null;
    const endYear = typeof edu.end_year === 'number' ? edu.end_year : null;
    const grade = (typeof edu.grade === 'string' && edu.grade.trim()) ? edu.grade.trim() : null;

    await client.query(`
      INSERT INTO educations (id, user_id, institution, degree, field, start_year, end_year, grade)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    `, [
      crypto.randomUUID(),
      userId,
      institution,
      degree,
      field,
      startYear,
      endYear,
      grade,
    ]);
    count++;
  }

  return count;
}

export async function uploadAndParseResume(req: AuthRequest, res: Response) {
  const userId = req.user?.userId;
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  try {
    let rawText = '';
    let fileName = '';
    let fileSize = 0;
    let mimeType = 'text/plain';

    if (!req.file) {
      if (req.body.text && typeof req.body.text === 'string') {
        rawText = req.body.text.trim();
        if (rawText.length === 0) {
          return res.status(400).json({ error: 'Pasted resume text cannot be empty or whitespace.' });
        }
        fileName = 'Pasted_Resume_Text.txt';
        fileSize = rawText.length;
        mimeType = 'text/plain';
        console.log(`[Resume Pipeline] Parsing pasted resume for user ${userId} (length: ${rawText.length} characters)`);
      } else {
        return res.status(400).json({ error: 'Please upload a PDF/DOCX/TXT file or paste resume text.' });
      }
    } else {
      const file = req.file;
      fileName = file.originalname;
      fileSize = file.size;
      mimeType = file.mimetype;
      console.log(`[Resume Pipeline] Processing uploaded file "${fileName}" (${fileSize} bytes, mime: ${mimeType}) for user ${userId}`);
      rawText = await extractRawTextFromBuffer(file.buffer, file.mimetype, file.originalname);
      console.log(`[Resume Pipeline] Extracted ${rawText.length} characters from file "${fileName}"`);
    }

    const parsed = parseResumeText(rawText);
    console.log(`[Resume Pipeline] Extracted ${parsed.extractedSkills.length} skills (${parsed.structured?.skills?.length || 0} normalized)`);

    const resumeId = crypto.randomUUID();

    // Atomic transaction for database persistence
    const skillCounts = await db.transaction(async (client) => {
      // 1. Insert resume record
      await client.query(`
        INSERT INTO resumes (id, user_id, file_name, file_size, mime_type, extracted_text, parsed_data)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
      `, [
        resumeId,
        userId,
        fileName,
        fileSize,
        mimeType,
        rawText,
        JSON.stringify(parsed.structured)
      ]);

      // 2. Persist skills atomically
      const skillsResult = await persistExtractedSkills(client, userId, parsed.extractedSkills);

      // 3. Persist education atomically (preserves existing data if none extracted)
      await persistExtractedEducation(client, userId, parsed.structured?.education || []);

      return skillsResult;
    });

    console.log(`[Resume Pipeline] Transaction committed: ${skillCounts.persistedCount} skills persisted (${skillCounts.newlyAddedCount} newly added, ${skillCounts.updatedCount} updated) for user ${userId}`);

    // Precompute and cache embedding in PostgreSQL in the background
    await getOrComputeResumeEmbedding(resumeId, rawText).catch((err) => {
      console.warn('Resume embedding generation warning:', err?.message);
    });

    return res.json({
      message: 'Resume parsed and skills extracted successfully',
      resumeId,
      fileName,
      counts: {
        uniqueExtracted: skillCounts.uniqueExtractedCount,
        persisted: skillCounts.persistedCount,
        newlyAdded: skillCounts.newlyAddedCount,
        updated: skillCounts.updatedCount,
      },
      savedSkillsCount: skillCounts.persistedCount,
      newlyAddedSkillsCount: skillCounts.newlyAddedCount,
      parsed,
    });
  } catch (error: any) {
    console.error(`[Resume Pipeline] Error during resume processing for user ${userId}:`, error?.message || error);
    const msg = error.message || '';
    const isClientError = msg.includes('Unsupported file format') ||
                          msg.includes('empty') ||
                          msg.includes('could not be parsed') ||
                          msg.includes('no readable text') ||
                          msg.includes('no readable characters');
    return res.status(isClientError ? 400 : 500).json({ error: msg || 'Resume parsing failed' });
  }
}

export async function getLatestResume(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.userId;
    const resume: any = await db.prepare(`
      SELECT id, file_name, file_size, mime_type, extracted_text, parsed_data, created_at
      FROM resumes
      WHERE user_id = ?
      ORDER BY created_at DESC
      LIMIT 1
    `).get(userId);

    if (!resume) {
      return res.status(404).json({ message: 'No resume found for user' });
    }

    const userSkillsCountRes: any = await db.prepare('SELECT COUNT(*) as count FROM user_skills WHERE user_id = ?').get(userId);

    return res.json({
      ...resume,
      userSkillsCount: parseInt(userSkillsCountRes?.count || '0', 10),
      parsedData: resume.parsed_data ? JSON.parse(resume.parsed_data) : null,
    });
  } catch (error: any) {
    return res.status(500).json({ error: error.message || 'Failed to fetch resume' });
  }
}
