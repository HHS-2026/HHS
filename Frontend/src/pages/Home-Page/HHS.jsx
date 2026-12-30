import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import useScrollReveal from '../../hooks/useScrollReveal.js'
import './HHS.css'
import Navbar from '../../components/Navbar.jsx'
import Footer from '../../components/Footer.jsx'
import { ROUTES } from '../../routes.js'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'

const getCompanyInitials = (name = '') => {
  const words = String(name || '').trim().split(/\s+/).filter(Boolean)
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase()
  }
  return (words[0]?.slice(0, 2) || 'CO').toUpperCase()
}

const formatJobLocation = (job) => {
  const city = job?.location?.city?.trim()
  const country = job?.location?.country?.trim()
  if (city && country) return `${city}, ${country}`
  if (city || country) return city || country
  if (job?.workMode === 'Remote') return 'Remote'
  return job?.workMode || 'On-site'
}

const formatJobSalary = (salary) => {
  if (!salary) return 'Competitive'
  const { min, max, currency = 'PKR', period = 'Monthly', isNegotiable } = salary
  const fmt = (n) => Number(n).toLocaleString()
  if (min != null && max != null) {
    return `${currency} ${fmt(min)}–${fmt(max)} / ${period}`
  }
  if (min != null) return `From ${currency} ${fmt(min)} / ${period}`
  if (max != null) return `Up to ${currency} ${fmt(max)} / ${period}`
  return isNegotiable ? 'Negotiable' : 'Competitive'
}

const HERO_SEARCH_TAGS = [
  'UI/UX Design',
  'Software Engineer',
  'Product Manager',
  'Data Science',
  'Marketing',
  'Web Development',
  'App Development',
]

const HHS = () => {
  useScrollReveal('.fade-up')
  const navigate = useNavigate()

  const [latestJobs, setLatestJobs] = useState([])
  const [jobsLoading, setJobsLoading] = useState(true)
  const [jobsTotal, setJobsTotal] = useState(0)
  const [searchInput, setSearchInput] = useState('')
  const [locationInput, setLocationInput] = useState('')
  const [activeSearch, setActiveSearch] = useState('')
  const [activeLocation, setActiveLocation] = useState('')

  const fetchPublicJobs = useCallback(async ({ search = '', location = '' } = {}) => {
    try {
      setJobsLoading(true)
      const params = new URLSearchParams({ limit: '6' })
      if (search.trim()) params.set('search', search.trim())
      if (location.trim()) params.set('location', location.trim())

      const response = await fetch(`${API_URL}/jobs/public?${params.toString()}`)
      const result = await response.json().catch(() => ({}))
      const jobs = Array.isArray(result?.data?.jobs) ? result.data.jobs : []
      const total = Number(result?.data?.pagination?.total ?? jobs.length)

      setLatestJobs(jobs)
      setJobsTotal(total)
    } catch {
      setLatestJobs([])
      setJobsTotal(0)
    } finally {
      setJobsLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchPublicJobs()
  }, [fetchPublicJobs])

  const scrollToJobsSection = () => {
    const el = document.getElementById('jobs')
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    const nextSearch = searchInput.trim()
    const nextLocation = locationInput.trim()
    setActiveSearch(nextSearch)
    setActiveLocation(nextLocation)
    fetchPublicJobs({ search: nextSearch, location: nextLocation })
    scrollToJobsSection()
  }

  const handleTagClick = (tag) => {
    setSearchInput(tag)
    setActiveSearch(tag)
    setActiveLocation(locationInput.trim())
    fetchPublicJobs({ search: tag, location: locationInput.trim() })
    scrollToJobsSection()
  }

  const handleClearSearch = () => {
    setSearchInput('')
    setLocationInput('')
    setActiveSearch('')
    setActiveLocation('')
    fetchPublicJobs({ search: '', location: '' })
  }

  const hasActiveFilter = Boolean(activeSearch || activeLocation)

  const handleCompanyJobsAction = (e) => {
    e?.preventDefault()
    const token = sessionStorage.getItem('token')
    let role = null
    try {
      const rawUser = sessionStorage.getItem('user')
      role = rawUser ? JSON.parse(rawUser)?.role?.toLowerCase() : null
    } catch {
      role = null
    }

    if (token && role === 'company') {
      navigate(ROUTES.companyJobs)
      return
    }

    navigate(ROUTES.signup, {
      state: {
        redirectTo: ROUTES.companyJobs,
      },
    })
  }

  return (
    <div className="hhs-home-page">
      <Navbar />
      <section className="hero">
        <div className="container">
          <div className="hero-layout">
            <div className="hero-content">
              <p className="hero-eyebrow">
                <i className="fas fa-bolt me-2" />The Future of Talent Acquisition
              </p>
              <h1 className="hero-title">
                Find Your
                <br />
                <span>Dream Job</span>
                <br />
                Today.
              </h1>
              <p className="hero-sub">
                Connect with top employers and discover thousands of opportunities tailored to your skills and ambitions. Your career breakthrough starts here.
              </p>

              <form className="search-wrapper" onSubmit={handleSearchSubmit}>
                <div className="search-input-group">
                  <svg className="search-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <circle cx="10.8" cy="10.8" r="6.3" />
                    <path d="m15.4 15.4 4.1 4.1" />
                  </svg>
                  <label className="search-field-label" htmlFor="home-job-search">What are you looking for?</label>
                  <input
                    id="home-job-search"
                    type="search"
                    className="search-input"
                    name="search"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Job title, skill, or company"
                    aria-label="Job title, skill, or company"
                  />
                </div>
                <div className="search-divider" />
                <div className="search-input-group">
                  <svg className="search-icon search-icon-location" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M19 10.1c0 5-7 10.4-7 10.4S5 15.1 5 10.1a7 7 0 1 1 14 0Z" />
                    <circle cx="12" cy="10" r="2.2" />
                  </svg>
                  <label className="search-field-label" htmlFor="home-location-search">Where?</label>
                  <input
                    id="home-location-search"
                    type="text"
                    className="search-input"
                    name="location"
                    value={locationInput}
                    onChange={(e) => setLocationInput(e.target.value)}
                    placeholder="City, state, or remote"
                    aria-label="City, state, or remote"
                    autoComplete="address-level2"
                  />
                </div>
                <button className="btn-search" type="submit">
                  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <circle cx="10.8" cy="10.8" r="6.3" />
                    <path d="m15.4 15.4 4.1 4.1" />
                  </svg>
                  Search jobs
                </button>
              </form>

              <div className="hero-tags">
                {HERO_SEARCH_TAGS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    className="tag"
                    onClick={() => handleTagClick(tag)}
                    style={{
                      cursor: 'pointer',
                      borderColor:
                        activeSearch.toLowerCase() === tag.toLowerCase()
                          ? '#3ddc84'
                          : undefined,
                    }}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>

            <div className="hero-side">
              <div className="hero-panel">
                <div className="hero-panel-heading">
                  <span className="hero-panel-mark" aria-hidden="true">H</span>
                  <span>
                    <strong>HHS at a glance</strong>
                    <small>Built for better matches</small>
                  </span>
                  <span className="hero-panel-live"><i /> LIVE</span>
                </div>
                <div className="stat-item">
                  <div className="stat-num">10K+</div>
                  <div className="stat-label">Active Job Listings</div>
                </div>
                <div className="stat-item">
                  <div className="stat-num">4.5K</div>
                  <div className="stat-label">Companies Hiring</div>
                </div>
                <div className="stat-item">
                  <div className="stat-num">96%</div>
                  <div className="stat-label">Placement Success</div>
                </div>
                <div className="stat-item">
                  <div className="stat-num">110+</div>
                  <div className="stat-label">Countries Covered</div>
                </div>
              </div>

              <div className="floating-badge">
                <div className="badge-icon">
                  <i className="fas fa-check" />
                </div>
                <div>
                  <div className="badge-text-main">New Match!</div>
                  <div className="badge-text-sub">Senior Dev — Google</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="services-section" id="services">
        <div className="container">
          <div className="services-intro fade-up">
            <p className="section-label">
              <i className="fas fa-layer-group me-2" />What We Offer
            </p>
            <h2 className="section-title">Our Services</h2>
            <p className="services-intro-desc">
              Practical support for candidates, and a clearer path to prepared talent for companies.
            </p>
          </div>
          <div className="services-grid">
            <article className="service-card fade-up">
              <div className="service-icon text-dark" aria-hidden="true">
                <i className="fas fa-users " />
              </div>
              <h3 className="service-title">For Candidates</h3>
              <p className="service-desc">
                Build momentum with a supportive group, practical projects, and focused interview preparation.
              </p>
              <h4 className="service-subtitle">Learn, build, and get noticed</h4>
              <ul className="service-list">
                <li>Learn and stay accountable with peers</li>
                <li>Build real projects and practice interviews</li>
                <li>Complete optional technical tasks</li>
                <li>Showcase verified skills from beginner to job-ready</li>
              </ul>
            </article>
            <article className="service-card fade-up">
              <div className="service-icon" aria-hidden="true">
                <i className="fas fa-chart-line" />
              </div>
              <h3 className="service-title">For Companies</h3>
              <p className="service-desc">
                Meet promising students and graduates who are screened, assessed, and prepared before they are recommended.
              </p>
              <h4 className="service-subtitle">A stronger candidate shortlist</h4>
              <ul className="service-list">
                <li>Access pre-screened, pre-evaluated candidates</li>
                <li>Review skills and verified project portfolios</li>
                <li>See collaboration and communication assessments</li>
                <li>Spend less time sourcing and more time interviewing</li>
              </ul>
            </article>
          </div>
        </div>
      </section>

      <section className="jobs-section" id="jobs">
        <div className="container">
          <div className="row align-items-center mb-5">
            <div className="col-lg-7 fade-up">
              <p className="section-label">
                <i className="fas fa-briefcase me-2" />
                {hasActiveFilter ? 'Search Results' : 'Latest Openings'}
              </p>
              <h2 className="section-title">
                {hasActiveFilter ? `Matching Jobs (${jobsTotal})` : 'Featured Jobs'}
              </h2>
              {hasActiveFilter && (
                <p style={{ color: '#9ca3af', fontSize: '0.9rem', marginTop: '0.35rem', marginBottom: 0 }}>
                  Showing results
                  {activeSearch ? ` for "${activeSearch}"` : ''}
                  {activeLocation ? ` in "${activeLocation}"` : ''}
                  {' · '}
                  <button
                    type="button"
                    onClick={handleClearSearch}
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      color: '#3ddc84',
                      cursor: 'pointer',
                      textDecoration: 'underline',
                      fontSize: 'inherit',
                    }}
                  >
                    Clear search
                  </button>
                </p>
              )}
            </div>
            <div className="col-lg-5 text-lg-end mt-3 mt-lg-0 fade-up">
              <Link
                to={ROUTES.companyJobs}
                className="btn-apply btn-browse"
                onClick={handleCompanyJobsAction}
              >
                Browse All Jobs <i className="fas fa-arrow-right ms-1" />
              </Link>
            </div>
          </div>
          {jobsLoading ? (
            <p style={{ color: '#9ca3af', textAlign: 'center', padding: '2rem 0' }}>
              Loading latest jobs...
            </p>
          ) : latestJobs.length === 0 ? (
            <div style={{ color: '#9ca3af', textAlign: 'center', padding: '2rem 0' }}>
              <p style={{ marginBottom: hasActiveFilter ? '0.75rem' : 0 }}>
                {hasActiveFilter
                  ? 'No jobs found matching your search.'
                  : 'No jobs posted yet.'}
              </p>
              {hasActiveFilter && (
                <button
                  type="button"
                  className="btn-apply btn-browse"
                  onClick={handleClearSearch}
                >
                  Clear Search
                </button>
              )}
            </div>
          ) : (
            <div className="jobs-grid">
              {latestJobs.map((job) => {
                const companyName =
                  job.company?.brandName ||
                  job.company?.legalName ||
                  'Company'
                const initials = getCompanyInitials(companyName)
                const locationText = formatJobLocation(job)
                const salaryText = formatJobSalary(job.salary)

                return (
                  <div key={job._id}>
                    <div className="job-card">
                      <div className="d-flex align-items-center gap-3 mb-3">
                        <div className="company-logo">{initials}</div>
                        <div>
                          <div className="job-title">{job.title}</div>
                          <div className="job-company">
                            {companyName} • {locationText}
                          </div>
                        </div>
                      </div>
                      <div className="d-flex flex-wrap gap-2 mb-3">
                        {job.employmentType && (
                          <span
                            className={`job-badge ${
                              job.employmentType === 'Full-time'
                                ? 'badge-full'
                                : 'badge-part'
                            }`}
                          >
                            {job.employmentType}
                          </span>
                        )}
                        {job.workMode && (
                          <span
                            className={`job-badge ${
                              job.workMode === 'Remote'
                                ? 'badge-remote'
                                : 'badge-full'
                            }`}
                          >
                            {job.workMode}
                          </span>
                        )}
                      </div>
                      <div className="d-flex align-items-center justify-content-between">
                        <span className="job-salary">{salaryText}</span>
                        <Link
                          to={ROUTES.companyJobs}
                          className="btn-apply"
                          onClick={handleCompanyJobsAction}
                        >
                          Apply
                        </Link>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </section>

      <section className="about-section" id="about">
        <div className="container">
          <div className="about-wrapper">
            <div className="about-image fade-up">
              <div className="about-img-placeholder">
                <i className="fas fa-handshake" style={{ fontSize: '5rem', color: 'rgba(250, 250, 250, 0.682)', position: 'relative', zIndex: 1 }} />
                <div className="about-big-text">HHS</div>
              </div>
            </div>
            <div className="about-content fade-up">
              <p className="section-label" style={{ color: '#ffffff' }}>
                <i className="fas fa-info-circle me-2" />Our Story
              </p>
              <h2 className="section-title mb-4" style={{ color: '#ffffff' }}>
                We Bridge Talent
                <br />
                With Opportunity.
              </h2>
              <p style={{ color: '#ffffff', fontSize: '0.95rem', marginBottom: '2rem', lineHeight: 1.75 }}>
                Founded in 2026, HHS has helped over 200,000 professionals find careers they love — while helping thousands of companies build world-class teams. We believe the right match changes lives.
              </p>
              <div className="about-feature">
                <div className="about-feature-icon">
                  <i className="fas fa-shield-alt" />
                </div>
                <div>
                  <div className="about-feature-title">Verified Employers</div>
                  <div className="about-feature-desc">Every employer on our platform goes through verification to protect candidates.</div>
                </div>
              </div>
              <div className="about-feature">
                <div className="about-feature-icon">
                  <i className="fas fa-brain" />
                </div>
                <div>
                  <div className="about-feature-title">Companies</div>
                  <div className="about-feature-desc">Our platform give canditates based on their score level to you, Find your dream candidate.</div>
                </div>
              </div>
              <div className="about-feature">
                <div className="about-feature-icon">
                  <i className="fas fa-globe" />
                </div>
                <div>
                  <div className="about-feature-title">Global Reach</div>
                  <div className="about-feature-desc">With opportunities spanning 110+ countries, your next dream job could be anywhere in the world.</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

        <Footer />
    </div>
  )
}

export default HHS
