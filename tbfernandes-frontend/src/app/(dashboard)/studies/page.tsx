import { Suspense } from "react";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { StudiesPage } from "@/features/studies/studies-page";
export const metadata = { title: "Estudos" };
export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton variant="metrics-list" />}>
      <StudiesPage />
    </Suspense>
  );
}
