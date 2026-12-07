import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Logo from '@/components/Logo';
import { getUser } from '@/lib/auth';

const CONSOLIDATED_FEATURES = [
  {
    num: '01',
    title: 'Summarize & Notes',
    desc: 'Get concise summaries and turn your content into structured notes with automatic headings, key concepts, and definitions.',
    href: '/dashboard/summarize',
    icon: '✦',
  },
  {
    num: '02',
    title: 'Insights & Analysis',
    desc: 'Extract key points, entities, topics, and analyze tone, sentiment, readability, complexity, and reading metrics in one place.',
    href: '/dashboard/insights',
    icon: '◇',
  },
  {
    num: '03',
    title: 'Ask AI',
    desc: 'Ask questions about your text and get context-aware answers with full conversation memory and instant follow-ups.',
    href: '/dashboard/ask',
    icon: '?',
  },
];

export default async function Home() {
  const user = await getUser();
  const cta = user ? '/dashboard' : '/auth?mode=signup';

  return (
    <>
      <Navbar signedIn={!!user} activeSection="home" />
      <main>
        {/* HERO SECTION */}
        <section id="home" className="hero-sec">
          <div className="wrap hero-grid">
            <div className="hero-text">
              <span className="eyebrow">AI-Powered Text Intelligence</span>
              <h1>Turn Complex Text Into Clear Understanding.</h1>
              <p className="lead">
                Noviq uses advanced AI to summarize, analyze, organize, and extract insights from your text — so you can focus on what truly matters.
              </p>
              <div className="hero-cta">
                <Link className="btn btn-primary" href={cta}>
                  Get Started &rarr;
                </Link>
                <a className="btn btn-ghost" href="#features">
                  Explore Features
                </a>
              </div>
              <div className="social-proof">
                <div className="avatar-group">
                  <div className="avatar" style={{ backgroundColor: 'var(--primary-teal)' }} />
                  <div className="avatar" style={{ backgroundColor: '#3B424B' }} />
                  <div className="avatar" style={{ backgroundColor: 'var(--muted-sage)' }} />
                  <div className="avatar" style={{ backgroundColor: 'var(--warm-amber)' }} />
                </div>
                <span>Trusted by 10,000+ readers and professionals</span>
              </div>
            </div>

            {/* HERO RIGHT VISUAL */}
            <div className="hero-visual" aria-hidden="true">
              <div className="hero-visual-bg" />
              <div className="doc-card">
                <div className="doc-header">Project Report</div>
                <p className="doc-excerpt">
                  The global renewable energy sector has seen significant growth over the past decade, driven by technological advancements and increasing environmental awareness.
                </p>
                <div className="doc-skeleton">
                  <div className="doc-line" style={{ width: '90%' }} />
                  <div className="doc-line" style={{ width: '75%' }} />
                  <div className="doc-line" style={{ width: '84%' }} />
                </div>
              </div>

              {/* Floating Key Insights */}
              <div className="float-card float-insights">
                <h4>Key Insights</h4>
                <div className="tags">
                  <span className="tag">renewable energy</span>
                  <span className="tag">growth</span>
                  <span className="tag">sustainability</span>
                  <span className="tag">innovation</span>
                  <span className="tag">climate</span>
                </div>
              </div>

              {/* Floating Summary */}
              <div className="float-card float-summary">
                <h4>Summary</h4>
                <p>
                  The renewable energy sector is growing rapidly, fueled by technology and rising environmental awareness.
                </p>
              </div>

              {/* Floating Analysis */}
              <div className="float-card float-analysis">
                <h4>
                  <span style={{ color: 'var(--primary-teal)' }}>∿</span> Analysis
                </h4>
                <ul>
                  <li>
                    <span className="dot-sage" /> Positive sentiment
                  </li>
                  <li>
                    <span className="dot-sage" /> High readability
                  </li>
                  <li>
                    <span className="dot-sage" /> Complexity: Medium
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* FEATURES SECTION */}
        <section id="features" className="sec">
          <div className="wrap">
            <div className="sec-head">
              <span className="eyebrow">Our Features</span>
              <h2>Powerful tools for your text, all in one place.</h2>
              <p>
                From quick summaries to deep analysis, Noviq gives you everything you need to understand, organize, and make the most of your information.
              </p>
            </div>
            <div className="features-grid">
              {CONSOLIDATED_FEATURES.map((f) => (
                <article key={f.num} className="feat-card">
                  <span className="num">{f.num}</span>
                  <div>
                    <div className="feat-icon">{f.icon}</div>
                    <h3>{f.title}</h3>
                    <p>{f.desc}</p>
                  </div>
                  <Link href={user ? f.href : cta} className="feat-link">
                    Explore feature &rarr;
                  </Link>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ABOUT SECTION (Exact Match to Reference Screenshot) */}
        <section id="about" className="sec-about-dark">
          <div className="wrap about-grid">
            <div className="about-text">
              <div className="eyebrow-group">
                <span className="eyebrow">ABOUT NOVIQ</span>
                <span className="eyebrow-line" />
              </div>
              <h2>Making complex information easier to understand.</h2>
              <p className="about-desc">
                Noviq helps you turn lengthy text into clear summaries, useful insights, organized notes, and meaningful answers. Because you have more important things to do than spend time going through endless information.
              </p>
              <div className="about-tagline">
                <span className="tagline-line" />
                <span>Understand More. Do More.</span>
              </div>
            </div>

            {/* ABOUT RIGHT VISUAL MOCKUP */}
            <div className="about-visual" aria-hidden="true">
              <div className="about-doc-card">
                <div className="doc-header">Quarterly Report</div>
                <div className="doc-skeleton-top" />
                <p className="doc-excerpt">
                  The company&apos;s <mark className="hl-teal">revenue grew by 14%</mark> over the past quarter, driven by strong performance in the <mark className="hl-teal">Northern region</mark>.
                </p>
                <div className="doc-skeleton">
                  <div className="doc-line" style={{ width: '92%' }} />
                  <div className="doc-line" style={{ width: '80%' }} />
                  <div className="doc-line" style={{ width: '86%' }} />
                  <div className="doc-line" style={{ width: '45%' }} />
                </div>
                <div className="doc-insights-box">
                  <div className="box-title">Key Insights</div>
                  <div className="box-tags">
                    <span className="box-tag">growth</span>
                    <span className="box-tag">churn</span>
                    <span className="box-tag">14%</span>
                    <span className="box-tag">March 2026</span>
                  </div>
                </div>
              </div>

              {/* Floating Key Insight Callout */}
              <div className="about-tooltip-card">
                <div className="tooltip-head">
                  <span className="dot-teal" /> Key Insight
                </div>
                <p className="tooltip-body">
                  Revenue grew by 14% YoY, led by the Northern region.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="footer">
        <div className="wrap">
          <Logo size={24} />
          <span>Noviq &middot; AI-Powered Text Intelligence &copy; {new Date().getFullYear()}</span>
        </div>
      </footer>
    </>
  );
}
