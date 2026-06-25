// Analysis screen — the post-it match board for the active job.
function AnalysisScreen({ job, onNewAnalysis, onPrep }) {
  const { ScoreGauge, Badge, Button, Icon, PostitCard, Card } = window.CareerCoach20_a155a5
  const [filter, setFilter] = React.useState('All')
  const [showSample, setShowSample] = React.useState(true)
  const cats = ['All', 'Responsibilities', 'Required', 'Preferred']
  const catMap = { Responsibilities: 'responsibility', Required: 'required', Preferred: 'preferred' }
  const cards = filter === 'All' ? job.cards : job.cards.filter(c => c.category === catMap[filter])

  return (
    <div style={{ maxWidth: 1180, margin: '0 auto', padding: '24px 28px 60px' }}>
      {showSample && (
        <Card tint pad="sm" style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 22 }}>
          <Badge tone="amber" subtle><Icon name="sparkles" size={11} /> Sample</Badge>
          <span style={{ flex: 1, fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--text-tint)' }}>
            You're viewing a sample analysis so you can explore everything. When you're ready, run one on your own job + resume.
          </span>
          <Button size="sm" rightIcon={<Icon name="arrow-right" size={15} />} onClick={onNewAnalysis} style={{ whiteSpace: 'nowrap' }}>New Analysis</Button>
          <button onClick={() => setShowSample(false)} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--text-secondary)', padding: 4 }}><Icon name="x" size={16} /></button>
        </Card>
      )}

      <Card pad="lg" style={{ display: 'flex', gap: 28, alignItems: 'flex-start', marginBottom: 26 }}>
        <ScoreGauge score={job.overallScore} size={150} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <h1 style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: 28, fontWeight: 700, color: 'var(--text-primary)' }}>{job.jobTitle}</h1>
            <Badge tone={job.verdict.tone} subtle>{job.verdict.label}</Badge>
            <a style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: 5, fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--accent-hover)', textDecoration: 'none' }}>Job #{job.jobNumber} <Icon name="external-link" size={13} /></a>
          </div>
          <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', margin: '8px 0 4px', fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--text-secondary)' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><Icon name="briefcase" size={15} /> {job.company}</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><Icon name="map-pin" size={15} /> {job.location}</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><Icon name="calendar" size={15} /> Analyzed {job.analyzedOn}</span>
          </div>
          <p style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--text-secondary)', margin: '4px 0 0' }}>Candidate: <strong style={{ color: 'var(--text-primary)' }}>{window.CC_SEED.candidate}</strong></p>
          <p style={{ fontFamily: 'var(--font-body)', fontSize: 14, lineHeight: 1.6, color: 'var(--text-primary)', borderLeft: '3px solid var(--accent)', paddingLeft: 14, margin: '14px 0 18px' }}>{job.summary}</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 22 }}>
            {job.bars.map(b => (
              <div key={b.label}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--text-secondary)', marginBottom: 6 }}>
                  <span>{b.label}</span><span>{b.count} items</span>
                </div>
                <div style={{ height: 7, borderRadius: 99, background: 'var(--track)', overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: (b.fill * 100) + '%', background: 'linear-gradient(90deg,#16a34a,#2563eb)', borderRadius: 99 }} />
                </div>
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, justifyContent: 'flex-end', marginTop: 20, paddingTop: 16, borderTop: '1px dashed var(--border-card)' }}>
            <span style={{ fontFamily: 'var(--font-display)', fontSize: 16, color: 'var(--text-secondary)' }}>strong fit — now get ready to win it</span>
            <Button onClick={onPrep} rightIcon={<Icon name="arrow-right" size={16} />}>Prep for this interview</Button>
          </div>
        </div>
      </Card>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
        <div style={{ display: 'inline-flex', gap: 4, padding: 4, borderRadius: 'var(--radius-md)', background: 'var(--surface-input)', border: '1px solid var(--border-input)' }}>
          {cats.map(c => (
            <button key={c} onClick={() => setFilter(c)} style={{
              padding: '6px 14px', borderRadius: 'var(--radius-sm)', border: 'none', cursor: 'pointer',
              fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 600,
              background: filter === c ? 'var(--accent)' : 'transparent',
              color: filter === c ? 'var(--accent-contrast)' : 'var(--text-secondary)',
            }}>{c}</button>
          ))}
        </div>
        <span style={{ marginLeft: 'auto', fontFamily: 'var(--font-display)', fontSize: 15, color: 'var(--text-muted)' }}>{cards.length} items</span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 20 }}>
        {cards.map((c, i) => (
          <PostitCard key={job.id + c.title} seed={job.id + c.title} category={c.category} title={c.title} score={c.score}
            resumeExamples={c.resumeExamples} description={c.description} talkingPoints={c.talkingPoints} />
        ))}
      </div>
    </div>
  )
}
window.AnalysisScreen = AnalysisScreen
