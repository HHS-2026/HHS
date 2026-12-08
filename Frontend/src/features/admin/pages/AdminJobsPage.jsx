
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import "./AdminJobsPage.css";

import AdminSidebar from "../components/AdminSidebar";
import AdminHeader from "../components/AdminHeader";
import { getAllJobs } from "../services/adminService";

function AdminJobsPage() {
  const navigate = useNavigate();

  const [jobs, setJobs] = useState([]);
  const [stats, setStats] = useState({
    totalJobs: 0,
    publishedJobs: 0,
    draftJobs: 0,
    closedJobs: 0,
  });

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    const fetchJobs = async () => {
      try {
        setLoading(true);
        setError("");

        const params = {
          search: search.trim(),
          page: 1,
          limit: 100,
        };

        if (status !== "All") {
          params.status = status;
        }

        const result = await getAllJobs(params);

        if (!isMounted) return;

        setJobs(result.data || []);

        setStats(
          result.stats || {
            totalJobs: 0,
            publishedJobs: 0,
            draftJobs: 0,
            closedJobs: 0,
          }
        );
      } catch (err) {
        if (isMounted) {
          setError(err.message || "Unable to fetch jobs.");
          setJobs([]);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchJobs();

    return () => {
      isMounted = false;
    };
  }, [search, status]);

  const formatDate = (date) => {
    if (!date) return "—";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "—";

    return parsedDate.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const getCompanyName = (company) => {
    return (
      company?.brandName ||
      company?.legalName ||
      "Company not available"
    );
  };

  const getJobLocation = (location) => {
    if (!location) return "Not specified";

    return [location.city, location.country]
      .filter(Boolean)
      .join(", ") || "Not specified";
  };

  const statCards = useMemo(
    () => [
      ["Total Jobs", stats.totalJobs],
      ["Published Jobs", stats.publishedJobs],
      ["Draft Jobs", stats.draftJobs],
      ["Closed Jobs", stats.closedJobs],
    ],
    [stats]
  );

  return (
    <div className="admin-dashboard admin-jobs-page">
      <AdminSidebar />

      <main className="admin-main">
        <AdminHeader />

        <section className="admin-page-heading">
          <div>
            <p>ADMIN MANAGEMENT</p>
            <h1>Job Management</h1>
            <span>
              View and manage job postings submitted by registered companies.
            </span>
          </div>
        </section>

        {/* Job Statistics */}
        <section className="admin-stats-grid">
          {statCards.map(([title, value]) => (
            <div className="admin-stat-card" key={title}>
              <p>{title}</p>
              <h3>{value}</h3>
              <span>Job records</span>
            </div>
          ))}
        </section>

        {/* Jobs Listing */}
        <section className="admin-jobs-section">
          <div className="admin-section-heading">
            <h2>All Job Postings</h2>
            <span>Company job records</span>
          </div>

          <div className="admin-jobs-toolbar">
            <input
              type="search"
              placeholder="Search job title, company or location..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="All">All Status</option>
              <option value="Published">Published</option>
              <option value="Draft">Draft</option>
              <option value="Closed">Closed</option>
            </select>
          </div>

          {error && (
            <div className="admin-error-message">
              {error}
            </div>
          )}

          <div className="admin-jobs-table-wrapper">
            <table className="admin-jobs-table">
              <thead>
                <tr>
                  <th>Job Title</th>
                  <th>Company</th>
                  <th>Location</th>
                  <th>Employment</th>
                  <th>Posted Date</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="7" className="admin-empty-state">
                      Loading jobs...
                    </td>
                  </tr>
                ) : jobs.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="admin-empty-state">
                      No job records found.
                    </td>
                  </tr>
                ) : (
                  jobs.map((job) => (
                    <tr key={job._id}>
                      <td>{job.title || "Untitled Job"}</td>

                      <td>{getCompanyName(job.company)}</td>

                      <td>{getJobLocation(job.location)}</td>

                      <td>{job.employmentType || "—"}</td>

                      <td>{formatDate(job.createdAt)}</td>

                      <td>
                        <span
                          className={`admin-job-status ${(job.status || "").toLowerCase()}`}
                        >
                          {job.status || "Unknown"}
                        </span>
                      </td>

                      <td>
                        <button
                          type="button"
                          className="admin-job-view-btn"
                          onClick={() =>
                            navigate(`/admin/jobs/${job._id}`)
                          }
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}

export default AdminJobsPage;
