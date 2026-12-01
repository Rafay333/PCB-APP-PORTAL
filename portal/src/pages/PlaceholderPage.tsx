type Props = {
  title: string;
  detail: string;
};

export function PlaceholderPage({ title, detail }: Props) {
  return (
  <div className="panel">
    <h2 className="h5 mb-2">{title}</h2>
    <p className="text-muted mb-0">{detail}</p>
    <p className="small text-muted mt-3 mb-0">
      UI shell matches SmartSWM; data wiring follows regional backend phases in{' '}
      <code>docs/REGIONAL_DESIGN.md</code>.
    </p>
  </div>
  );
}