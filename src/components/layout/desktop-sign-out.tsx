import { LogOut } from "lucide-react";
import { signOut } from "@/server/actions/auth";

export function DesktopSignOut({ tone = "light" }: { tone?: "light" | "dark" }) {
  return (
    <form action={signOut} data-allow-readonly="" className={tone === "dark" ? "rl-desktop-signout rl-desktop-signout-dark" : "rl-desktop-signout"}>
      <button type="submit" aria-label="Se déconnecter">
        <LogOut className="rl-signout-icon" aria-hidden />
        <span className="rl-signout-label">Se déconnecter</span>
      </button>
    </form>
  );
}
