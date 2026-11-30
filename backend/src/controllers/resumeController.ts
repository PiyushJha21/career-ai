import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { extractRawTextFromBuffer, parseResumeText } from '../ai/resumeParser';
import { getOrComputeResumeEmbedding } from '../ai/embeddingService';
import { db } from '../db/database';
import crypto from 'crypto';

export async function uploadAndParseResume(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    if (!req.file) {
      // Support raw text fallback in request body
      if (req.body.text && typeof req.body.text === 'string') {
        const rawText = req.body.text.trim();
        if (rawText.length === 0) {
          return res.status(400).json({ error: 'Pasted resume text cannot be empty or whitespace.' });
        }

        const parsed = parseResumeText(rawText);

        const resumeId = crypto.randomUUID();
        await db.prepare(`
          INSERT INTO resumes (id, user_id, file_name, file_size, mime_type, extracted_text, parsed_data)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `).run(
          resumeId,
          userId,
          'Pasted_Resume_Text.txt',
          rawText.length,
          'text/plain',
          rawText,
          JSON.stringify(parsed.structured)
        );

        // Precompute and cache embedding in PostgreSQL before returning to prevent race conditions
        await getOrComputeResumeEmbedding(resumeId, rawText).catch((err) => {
          console.warn('Resume embedding generation warning:', err?.message);
        });

        // Auto-save extracted skills to UserSkills
        const insertUserSkill = db.prepare(`
          INSERT INTO user_skills (id, user_id, skill_id, proficiency, confidence, evidence_source)
          VALUES (?, ?, ?, ?, ?, 'resume')
          ON CONFLICT(user_id, skill_id) DO UPDATE SET
            confidence = GREATEST(user_skills.confidence, excluded.confidence),
            evidence_source = 'resume'
        `);

        for (const item of parsed.extractedSkills) {
          // Resolve skill_id from database if item.skill.id is missing or doesn't match a UUID
          let resolvedSkillId = item.skill.id;
          const found: any = await db.prepare('SELECT id FROM skills WHERE id = ? OR LOWER(name) = LOWER(?)').get(resolvedSkillId, item.skill.name);
          if (found) {
            resolvedSkillId = found.id;
            await insertUserSkill.run(crypto.randomUUID(), userId, resolvedSkillId, 4, item.confidence);
          }
        }

        // Auto-save extracted education to educations table
        if (parsed.structured?.education && Array.isArray(parsed.structured.education) && parsed.structured.education.length > 0) {
          await db.prepare('DELETE FROM educations WHERE user_id = ?').run(userId);
          const insertEdu = db.prepare(`
            INSERT INTO educations (id, user_id, institution, degree, field, start_year, end_year, grade)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
          `);
          for (const edu of parsed.structured.education) {
            if (edu.institution && typeof edu.institution === 'string' && edu.institution.trim()) {
              await insertEdu.run(
                crypto.randomUUID(),
                userId,
                edu.institution.trim(),
                edu.degree || 'Bachelor of Technology (B.Tech)',
                edu.field || 'Computer Science & Engineering',
                null,
                null,
                null
              );
            }
          }
        }

        return res.json({
          message: 'Resume parsed and skills extracted successfully',
          resumeId,
          parsed,
        });
      }

      return res.status(400).json({ error: 'Please upload a PDF/DOCX/TXT file or paste resume text' });
    }

    const file = req.file;
    const rawText = await extractRawTextFromBuffer(file.buffer, file.mimetype, file.originalname);
    const parsed = parseResumeText(rawText);

    const resumeId = crypto.randomUUID();
    await db.prepare(`
      INSERT INTO resumes (id, user_id, file_name, file_size, mime_type, extracted_text, parsed_data)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      resumeId,
      userId,
      file.originalname,
      file.size,
      file.mimetype,
      rawText,
      JSON.stringify(parsed.structured)
    );

    // Precompute and cache embedding in PostgreSQL before returning to prevent race conditions
    await getOrComputeResumeEmbedding(resumeId, rawText).catch((err) => {
      console.warn('Resume embedding generation warning:', err?.message);
    });

    // Auto-save extracted skills to user_skills
    const insertUserSkill = db.prepare(`
      INSERT INTO user_skills (id, user_id, skill_id, proficiency, confidence, evidence_source)
      VALUES (?, ?, ?, ?, ?, 'resume')
      ON CONFLICT(user_id, skill_id) DO UPDATE SET
        confidence = GREATEST(user_skills.confidence, excluded.confidence),
        evidence_source = 'resume'
    `);

    for (const item of parsed.extractedSkills) {
      let resolvedSkillId = item.skill.id;
      const found: any = await db.prepare('SELECT id FROM skills WHERE id = ? OR LOWER(name) = LOWER(?)').get(resolvedSkillId, item.skill.name);
      if (found) {
        resolvedSkillId = found.id;
        await insertUserSkill.run(crypto.randomUUID(), userId, resolvedSkillId, 4, item.confidence);
      }
    }

    // Auto-save extracted education to educations table
    if (parsed.structured?.education && Array.isArray(parsed.structured.education) && parsed.structured.education.length > 0) {
      await db.prepare('DELETE FROM educations WHERE user_id = ?').run(userId);
      const insertEdu = db.prepare(`
        INSERT INTO educations (id, user_id, institution, degree, field, start_year, end_year, grade)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const edu of parsed.structured.education) {
        if (edu.institution && typeof edu.institution === 'string' && edu.institution.trim()) {
          await insertEdu.run(
            crypto.randomUUID(),
            userId,
            edu.institution.trim(),
            edu.degree || 'Bachelor of Technology (B.Tech)',
            edu.field || 'Computer Science & Engineering',
            null,
            null,
            null
          );
        }
      }
    }

    return res.json({
      message: 'Resume uploaded and analyzed successfully',
      resumeId,
      fileName: file.originalname,
      parsed,
    });
  } catch (error: any) {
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

    return res.json({
      ...resume,
      parsedData: resume.parsed_data ? JSON.parse(resume.parsed_data) : null,
    });
  } catch (error: any) {
    return res.status(500).json({ error: error.message || 'Failed to fetch resume' });
  }
}
