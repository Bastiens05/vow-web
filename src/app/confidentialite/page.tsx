import type { Metadata } from "next";
import Link from "next/link";
import { LegalScreen } from "@/components/marketing/legal-screen";
import { CONTACT_EMAIL, CONTACT_MAILTO, SUPPORT_EMAIL, SUPPORT_MAILTO } from "@/lib/contact";
import { legalRegistrationLine } from "@/lib/legal-config";
import { legalAddressLine } from "@/server/legal-address";

export const metadata: Metadata = { title: "Politique de confidentialité" };

export default function PrivacyPage() {
  return (
    <LegalScreen title="Politique de confidentialité">
      <p>Version du 6 décembre 2026, mise à jour le 1er janvier 2027.</p>
      <p>
        Cette politique décrit comment les données personnelles sont traitées sur Ringlink. Elle complète les{" "}
        <Link href="/cgu">conditions générales d&apos;utilisation</Link>. Contact :{" "}
        <a href={CONTACT_MAILTO}>{CONTACT_EMAIL}</a>. Aide : <a href={SUPPORT_MAILTO}>{SUPPORT_EMAIL}</a>.
      </p>

      <h2>1. Responsable de traitement</h2>
      <p>
        Le responsable de traitement des données liées à la fourniture du service, comptes et fonctionnement de
        l&apos;application, est Bastien Sellier EI, {legalRegistrationLine()}, {legalAddressLine()}. Contact :{" "}
        <a href={CONTACT_MAILTO}>{CONTACT_EMAIL}</a>. Aide : <a href={SUPPORT_MAILTO}>{SUPPORT_EMAIL}</a>.
      </p>
      <p>
        Pour les données d&apos;un mariage saisies par un couple ou un prestataire, le couple ou le prestataire est en
        principe responsable de traitement. Ringlink agit comme sous-traitant pour héberger et afficher ces données, afin
        de fournir le service.
      </p>

      <h2>2. Données collectées</h2>
      <p>Selon votre usage, le service peut traiter notamment :</p>
      <ul>
        <li>Compte et profil : e-mail, mot de passe stocké sous forme non lisible, nom, rôle, préférences de notification.</li>
        <li>Informations du mariage : noms, date, lieu, adresses, notes pratiques, programme du jour, invités.</li>
        <li>Prestataires : nom de l&apos;activité, métier, vitrine, invitations.</li>
        <li>Messages, documents, devis, contrats, factures, galeries et preuves de validation.</li>
        <li>Paiements d&apos;abonnement ou d&apos;acompte lorsque Stripe est utilisé, en mode test tant que l&apos;encaissement réel n&apos;est pas ouvert.</li>
        <li>E-mails de service : invitations, rappels, réinitialisation du mot de passe.</li>
        <li>
          Assistant prestataire : un extrait des informations déjà visibles pour le prestataire peut être transmis pour
          préparer une réponse ou un devis. L&apos;assistant n&apos;envoie rien sans validation.
        </li>
        <li>Journaux techniques nécessaires à la session, à la sécurité et au diagnostic d&apos;incident.</li>
      </ul>
      <p>Les consentements marketing ne sont jamais précochés.</p>

      <h2>3. Finalités et bases légales</h2>
      <ul>
        <li>Créer le compte et fournir l&apos;espace prestataire ou l&apos;espace mariés : exécution du contrat.</li>
        <li>Envoyer les e-mails de service : exécution du contrat.</li>
        <li>Assurer la sécurité et diagnostiquer un incident : intérêt légitime.</li>
        <li>Faire fonctionner l&apos;assistant, si le prestataire l&apos;utilise : exécution du contrat.</li>
        <li>Conserver factures et pièces comptables : obligation légale.</li>
        <li>Traiter les régimes et allergènes des invités : consentement explicite du couple, voir la section 4.</li>
      </ul>

      <h2>4. Données des invités, régimes et allergènes</h2>
      <p>
        Les informations sur les invités, nom, table, notes, régime alimentaire et allergènes, sont saisies par le couple,
        ou parfois par un prestataire autorisé pour la restauration. L&apos;invité ne crée en général pas de compte.
      </p>
      <p>
        Un régime alimentaire ou des allergènes peuvent révéler un état de santé. Ce sont des données particulières au
        sens de l&apos;article 9 du RGPD. Elles ne sont enregistrées qu&apos;avec le <strong>consentement explicite du
        couple</strong>. Ce consentement n&apos;est pas précoché. Ces données servent <strong>uniquement à la
        restauration</strong> : organisation du repas par le couple, le traiteur et, si besoin, le lieu. Elles ne sont
        pas utilisées pour la galerie, le marketing, l&apos;assistant ou un autre usage. Aucun diagnostic médical
        n&apos;est demandé.
      </p>
      <p>
        Lorsqu&apos;un invité indique lui-même un régime dans le formulaire de réponse, cette information n&apos;est
        enregistrée que si le couple a donné ce consentement explicite, et elle reste limitée à la restauration. Le
        consentement peut être retiré à tout moment dans l&apos;application ou en écrivant à{" "}
        <a href={CONTACT_MAILTO}>{CONTACT_EMAIL}</a>. Le retrait entraîne l&apos;effacement des régimes et allergènes
        concernés.
      </p>
      <p>
        Un invité peut exercer ses droits auprès du couple, ou en écrivant à{" "}
        <a href={CONTACT_MAILTO}>{CONTACT_EMAIL}</a>.
      </p>

      <h2>5. Destinataires</h2>
      <p>Les données d&apos;un mariage sont accessibles :</p>
      <ul>
        <li>à vous-même et aux autres membres de ce mariage, dans la limite de ce que leur rôle permet de voir ;</li>
        <li>à l&apos;éditeur, uniquement pour faire fonctionner le service, assurer la sécurité ou répondre à une obligation légale ;</li>
        <li>aux sous-traitants listés ci-dessous.</li>
      </ul>
      <p>
        La galerie privée est accessible au couple et au photographe. Les autres prestataires, par exemple le DJ,
        n&apos;y ont pas accès. Les régimes et allergènes sont visibles pour la restauration uniquement.
      </p>
      <p>Les données d&apos;un mariage ne sont pas vendues, ni utilisées pour de la publicité ciblée.</p>

      <h2>6. Sous-traitants et transferts hors de l&apos;Union européenne</h2>
      <ul>
        <li>
          <strong>Vercel Inc.</strong> (États-Unis) — hébergement de l&apos;application. Les fonctions serveur sont
          configurées à Paris. Des transferts hors de l&apos;Union européenne peuvent avoir lieu pour l&apos;exploitation
          de la plateforme et les journaux techniques. Garanties : participation au Data Privacy Framework (DPF) lorsque
          le prestataire y est certifié, et clauses contractuelles types (SCC) de la Commission européenne.
        </li>
        <li>
          <strong>Supabase</strong> — base de données, authentification et stockage des fichiers. Le projet est situé
          dans la région Paris. Le prestataire contractuel est Supabase Pte. Ltd. (Singapour), avec un affilié Supabase,
          Inc. (États-Unis) pouvant intervenir pour le support. Garanties : clauses contractuelles types (SCC) et, le cas
          échéant, Data Privacy Framework (DPF).
        </li>
        <li>
          <strong>Resend</strong> (Plus Five Five, Inc., États-Unis) — envoi des e-mails de service, lorsque cette voie
          est utilisée. Garanties : Data Privacy Framework (DPF) et clauses contractuelles types (SCC).
        </li>
        <li>
          <strong>Stripe</strong> — paiements d&apos;abonnement ou d&apos;acompte. Le paiement reste en mode test tant
          que l&apos;encaissement réel n&apos;est pas ouvert. Garanties : Data Privacy Framework (DPF) et clauses
          contractuelles types (SCC).
        </li>
        <li>
          <strong>Cloudflare R2</strong> — stockage des photos de galerie, juridiction Union européenne, lorsque ce
          stockage est activé. Tant que les accès R2 ne sont pas configurés, les fichiers restent dans Supabase Storage,
          région Paris.
        </li>
        <li>
          <strong>Fournisseur d&apos;intelligence artificielle</strong> — Vercel AI Gateway et Google, pour
          l&apos;assistant réservé aux prestataires, avec non-conservation demandée côté passerelle. Un transfert hors de
          l&apos;Union européenne d&apos;un extrait des données utiles à la réponse reste possible. Garanties : Data
          Privacy Framework (DPF) et clauses contractuelles types (SCC).
        </li>
      </ul>
      <p>
        Les services publics français de géocodage peuvent être appelés pour suggérer une adresse, en France. Ringlink ne
        transfère pas lui-même de fichiers vers un pays tiers en dehors de ces sous-traitants.
      </p>

      <h2>7. Durées de conservation</h2>
      <p>Les durées suivantes s&apos;appliquent :</p>
      <ul>
        <li>données du compte : pendant que le compte est actif. L&apos;export des données reste disponible 30 jours après la résiliation, puis les données sont supprimées ;</li>
        <li>factures et pièces comptables : 10 ans ;</li>
        <li>devis et contrats signés : 5 ans après la fin de la prestation ;</li>
        <li>messages : 3 ans après le mariage ;</li>
        <li>prospects : 3 ans après le dernier contact ;</li>
        <li>journaux techniques : 12 mois ;</li>
        <li>fiche Jour J conservée hors ligne sur l&apos;appareil : effacée 7 jours après le mariage.</li>
      </ul>
      <p>
        L&apos;export des données reste disponible 30 jours après la résiliation, puis les données sont supprimées, sauf
        obligation légale de conservation, notamment les factures et pièces comptables conservées 10 ans. Les copies de
        sauvegarde techniques peuvent subsister le temps de leur rotation, puis sont effacées.
      </p>
      <p>
        Les galeries livrées restent consultables par le couple pendant la durée du compte, dans la limite du stockage de
        la formule. Les preuves de validation de sélection et de bon pour impression sont conservées avec le dossier du
        mariage, puis selon les durées des devis et contrats lorsqu&apos;elles s&apos;y rattachent.
      </p>

      <h2>8. Cookies et traceurs</h2>
      <p>
        L&apos;application utilise des cookies nécessaires à la connexion et au maintien de la session. Aucun cookie de
        publicité n&apos;est déposé. Si une mesure d&apos;audience est activée plus tard, votre consentement sera
        demandé.
      </p>

      <h2>9. Vos droits</h2>
      <p>
        Vous disposez des droits d&apos;accès, de rectification, de suppression, de limitation, d&apos;opposition et de
        portabilité, ainsi que du droit de retirer un consentement. Les mariés et les prestataires disposent de
        l&apos;export et de la demande de suppression dans leurs réglages.
      </p>
      <p>
        Pour exercer vos droits, écrivez à <a href={CONTACT_MAILTO}>{CONTACT_EMAIL}</a>, en précisant l&apos;adresse
        e-mail de votre compte.
      </p>
      <p>
        Si vous estimez que vos droits ne sont pas respectés, vous pouvez adresser une réclamation à la CNIL :{" "}
        <a href="https://www.cnil.fr">https://www.cnil.fr</a>.
      </p>

      <h2>10. Mise à jour</h2>
      <p>
        Cette politique pourra être mise à jour. La date figurant en tête fait foi. En cas de changement important, les
        utilisateurs en seront informés par e-mail ou dans l&apos;application.
      </p>
      <p>
        Pour toute question : <a href={CONTACT_MAILTO}>{CONTACT_EMAIL}</a>. Aide :{" "}
        <a href={SUPPORT_MAILTO}>{SUPPORT_EMAIL}</a>. Voir aussi les{" "}
        <Link href="/mentions-legales">mentions légales</Link>.
      </p>
    </LegalScreen>
  );
}
