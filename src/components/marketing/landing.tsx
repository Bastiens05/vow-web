"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { RinglinkWordmark } from "@/components/brand/ringlink-wordmark";
import { isValidEmail } from "@/lib/domain/auth-routing";

type Role = "vendor" | "couple";

const CARDS: Record<
  Role,
  {
    title: string;
    text: string;
    prompt: string;
    photo: string;
    photoAlt: string;
    position: string;
  }
> = {
  vendor: {
    title: "Je suis prestataire",
    text: "Gérez vos mariages, vos clients et votre activité.",
    prompt: "Entrez votre e-mail pour créer votre espace prestataire.",
    photo: "/hero/photographe-action.jpg",
    photoAlt: "Photographe de mariage en action",
    position: "72% 42%",
  },
  couple: {
    title: "Je suis un couple",
    text: "Organisez votre mariage.",
    prompt: "Entrez votre e-mail pour créer votre espace mariage.",
    photo: "/hero/couple-card.jpg",
    photoAlt: "Couple de mariés",
    position: "58% 38%",
  },
};

export function Landing() {
  const router = useRouter();
  const [selected, setSelected] = useState<Role | null>(null);
  const [emails, setEmails] = useState<Record<Role, string>>({ vendor: "", couple: "" });
  const [error, setError] = useState<string | null>(null);

  function choose(role: Role) {
    setSelected(role);
    setError(null);
  }

  function continueSignup(role: Role, event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = emails[role].trim();
    if (!isValidEmail(email)) {
      setError("Indiquez un e-mail valide.");
      return;
    }
    router.push(`/inscription?role=${role}&email=${encodeURIComponent(email)}`);
  }

  return (
    <div className="rl-landing">
      <header className="rl-landing-header">
        <Link href="/" className="rl-landing-logo" aria-label="RINGLINK">
          <RinglinkWordmark />
        </Link>
        <Link href="/connexion" className="rl-bubble">
          Se connecter
        </Link>
      </header>

      <div className="rl-landing-main">
        <h1 className="rl-landing-title">
          L&apos;application du
          <br />
          mariage de demain
        </h1>

        <div className="rl-landing-cards">
          {(Object.keys(CARDS) as Role[]).map((role) => {
            const card = CARDS[role];
            const open = selected === role;
            return (
              <article key={role} className={open ? "rl-card rl-card-open" : "rl-card"}>
                <div className="rl-card-visual">
                  <Image
                    src={card.photo}
                    alt={card.photoAlt}
                    fill
                    preload
                    quality={85}
                    sizes="(max-width: 899px) 100vw, 52vw"
                    className="rl-card-photo"
                    style={{ objectPosition: card.position }}
                  />
                  <div className="rl-card-veil" />
                  <div className="rl-card-copy">
                    <h2>{card.title}</h2>
                    <p>{card.text}</p>
                    {open ? null : (
                      <button type="button" className="rl-bubble rl-card-select-mobile" onClick={() => choose(role)}>
                        Sélectionner
                      </button>
                    )}
                  </div>
                  {open ? (
                    <p className="rl-bubble rl-card-selected">✓ Sélectionné</p>
                  ) : (
                    <button type="button" className="rl-bubble rl-card-select-desktop" onClick={() => choose(role)}>
                      Sélectionner →
                    </button>
                  )}
                </div>

                {open ? (
                  <form className="rl-card-form" onSubmit={(event) => continueSignup(role, event)}>
                    <p>{card.prompt}</p>
                    <div className="rl-card-form-row">
                      <label className="sr-only" htmlFor={`email-${role}`}>
                        Votre e-mail
                      </label>
                      <input
                        id={`email-${role}`}
                        name="email"
                        type="email"
                        autoComplete="email"
                        inputMode="email"
                        placeholder="Votre e-mail"
                        value={emails[role]}
                        onChange={(event) => {
                          const value = event.target.value;
                          setEmails((current) => ({ ...current, [role]: value }));
                          setError(null);
                        }}
                      />
                      <button type="submit" className="rl-bubble">
                        Continuer
                      </button>
                    </div>
                    {error ? (
                      <p className="rl-card-error" role="alert">
                        {error}
                      </p>
                    ) : null}
                  </form>
                ) : null}
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
