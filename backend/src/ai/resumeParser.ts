import pdfParse from 'pdf-parse';
import mammoth from 'mammoth';
import { extractSkillsFromText, ExtractedSkillResult } from './skillExtractor';

export interface ParsedResumeData {
  rawText: string;
  extractedSkills: ExtractedSkillResult[];
  sections: {
    skillsText: string;
    educationText: string;
    experienceText: string;
    projectsText: string;
    certificationsText: string;
  };
  structured: {
    name?: string;
    email?: string;
    phone?: string;
    github?: string;
    linkedin?: string;
    skills: string[];
    education: { institution: string; degree: string; field?: string; year?: string }[];
    experience: { company: string; role: string; duration?: string; points: string[] }[];
    projects: { name: string; description: string; technologies: string[] }[];
  };
}

/**
 * Extracts raw text from Buffer based on mimeType / filename extension
 */
export async function extractRawTextFromBuffer(
  buffer: Buffer,
  mimeType: string,
  fileName: string
): Promise<string> {
  const lowerName = fileName.toLowerCase();

  if (!buffer || buffer.length === 0) {
    throw new Error('Uploaded resume file is empty.');
  }

  const isPdf = mimeType.includes('pdf') || lowerName.endsWith('.pdf');
  const isDocx = mimeType.includes('docx') || mimeType.includes('word') || lowerName.endsWith('.docx') || lowerName.endsWith('.doc');
  const isText = mimeType.includes('text') || lowerName.endsWith('.txt') || lowerName.endsWith('.md');

  if (!isPdf && !isDocx && !isText) {
    const ext = lowerName.includes('.') ? lowerName.substring(lowerName.lastIndexOf('.')) : 'unknown';
    throw new Error(`Unsupported file format (${ext}). Supported formats are PDF (.pdf), Word (.docx), and plain text (.txt, .md).`);
  }

  try {
    if (isPdf) {
      const data = await pdfParse(buffer);
      if (!data.text || data.text.trim().length === 0) {
        throw new Error('PDF file could not be parsed or contains only scanned images.');
      }
      return data.text;
    }

    if (isDocx) {
      const result = await mammoth.extractRawText({ buffer });
      if (!result.value || result.value.trim().length === 0) {
        throw new Error('DOCX file could not be parsed or contains no readable text.');
      }
      return result.value;
    }

    // Plain text / markdown
    const text = buffer.toString('utf-8');
    if (!text || text.trim().length === 0) {
      throw new Error('Uploaded text file is empty or contains no readable characters.');
    }
    return text;
  } catch (err: any) {
    throw new Error(err.message || 'Failed to extract text from resume buffer.');
  }
}

/**
 * Parses resume text and structures it into skills, education, experience, and projects.
 */
export function parseResumeText(rawText: string): ParsedResumeData {
  if (!rawText || rawText.trim().length === 0) {
    return {
      rawText: '',
      extractedSkills: [],
      sections: {
        skillsText: '',
        educationText: '',
        experienceText: '',
        projectsText: '',
        certificationsText: '',
      },
      structured: {
        skills: [],
        education: [],
        experience: [],
        projects: [],
      },
    };
  }

  const lines = rawText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

  // Extract contact info
  const emailRegex = /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/;
  const phoneRegex = /(?:(?:\+|0{0,2})91(\s*[-]\s*)?|[0]?)?[6789]\d{9}|(?:\+?1\s*[-.]?)?\(?[0-9]{3}\)?[-.\s]?[0-9]{3}[-.\s]?[0-9]{4}/;
  const githubRegex = /(?:https?:\/\/)?(?:www\.)?github\.com\/([a-zA-Z0-9_-]+)/i;
  const linkedinRegex = /(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/([a-zA-Z0-9_-]+)/i;

  let email: string | undefined;
  let phone: string | undefined;
  let github: string | undefined;
  let linkedin: string | undefined;
  let candidateName = lines[0]?.length < 50 ? lines[0].replace(/^#+\s*/, '') : 'Candidate';

  for (const line of lines.slice(0, 15)) {
    if (!email && emailRegex.test(line)) email = line.match(emailRegex)?.[1];
    if (!phone && phoneRegex.test(line)) phone = line.match(phoneRegex)?.[0];
    if (!github && githubRegex.test(line)) github = line.match(githubRegex)?.[0];
    if (!linkedin && linkedinRegex.test(line)) linkedin = line.match(linkedinRegex)?.[0];
  }

  // Section Segmentation
  const sections = {
    skillsText: '',
    educationText: '',
    experienceText: '',
    projectsText: '',
    certificationsText: '',
  };

  let currentSection = 'general';

  for (const line of lines) {
    const lower = line.toLowerCase();
    if (/^(technical skills|skills|technologies|core competencies|tools & technologies|tech stack)/i.test(lower)) {
      currentSection = 'skills';
      continue;
    } else if (/^(education|academic background|qualifications|academic history)/i.test(lower)) {
      currentSection = 'education';
      continue;
    } else if (/^(experience|work experience|employment history|internships|professional experience)/i.test(lower)) {
      currentSection = 'experience';
      continue;
    } else if (/^(projects|academic projects|personal projects|key projects)/i.test(lower)) {
      currentSection = 'projects';
      continue;
    } else if (/^(certifications|certificates|achievements|courses)/i.test(lower)) {
      currentSection = 'certifications';
      continue;
    }

    if (currentSection === 'skills') sections.skillsText += line + '\n';
    else if (currentSection === 'education') sections.educationText += line + '\n';
    else if (currentSection === 'experience') sections.experienceText += line + '\n';
    else if (currentSection === 'projects') sections.projectsText += line + '\n';
    else if (currentSection === 'certifications') sections.certificationsText += line + '\n';
  }

  // Section-aware AI Skill Extraction with weighted aggregation
  const skillsFromSkillsSection = extractSkillsFromText(sections.skillsText, 'skills');
  const skillsFromProjectsSection = extractSkillsFromText(sections.projectsText, 'projects');
  const skillsFromExperienceSection = extractSkillsFromText(sections.experienceText, 'experience');
  const skillsFromFullDocument = extractSkillsFromText(rawText, 'general');

  const aggregatedSkillsMap = new Map<string, ExtractedSkillResult>();

  // Helper to merge results
  const mergeSkills = (list: ExtractedSkillResult[]) => {
    for (const item of list) {
      const existing = aggregatedSkillsMap.get(item.skill.name);
      if (existing) {
        existing.occurrences += item.occurrences;
        existing.contexts = Array.from(new Set([...existing.contexts, ...item.contexts])).slice(0, 3);
        existing.confidence = Math.min(0.99, Math.max(existing.confidence, item.confidence) + 0.03);
      } else {
        aggregatedSkillsMap.set(item.skill.name, { ...item });
      }
    }
  };

  mergeSkills(skillsFromSkillsSection);
  mergeSkills(skillsFromProjectsSection);
  mergeSkills(skillsFromExperienceSection);
  mergeSkills(skillsFromFullDocument);

  const extractedSkills = Array.from(aggregatedSkillsMap.values()).sort((a, b) => b.confidence - a.confidence);

  // Heuristic Project Extraction
  const projectList: { name: string; description: string; technologies: string[] }[] = [];
  const projectLines = sections.projectsText.split('\n').filter(Boolean);
  let currentProject: { name: string; description: string; technologies: string[] } | null = null;

  for (const pl of projectLines) {
    if (pl.length < 60 && !pl.startsWith('-') && !pl.startsWith('•')) {
      if (currentProject) projectList.push(currentProject);
      const subSkills = extractSkillsFromText(pl, 'projects').map((s) => s.skill.name);
      currentProject = {
        name: pl.replace(/^(\d+\.|\*|-)/, '').trim(),
        description: '',
        technologies: subSkills,
      };
    } else if (currentProject) {
      currentProject.description += (currentProject.description ? ' ' : '') + pl.replace(/^[-•*]\s*/, '').trim();
      const lineSkills = extractSkillsFromText(pl, 'projects').map((s) => s.skill.name);
      currentProject.technologies = Array.from(new Set([...currentProject.technologies, ...lineSkills]));
    }
  }
  if (currentProject) projectList.push(currentProject);

  // Heuristic Education Extraction
  const educationList: { institution: string; degree: string; field?: string; year?: string }[] = [];
  const eduLines = sections.educationText.split('\n').filter(Boolean);
  for (const el of eduLines) {
    const trimmed = el.trim();
    if (
      trimmed.toLowerCase().includes('bachelor') ||
      trimmed.toLowerCase().includes('b.tech') ||
      trimmed.toLowerCase().includes('master') ||
      trimmed.toLowerCase().includes('university') ||
      trimmed.toLowerCase().includes('college') ||
      trimmed.toLowerCase().includes('institute')
    ) {
      let inst = trimmed;
      let deg = trimmed.includes('B.') || trimmed.includes('Bachelor') ? 'Bachelor of Technology (B.Tech)' : (trimmed.includes('Master') || trimmed.includes('M.') ? 'Master of Technology / Science' : 'Degree / Diploma');
      let fld: string | undefined;

      if (/computer science/i.test(trimmed)) {
        fld = 'Computer Science & Engineering';
      } else if (/information technology/i.test(trimmed)) {
        fld = 'Information Technology';
      } else if (/data science/i.test(trimmed)) {
        fld = 'Data Science';
      } else if (/electrical/i.test(trimmed)) {
        fld = 'Electrical Engineering';
      } else if (/mechanical/i.test(trimmed)) {
        fld = 'Mechanical Engineering';
      } else if (/civil/i.test(trimmed)) {
        fld = 'Civil Engineering';
      } else if (/business|commerce|economics/i.test(trimmed)) {
        fld = 'Business & Economics';
      }

      if (trimmed.includes('|')) {
        const parts = trimmed.split('|').map((p) => p.trim());
        const instPart = parts.find((p) =>
          /university|college|institute|polytechnic|academy|school/i.test(p)
        );
        if (instPart) inst = instPart;
        const degPart = parts.find((p) =>
          /bachelor|b\.tech|b\.e|master|m\.tech|phd|diploma|degree/i.test(p)
        );
        if (degPart) deg = degPart;

        const fldPart = parts.find((p) =>
          /engineering|science|technology|management|arts|commerce|studies/i.test(p) && !/university|college|institute|polytechnic|academy|school|bachelor|master|degree|diploma/i.test(p)
        );
        if (fldPart) fld = fldPart;
      }

      educationList.push({
        institution: inst,
        degree: deg,
        field: fld,
      });
    }
  }

  // Experience Extraction
  const experienceList: { company: string; role: string; duration?: string; points: string[] }[] = [];
  const expLines = sections.experienceText.split('\n').filter(Boolean);
  let curExp: { company: string; role: string; duration?: string; points: string[] } | null = null;

  for (const el of expLines) {
    if (el.length < 70 && !el.startsWith('-') && !el.startsWith('•')) {
      if (curExp) experienceList.push(curExp);
      curExp = {
        company: el,
        role: 'Software Engineering Intern',
        points: [],
      };
    } else if (curExp) {
      curExp.points.push(el.replace(/^[-•*]\s*/, '').trim());
    }
  }
  if (curExp) experienceList.push(curExp);

  return {
    rawText,
    extractedSkills,
    sections,
    structured: {
      name: candidateName,
      email,
      phone,
      github,
      linkedin,
      skills: extractedSkills.map((s) => s.skill.name),
      education: educationList,
      experience: experienceList,
      projects: projectList,
    },
  };
}
