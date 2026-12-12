
import { useState , useEffect } from "react";
import CandidateSectionPage from "../components/CandidateSectionPage";
import { changeMyPassword ,  getMyPrivacySettings,
  updateMyPrivacySettings,
   getMyNotificationSettings,
  updateMyNotificationSettings,
  exportMyData,
  deleteMyAccount,
} from "../services/accountService";
import jsPDF from "jspdf";
import { useNavigate } from "react-router-dom";

function CandidateAccountPage() {
  const [activeSection, setActiveSection] = useState("security");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Privacy settings
const [profileVisibility, setProfileVisibility] = useState("Public");
const [showContactInformation, setShowContactInformation] = useState(false);
const [showResume, setShowResume] = useState(true);

const [privacyLoading, setPrivacyLoading] = useState(false);
const [privacySaving, setPrivacySaving] = useState(false);
const [privacyError, setPrivacyError] = useState("");
const [privacySuccess, setPrivacySuccess] = useState("");

// Notification settings
const [notificationSettings, setNotificationSettings] = useState({
  applicationUpdates: true,
  jobRecommendations: true,
  companyMessages: true,
  emailNotifications: true,
  platformAnnouncements: true,
});

const [notificationLoading, setNotificationLoading] = useState(false);
const [notificationSaving, setNotificationSaving] = useState(false);
const [notificationError, setNotificationError] = useState("");
const [notificationSuccess, setNotificationSuccess] = useState("");

// Account Management
const [exportLoading, setExportLoading] = useState(false);
const [managementError, setManagementError] = useState("");
const [managementSuccess, setManagementSuccess] = useState("");

const navigate = useNavigate();
const [showDeleteModal, setShowDeleteModal] = useState(false);
const [deleteLoading, setDeleteLoading] = useState(false);
const [deleteError, setDeleteError] = useState("");

useEffect(() => {
  if (activeSection !== "notifications") return;

  const loadNotificationSettings = async () => {
    try {
      setNotificationLoading(true);
      setNotificationError("");
      setNotificationSuccess("");

      const result = await getMyNotificationSettings();

      setNotificationSettings((previous) => ({
        ...previous,
        ...(result.notificationSettings || {}),
      }));
    } catch (error) {
      setNotificationError(
        error.message || "Unable to load notification settings."
      );
    } finally {
      setNotificationLoading(false);
    }
  };

  loadNotificationSettings();
}, [activeSection]);



useEffect(() => {
  if (activeSection !== "privacy") return;

  const loadPrivacySettings = async () => {
    try {
      setPrivacyLoading(true);
      setPrivacyError("");

      const candidate = await getMyPrivacySettings();

      setProfileVisibility(candidate.profileVisibility || "Public");

      setShowContactInformation(
        candidate.privacySettings?.showContactInformation ?? false
      );

      setShowResume(
        candidate.privacySettings?.showResume ?? true
      );
    } catch (err) {
      setPrivacyError(
        err.message || "Unable to load privacy settings."
      );
    } finally {
      setPrivacyLoading(false);
    }
  };

  loadPrivacySettings();
}, [activeSection]);

  const sections = [
    {
      id: "security",
      title: "Login & Security",
      description: "Manage your password and account security.",
      icon: "🔐",
    },
    {
      id: "privacy",
      title: "Privacy Settings",
      description: "Control who can view your candidate profile.",
      icon: "👁",
    },
    {
      id: "notifications",
      title: "Notifications",
      description: "Manage your email and platform notifications.",
      icon: "🔔",
    },
    {
      id: "management",
      title: "Account Management",
      description: "Manage your account status and account actions.",
      icon: "⚙",
    },
  ];

  const selectedSection = sections.find(
    (section) => section.id === activeSection
  );

  const handleChangePassword = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (newPassword !== confirmPassword) {
      setError("New password and confirm password do not match.");
      return;
    }

    if (newPassword.length < 8 || newPassword.length > 128) {
      setError("Password must be between 8 and 128 characters.");
      return;
    }

    try {
      setLoading(true);

      const result = await changeMyPassword(
        currentPassword,
        newPassword
      );

      setSuccess(result.message || "Password changed successfully.");

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(err.message || "Unable to change password.");
    } finally {
      setLoading(false);
    }
  };


  const handleSavePrivacySettings = async (e) => {
  e.preventDefault();

  setPrivacyError("");
  setPrivacySuccess("");

  try {
    setPrivacySaving(true);

    const result = await updateMyPrivacySettings({
      profileVisibility,
      showContactInformation,
      showResume,
    });

    setPrivacySuccess(
      result.message || "Privacy settings saved successfully."
    );
  } catch (err) {
    setPrivacyError(
      err.message || "Unable to save privacy settings."
    );
  } finally {
    setPrivacySaving(false);
  }
};

const handleSaveNotificationSettings = async () => {
  try {
    setNotificationSaving(true);
    setNotificationError("");
    setNotificationSuccess("");

    const result = await updateMyNotificationSettings(
      notificationSettings
    );

    setNotificationSettings((previous) => ({
      ...previous,
      ...(result.notificationSettings || {}),
    }));

    setNotificationSuccess(
      result.message || "Notification settings saved successfully."
    );
  } catch (error) {
    setNotificationError(
      error.message || "Unable to save notification settings."
    );
  } finally {
    setNotificationSaving(false);
  }
};

const handleExportMyData = async () => {
  try {
    setExportLoading(true);
    setManagementError("");
    setManagementSuccess("");

    const result = await exportMyData();

    const doc = new jsPDF();

    const account = result.account || {};
    const candidate = result.candidate || {};

    let y = 20;

    const addText = (label, value) => {
      const text = `${label}: ${value || "Not provided"}`;
      const lines = doc.splitTextToSize(text, 170);

      if (y + lines.length * 7 > 280) {
        doc.addPage();
        y = 20;
      }

      doc.text(lines, 20, y);
      y += lines.length * 7 + 3;
    };

    // PDF Heading
    doc.setFontSize(20);
    doc.text("HHS - Candidate Account Data", 20, y);

    y += 15;

    doc.setFontSize(12);

    // Account Information
    doc.setFont("helvetica", "bold");
    doc.text("Account Information", 20, y);
    y += 10;

    doc.setFont("helvetica", "normal");

    addText("Account Email", account.email);
    addText("Account Role", account.role);
    addText("Account Status", account.accountStatus);
    addText("Account Created", account.createdAt);

    y += 5;

    // Candidate Information
    if (y > 260) {
      doc.addPage();
      y = 20;
    }

    doc.setFont("helvetica", "bold");
    doc.text("Candidate Profile", 20, y);
    y += 10;

    doc.setFont("helvetica", "normal");

    addText(
      "Full Name",
      `${candidate.firstName || ""} ${candidate.lastName || ""}`.trim()
    );

    addText("Contact Email", candidate.contactEmail);
    addText("Headline", candidate.headline);
    addText("Bio", candidate.bio);
    addText("Target Role", candidate.targetRole);
    addText("Location", candidate.location);
    addText("Availability", candidate.availability);
    addText("Work Preference", candidate.workPreference);
    addText("Total Experience (Years)", candidate.totalExperienceYears);
    addText("Profile Status", candidate.profileStatus);
    addText("Profile Visibility", candidate.profileVisibility);

    addText(
      "Skills",
      Array.isArray(candidate.skills)
        ? candidate.skills.map(skill =>
            typeof skill === "string" ? skill : skill.name
          ).join(", ")
        : ""
    );

    addText(
      "Languages",
      Array.isArray(candidate.languages)
        ? candidate.languages.map(language =>
            typeof language === "string" ? language : language.name
          ).join(", ")
        : ""
    );

    y += 5;

    addText("Exported At", result.exportedAt);

    // Download PDF
    doc.save("HHS-Candidate-Account-Data.pdf");

    setManagementSuccess(
      "Your account data PDF has been downloaded successfully."
    );

  } catch (error) {
    setManagementError(
      error.message || "Unable to export account data."
    );
  } finally {
    setExportLoading(false);
  }
};

const handleDeleteAccount = async () => {
  try {
    setDeleteLoading(true);
    setDeleteError("");

    await deleteMyAccount();

    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");

    setShowDeleteModal(false);

    navigate("/login", { replace: true });
  } catch (error) {
    setDeleteError(
      error.message || "Unable to delete your account."
    );
  } finally {
    setDeleteLoading(false);
  }
};

  return (
    <CandidateSectionPage
      title="Account"
      description="Manage your account preferences and settings."
    >
      <div className="candidate-account-layout">

        {/* Settings Navigation */}
        <div className="candidate-account-sidebar">
          <div className="candidate-account-sidebar-heading">
            <h3>Account Settings</h3>
            <p>Manage your preferences</p>
          </div>

          <div className="candidate-account-nav">
            {sections.map((section) => (
              <button
                key={section.id}
                type="button"
                className={`candidate-account-nav-item ${
                  activeSection === section.id ? "active" : ""
                }`}
                onClick={() => {
                  setActiveSection(section.id);
                  setError("");
                  setSuccess("");
                }}
              >
                <span>{section.icon}</span>
                <span>{section.title}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Settings Content */}
        <div className="candidate-account-content">
          <div className="candidate-section-panel-heading">
            <div>
              <h3>{selectedSection.title}</h3>
              <p>{selectedSection.description}</p>
            </div>
          </div>

          {activeSection === "security" ? (
            <div className="candidate-account-settings-body">
              <div className="candidate-account-form-heading">
                <h4>Change Password</h4>
                <p>
                  Update your password to keep your account secure.
                </p>
              </div>

              <form
                className="candidate-account-form"
                onSubmit={handleChangePassword}
              >
                <div className="candidate-account-field">
                  <label>Current Password</label>
                  <input
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter current password"
                    autoComplete="current-password"
                    required
                    maxLength={128}
                    disabled={loading}
                  />
                </div>

                <div className="candidate-account-field">
                  <label>New Password</label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new password"
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={128}
                    required
                    disabled={loading}
                  />
                </div>

                <div className="candidate-account-field">
                  <label>Confirm New Password</label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm new password"
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={128}
                    required
                    disabled={loading}
                  />
                </div>

                {error && (
                  <div className="candidate-account-error">
                    {error}
                  </div>
                )}

                {success && (
                  <div className="candidate-account-success">
                    {success}
                  </div>
                )}

                <button
                  type="submit"
                  className="candidate-account-submit"
                  disabled={loading}
                >
                  {loading ? "Updating..." : "Update Password"}
                </button>
              </form>
            </div>
         ) : activeSection === "privacy" ? (
  <div className="candidate-account-settings-body">

    <div className="candidate-account-form-heading">
      <h4>Profile Privacy</h4>
      <p>
        Control how companies and recruiters can view your profile.
      </p>
    </div>

    {privacyLoading ? (
      <div className="candidate-account-placeholder">
        Loading privacy settings...
      </div>
    ) : (
      <form
        className="candidate-account-form"
        onSubmit={handleSavePrivacySettings}
      >

        {/* Profile Visibility */}
        <div className="candidate-account-privacy-option">
          <div>
            <h4>Profile Visibility</h4>
            <p>
              Choose whether your candidate profile is publicly visible.
            </p>
          </div>

          <select
            value={profileVisibility}
            onChange={(e) => setProfileVisibility(e.target.value)}
            disabled={privacySaving}
          >
            <option value="Public">Public</option>
            <option value="Private">Private</option>
          </select>
        </div>

        {/* Contact Information */}
        <div className="candidate-account-privacy-option">
          <div>
            <h4>Show Contact Information</h4>
            <p>
              Allow your phone number and contact email to appear on
              your public profile.
            </p>
          </div>

          <label className="candidate-account-toggle">
            <input
              type="checkbox"
              checked={showContactInformation}
              onChange={(e) =>
                setShowContactInformation(e.target.checked)
              }
              disabled={privacySaving}
            />
            <span></span>
          </label>
        </div>

        {/* Resume Visibility */}
        <div className="candidate-account-privacy-option">
          <div>
            <h4>Show Resume</h4>
            <p>
              Allow visitors to view your resume on your public profile.
            </p>
          </div>

          <label className="candidate-account-toggle">
            <input
              type="checkbox"
              checked={showResume}
              onChange={(e) => setShowResume(e.target.checked)}
              disabled={privacySaving}
            />
            <span></span>
          </label>
        </div>

        {privacyError && (
          <div className="candidate-account-error">
            {privacyError}
          </div>
        )}

        {privacySuccess && (
          <div className="candidate-account-success">
            {privacySuccess}
          </div>
        )}

        <button
          type="submit"
          className="candidate-account-submit"
          disabled={privacySaving}
        >
          {privacySaving ? "Saving..." : "Save Privacy Settings"}
        </button>

      </form>
    )}

  </div>

) : activeSection === "notifications" ? (
  <div className="candidate-account-settings-body">

    <div className="candidate-account-form-heading">
      <h4>Notification Preferences</h4>
      <p>Choose which notifications you want to receive.</p>
    </div>

    {notificationLoading ? (
      <div className="candidate-account-placeholder">
        Loading notification settings...
      </div>
    ) : (
      <div className="candidate-account-form">

        {[
          {
            key: "applicationUpdates",
            title: "Application Updates",
            description: "Receive updates about your job applications.",
          },
          {
            key: "jobRecommendations",
            title: "Job Recommendations",
            description: "Get notifications about relevant job opportunities.",
          },
          {
            key: "companyMessages",
            title: "Company Messages",
            description: "Get notified when companies message you.",
          },
          {
            key: "emailNotifications",
            title: "Email Notifications",
            description: "Receive eligible notifications through email.",
          },
          {
            key: "platformAnnouncements",
            title: "Platform Announcements",
            description: "Stay informed about important HHS announcements.",
          },
        ].map((item) => (
          <div
            className="candidate-account-privacy-option"
            key={item.key}
          >
            <div>
              <h4>{item.title}</h4>
              <p>{item.description}</p>
            </div>

            <label className="candidate-account-toggle">
              <input
                type="checkbox"
                checked={notificationSettings[item.key]}
                onChange={(e) =>
                  setNotificationSettings((previous) => ({
                    ...previous,
                    [item.key]: e.target.checked,
                  }))
                }
                disabled={notificationSaving}
              />
              <span></span>
            </label>
          </div>
        ))}

        {notificationError && (
          <div className="candidate-account-error">
            {notificationError}
          </div>
        )}

        {notificationSuccess && (
          <div className="candidate-account-success">
            {notificationSuccess}
          </div>
        )}

        <button
          type="button"
          className="candidate-account-submit"
          onClick={handleSaveNotificationSettings}
          disabled={notificationSaving}
        >
          {notificationSaving ? "Saving..." : "Save Notification Settings"}
        </button>

      </div>
    )}
  </div>
) : activeSection === "management" ? (
  <div className="candidate-account-settings-body">

    <div className="candidate-account-form-heading">
      <h4>Account Management</h4>
      <p>
        Manage your account data and account-related actions.
      </p>
    </div>

    {/* Export My Data */}
    <div className="candidate-account-privacy-option">
      <div>
        <h4>Export My Data</h4>
        <p>
          Download your account and candidate profile information
          as a PDF file.
        </p>
      </div>

      <button
        type="button"
        className="candidate-account-submit"
        onClick={handleExportMyData}
        disabled={exportLoading}
      >
        {exportLoading ? "Preparing PDF..." : "Download PDF"}
      </button>
    </div>

    {/* Management Messages */}
    {managementError && (
      <div className="candidate-account-error">
        {managementError}
      </div>
    )}

    {managementSuccess && (
      <div className="candidate-account-success">
        {managementSuccess}
      </div>
    )}

   {/* Delete Account */}
<div className="candidate-account-privacy-option">
  <div>
    <h4>Delete Account</h4>
    <p>
      Permanently delete your HHS account and personal profile
      information. Your job applications and messages will be preserved
      with personal information anonymized.
    </p>
  </div>

  <button
    type="button"
    className="candidate-account-submit"
    onClick={() => {
      setDeleteError("");
      setShowDeleteModal(true);
    }}
    disabled={deleteLoading}
  >
    Delete Account
  </button>
</div>


{/* Delete Confirmation Modal */}
{showDeleteModal && (
  <div className="candidate-delete-overlay">
    <div
      className="candidate-delete-modal"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="delete-account-title"
      aria-describedby="delete-account-description"
    >
      <div className="candidate-delete-icon">
        <span>!</span>
      </div>

      <h3 id="delete-account-title">Delete Your Account?</h3>

      <p id="delete-account-description">
        Are you sure you want to permanently delete your HHS account?
        Your personal profile information will be deleted or anonymized.
        Job applications and company messages will be preserved.
        This action cannot be undone.
      </p>

      {deleteError && (
        <div className="candidate-account-error">
          {deleteError}
        </div>
      )}

      <div className="candidate-delete-actions">
        <button
          type="button"
          className="candidate-delete-cancel"
          onClick={() => setShowDeleteModal(false)}
          disabled={deleteLoading}
        >
          Cancel
        </button>

        <button
          type="button"
          className="candidate-delete-confirm"
          onClick={handleDeleteAccount}
          disabled={deleteLoading}
        >
          {deleteLoading ? "Deleting..." : "Yes, Delete My Account"}
        </button>
      </div>
    </div>
  </div>
)}


  </div>
) : null}


        </div>

      </div>
    </CandidateSectionPage>
  );
}

export default CandidateAccountPage;
