import { SUPPORT_MAILTO } from "@/lib/contact";

export function HelpContactLink({ className = "help-contact" }: { className?: string }) {
  return (
    <a className={className} href={SUPPORT_MAILTO}>
      Aide / Contact
    </a>
  );
}
