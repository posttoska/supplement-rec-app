import { Outlet } from "react-router-dom";
import { HeaderNav } from "./HeaderNav";
import { FooterLinks } from "./FooterLinks";
import { BottomNav } from "./BottomNav";
import { ApiHealthBadge } from "@/components/dev/ApiHealthBadge";

export function AppShell() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <HeaderNav />
      <main className="flex-1 pb-16 md:pb-0">
        <Outlet />
      </main>
      <FooterLinks />
      <BottomNav />
      <ApiHealthBadge />
    </div>
  );
}
