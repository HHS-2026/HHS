
import { useEffect, useState } from "react";

import {
  getMyRecommendations,
  respondToRecommendation,
  updateRecommendationVisibility,
  removeRecommendation,
} from "../../../shared/recommendations/services/recommendationService";

import "../styles/CandidateRecommendationsPage.css";

const CandidateRecommendationsPage = () => {
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [confirmRemove, setConfirmRemove] = useState(null);

  const fetchRecommendations = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getMyRecommendations();

      setRecommendations(response.data?.recommendations || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load your recommendations."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecommendations();
  }, []);

  const formatDate = (date) => {
    if (!date) return "Not available";

    return new Date(date).toLocaleDateString("en-PK", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const getStatusClass = (status) => {
    return (status || "Pending").toLowerCase();
  };

  const handleResponse = async (recommendationId, decision) => {
    try {
      setActionLoadingId(recommendationId);
      setActionError("");

      await respondToRecommendation(recommendationId, decision);

      setRecommendations((previous) =>
        previous.map((recommendation) =>
          recommendation._id === recommendationId
            ? {
                ...recommendation,
                status: decision,
                isPublic: decision === "Approved",
                candidateRespondedAt: new Date().toISOString(),
              }
            : recommendation
        )
      );
    } catch (err) {
      setActionError(
        err.response?.data?.message ||
          err.message ||
          "Unable to update this recommendation."
      );
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleVisibility = async (recommendationId, isPublic) => {
    try {
      setActionLoadingId(recommendationId);
      setActionError("");

      await updateRecommendationVisibility(recommendationId, isPublic);

      setRecommendations((previous) =>
        previous.map((recommendation) =>
          recommendation._id === recommendationId
            ? {
                ...recommendation,
                status: isPublic ? "Approved" : "Hidden",
                isPublic,
              }
            : recommendation
        )
      );
    } catch (err) {
      setActionError(
        err.response?.data?.message ||
          err.message ||
          "Unable to update recommendation visibility."
      );
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleRemove = async () => {
    if (!confirmRemove) return;

    const recommendationId = confirmRemove;

    try {
      setActionLoadingId(recommendationId);
      setActionError("");

      await removeRecommendation(recommendationId);

      setRecommendations((previous) =>
        previous.filter(
          (recommendation) => recommendation._id !== recommendationId
        )
      );

      setConfirmRemove(null);
    } catch (err) {
      setActionError(
        err.response?.data?.message ||
          err.message ||
          "Unable to remove this recommendation."
      );
    } finally {
      setActionLoadingId(null);
    }
  };

  const getCompanyName = (recommendation) => {
    const company = recommendation.company || {};

    return (
      company.brandName ||
      company.legalName ||
      "Company"
    );
  };

  const pendingCount = recommendations.filter(
    (item) => item.status === "Pending"
  ).length;

  const approvedCount = recommendations.filter(
    (item) => item.status === "Approved" && item.isPublic
  ).length;

  return (
    <div className="candidate-recommendations-page">
      <div className="candidate-recommendations-heading">
        <div>
          <span className="candidate-page-eyebrow">
            PROFESSIONAL REPUTATION
          </span>

          <h1>My Recommendations</h1>

          <p>
            Review recommendations from companies and control
            which approved recommendations appear on your public profile.
          </p>
        </div>

        <div className="recommendations-count">
          <strong>{recommendations.length}</strong>
          <span>Total Recommendations</span>
        </div>
      </div>

      <div className="recommendation-summary">
        <div className="recommendation-summary-card">
          <span>Pending Approval</span>
          <strong>{pendingCount}</strong>
        </div>

        <div className="recommendation-summary-card">
          <span>Public Recommendations</span>
          <strong>{approvedCount}</strong>
        </div>

        <div className="recommendation-summary-card">
          <span>Total Received</span>
          <strong>{recommendations.length}</strong>
        </div>
      </div>

      {actionError && (
        <div className="recommendation-action-error">
          {actionError}
        </div>
      )}

      {loading ? (
        <div className="recommendations-state">
          Loading your recommendations...
        </div>
      ) : error ? (
        <div className="recommendations-state recommendations-error">
          <p>{error}</p>

          <button type="button" onClick={fetchRecommendations}>
            Try Again
          </button>
        </div>
      ) : recommendations.length === 0 ? (
        <div className="recommendations-state">
          <h3>No recommendations yet</h3>

          <p>
            Recommendations submitted by companies will appear here
            for your review.
          </p>
        </div>
      ) : (
        <div className="candidate-recommendations-list">
          {recommendations.map((recommendation) => {
            const status = recommendation.status || "Pending";
            const isBusy = actionLoadingId === recommendation._id;

            return (
              <article
                className="candidate-recommendation-card"
                key={recommendation._id}
              >
                <div className="candidate-recommendation-top">
                  <div>
                    <span className="recommendation-card-eyebrow">
                      PROFESSIONAL RECOMMENDATION
                    </span>

                    <h2>{getCompanyName(recommendation)}</h2>

                    <p className="recommendation-relationship">
                      {recommendation.relationship || "Professional relationship"}
                    </p>
                  </div>

                  <span
                    className={`recommendation-status ${getStatusClass(status)}`}
                  >
                    {status}
                  </span>
                </div>

                <div className="recommendation-message">
                  <p>{recommendation.message}</p>
                </div>

                <div className="recommendation-card-meta">
                  <span>
                    Received on {formatDate(recommendation.createdAt)}
                  </span>

                  {recommendation.candidateRespondedAt && (
                    <span>
                      Responded on{" "}
                      {formatDate(recommendation.candidateRespondedAt)}
                    </span>
                  )}
                </div>

                {status === "Pending" && (
                  <div className="recommendation-actions">
                    <p>
                      This recommendation will only appear on your public
                      profile if you approve it.
                    </p>

                    <div className="recommendation-action-buttons">
                      <button
                        type="button"
                        className="recommendation-approve-btn"
                        disabled={isBusy}
                        onClick={() =>
                          handleResponse(recommendation._id, "Approved")
                        }
                      >
                        {isBusy ? "Please wait..." : "Approve"}
                      </button>

                      <button
                        type="button"
                        className="recommendation-reject-btn"
                        disabled={isBusy}
                        onClick={() =>
                          handleResponse(recommendation._id, "Rejected")
                        }
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                )}

                {status === "Approved" && (
                  <div className="recommendation-actions">
                    <p>
                      {recommendation.isPublic
                        ? "This recommendation is visible on your public profile."
                        : "This recommendation is approved but currently hidden."}
                    </p>

                    <div className="recommendation-action-buttons">
                      <button
                        type="button"
                        className="recommendation-secondary-btn"
                        disabled={isBusy}
                        onClick={() =>
                          handleVisibility(recommendation._id, false)
                        }
                      >
                        Hide from Profile
                      </button>

                      <button
                        type="button"
                        className="recommendation-remove-btn"
                        disabled={isBusy}
                        onClick={() => setConfirmRemove(recommendation._id)}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                )}

                {status === "Hidden" && (
                  <div className="recommendation-actions">
                    <p>
                      This approved recommendation is hidden from your
                      public profile.
                    </p>

                    <div className="recommendation-action-buttons">
                      <button
                        type="button"
                        className="recommendation-approve-btn"
                        disabled={isBusy}
                        onClick={() =>
                          handleVisibility(recommendation._id, true)
                        }
                      >
                        Restore to Profile
                      </button>

                      <button
                        type="button"
                        className="recommendation-remove-btn"
                        disabled={isBusy}
                        onClick={() => setConfirmRemove(recommendation._id)}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                )}

                {status === "Rejected" && (
                  <div className="recommendation-actions">
                    <p>
                      You rejected this recommendation. It will not appear
                      on your public profile.
                    </p>

                    <div className="recommendation-action-buttons">
                      <button
                        type="button"
                        className="recommendation-remove-btn"
                        disabled={isBusy}
                        onClick={() => setConfirmRemove(recommendation._id)}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {confirmRemove && (
        <div className="recommendation-confirm-overlay">
          <div
            className="recommendation-confirm-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="remove-recommendation-title"
          >
            <h3 id="remove-recommendation-title">
              Remove Recommendation?
            </h3>

            <p>
              This recommendation will be removed from your recommendations
              list and will no longer appear on your public profile.
            </p>

            <div className="recommendation-confirm-actions">
              <button
                type="button"
                className="recommendation-cancel-btn"
                disabled={actionLoadingId === confirmRemove}
                onClick={() => setConfirmRemove(null)}
              >
                Cancel
              </button>

              <button
                type="button"
                className="recommendation-remove-btn"
                disabled={actionLoadingId === confirmRemove}
                onClick={handleRemove}
              >
                {actionLoadingId === confirmRemove
                  ? "Removing..."
                  : "Yes, Remove"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CandidateRecommendationsPage;
