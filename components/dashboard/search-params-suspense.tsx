"use client";

import { Suspense, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";

interface SearchParamsSuspenseProps {
  fallback: ReactNode;
  children: ReactNode;
}

export function SearchParamsSuspense({
  fallback,
  children,
}: SearchParamsSuspenseProps) {
  const searchParams = useSearchParams();

  return (
    <Suspense key={searchParams.toString()} fallback={fallback}>
      {children}
    </Suspense>
  );
}
