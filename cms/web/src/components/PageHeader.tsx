import type { ReactNode } from "react";

export default function PageHeader({
  title,
  description,
  eyebrow = "Records",
  action,
}: {
  title: string;
  description: string;
  eyebrow?: string;
  action?: ReactNode;
}) {
  return (
    <div className="cms-page-head">
      <div>
        <p className="cms-eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action}
    </div>
  );
}
