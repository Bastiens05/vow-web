"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Camera, Flower2, Headphones, Users, Utensils } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { RinglinkWordmark } from "@/components/brand/ringlink-wordmark";
import { CookieManageButton } from "@/components/consent/cookie-consent";
import { isValidEmail } from "@/lib/domain/auth-routing";
import { FOUNDERS_OPENING_NOTE, formatPriceEuros, foundersPlacesLabel, foundersPriceCents } from "@/lib/domain/founders";
import { PLAN_OFFERS, planCardHighlights, planLimitSummary, vendorSignupHref } from "@/lib/domain/plans";
import { CONTACT_EMAIL } from "@/lib/contact";
import "./landing-immersive.css";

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
    benefits: string[];
  }
> = {
  vendor: {
    title: "Je suis prestataire",
    text: "Suivez vos demandes, vos dossiers et votre facturation.",
    benefits: ["Demandes", "Devis et factures", "Agenda"],
    prompt: "Entrez votre e-mail pour créer votre espace prestataire.",
    photo: "/hero/photographe-action.jpg",
    photoAlt: "Photographe de mariage en action",
    position: "72% 42%",
  },
  couple: {
    title: "Je suis un couple",
    text: "Préparez votre mariage gratuitement avec vos prestataires.",
    benefits: ["Messages", "Documents", "Galerie"],
    prompt: "Entrez votre e-mail pour créer votre espace mariage.",
    photo: "/hero/couple-card.jpg",
    photoAlt: "Couple de mariés",
    position: "58% 38%",
  },
};

const OBJECTS = [
  {
    id: "maries",
    label: "Mariés",
    name: "Les alliances",
    benefit: "Votre espace gratuit pour préparer le mariage avec vos prestataires.",
    benefits: ["Déroulé du jour J", "Documents", "Galerie privée"],
    icon: Users,
    src: "/landing/objets/maries-880.webp",
    srcSet: "/landing/objets/maries-605.webp 605w, /landing/objets/maries-880.webp 880w, /landing/objets/maries-1100.webp 1100w",
  },
  {
    id: "photo",
    label: "Photo & vidéo",
    name: "L'appareil",
    benefit: "Suivez chaque mariage, de la première demande à la livraison.",
    benefits: ["Demandes et prospects", "Devis et acomptes", "Galerie privée"],
    icon: Camera,
    src: "/landing/objets/photographe-880.webp",
    srcSet: "/landing/objets/photographe-605.webp 605w, /landing/objets/photographe-880.webp 880w, /landing/objets/photographe-1100.webp 1100w",
  },
  {
    id: "dj",
    label: "DJ",
    name: "Le casque",
    benefit: "Retrouvez les choix musicaux et les informations de chaque mariage.",
    benefits: ["Première danse et playlist", "Agenda", "Devis et factures PDF"],
    icon: Headphones,
    src: "/landing/objets/dj-716.webp",
    srcSet: "/landing/objets/dj-492.webp 492w, /landing/objets/dj-716.webp 716w, /landing/objets/dj-895.webp 895w",
  },
  {
    id: "traiteur",
    label: "Traiteur",
    name: "Le service",
    benefit: "Préparez chaque réception avec les informations partagées par les mariés.",
    benefits: ["Invités, tables et régimes", "Devis et acomptes", "Messages"],
    icon: Utensils,
    src: "/landing/objets/traiteur-720.webp",
    srcSet: "/landing/objets/traiteur-480.webp 480w, /landing/objets/traiteur-720.webp 720w, /landing/objets/traiteur-960.webp 960w",
  },
  {
    id: "fleurs",
    label: "Fleurs",
    name: "Le bouquet",
    benefit: "Suivez les choix floraux et la préparation de chaque mariage.",
    benefits: ["Choix floraux", "Devis et factures PDF", "Agenda"],
    icon: Flower2,
    src: "/landing/objets/fleuriste-895.webp",
    srcSet: "/landing/objets/fleuriste-615.webp 615w, /landing/objets/fleuriste-895.webp 895w, /landing/objets/fleuriste-1119.webp 1119w",
  },
] as const;

const SCREENS = [
  {
    id: "accueil",
    kicker: "Tableau de bord",
    title: "Votre activité dès l'ouverture",
    text: "Retrouvez vos prochains mariages et vos tâches du jour dans un seul tableau de bord.",
    benefits: ["Prochains mariages", "Tâches à traiter", "Suivi des livraisons"],
    src: "/landing/ecrans/accueil-1440.webp",
    srcSet: "/landing/ecrans/accueil-1440-sm.webp 780w, /landing/ecrans/accueil-1440.webp 1440w",
    mobileSrc: "/landing/ecrans/accueil-390.webp",
    mobileSrcSet: "/landing/ecrans/accueil-390-sm.webp 390w, /landing/ecrans/accueil-390.webp 780w",
    alt: "Interface Ringlink — Tableau de bord (données de démonstration)",
  },
  {
    id: "agent",
    kicker: "Agent IA",
    title: "L'agent prépare. Vous validez.",
    text: "L'agent IA rédige des brouillons et répond à vos questions sur votre activité.",
    benefits: ["Brouillons signalés IA", "Questions sur vos finances", "Validation avant envoi"],
    src: "/landing/ecrans/agent-1440.webp",
    srcSet: "/landing/ecrans/agent-1440-sm.webp 780w, /landing/ecrans/agent-1440.webp 1440w",
    mobileSrc: "/landing/ecrans/agent-390.webp",
    mobileSrcSet: "/landing/ecrans/agent-390-sm.webp 390w, /landing/ecrans/agent-390.webp 780w",
    alt: "Interface Ringlink — Agent IA (données de démonstration)",
  },
  {
    id: "dossiers",
    kicker: "Dossiers",
    title: "Devis, factures et documents",
    text: "Chaque mariage dispose d'un dossier pour suivre sa préparation et sa facturation.",
    benefits: ["Devis et factures PDF", "Suivi des acomptes", "Documents partagés"],
    src: "/landing/ecrans/dossiers-1440.webp",
    srcSet: "/landing/ecrans/dossiers-1440-sm.webp 780w, /landing/ecrans/dossiers-1440.webp 1440w",
    mobileSrc: "/landing/ecrans/dossiers-390.webp",
    mobileSrcSet: "/landing/ecrans/dossiers-390-sm.webp 390w, /landing/ecrans/dossiers-390.webp 780w",
    alt: "Interface Ringlink — Dossiers (données de démonstration)",
  },
  {
    id: "compta",
    kicker: "Comptabilité",
    title: "Encaissements, dépenses et URSSAF",
    text: "Suivez les finances de votre activité et préparez vos déclarations sans les transmettre.",
    benefits: ["Encaissements", "Dépenses", "Préparation URSSAF"],
    src: "/landing/ecrans/compta-1440.webp",
    srcSet: "/landing/ecrans/compta-1440-sm.webp 780w, /landing/ecrans/compta-1440.webp 1440w",
    mobileSrc: "/landing/ecrans/compta-390.webp",
    mobileSrcSet: "/landing/ecrans/compta-390-sm.webp 390w, /landing/ecrans/compta-390.webp 780w",
    alt: "Interface Ringlink — Comptabilité (données de démonstration)",
  },
  {
    id: "galerie",
    kicker: "Galerie",
    title: "Vos photos dans une galerie privée",
    text: "Préparez et suivez la livraison de vos photos dans un espace réservé aux mariés.",
    benefits: ["Galerie privée", "Contrôle de l'accès", "Sélection des photos"],
    src: "/landing/ecrans/galerie-1440.webp",
    srcSet: "/landing/ecrans/galerie-1440-sm.webp 780w, /landing/ecrans/galerie-1440.webp 1440w",
    mobileSrc: "/landing/ecrans/galerie-390.webp",
    mobileSrcSet: "/landing/ecrans/galerie-390-sm.webp 390w, /landing/ecrans/galerie-390.webp 780w",
    alt: "Interface Ringlink — Galerie (données de démonstration)",
  },
  {
    id: "marketing",
    kicker: "Marketing",
    title: "Les contenus restent en brouillon",
    text: "Centralisez les demandes de contact et suivez les avis et les publications de votre activité.",
    benefits: ["Demandes de contact", "Publications en brouillon", "Avis des mariés"],
    src: "/landing/ecrans/marketing-1440.webp",
    srcSet: "/landing/ecrans/marketing-1440-sm.webp 780w, /landing/ecrans/marketing-1440.webp 1440w",
    mobileSrc: "/landing/ecrans/marketing-390.webp",
    mobileSrcSet: "/landing/ecrans/marketing-390-sm.webp 390w, /landing/ecrans/marketing-390.webp 780w",
    alt: "Interface Ringlink — Marketing (données de démonstration)",
  },
  {
    id: "messages",
    kicker: "Messages",
    title: "Les échanges restent avec le mariage",
    text: "Échangez avec les mariés et votre équipe dans les conversations de chaque mariage.",
    benefits: ["Messages avec les mariés", "Messages d'équipe", "Pièces jointes"],
    src: "/landing/ecrans/messages-1440.webp",
    srcSet: "/landing/ecrans/messages-1440-sm.webp 780w, /landing/ecrans/messages-1440.webp 1440w",
    mobileSrc: "/landing/ecrans/messages-390.webp",
    mobileSrcSet: "/landing/ecrans/messages-390-sm.webp 390w, /landing/ecrans/messages-390.webp 780w",
    alt: "Interface Ringlink — Messages (données de démonstration)",
  },
  {
    id: "couple",
    kicker: "Espace couple",
    title: "Un espace gratuit pour les mariés",
    text: "Les mariés retrouvent gratuitement leurs prestataires et les informations de leur mariage.",
    benefits: ["Déroulé du jour J", "Devis et documents", "Galerie privée"],
    src: "/landing/ecrans/couple-1440.webp",
    srcSet: "/landing/ecrans/couple-1440-sm.webp 780w, /landing/ecrans/couple-1440.webp 1440w",
    mobileSrc: "/landing/ecrans/couple-390.webp",
    mobileSrcSet: "/landing/ecrans/couple-390-sm.webp 390w, /landing/ecrans/couple-390.webp 780w",
    alt: "Interface Ringlink — Espace couple (données de démonstration)",
  },
] as const;

export function Landing({ foundersRemaining = 0 }: { foundersRemaining?: number }) {
  const foundersOpen = foundersRemaining > 0;
  const placesLabel = foundersPlacesLabel(foundersRemaining);
  const router = useRouter();
  const [selected, setSelected] = useState<Role | null>(null);
  const [emails, setEmails] = useState<Record<Role, string>>({ vendor: "", couple: "" });
  const [error, setError] = useState<string | null>(null);
  const [plan, setPlan] = useState("pro");
  const [consent, setConsent] = useState(false);
  const [objectIndex, setObjectIndex] = useState(0);
  const [swap, setSwap] = useState(false);
  const [held, setHeld] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [activeScreen, setActiveScreen] = useState(0);
  const openRef = useRef<HTMLElement>(null);
  const journeyRef = useRef<HTMLElement>(null);
  const screenRefs = useRef<Array<HTMLElement | null>>([]);
  const activeScreenRef = useRef(0);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => {
      media.removeEventListener("change", sync);
    };
  }, []);

  useEffect(() => {
    if (held || reduced) return;
    const timer = window.setInterval(() => {
      setSwap(true);
      window.setTimeout(() => {
        setObjectIndex((current) => (current + 1) % OBJECTS.length);
        setSwap(false);
      }, 280);
    }, 5200);
    return () => window.clearInterval(timer);
  }, [held, reduced]);

  useEffect(() => {
    if (reduced) return;
    const fine = window.matchMedia("(pointer: fine)");
    if (!fine.matches) return;
    const node = openRef.current;
    if (!node) return;
    let frame = 0;
    const onMove = (event: PointerEvent) => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        const rect = node.getBoundingClientRect();
        const x = ((event.clientX - rect.left) / rect.width - 0.5) * 18;
        const y = ((event.clientY - rect.top) / rect.height - 0.5) * 12;
        node.style.setProperty("--px", `${x.toFixed(2)}px`);
        node.style.setProperty("--py", `${y.toFixed(2)}px`);
      });
    };
    node.addEventListener("pointermove", onMove);
    return () => {
      node.removeEventListener("pointermove", onMove);
      window.cancelAnimationFrame(frame);
    };
  }, [reduced]);

  useEffect(() => {
    if (reduced) return;
    const journey = journeyRef.current;
    if (!journey) return;
    let frame = 0;
    const paint = () => {
      const rect = journey.getBoundingClientRect();
      const total = Math.max(1, journey.offsetHeight - window.innerHeight);
      const progress = Math.min(1, Math.max(0, -rect.top / total));
      const local = progress * (SCREENS.length - 1);
      const mobile = window.innerWidth < 900;
      screenRefs.current.forEach((screen, index) => {
        if (!screen) return;
        const delta = index - local;
        const distance = Math.abs(delta);
        const focus = Math.max(0, 1 - distance / 0.85);
        const enter = Math.min(1, Math.max(0, -delta) / 0.5);
        const x = delta * (mobile ? 68 : 50);
        const y = delta * (mobile ? 2.6 : 5.2);
        const z =
          -distance * (mobile ? 360 : 820) +
          focus * (mobile ? 40 : 90) +
          enter * (mobile ? 180 : 340);
        const rotate = delta * (mobile ? -16 : -28);
        const zoom =
          (mobile ? 0.92 : 0.84) +
          focus * (mobile ? 0.08 : 0.16) +
          enter * (mobile ? 0.14 : 0.28);
        const opacity =
          distance > 1.4 ? 0 : Math.max(0.04, 1 - distance * (mobile ? 0.72 : 0.5) - enter * 0.35);
        screen.style.transform = `translate3d(calc(-50% + ${x}vw), calc(-50% + ${y}vh), ${z}px) rotateY(${rotate}deg) scale(${zoom})`;
        screen.style.opacity = opacity.toFixed(3);
        screen.style.zIndex = String(30 - Math.round(distance * 8) + (delta < 0 ? 0 : 2));
      });
      const next = Math.min(SCREENS.length - 1, Math.max(0, Math.floor(local + 0.52)));
      if (next !== activeScreenRef.current) {
        activeScreenRef.current = next;
        setActiveScreen(next);
      }
    };
    const onScroll = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(paint);
    };
    paint();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.cancelAnimationFrame(frame);
    };
  }, [reduced]);

  function chooseObject(index: number) {
    setHeld(true);
    if (index === objectIndex) return;
    setSwap(true);
    window.setTimeout(() => {
      setObjectIndex(index);
      setSwap(false);
    }, reduced ? 0 : 280);
  }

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
    if (!consent) {
      setError(
        role === "vendor"
          ? "Acceptez les CGV et le contrat de sous-traitance des données."
          : "Acceptez les conditions générales d'utilisation.",
      );
      return;
    }
    const params = new URLSearchParams({ role, email });
    if (role === "vendor" && plan) params.set("plan", plan);
    router.push(`/inscription?${params.toString()}`);
  }

  const object = OBJECTS[objectIndex];
  const screen = SCREENS[Math.min(activeScreen, SCREENS.length - 1)];

  return (
    <div className="rl-landing rl-landing-immersive">
      <header className="rl-landing-header">
        <Link href="/" className="rl-landing-logo" aria-label="RINGLINK">
          <RinglinkWordmark />
        </Link>
        <Link href="/connexion" className="rl-bubble">
          Se connecter
        </Link>
      </header>

      <section ref={openRef} className="rl-open" aria-label="Ouverture">
        <h1 className="rl-open-word">RINGLINK</h1>
        <div className="rl-open-stage">
          <div className="rl-open-halo" />
          <div className={swap ? "rl-open-object is-swap" : "rl-open-object"}>
            <Image src={object.src} alt="" width={880} height={880} sizes="(max-width: 899px) 52vw, 28vw" quality={60} preload />
          </div>
        </div>
        <div className="rl-open-foot">
          <div className="rl-open-caption">
            <p className="rl-open-name">{object.name}</p>
            <span className="rl-open-rule" />
            <p className="rl-open-benefit">{object.benefit}</p>
            <ul className="rl-benefits rl-open-benefits">
              {object.benefits.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <div className="rl-open-pills" role="tablist" aria-label="Objets du mariage">
            {OBJECTS.map((item, index) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={index === objectIndex}
                  className="rl-open-pill"
                  onClick={() => chooseObject(index)}
                >
                  <span className="rl-open-pill-icon">
                    <Icon size={18} strokeWidth={1.5} aria-hidden />
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
          <a className="rl-open-scroll" href="#fonctions">
            Défiler pour entrer ↓
          </a>
        </div>
      </section>

      <section ref={journeyRef} id="fonctions" className="rl-journey" aria-label="Fonctions de Ringlink">
        <div className="rl-journey-stage">
          <div className="rl-journey-world">
            {SCREENS.map((item, index) => (
              <figure
                key={item.id}
                className={"mobileSrcSet" in item ? "rl-journey-screen is-phone" : "rl-journey-screen"}
                ref={(node) => {
                  screenRefs.current[index] = node;
                }}
              >
                <picture>
                  {"mobileSrcSet" in item ? <source media="(max-width: 899px)" srcSet={item.mobileSrcSet} /> : null}
                  <Image
                    src={item.src}
                    alt={item.alt}
                    width={1440}
                    height={900}
                    sizes="(max-width: 899px) 58vw, 70vw"
                    quality={60}
                    loading="lazy"
                  />
                </picture>
              </figure>
            ))}
          </div>
          <div className="rl-journey-copy">
            <p className="rl-journey-kicker">{screen.kicker}</p>
            <h2>{screen.title}</h2>
            <p>{screen.text}</p>
            <ul className="rl-benefits">
              {screen.benefits.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
        <div className="rl-journey-static">
          {SCREENS.map((item) => (
            <article key={item.id}>
              <p className="rl-journey-kicker">{item.kicker}</p>
              <h2>{item.title}</h2>
              <p>{item.text}</p>
              <ul className="rl-benefits">
                {item.benefits.map((benefit) => (
                  <li key={benefit}>{benefit}</li>
                ))}
              </ul>
              <picture>
                {"mobileSrcSet" in item ? <source media="(max-width: 899px)" srcSet={item.mobileSrcSet} /> : null}
                <Image src={item.src} alt={item.alt} width={780} height={520} sizes="100vw" quality={60} loading="lazy" />
              </picture>
            </article>
          ))}
        </div>
      </section>

      <section className="rl-pricing" id="tarifs" aria-labelledby="tarifs-title">
        <div className="rl-pricing-head">
          <div>
            <p className="rl-journey-kicker">Tarifs prestataires</p>
            <h2 id="tarifs-title">Choisissez votre formule.</h2>
          </div>
          <p>
            Commencez par 14 jours d&apos;essai gratuit sur Pro.
            <br />
            Ringlink reste gratuit pour les couples.
          </p>
        </div>
        {foundersOpen ? (
          <>
            <div className="rl-founder-intro">
              <p>
                <strong>Offre fondateurs : −30 % à vie</strong> pour les 20 premiers prestataires payants, tant que l&apos;abonnement continue.
              </p>
              {placesLabel ? <p>{placesLabel}.</p> : null}
              <p>La remise est perdue en cas de résiliation.</p>
            </div>
            <p className="rl-founder-note">{FOUNDERS_OPENING_NOTE}.</p>
          </>
        ) : null}
        <div className="rl-plans">
          {PLAN_OFFERS.map((offer) => (
            <article key={offer.id} className="rl-plan">
              <h3>{offer.label}</h3>
              <p className="rl-plan-price">
                {formatPriceEuros(offer.cents)}
                <span> / mois</span>
              </p>
              {foundersOpen ? (
                <div className="rl-plan-founder">
                  <span>Tarif fondateur</span>
                  <strong>{formatPriceEuros(foundersPriceCents(offer.cents, true))} / mois</strong>
                </div>
              ) : null}
              <p className="rl-plan-summary">{planLimitSummary(offer.id)}</p>
              <ul className="rl-benefits rl-plan-benefits">
                {planCardHighlights(offer.id).map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              <Link href={vendorSignupHref(offer.id)} className="rl-bubble rl-choose" aria-label={`Choisir ${offer.label}`}>
                Choisir
              </Link>
            </article>
          ))}
        </div>
        <p className="rl-pricing-vat">TVA non applicable, art. L.233-3 du CIBS</p>
      </section>

      <section className="rl-landing-enter" id="entrer">
        <div className="rl-landing-main">
          <h2 className="rl-landing-title">
            L&apos;application du
            <br />
            mariage de demain
          </h2>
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
                      quality={60}
                      sizes="(max-width: 899px) 100vw, 52vw"
                      className="rl-card-photo"
                      style={{ objectPosition: card.position }}
                      loading="lazy"
                    />
                    <div className="rl-card-veil" />
                    <div className="rl-card-copy">
                      <h2>{card.title}</h2>
                      <p>{card.text}</p>
                      <ul className="rl-benefits rl-card-benefits">
                        {card.benefits.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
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
                      {role === "vendor" ? (
                        <div className="rl-selected-plan">
                          <label htmlFor="selected-plan">Formule choisie</label>
                          <select id="selected-plan" name="plan" value={plan} onChange={(event) => setPlan(event.target.value)}>
                            {PLAN_OFFERS.map((offer) => (
                              <option key={offer.id} value={offer.id}>
                                {offer.label} — {formatPriceEuros(offer.cents)} / mois
                              </option>
                            ))}
                          </select>
                          <p>
                            {foundersOpen
                              ? "Tarif fondateurs −30 % à vie à l'ouverture du paiement (20 places). TVA non applicable, art. L.233-3 du CIBS."
                              : "TVA non applicable, art. L.233-3 du CIBS."}
                          </p>
                        </div>
                      ) : null}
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
                      <div className="rl-signup-legal">
                        <label className="rl-consent">
                          <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} />
                          <span>
                            {role === "vendor" ? (
                              <>
                                J’accepte les <Link href="/cgv">CGV</Link> et le <Link href="/sous-traitance">contrat de sous-traitance des données</Link>
                              </>
                            ) : (
                              <>
                                J’accepte les <Link href="/cgu">conditions générales d’utilisation</Link>
                              </>
                            )}
                          </span>
                        </label>
                        <p className="rl-gdpr">
                          Vos données sont traitées pour gérer votre compte, voir notre{" "}
                          <Link href="/confidentialite">politique de confidentialité</Link>
                        </p>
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
      </section>
      <footer className="rl-landing-legal">
        <Link href="/cgu">CGU</Link>
        {" · "}
        <Link href="/cgv">CGV</Link>
        {" · "}
        <Link href="#tarifs">Tarifs</Link>
        {" · "}
        <Link href="/confidentialite">Confidentialité</Link>
        {" · "}
        <Link href="/sous-traitance">Sous-traitance</Link>
        {" · "}
        <Link href="/mentions-legales">Mentions légales</Link>
        {" · "}
        <Link href="/contact">Contact</Link>
        {" · "}
        <Link href="/devenir-testeur">Devenir testeur · 20 places</Link>
        {" · "}
        <CookieManageButton />
        {" · "}
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
      </footer>
    </div>
  );
}
