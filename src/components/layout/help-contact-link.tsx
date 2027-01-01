import { CONTACT_MAILTO } from "@/lib/contact";

export function HelpContactLink({ className = "help-contact" }: { className?: string }) {
  return (
    <a className={className} href={CONTACT_MAILTO}>
      Aide / Contact
    </a>
  );
}
