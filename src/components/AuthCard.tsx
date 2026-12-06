import type { ReactNode } from "react";
import { OrnamentDivider, Urdu } from "./ornaments";

export function AuthCard({
  title,
  subtitle,
  urdu,
  children,
}: {
  title: string;
  subtitle?: string;
  /** Short Urdu greeting shown above the title. */
  urdu?: string;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-md py-6">
      <div className="card overflow-hidden">
        <div className="relative h-16 bg-brand-soft" aria-hidden="true">
          <div className="jaali-band absolute inset-0 opacity-20" />
        </div>
        <div className="p-6 pt-5 sm:p-8 sm:pt-6">
          {urdu && (
            <Urdu as="p" className="text-xl text-accent">
              {urdu}
            </Urdu>
          )}
          <h1 className="text-2xl">{title}</h1>
          {subtitle && <p className="mt-1 text-muted">{subtitle}</p>}
          <OrnamentDivider className="my-6" />
          {children}
        </div>
      </div>
    </div>
  );
}
