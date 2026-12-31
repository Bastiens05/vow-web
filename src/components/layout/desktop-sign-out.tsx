import { signOut } from "@/server/actions/auth";

export function DesktopSignOut({ tone = "light" }: { tone?: "light" | "dark" }) {
  return (
    <form action={signOut} className={tone === "dark" ? "rl-desktop-signout rl-desktop-signout-dark hidden md:block" : "rl-desktop-signout hidden md:block"}>
      <button type="submit">Se déconnecter</button>
    </form>
  );
}
