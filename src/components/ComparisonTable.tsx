interface Props {
  onSelectTrack: (trackSlug: string) => void;
}

export const ComparisonTable = ({ onSelectTrack }: Props) => {
  return (
    <section id="comparison" className="comparison-section">
      <div className="section-container">
        <div className="section-header">
          <span className="section-kicker">Comparison</span>
          <h2 className="section-title">Compare all three tracks</h2>
          <p className="section-subtitle">
            Review the focus, tools covered, starting background, and target roles across each program.
          </p>
        </div>

        <div className="table-responsive-wrapper">
          <table className="comparison-table">
            <thead>
              <tr>
                <th className="feature-col">Program Criteria</th>
                <th className="track-col da-header">
                  <div className="header-track-name">Data Analyst</div>
                  <div className="header-track-badge">Reports, SQL &amp; Dashboards</div>
                </th>
                <th className="track-col ds-header">
                  <div className="header-track-name">Data Scientist</div>
                  <div className="header-track-badge">Machine Learning &amp; AI</div>
                </th>
                <th className="track-col sf-header">
                  <div className="header-track-name">Snowflake Data &amp; AI</div>
                  <div className="header-track-badge">40% Data Eng &bull; 60% AI &amp; Agents</div>
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="feature-title">What You Will Do</td>
                <td>Analyze business data, write SQL queries, and build executive dashboards</td>
                <td>Build predictive machine learning models, neural networks, and AI systems</td>
                <td>Build Snowflake data pipelines, ML workflows, RAG search, and AI agents</td>
              </tr>
              <tr>
                <td className="feature-title">Main Tools Covered</td>
                <td>
                  <span className="pill-small">SQL</span> <span className="pill-small">Power BI</span> <span className="pill-small">Tableau</span> <span className="pill-small">Python</span> <span className="pill-small">DAX</span>
                </td>
                <td>
                  <span className="pill-small">PyTorch</span> <span className="pill-small">Scikit-learn</span> <span className="pill-small">Transformers</span> <span className="pill-small">Docker</span> <span className="pill-small">MLflow</span>
                </td>
                <td>
                  <span className="pill-small">Snowpark</span> <span className="pill-small">dbt</span> <span className="pill-small">Snowflake ML</span> <span className="pill-small">Cortex AI</span> <span className="pill-small">MCP</span> <span className="pill-small">TruLens</span>
                </td>
              </tr>
              <tr>
                <td className="feature-title">Starting Background</td>
                <td>Beginners &amp; career switchers (no coding experience needed)</td>
                <td>Learners with basic Python &amp; math fundamentals</td>
                <td>Engineers with SQL &amp; Python basics (4&ndash;5 yrs role alignment)</td>
              </tr>
              <tr>
                <td className="feature-title">Course Structure</td>
                <td>6 Modules &bull; 22 Topics (12 Weeks)</td>
                <td>6 Modules &bull; 22 Topics (16 Weeks)</td>
                <td>12 Modules &bull; 61 Topics (Part A: Data Eng, Part B: AI &amp; Agents)</td>
              </tr>
              <tr>
                <td className="feature-title">Main Projects</td>
                <td>SaaS Subscription Churn &amp; Executive KPI Dashboard</td>
                <td>Multimodal RAG AI Knowledge Assistant &amp; Cloud Serving</td>
                <td>3 Projects: Enterprise Data Eng, Predictive Analytics &amp; AI Agent</td>
              </tr>
              <tr>
                <td className="feature-title">Target Job Roles</td>
                <td>Data Analyst, BI Developer, Product Analyst</td>
                <td>Data Scientist, ML Engineer, Applied AI Scientist</td>
                <td>Snowflake Data &amp; AI Engineer, Agentic AI Architect</td>
              </tr>
              <tr className="action-row">
                <td className="feature-title">Select Track</td>
                <td>
                  <button
                    type="button"
                    className="btn-table-action"
                    onClick={() => onSelectTrack('data-analyst')}
                  >
                    Enquire: Analyst &rarr;
                  </button>
                </td>
                <td>
                  <button
                    type="button"
                    className="btn-table-action"
                    onClick={() => onSelectTrack('data-scientist')}
                  >
                    Enquire: Scientist &rarr;
                  </button>
                </td>
                <td>
                  <button
                    type="button"
                    className="btn-table-action"
                    onClick={() => onSelectTrack('snowflake')}
                  >
                    Enquire: Snowflake AI &rarr;
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};
