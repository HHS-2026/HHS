import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import './Candidates.css'
import Navbar from '../../components/Navbar.jsx'
import Footer from '../../components/Footer.jsx'
import useScrollReveal from '../../hooks/useScrollReveal.js'
import { ROUTES } from '../../routes.js'

const SERVICES_SECTION = `${ROUTES.candidates}#services`
const CANDIDATE_PLANS = `${ROUTES.candidates}#plans`

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'

const parsePlanFeatures = (detail = '') => {
  const raw = String(detail || '').trim()
  if (!raw) return []

  const lines = raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)

  const items = []

  for (const line of lines) {
    if (/^a[.)]\s+/i.test(line)) {
      items.push(...line.split(/(?:^|\s+)[a-z][.)]\s+/i))
    } else if (/^1[.)]\s+/.test(line)) {
      items.push(...line.split(/(?:^|\s+)\d+[.)]\s+/))
    } else if (line.includes('•')) {
      items.push(...line.split('•'))
    } else {
      items.push(line)
    }
  }

  return items
    .map((item) => item.replace(/^(?:[a-z][.)]|\d+[.)]|[-•✓✔*])\s*/i, '').trim())
    .filter(Boolean)
}


const getPlanCardMeta = (plan) => {
  const rawTitle = String(plan?.title || 'Candidate Plan').trim();
  const features = plan?.features || {};

  const isFree = Number(plan?.price || 0) === 0;

  const billingLabels = {
    lifetime: 'Lifetime',
    monthly: 'Monthly',
    two_months: 'Every 2 Months',
    yearly: 'Yearly',
  };

  const displayPrice = `${plan?.currency || 'USD'} ${Number(
    plan?.price || 0
  ).toFixed(2)}`;

  const displayPeriod =
    billingLabels[plan?.billingInterval] || 'Subscription';

  const featureList = [
    {
      label: 'Mock Interviews',
      value: features.mockInterviewLimit ?? 0,
    },
    {
      label: 'Project Assignments',
      value: features.projectAssignmentLimit ?? 0,
    },
    {
      label: 'Project Assignment Window',
      value:
        features.projectAssignmentWindowDays == null
          ? 'No time window'
          : `${features.projectAssignmentWindowDays} days`,
    },
    {
      label: 'Internship Duration',
      value: `${features.internshipDurationDays ?? 0} days`,
    },
    {
      label: 'Daily Job Applications',
      value: features.unlimitedDailyJobApplications
        ? 'Unlimited'
        : features.dailyJobApplicationLimit ?? 0,
    },
    {
      label: 'Weekly Competitions',
      value: features.weeklyCompetitionLimit ?? 0,
    },
  ];

  return {
    rawTitle,
    isFree,
    displayPrice,
    displayPeriod,
    features: featureList,
  };
};


const Candidates = () => {
  useScrollReveal('.reveal')
  const navigate = useNavigate()

  const [candidatePlans, setCandidatePlans] = useState([])
  const [plansLoading, setPlansLoading] = useState(true)
  const [plansError, setPlansError] = useState('')

  useEffect(() => {
    let isMounted = true

    const fetchCandidatePlans = async () => {
      try {
        setPlansLoading(true)
        setPlansError('')

        const response = await fetch(`${API_URL}/plans?type=Candidate`)
        const result = await response.json().catch(() => ({}))

        if (!response.ok) {
          throw new Error(result.message || 'Unable to load candidate plans.')
        }

        const list = Array.isArray(result.data) ? result.data : []
        const sorted = [...list].sort((a, b) => {
          const aFree = /\bfree\b/i.test(a.title || '') ? 0 : 1
          const bFree = /\bfree\b/i.test(b.title || '') ? 0 : 1
          return aFree - bFree
        })

        if (isMounted) {
          setCandidatePlans(sorted)
        }
      } catch (err) {
        if (isMounted) {
          setPlansError(err.message || 'Unable to load candidate plans.')
          setCandidatePlans([])
        }
      } finally {
        if (isMounted) {
          setPlansLoading(false)
        }
      }
    }

    fetchCandidatePlans()

    return () => {
      isMounted = false
    }
  }, [])

  const featuredPlanId = useMemo(() => {
    const firstPaid = candidatePlans.find(
      (plan) => !/\bfree\b/i.test(plan.title || ''),
    )
    return firstPaid?._id || null
  }, [candidatePlans])

  const handleSelectPlan = (plan) => {
    if (plan) {
      sessionStorage.setItem(
        'selectedCandidatePlan',
        JSON.stringify({
          _id: plan._id,
          title: plan.title,
          detail: plan.detail,
          type: plan.type,
        }),
      )
    }

    const targetPaymentUrl = plan?._id
      ? `${ROUTES.candidatePayment}?planId=${encodeURIComponent(plan._id)}`
      : ROUTES.candidatePayment

    const token = sessionStorage.getItem('token')
    let storedRole = null
    try {
      const rawUser = sessionStorage.getItem('user')
      storedRole = rawUser ? JSON.parse(rawUser)?.role?.toLowerCase() : null
    } catch {
      storedRole = null
    }

    if (!token || (storedRole && storedRole !== 'candidate')) {
      navigate(ROUTES.login, {
        state: {
          redirectTo: targetPaymentUrl,
        },
      })
      return
    }

    navigate(targetPaymentUrl)
  }

  return (
    <div className="candidates-page">
        <Navbar />

      <section className="hero">
        <div className="hero-grid" />
        <div className="hero-glow glow-a" />
        <div className="hero-glow glow-b" />

        <div className="hero-content">
          <div className="hero-eyebrow reveal">
            <span className="eyebrow-dot" />
            For Candidates & Students
          </div>
          <h1 className="hero-title reveal d1">
            <span className="line-outline">LAUNCH YOUR</span>
            <br />
            <span className="line-solid">CAREER</span>
            <br />
            <span className="line-outline">WITHOUT LIMITS.</span>
          </h1>

          <div className="hero-body">
            <div>
              <p className="hero-desc reveal d2">
                Whether you're a fresh graduate or a seasoned professional, Hire and Hired Stars gives you every tool, connection, and resource to land the role you deserve — faster.
              </p>
              <div className="hero-cta reveal d3">
                <Link to={CANDIDATE_PLANS} className="btn-white">
                  View Plans
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                    <path d="M5 12h14M12 5l7 7-7 7" />
                  </svg>
                </Link>
                <Link to={SERVICES_SECTION} className="btn-ghost">Our Services</Link>
              </div>
            </div>

            <div className="hero-stats reveal d3">
              <div className="hero-stat">
                <div className="stat-num">200K+</div>
                <div className="stat-lbl">Candidates</div>
              </div>
              <div className="hero-stat">
                <div className="stat-num">13D</div>
                <div className="stat-lbl">Avg. Hire Time</div>
              </div>
              <div className="hero-stat">
                <div className="stat-num">96%</div>
                <div className="stat-lbl">Satisfaction</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="services-section" id="services">
        <div className="section-inner">
          <div className="services-header">
            <div>
              <div className="section-tag reveal">What We Offer</div>
              <h2 className="section-title reveal d1">ADVANTAGES FOR<br />CANDIDATES</h2>
            </div>
            <p className="section-desc reveal d2" style={{ marginTop: 0 }}>
              Everything a modern job seeker needs — AI-matching, resume tools, mentorship, and direct access to top employers worldwide.
            </p>
          </div>

          <div className="services-grid">
            <div className="service-card reveal">
              <span className="service-num">01</span>
              <div className="service-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#aaa" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              </div>
              <div className="service-title">Groups</div>
              <p className="service-desc">Students are placed in small accountability groups where they : Learn together, Build projects together and Practice interviews to surface your top matches. This reduces isolation, laziness and increases consistency plus completion rates - no endless scrolling.</p>
              <div className="service-tags"><span className="s-tag">Skilled people</span><span className="s-tag">Personalised</span><span className="s-tag">Real-Time</span></div>
            </div>
            <div className="service-card reveal d1">
              <span className="service-num">02</span>
              <div className="service-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#aaa" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="16" y1="13" x2="8" y2="13" />
                  <line x1="16" y1="17" x2="8" y2="17" />
                </svg>
              </div>
              <div className="service-title">Resume Builder</div>
              <p className="service-desc">Create an ATS-optimised, visually stunning resume in minutes. Our builder adapts in real-time with AI suggestions for every role you target.</p>
              <div className="service-tags"><span className="s-tag">ATS-Ready</span><span className="s-tag">40+ Templates</span><span className="s-tag">AI Suggestions</span></div>
            </div>
            <div className="service-card reveal d2">
              <span className="service-num">03</span>
              <div className="service-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#aaa" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
              </div>
              <div className="service-title">Mentorship Network</div>
              <p className="service-desc">Connect with 5,000+ industry mentors across engineering, design, finance, and more. Book 1-on-1 sessions to accelerate your career growth.</p>
              <div className="service-tags"><span className="s-tag">5K+ Mentors</span><span className="s-tag">1-on-1 Sessions</span><span className="s-tag">Free Tier</span></div>
            </div>
            <div className="service-card reveal d1">
              <span className="service-num">04</span>
              <div className="service-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#aaa" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="4" width="18" height="18" rx="2" />
                  <line x1="16" y1="2" x2="16" y2="6" />
                  <line x1="8" y1="2" x2="8" y2="6" />
                  <line x1="3" y1="10" x2="21" y2="10" />
                </svg>
              </div>
              <div className="service-title">Interview Prep</div>
              <p className="service-desc">Practise with AI mock interviews tailored to your target role. Get instant feedback on answers, body language scores, and filler-word tracking.</p>
              <div className="service-tags"><span className="s-tag">AI Mock Calls</span><span className="s-tag">Role-Specific</span><span className="s-tag">Video Analysis</span></div>
            </div>
            <div className="service-card reveal d2">
              <span className="service-num">05</span>
              <div className="service-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#aaa" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="20" x2="18" y2="10" />
                  <line x1="12" y1="20" x2="12" y2="4" />
                  <line x1="6" y1="20" x2="6" y2="14" />
                </svg>
              </div>
              <div className="service-title">Opportunities</div>
              <p className="service-desc">Top-performing students get opportunities to: Work on real platform project, Gain real-world experience, and build production-level applications So instead of waiting for internships… They build experience by the tasks and projects, which we will give them.</p>
              <div className="service-tags"><span className="s-tag">Live Data</span><span className="s-tag">By Role & City</span><span className="s-tag">Equity Insights</span></div>
            </div>
            <div className="service-card reveal d3">
              <span className="service-num">06</span>
              <div className="service-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#aaa" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                  <path d="M6 12v5c3 3 9 3 12 0v-5" />
                </svg>
              </div>
              <div className="service-title">Rewards</div>
              <p className="service-desc">We will give them tasks, if they will complete it, they will receive prizes, certificates, So then can add it in their resume. Then they will receive a verified skill profile, showing their real capability level (Beginner, Intermediate, Job-Ready). This makes their profile stronger than a normal CV.</p>
              <div className="service-tags"><span className="s-tag">Prices</span><span className="s-tag">Certificates</span><span className="s-tag">Ranks</span></div>
            </div>
          </div>
        </div>
      </section>

      <section className="process-section">
        <div className="section-inner">
          <div className="section-tag reveal">How It Works</div>
          <h2 className="section-title reveal d1">YOUR PATH FROM<br />PROFILE TO OFFER</h2>

          <div className="process-steps">
            <div className="process-step reveal">
              <div className="step-num">01</div>
              <div className="step-title">Build Your Profile</div>
              <p className="step-desc">Create a rich, ATS-optimised profile in under 10 minutes. Add skills, experience, portfolio, and your dream roles.</p>
              <span className="step-arrow">→</span>
            </div>
            <div className="process-step reveal d1">
              <div className="step-num">02</div>
              <div className="step-title">Get Matched</div>
              <p className="step-desc">Our AI surfaces your top-matched jobs daily. You'll receive ranked listings with salary insights and culture-fit scores.</p>
              <span className="step-arrow">→</span>
            </div>
            <div className="process-step reveal d2">
              <div className="step-num">03</div>
              <div className="step-title">Apply &amp; Prepare</div>
              <p className="step-desc">One-click apply to any role. Prepare for your job by mock interviews, projects and tasks from us.</p>
              <span className="step-arrow">→</span>
            </div>
            <div className="process-step reveal d3">
              <div className="step-num">04</div>
              <div className="step-title">Land the Job</div>
              <p className="step-desc">Receive offers, negotiate with data-backed salary guidance, and onboard smoothly — all within HHS.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="resources-section">
        <div className="section-inner">
          <div className="section-tag reveal">Career Resources</div>
          <h2 className="section-title reveal d1">EVERYTHING YOU NEED<br />TO SUCCEED</h2>

          <div className="resources-grid">
            <div className="resource-card reveal d1">
              <div className="bg-number">01</div>
              <div className="resource-tag">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                </svg>
                Resume Lab
              </div>
              <div className="resource-icon-lg">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#aaa" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="16" y1="13" x2="8" y2="13" />
                  <line x1="16" y1="17" x2="8" y2="17" />
                  <polyline points="10 9 9 9 8 9" />
                </svg>
              </div>
              <div className="resource-title">Resume &amp; Cover Letter Lab</div>
              <p className="resource-desc">40+ professional templates, AI-powered content suggestions, and real-time ATS scoring so your application always gets through.</p>
              <ul className="resource-list">
                <li><span className="r-check">✓</span> ATS keyword optimiser</li>
                <li><span className="r-check">✓</span> Tailored cover letter AI</li>
                <li><span className="r-check">✓</span> LinkedIn profile sync</li>
                <li><span className="r-check">✓</span> Export to PDF / DOCX</li>
              </ul>
            </div>
            <div className="resource-card reveal d2">
              <div className="bg-number">02</div>
              <div className="resource-tag">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <polygon points="23 7 16 12 23 17 23 7" />
                  <rect x="1" y="5" width="15" height="14" rx="2" />
                </svg>
                Interview Prep
              </div>
              <div className="resource-icon-lg">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#aaa" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="23 7 16 12 23 17 23 7" />
                  <rect x="1" y="5" width="15" height="14" rx="2" />
                </svg>
              </div>
              <div className="resource-title">AI Interview Simulator</div>
              <p className="resource-desc">Role-specific mock interviews powered by AI. Record video responses, get scored on content, clarity, and confidence in seconds.</p>
              <ul className="resource-list">
                <li><span className="r-check">✓</span> 1,000+ question bank</li>
                <li><span className="r-check">✓</span> Video &amp; tone analysis</li>
                <li><span className="r-check">✓</span> STAR method coaching</li>
                <li><span className="r-check">✓</span> Instant scorecard</li>
              </ul>
            </div>
            <div className="resource-card wide featured reveal d1">
              <div className="bg-number">03</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', alignItems: 'center' }}>
                <div>
                  <div className="resource-tag">
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                      <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                      <path d="M6 12v5c3 3 9 3 12 0v-5" />
                    </svg>
                    Skill Accelerator
                  </div>
                  <div className="resource-icon-lg">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#aaa" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                      <path d="M6 12v5c3 3 9 3 12 0v-5" />
                    </svg>
                  </div>
                  <div className="resource-title">Skill Accelerator<br />Program</div>
                  <p className="resource-desc">500+ micro-courses, certification paths, and weekly live workshops taught by industry practitioners. Earn badges employers actually recognise.</p>
                </div>
                <div>
                  <ul className="resource-list" style={{ marginTop: 0 }}>
                    <li><span className="r-check">✓</span> 500+ curated courses</li>
                    <li><span className="r-check">✓</span> Live workshops weekly</li>
                    <li><span className="r-check">✓</span> Verified skill badges</li>
                    <li><span className="r-check">✓</span> Learning paths by role</li>
                    <li><span className="r-check">✓</span> Offline access (Pro)</li>
                    <li><span className="r-check">✓</span> Certificate of completion</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="plans-section" id="plans">
        <div className="section-inner">
          <div className="section-tag reveal">Candidate Plans</div>
          <h2 className="section-title reveal d1">FREE TO START,<br />PRO TO ACCELERATE</h2>

          {plansLoading ? (
            <div className="no-results" style={{ marginTop: '2.5rem' }}>
              Loading candidate plans...
            </div>
          ) : plansError ? (
            <div className="no-results" style={{ marginTop: '2.5rem' }}>
              {plansError}
            </div>
          ) : candidatePlans.length === 0 ? (
            <div className="no-results" style={{ marginTop: '2.5rem' }}>
              No candidate plans available right now.
            </div>
          ) : (
            <div
              className="plans-grid"
              style={
                candidatePlans.length < 3
                  ? {
                      gridTemplateColumns:
                        'repeat(auto-fit, minmax(280px, 1fr))',
                    }
                  : undefined
              }
            >
              {candidatePlans.map((plan, index) => {
                const meta = getPlanCardMeta(plan)
                const isFeatured = featuredPlanId === plan._id
                const delayClass = index === 1 ? ' d1' : index >= 2 ? ' d2' : ''

                return (
                  <div
                    key={plan._id}
                    className={`plan-card${isFeatured ? ' featured' : ''} reveal${delayClass}`}
                    style={{ display: 'flex', flexDirection: 'column' }}
                  >
                    <div className="plan-top" />
                    <div
                      className="plan-tier"
                      style={isFeatured ? { color: 'var(--t2)' } : undefined}
                    >
                      {meta.rawTitle}
                      {isFeatured && (
                        <span
                          style={{
                            background: 'var(--white)',
                            color: 'var(--bg)',
                            fontSize: '9px',
                            padding: '2px 7px',
                            borderRadius: '3px',
                            marginLeft: '8px',
                            fontWeight: 800,
                            letterSpacing: '.1em',
                          }}
                        >
                          POPULAR
                        </span>
                      )}
                    </div>
                    <div
                      className="plan-price"
                      style={
                        meta.isLongPriceText
                          ? { fontSize: '2.1rem', lineHeight: 1.15 }
                          : undefined
                      }
                    >
                      {meta.displayPrice}
                    </div>
                    <div className="plan-period">{meta.displayPeriod}</div>
                    <div className="plan-divider" />
                   
<ul className="plan-features" style={{ flex: 1 }}>
  {meta.features.map((feature, featureIndex) => (
    <li
      className="plan-feature"
      key={`${plan._id}-f-${featureIndex}`}
    >
      <span className="p-check">✓</span>
      <span>
        <strong>{feature.label}:</strong> {feature.value}
      </span>
    </li>
  ))}
</ul>

                    <button
                      className={`plan-btn ${isFeatured ? 'plan-btn-solid' : 'plan-btn-outline'}`}
                      type="button"
                      onClick={() => handleSelectPlan(plan)}
                    >
                      {meta.isFree ? 'Get Started Free' : 'Get Started'}
                    </button>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </section>

      <Footer/>
    </div>
  )
}

export default Candidates
