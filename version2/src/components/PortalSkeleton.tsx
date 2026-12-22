type PortalListSkeletonProps = {
  rows?: number;
  label?: string;
};

export function PortalListSkeleton({
  rows = 3,
  label = 'Loading content…',
}: PortalListSkeletonProps) {
  return (
    <div className="portal-skel-list" role="status" aria-busy="true" aria-label={label}>
      {Array.from({ length: rows }, (_, idx) => (
        <div className="portal-skel-row" key={idx}>
          <span className="portal-skel portal-skel-avatar" />
          <span className="portal-skel-copy">
            <span
              className="portal-skel portal-skel-title"
              style={{ width: idx % 2 === 0 ? '62%' : '48%' }}
            />
            <span
              className="portal-skel portal-skel-meta"
              style={{ width: idx % 2 === 0 ? '40%' : '54%' }}
            />
          </span>
          <span className="portal-skel portal-skel-badge" />
        </div>
      ))}
    </div>
  );
}

export function PortalCourseSkeleton() {
  return (
    <div className="portal-skel-course" role="status" aria-busy="true" aria-label="Loading courses…">
      <div className="portal-skel-picker">
        {[0, 1, 2].map((i) => (
          <div className="portal-skel-picker-card" key={i}>
            <span className="portal-skel portal-skel-meta" style={{ width: '28px' }} />
            <span className="portal-skel portal-skel-title" style={{ width: '78%' }} />
            <span className="portal-skel portal-skel-meta" style={{ width: '56%' }} />
          </div>
        ))}
      </div>
      <div className="portal-panel">
        <PortalListSkeleton rows={4} label="Loading curriculum…" />
      </div>
    </div>
  );
}
