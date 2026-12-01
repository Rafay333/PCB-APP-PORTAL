import type { ReactNode } from 'react';

type Props = {
  kicker?: string;
  title: string;
  lead?: string;
  actions?: ReactNode;
};

export function PageHeader({ kicker, title, lead, actions }: Props) {
  return (
    <div className="pcb-page-head">
      <div>
        {kicker ? <p className="pcb-kicker">{kicker}</p> : null}
        <h2 className="pcb-page-title">{title}</h2>
        {lead ? <p className="pcb-page-lead">{lead}</p> : null}
      </div>
      {actions ? <div className="pcb-page-actions">{actions}</div> : null}
    </div>
  );
}
