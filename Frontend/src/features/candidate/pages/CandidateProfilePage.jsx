import { useState, useRef, useEffect } from "react";
import Step1 from "../components/profile-steps/Step1";
import Step2 from "../components/profile-steps/Step2";
import Step3 from "../components/profile-steps/Step3";
import Step4 from "../components/profile-steps/Step4";
import Step5 from "../components/profile-steps/Step5";

import PrimaryBtn from "../../../shared/components/ui/PrimaryBtn";
import { STEPS, TIPS, CHECKLIST, ROLES } from "../constant";
import "/src/index.css";
import {
  saveCandidateProfile,
  getMyCandidateProfile,
  publishCandidateProfile,
  uploadCandidatePhoto,
} from "../services/candidateService";

function Sidebar({ step, data }) {
  const checks = {
    role: !!data.roleId,
    name: !!(data.firstName && data.lastName),
    email: !!data.email,
    headline: !!data.headline,
    bio: (data.bio || "").trim().length > 20,
    skills: (data.skills || []).length >= 3,
    exp: (data.experience || []).length > 0,
    resume: !!(data.resumeUploaded || data.rSummary),
    photo: !!(data.photoFile || data.photo),
  };
  const done = Object.values(checks).filter(Boolean).length;
  const pct = Math.round((done / CHECKLIST.length) * 100);
  const barCol = pct >= 80 ? "#32d27a" : pct >= 50 ? "#f5c542" : "#ff4545";

  return (
    <aside
      className="sidebar-col"
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 14,
        position: "sticky",
        top: 74,
      }}
    >
      {/* Strength meter */}
      <div
        style={{
          background: "#0d0d0d",
          border: "1px solid #1a1a1a",
          borderRadius: 14,
          padding: 20,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
            marginBottom: 10,
          }}
        >
          <span
            style={{
              fontFamily: "Bebas Neue",
              fontSize: 12,
              letterSpacing: 3,
              color: "#444",
            }}
          >
            PROFILE STRENGTH
          </span>
          <span
            style={{
              fontFamily: "Bebas Neue",
              fontSize: 32,
              color: barCol,
              lineHeight: 1,
            }}
          >
            {pct}%
          </span>
        </div>
        <div
          style={{
            height: 5,
            background: "#1a1a1a",
            borderRadius: 3,
            overflow: "hidden",
            marginBottom: 16,
          }}
        >
          <div
            style={{
              height: "100%",
              width: `${pct}%`,
              background: barCol,
              borderRadius: 3,
              transition: "width .5s cubic-bezier(.34,1,.64,1)",
              boxShadow: `0 0 10px ${barCol}80`,
            }}
          />
        </div>
        {CHECKLIST.map((item) => (
          <div
            key={item.key}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 9,
              marginBottom: 7,
            }}
          >
            <div
              style={{
                width: 15,
                height: 15,
                borderRadius: 4,
                flexShrink: 0,
                background: checks[item.key] ? "#3ddc84" : "#171717",
                border: `1px solid ${checks[item.key] ? "#3ddc84" : "#222"}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                transition: "all .3s",
              }}
            >
              {checks[item.key] && (
                <span
                  style={{
                    fontSize: 8,
                    color: "#080808",
                    fontWeight: 900,
                    animation: "checkPop .3s ease",
                  }}
                >
                  ✓
                </span>
              )}
            </div>
            <span
              style={{
                fontSize: 12,
                color: checks[item.key] ? "#999" : "#3a3a3a",
                transition: "color .3s",
              }}
            >
              {item.label}
            </span>
          </div>
        ))}
      </div>

      {/* Tip */}
      <div
        style={{
          background: "#0d0d0d",
          border: "1px solid #1a1a1a",
          borderRadius: 14,
          padding: 20,
        }}
      >
        <div
          style={{
            fontSize: 10,
            fontWeight: 700,
            color: "#3ddc84",
            letterSpacing: 3,
            marginBottom: 8,
          }}
        >
          💡 TIP
        </div>
        <p style={{ fontSize: 12, color: "#444", lineHeight: 1.7 }}>
          {TIPS[step] || TIPS[0]}
        </p>
      </div>

      {/* Step progress */}
      <div
        style={{
          background: "#0d0d0d",
          border: "1px solid #1a1a1a",
          borderRadius: 14,
          padding: 20,
        }}
      >
        <div
          style={{
            fontSize: 10,
            fontWeight: 700,
            color: "#333",
            letterSpacing: 3,
            marginBottom: 14,
          }}
        >
          YOUR JOURNEY
        </div>
        {STEPS.map((s, i) => (
          <div
            key={s}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              marginBottom: i < STEPS.length - 1 ? 10 : 0,
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
              }}
            >
              <div
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: "50%",
                  flexShrink: 0,
                  background:
                    i < step ? "#3ddc84" : i === step ? "#f5f5f5" : "#171717",
                  border: `1.5px solid ${i < step ? "#3ddc84" : i === step ? "#f5f5f5" : "#222"}`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 9,
                  fontWeight: 900,
                  transition: "all .3s",
                  color: i <= step ? "#080808" : "#333",
                }}
              >
                {i < step ? "✓" : i + 1}
              </div>
              {i < STEPS.length - 1 && (
                <div
                  style={{
                    width: 1,
                    height: 10,
                    background: i < step ? "#3ddc84" : "#1a1a1a",
                    transition: "background .3s",
                    marginTop: 2,
                  }}
                />
              )}
            </div>
            <span
              style={{
                fontSize: 12,
                fontWeight: i === step ? 600 : 400,
                color: i < step ? "#3ddc84" : i === step ? "#f5f5f5" : "#333",
                transition: "color .3s",
                marginTop: i < STEPS.length - 1 ? -8 : 0,
              }}
            >
              {s}
            </span>
          </div>
        ))}
      </div>
    </aside>
  );
}

function CandidateProfilePage() {
  const [step, setStep] = useState(0);
  const [data, setData] = useState({});

  const [published, setPublished] = useState(false);
  const [hasSavedProfile, setHasSavedProfile] = useState(false);
  const [publishReady, setPublishReady] = useState(false);

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");

  useEffect(() => {
    const loadCandidateProfile = async () => {
      try {
        const profile = await getMyCandidateProfile();

        if (!profile) return;

        const API_BASE_URL = (
          import.meta.env.VITE_API_URL || "http://localhost:5000/api"
        ).replace(/\/api\/?$/, "");

       const photoUrl =
  profile.photoUrl ||
  (profile.photo
    ? `${API_BASE_URL}/candidate-photos/${profile.photo}`
    : "");

        const totalYears = Number(profile.totalExperienceYears || 0);

        const yearsExp =
          totalYears < 1
            ? "Less than 1 year"
            : totalYears < 3
              ? "1–3 years"
              : totalYears < 5
                ? "3–5 years"
                : totalYears < 8
                  ? "5–8 years"
                  : totalYears < 12
                    ? "8–12 years"
                    : "12+ years";
        const savedRole = profile.targetRole || "";
        const matchedRole = ROLES.find(
          (role) => role.label.toLowerCase() === savedRole.toLowerCase(),
        );

        setData({
          firstName: profile.firstName || "",
          lastName: profile.lastName || "",
          phone: profile.phone || "",

          // Photo filename and display URL
          photo: profile.photo || "",
          photoPreview: photoUrl,

          headline: profile.headline || "",
          bio: profile.bio || "",

          roleName: savedRole,
          roleId:
            ROLES.find((r) => r.label === profile.targetRole)?.id ||
            (profile.targetRole ? "custom" : ""),

          country: profile.location?.country || "",
          city: profile.location?.city || "",

          linkedin: profile.links?.linkedIn || "",
          portfolio: profile.links?.portfolio || "",

          skills: profile.skills || [],
          experience: profile.experience || [],
          education: profile.education || [],
          languages: profile.languages || [],

        
// Resume Builder
rSummary: profile.rSummary || "",
rSkills: profile.rSkills || "",
rExp: profile.rExp || "",
rEdu: profile.rEdu || "",
rProjects: profile.rProjects || "",
rCerts: profile.rCerts || "",

// Cover Letter
coverLetter: profile.coverLetter || "",

// Project Links
projectLinks: profile.projectLinks || [],

          availability: profile.availability || "",
          workPref: profile.workPreference || "",
          email: profile.contactEmail || profile.user?.email || "",
          resume: profile.resume || null,
          resumeFile: profile.resume?.originalName || "",
          resumeUploaded: Boolean(profile.resume?.fileName),
          resumeMode: "upload",

          yearsExp,

          salaryMin: profile.expectedSalary?.min ?? "",
salaryMax: profile.expectedSalary?.max ?? "",
        });

        setHasSavedProfile(true);

        if (profile.profileStatus === "Published") {
          setPublished(true);
        }
      } catch (error) {
        console.error("Candidate profile loading error:", error);
      }
    };

    loadCandidateProfile();
  }, []);

  const getProfileSections = () => {
    const exp = data.experienceDraft || {};
    const edu = data.educationDraft || {};
    const lang = data.languageDraft || {};

    const experience = [...(data.experience || [])];

    if (exp.title?.trim() && exp.company?.trim() && exp.from?.trim()) {
      experience.push({
        id: Date.now(),
        jobTitle: exp.title.trim(),
        companyName: exp.company.trim(),
        startDate: exp.from,
        endDate: exp.current ? null : exp.to || null,
        isCurrent: !!exp.current,
        description: exp.desc?.trim() || "",
      });
    }

    const education = [...(data.education || [])];

    if (edu.degree?.trim() && edu.institution?.trim()) {
      education.push({
        id: Date.now() + 1,
        degree: edu.degree.trim(),
        institution: edu.institution.trim(),
        startDate: edu.from || null,
        endDate: edu.to || null,
      });
    }

    const languages = [...(data.languages || [])];

    if (lang.lang?.trim()) {
      languages.push({
        id: Date.now() + 2,
        name: lang.lang.trim(),
        proficiency: lang.level || "Fluent",
      });
    }

    return { experience, education, languages };
  };

  const handleSaveUpdate = async () => {
    setSaving(true);
    setMessage("");
    setMessageType("");

    try {
  const sections = getProfileSections();
  let profileSaved = false;
      console.log("SALARY STATE:", {
  salaryMin: data.salaryMin,
  salaryMax: data.salaryMax,
});
      const payload = {
        firstName: data.firstName,
        lastName: data.lastName,
        phone: data.phone || "",
    
        headline: data.headline || "",
        bio: data.bio || "",
        targetRole: data.roleName || "",

       expectedSalary: {
  min:
    data.salaryMin === "" || data.salaryMin == null
      ? undefined
      : Number(data.salaryMin),

  max:
    data.salaryMax === "" || data.salaryMax == null
      ? undefined
      : Number(data.salaryMax),

  currency: "PKR",
  period: "Monthly",
},

        location: {
          country: data.country || "",
          city: data.city || "",
        },

        links: {
          linkedIn: data.linkedin || "",
          portfolio: data.portfolio || "",
        },

        skills: (data.skills || []).map((skill) =>
          typeof skill === "string"
            ? {
                name: skill,
                proficiency: "Intermediate",
              }
            : skill,
        ),

        experience: sections.experience,
        education: sections.education,
        languages: sections.languages,
        ...(data.availability ? { availability: data.availability } : {}),

        ...(data.workPref ? { workPreference: data.workPref } : {}),


        // Resume Builder
rSummary: data.rSummary || "",
rSkills: data.rSkills || "",
rExp: data.rExp || "",
rEdu: data.rEdu || "",
rProjects: data.rProjects || "",
rCerts: data.rCerts || "",

// Cover Letter
coverLetter: data.coverLetter || "",

// Project Links
projectLinks: (data.projectLinks || [])
  .filter((item) => item.label?.trim() || item.url?.trim())
  .map((item) => ({
    label: item.label || "",
    url: item.url || "",
  })),

      };

      

     await saveCandidateProfile(payload);
profileSaved = true;

// Selected photo ko Save / Update par Cloudinary mein upload karo
if (data.photoFile) {
  const photoResult = await uploadCandidatePhoto(data.photoFile);

  setData((prev) => ({
    ...prev,
    photo: photoResult.photo,
    photoPreview: photoResult.photoUrl,
    photoFile: null,
  }));
}

setData((prev) => ({
  ...prev,
  ...sections,
  experienceDraft: {},
  educationDraft: {},
  languageDraft: {},
}));

      if (hasSavedProfile) {
        setPublishReady(true);

        setMessage(
          "Your profile has been updated successfully. You can now publish it.",
        );
      } else {
        setHasSavedProfile(true);

        setMessage(
          "Your profile has been saved successfully. You can now edit or update it.",
        );
      }

      setMessageType("success");

      return true;
   } catch (error) {
  console.error("Candidate profile save error:", error);

  if (profileSaved) {
    setHasSavedProfile(true);
  }

  setMessage(
    error.message || "Unable to save your profile. Please try again.",
  );

      setMessageType("error");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handlePublishPreview = async () => {
    setMessage("");
    setMessageType("");

    try {
      setSaving(true);
      const sections = getProfileSections();


      const payload = {
        firstName: data.firstName,
        lastName: data.lastName,
        phone: data.phone || "",
        photo: data.photo || "",
        headline: data.headline || "",
        bio: data.bio || "",
        targetRole: data.roleName || "",

        expectedSalary: {
          min:
            data.salaryMin === "" || data.salaryMin == null
              ? undefined
              : Number(data.salaryMin),
          max:
            data.salaryMax === "" || data.salaryMax == null
              ? undefined
              : Number(data.salaryMax),
          currency: "PKR",
          period: "Monthly",
        },

        location: {
          country: data.country || "",
          city: data.city || "",
        },

        links: {
          linkedIn: data.linkedin || "",
          portfolio: data.portfolio || "",
        },

        skills: (data.skills || []).map((skill) =>
          typeof skill === "string"
            ? { name: skill, proficiency: "Intermediate" }
            : skill,
        ),

        experience: sections.experience,
        education: sections.education,
        languages: sections.languages,
        ...(data.availability ? { availability: data.availability } : {}),

        ...(data.workPref ? { workPreference: data.workPref } : {}),

        // Resume Builder
rSummary: data.rSummary || "",
rSkills: data.rSkills || "",
rExp: data.rExp || "",
rEdu: data.rEdu || "",
rProjects: data.rProjects || "",
rCerts: data.rCerts || "",

// Cover Letter
coverLetter: data.coverLetter || "",

// Project Links
projectLinks: (data.projectLinks || [])
  .filter((item) => item.label?.trim() || item.url?.trim())
  .map((item) => ({
    label: item.label || "",
    url: item.url || "",
  })),

      };

      await saveCandidateProfile(payload);
      setData((prev) => ({
        ...prev,
        ...sections,
        experienceDraft: {},
        educationDraft: {},
        languageDraft: {},
      }));
      await publishCandidateProfile();

      setPublished(true);
      setPublishReady(false);
      setMessage("Your profile is now published successfully!");
      setMessageType("success");
    } catch (error) {
      console.error("Candidate profile publish error:", error);
      setMessage(error.message || "Unable to publish your profile.");
      setMessageType("error");
    } finally {
      setSaving(false);
    }
  };

  const stepViews = [
    <Step1 data={data} setData={setData} />,
    <Step2 data={data} setData={setData} />,
    <Step3 data={data} setData={setData} />,
   <Step4 data={data} setData={setData} />,
    <Step5
      data={data}
      onSave={handleSaveUpdate}
      onUpdate={handleSaveUpdate}
      onPublish={handlePublishPreview}
      onEdit={() => {
        setStep(0);
        setMessage("");
        setMessageType("");
      }}
      saving={saving}
      hasSavedProfile={hasSavedProfile}
      publishReady={publishReady}
    />,
  ];

  return (
    <>
      <style>{`
        @keyframes fadeUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
        @keyframes scaleIn{from{opacity:0;transform:scale(.95)}to{opacity:1;transform:scale(1)}}
        @keyframes checkPop{0%{transform:scale(0) rotate(-10deg)}60%{transform:scale(1.25) rotate(3deg)}100%{transform:scale(1) rotate(0)}}
        @keyframes glowPulse{0%,100%{box-shadow:0 0 0 rgba(61,220,132,0)}50%{box-shadow:0 0 24px rgba(61,220,132,.2)}}
      `}</style>

      {/* ── Navbar ── */}
      <nav
        style={{
          position: "sticky",
          top: 0,
          zIndex: 100,
          background: "rgba(8,8,8,.96)",
          backdropFilter: "blur(16px)",
          borderBottom: "1px solid #161616",
          height: 58,
          display: "flex",
          alignItems: "center",
          padding: "0 32px",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span
            style={{ fontFamily: "Bebas Neue", fontSize: 18, letterSpacing: 4 }}
          >
            HIRE AND HIRED STARS
          </span>
          <span
            style={{
              width: 3,
              height: 3,
              borderRadius: "50%",
              background: "#333",
            }}
          />
          <span
            style={{
              fontFamily: "Bebas Neue",
              fontSize: 12,
              letterSpacing: 4,
              color: "#3a3a3a",
            }}
          >
            PROFILE BUILDER
          </span>
        </div>

        {/* Step pills — nav */}
        <div
          className="nav-steps"
          style={{ display: "flex", alignItems: "center", gap: 2 }}
        >
          {STEPS.map((s, i) => (
            <div
              key={s}
              onClick={() => i < step && setStep(i)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                padding: "5px 12px",
                borderRadius: 100,
                background: i === step ? "#141414" : "transparent",
                border: `1px solid ${i === step ? "#252525" : "transparent"}`,
                cursor: i < step ? "pointer" : "default",
                transition: "all .2s",
              }}
            >
              <div
                style={{
                  width: 16,
                  height: 16,
                  borderRadius: "50%",
                  flexShrink: 0,
                  background:
                    i < step ? "#3ddc84" : i === step ? "#f5f5f5" : "#252525",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 8,
                  fontWeight: 900,
                  color: "#080808",
                  transition: "all .3s",
                }}
              >
                {i < step ? "✓" : i + 1}
              </div>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  color: i < step ? "#3ddc84" : i === step ? "#ccc" : "#333",
                }}
              >
                {s}
              </span>
            </div>
          ))}
        </div>

        <span style={{ fontSize: 12, color: "#444", fontWeight: 600 }}>
          Step {step + 1}/{STEPS.length}
        </span>
      </nav>

      {/* ── Layout ── */}
      <div
        className="layout"
        style={{
          maxWidth: 1200,
          margin: "0 auto",
          padding: "36px 24px 80px",
          display: "grid",
          gridTemplateColumns: "1fr 280px",
          gap: 24,
          alignItems: "start",
        }}
      >
        {/* Main card */}
        <div
          style={{
            background: "#0d0d0d",
            border: "1px solid #171717",
            borderRadius: 18,
            padding: "34px 36px",
          }}
        >
          {message && (
            <div
              role="status"
              aria-live="polite"
              style={{
                marginBottom: 20,
                padding: "14px 18px",
                borderRadius: 10,
                border: `1px solid ${
                  messageType === "success" ? "#246b43" : "#7f3030"
                }`,
                background: messageType === "success" ? "#0b2115" : "#260f0f",
                color: messageType === "success" ? "#3ddc84" : "#ff7777",
                fontSize: 14,
                lineHeight: 1.6,
              }}
            >
              {message}
            </div>
          )}

          <div key={step}>{stepViews[step]}</div>

          {/* Footer nav */}
          {
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginTop: 36,
                paddingTop: 24,
                borderTop: "1px solid #141414",
              }}
            >
              <PrimaryBtn
                variant="ghost"
                onClick={() => setStep((s) => Math.max(0, s - 1))}
                style={{
                  opacity: step === 0 ? 0.3 : 1,
                  pointerEvents: step === 0 ? "none" : "auto",
                }}
              >
                ← Back
              </PrimaryBtn>
              {step < STEPS.length - 1 && (
                <PrimaryBtn
                  variant="white"
                  onClick={() =>
                    setStep((s) => Math.min(s + 1, STEPS.length - 1))
                  }
                >
                  {step === 3 ? "Preview Profile" : "Continue"} →
                </PrimaryBtn>
              )}
            </div>
          }
        </div>

        {/* Sidebar */}
        <Sidebar step={step} data={data} />
      </div>
    </>
  );
}

export default CandidateProfilePage;
