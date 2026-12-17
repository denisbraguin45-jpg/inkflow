import { statusInfo } from "@/lib/format";

export function StatusPill({ status }: { status: string }) {
  const info = statusInfo(status);
  return <span className={`pill ${info.tone}`}>{info.label}</span>;
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="card flex flex-col items-center justify-center px-6 py-14 text-center">
      <p className="font-display text-xl text-cream">{title}</p>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
