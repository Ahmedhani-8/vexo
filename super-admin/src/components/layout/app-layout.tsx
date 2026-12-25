import type { ReactNode } from "react";
import { Sidebar } from "./sidebar";
import { TopNav } from "./top-nav";
import { OwnerSidebar } from "./owner-sidebar";
import { OwnerTopNav } from "./owner-top-nav";
import { useAuthStore } from "@/store/auth";
import { DeliverySidebar } from "./delivery-sidebar";
import { DeliveryTopNav } from "./delivery-top-nav";
import { useProjectRegistrationNotifications } from "@/hooks/use-project-registration-notifications";
import { JoinRequestToastContainer } from "@/components/project-registrations/join-request-toast-container";
import { HomeProjectSidebar } from "./home-project-sidebar";
import { HomeProjectTopNav } from "./home-project-top-nav";

export function AppLayout({ children, title = "" }: { children: ReactNode; title?: string }) {
  const isOwner = useAuthStore((s) => s.isOwner());
  const isDelivery = useAuthStore((s) => s.isDelivery());
  const isHomeProject = useAuthStore((s) => s.isHomeProjectOwner());
  const isSuperAdmin = !isOwner && !isDelivery && !isHomeProject;

  const { toasts, dismissToast, soundActive, toggleSound } = useProjectRegistrationNotifications();

  const sidebar = isHomeProject ? <HomeProjectSidebar /> : isDelivery ? <DeliverySidebar /> : isOwner ? <OwnerSidebar /> : <Sidebar />;
  const topNav = isHomeProject ? <HomeProjectTopNav title={title} /> : isDelivery ? <DeliveryTopNav title={title} /> : isOwner ? <OwnerTopNav title={title} /> : <TopNav title={title} />;

  return (
    <div className="main-layout flex h-screen overflow-hidden">
      {sidebar}
      <div className="flex flex-1 flex-col overflow-hidden">
        {topNav}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">{children}</main>
      </div>
      {isSuperAdmin && (
        <JoinRequestToastContainer
          toasts={toasts}
          onDismiss={dismissToast}
          soundActive={soundActive}
          onToggleSound={toggleSound}
        />
      )}
    </div>
  );
}
