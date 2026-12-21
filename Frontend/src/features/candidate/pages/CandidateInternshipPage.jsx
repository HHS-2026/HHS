import { useEffect, useState } from "react";

import {
  getMyInternshipRequests,
  getMyInternships,
  requestInternship,
} from "../services/candidateInternshipService";

const CandidateInternshipPage = () => {
  const [requests, setRequests] = useState([]);
  const [internships, setInternships] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadInternshipData = async () => {
    try {
      setLoading(true);
      setError("");

      const [requestData, internshipData] = await Promise.all([
        getMyInternshipRequests(),
        getMyInternships(),
      ]);

      setRequests(requestData.requests || []);
      setInternships(internshipData.internships || []);
    } catch (err) {
      setError(err.message || "Unable to load internship information.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInternshipData();
  }, []);

  const handleRequestInternship = async () => {
    try {
      setSubmitting(true);
      setError("");
      setSuccess("");

      const result = await requestInternship();

      setSuccess(
        result.message || "Your internship request has been submitted."
      );

      await loadInternshipData();
    } catch (err) {
      setError(err.message || "Unable to submit internship request.");
    } finally {
      setSubmitting(false);
    }
  };

  const hasPendingRequest = requests.some(
    (request) =>
      request.status === "Pending" || request.status === "Processing"
  );

  const hasApprovedRequest = requests.some(
    (request) => request.status === "Approved"
  );

  if (loading) {
    return (
      <div className="candidate-internship-page">
        <p>Loading internship information...</p>
      </div>
    );
  }

  return (
    <div className="candidate-internship-page">
      <div className="candidate-internship-heading">
        <h1>My Internship</h1>
        <p>Request and manage your HHS internship.</p>
      </div>

      {error && <p className="candidate-internship-error">{error}</p>}

      {success && (
        <p className="candidate-internship-success">{success}</p>
      )}

      <section className="candidate-internship-request-section">
        <h2>Internship Request</h2>

        {hasPendingRequest ? (
          <p>Your internship request is currently being reviewed.</p>
        ) : hasApprovedRequest ? (
          <p>Your internship request has been approved.</p>
        ) : (
          <>
            <p>
              You can request an internship through your active subscription.
              HHS Admin will review your request.
            </p>

            <button
              type="button"
              onClick={handleRequestInternship}
              disabled={submitting}
            >
              {submitting ? "Submitting..." : "Request Internship"}
            </button>
          </>
        )}
      </section>

      <section className="candidate-internship-requests">
        <h2>Request History</h2>

        {requests.length === 0 ? (
          <p>You have not submitted an internship request yet.</p>
        ) : (
          requests.map((request) => (
            <div
              className="candidate-internship-request-card"
              key={request._id}
            >
              <h3>Internship Request</h3>

              <p>
                Status: <strong>{request.status}</strong>
              </p>

              {request.adminResponse?.message && (
                <p>
                  Admin Response: {request.adminResponse.message}
                </p>
              )}

              <p>
                Requested on:{" "}
                {new Date(request.createdAt).toLocaleDateString()}
              </p>
            </div>
          ))
        )}
      </section>

      <section className="candidate-internship-list">
        <h2>My Internships</h2>

        {internships.length === 0 ? (
          <p>No internship has been assigned to you yet.</p>
        ) : (
          internships.map((internship) => (
            <div
              className="candidate-internship-card"
              key={internship._id}
            >
              <h3>{internship.title}</h3>

              {internship.department && (
                <p>Department: {internship.department}</p>
              )}

              <p>{internship.description}</p>
              <p>Duration: {internship.durationDays} days</p>
              <p>Work Mode: {internship.workMode}</p>
              <p>Status: {internship.status}</p>

              <p>
                Start Date:{" "}
                {new Date(internship.startDate).toLocaleDateString()}
              </p>

              <p>
                End Date:{" "}
                {new Date(internship.endDate).toLocaleDateString()}
              </p>

              {internship.instructions && (
                <p>Instructions: {internship.instructions}</p>
              )}
            </div>
          ))
        )}
      </section>
    </div>
  );
};

export default CandidateInternshipPage;