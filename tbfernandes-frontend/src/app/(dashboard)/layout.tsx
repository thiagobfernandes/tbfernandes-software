import { AppHeader } from "@/components/layout/app-header";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { DataGate } from "@/components/layout/data-gate";

export default function DashboardLayout({ children }: LayoutProps<"/">) {
  return (
    <div data-dashboard-shell className="flex min-h-svh">
      <AppSidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader />
        <main data-dashboard-main className="flex-1">
          <DataGate>{children}</DataGate>
        </main>
      </div>
    </div>
  );
}
