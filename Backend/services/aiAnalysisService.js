import Project, { PROJECT_LEVELS, PROJECT_TYPES } from "../models/Project.js";

const OPENAI_API_URL = "https://api.openai.com/v1/chat/completions";
const DEFAULT_OPENAI_MODEL = "gpt-4o-mini";

const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta/models";
const DEFAULT_GEMINI_MODEL = "gemini-2.5-flash";

const REQUEST_TIMEOUT_MS = 30000;

const buildCandidateProfileSnapshot = (candidate) => {
  const assignedProjects = [];
  if (Array.isArray(candidate.assignedProjects)) {
    for (const entry of candidate.assignedProjects) {
      if (entry?.project?.name) {
        assignedProjects.push({
          name: entry.project.name,
          level: entry.project.level,
          type: entry.project.type,
        });
      }
    }
  } else if (candidate.assignedProject?.name) {
    assignedProjects.push({
      name: candidate.assignedProject.name,
      level: candidate.assignedProject.level,
      type: candidate.assignedProject.type,
    });
  }

  return {
    name: `${candidate.firstName || ""} ${candidate.lastName || ""}`.trim() || "Unknown",
    headline: candidate.headline || "",
    targetRole: candidate.targetRole || "",
    customRole: candidate.customRole || "",
    preferredRoles: candidate.preferredRoles || [],
    totalExperienceYears: candidate.totalExperienceYears ?? 0,
    availability: candidate.availability || "",
    workPreference: candidate.workPreference || "",
    location: {
      city: candidate.location?.city || "",
      country: candidate.location?.country || "",
    },
    bio: candidate.bio || "",
    skills: (candidate.skills || []).map((s) => ({
      name: s.name,
      proficiency: s.proficiency,
      yearsOfExperience: s.yearsOfExperience,
    })),
    experience: (candidate.experience || []).map((e) => ({
      jobTitle: e.jobTitle,
      companyName: e.companyName,
      employmentType: e.employmentType,
      startDate: e.startDate,
      endDate: e.endDate,
      isCurrent: e.isCurrent,
      description: e.description,
    })),
    education: (candidate.education || []).map((ed) => ({
      degree: ed.degree,
      fieldOfStudy: ed.fieldOfStudy,
      institution: ed.institution,
      isCurrent: ed.isCurrent,
    })),
    languages: (candidate.languages || []).map((l) => ({
      name: l.name,
      proficiency: l.proficiency,
    })),
    hasLinkedIn: Boolean(candidate.links?.linkedIn),
    hasPortfolio: Boolean(candidate.links?.portfolio),
    alreadyAssignedProjects: assignedProjects,
  };
};

const normalizeStringList = (value, maxItems = 5) => {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item) => typeof item === "string" && item.trim().length > 0)
    .map((item) => item.trim())
    .slice(0, maxItems);
};

const normalizeAnalysis = (raw) => {
  const estimatedLevel = PROJECT_LEVELS.includes(raw?.estimatedLevel)
    ? raw.estimatedLevel
    : "Junior";

  const recommendedProjectType = PROJECT_TYPES.includes(
    raw?.recommendedProjectType
  )
    ? raw.recommendedProjectType
    : "Full Stack";

  return {
    summary:
      typeof raw?.summary === "string" && raw.summary.trim()
        ? raw.summary.trim()
        : "Unable to generate a detailed summary from the available profile data.",
    estimatedLevel,
    levelReason:
      typeof raw?.levelReason === "string" && raw.levelReason.trim()
        ? raw.levelReason.trim()
        : "Estimated from listed skills and years of experience.",
    specialization:
      typeof raw?.specialization === "string" && raw.specialization.trim()
        ? raw.specialization.trim()
        : recommendedProjectType,
    recommendedProjectType,
    projectRecommendation:
      typeof raw?.projectRecommendation === "string" &&
      raw.projectRecommendation.trim()
        ? raw.projectRecommendation.trim()
        : `Assign a ${estimatedLevel} ${recommendedProjectType} project aligned with the candidate's current skills.`,
    strengths: normalizeStringList(raw?.strengths, 5),
    profileGaps: normalizeStringList(raw?.profileGaps, 4),
  };
};

const findMatchingProjects = async (candidate, level, type) => {
  const excludedIds = [];
  if (candidate.assignedProject) {
    excludedIds.push(candidate.assignedProject._id || candidate.assignedProject);
  }
  if (Array.isArray(candidate.assignedProjects)) {
    for (const entry of candidate.assignedProjects) {
      if (entry?.project) {
        excludedIds.push(entry.project._id || entry.project);
      }
    }
  }

  const baseFilter = excludedIds.length > 0 ? { _id: { $nin: excludedIds } } : {};

  let matches = await Project.find({ ...baseFilter, level, type })
    .select("name level type createdAt")
    .sort({ createdAt: -1 })
    .limit(3)
    .lean();

  if (matches.length === 0) {
    matches = await Project.find({ ...baseFilter, type })
      .select("name level type createdAt")
      .sort({ createdAt: -1 })
      .limit(3)
      .lean();
  }

  return matches;
};

const parseJsonContent = (text, providerName) => {
  const cleaned = String(text || "")
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const jsonError = new Error(
      `Failed to parse AI analysis JSON response from ${providerName}.`
    );
    jsonError.statusCode = 502;
    throw jsonError;
  }
};

const fetchWithTimeout = async (url, options, providerName) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } catch (err) {
    if (err.name === "AbortError") {
      const timeoutError = new Error(
        "AI analysis request timed out. Please try again."
      );
      timeoutError.statusCode = 504;
      throw timeoutError;
    }
    const networkError = new Error(
      `Unable to reach ${providerName} API. Please check your internet connection.`
    );
    networkError.statusCode = 502;
    throw networkError;
  } finally {
    clearTimeout(timeout);
  }
};

const callGemini = async (systemPrompt, userPrompt) => {
  const apiKey = process.env.GEMINI_API_KEY?.trim();

  if (!apiKey) {
    const error = new Error(
      "GEMINI_API_KEY is not configured in Backend/.env. Please add your free Gemini API key from Google AI Studio and restart the server."
    );
    error.statusCode = 503;
    throw error;
  }

  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
  const url = `${GEMINI_API_BASE}/${encodeURIComponent(model)}:generateContent`;

  const response = await fetchWithTimeout(
    url,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        system_instruction: {
          parts: [{ text: systemPrompt }],
        },
        contents: [
          {
            role: "user",
            parts: [{ text: userPrompt }],
          },
        ],
        generationConfig: {
          temperature: 0.3,
          responseMimeType: "application/json",
        },
      }),
    },
    "Gemini"
  );

  let result;
  try {
    result = await response.json();
  } catch {
    const parseError = new Error("Received an invalid response from Gemini.");
    parseError.statusCode = 502;
    throw parseError;
  }

  if (!response.ok) {
    const apiMessage =
      result?.error?.message || "Gemini API request failed.";
    const apiError = new Error(apiMessage);
    apiError.statusCode =
      response.status === 401 || response.status === 403 || response.status === 429
        ? response.status
        : 502;
    throw apiError;
  }

  const content = result?.candidates?.[0]?.content?.parts
    ?.map((part) => part?.text || "")
    .join("")
    .trim();

  if (!content) {
    const emptyError = new Error("Gemini returned an empty analysis.");
    emptyError.statusCode = 502;
    throw emptyError;
  }

  return {
    parsed: parseJsonContent(content, "Gemini"),
    model,
    provider: "gemini",
  };
};

const callOpenAI = async (systemPrompt, userPrompt) => {
  const apiKey = process.env.OPENAI_API_KEY?.trim();

  if (!apiKey) {
    const error = new Error(
      "OPENAI_API_KEY is not configured in Backend/.env. Please add your OpenAI API key and restart the server."
    );
    error.statusCode = 503;
    throw error;
  }

  const model = process.env.OPENAI_MODEL?.trim() || DEFAULT_OPENAI_MODEL;

  const response = await fetchWithTimeout(
    OPENAI_API_URL,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.3,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
    },
    "OpenAI"
  );

  let result;
  try {
    result = await response.json();
  } catch {
    const parseError = new Error("Received an invalid response from OpenAI.");
    parseError.statusCode = 502;
    throw parseError;
  }

  if (!response.ok) {
    const apiMessage =
      result?.error?.message || "OpenAI API request failed.";
    const apiError = new Error(apiMessage);
    apiError.statusCode =
      response.status === 401 || response.status === 429
        ? response.status
        : 502;
    throw apiError;
  }

  const content = result?.choices?.[0]?.message?.content;
  if (!content) {
    const emptyError = new Error("OpenAI returned an empty analysis.");
    emptyError.statusCode = 502;
    throw emptyError;
  }

  return {
    parsed: parseJsonContent(content, "OpenAI"),
    model: result?.model || model,
    provider: "openai",
  };
};

export const generateCandidateAiAnalysis = async (candidate) => {
  const provider = (process.env.AI_PROVIDER || "gemini").trim().toLowerCase();
  const profileSnapshot = buildCandidateProfileSnapshot(candidate);

  const systemPrompt = `You are a senior technical recruiter and engineering evaluator for a hiring platform.
Analyze the candidate's profile and return ONLY a valid JSON object (no markdown, no code fences) with these exact keys:
- "summary": string (3 to 4 concise, insightful sentences summarizing who the candidate is, their technical focus, and readiness)
- "estimatedLevel": string — MUST be exactly one of: ${JSON.stringify(PROJECT_LEVELS)}
- "levelReason": string (1 to 2 sentences justifying why this level fits based on years of experience, work history, and skills)
- "specialization": string (short label like "MERN Stack / Full Stack", "Frontend React", "Python & AI/ML", "Node.js Backend", etc.)
- "recommendedProjectType": string — MUST be exactly one of: ${JSON.stringify(PROJECT_TYPES)}
- "projectRecommendation": string (2 to 3 sentences explaining what kind of project should be assigned to evaluate this candidate effectively)
- "strengths": array of 3 to 5 short strings highlighting concrete skills/background
- "profileGaps": array of 1 to 4 short strings highlighting missing profile details or areas needing verification (e.g., no work experience listed, bio missing, etc.)

Be honest and evidence-based. Do not invent skills or experience not present in the profile.`;

  const userPrompt = `Analyze this candidate profile and recommend the right level and project type to assign:\n\n${JSON.stringify(
    profileSnapshot,
    null,
    2
  )}`;

  const llmOutput =
    provider === "openai"
      ? await callOpenAI(systemPrompt, userPrompt)
      : await callGemini(systemPrompt, userPrompt);

  const analysis = normalizeAnalysis(llmOutput.parsed);
  const matchingProjects = await findMatchingProjects(
    candidate,
    analysis.estimatedLevel,
    analysis.recommendedProjectType
  );

  return {
    analysis,
    matchingProjects,
    provider: llmOutput.provider,
    model: llmOutput.model,
    generatedAt: new Date().toISOString(),
  };
};
