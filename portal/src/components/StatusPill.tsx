type Props = {
  tone: 'enrolled' | 'pending' | 'present' | 'absent' | 'late' | 'leave' | 'active' | 'inactive';
  children: string;
};

export function StatusPill({ tone, children }: Props) {
  return <span className={`pcb-pill pcb-pill-${tone}`}>{children}</span>;
}
