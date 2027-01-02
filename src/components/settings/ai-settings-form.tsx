"use client";

import { useActionState } from "react";
import { saveAiSettings } from "@/server/actions/ai-settings";

export function AiSettingsForm({ enabled }: { enabled: boolean }) {
  const [state, action, pending] = useActionState(saveAiSettings, {});
  const toast = state.success ? "Enregistré" : state.error ?? null;

  return (
    <>
      <form action={action} className="form">
        <h2>Agent IA</h2>
        <p>Décidez si vous souhaitez utiliser l&apos;assistant d&apos;intelligence artificielle de Ringlink.</p>
        <p>
          <strong>Activer l&apos;agent IA</strong>
        </p>
        <label className="row">
          <span className="grow">{enabled ? "Activé — vous pouvez demander de l'aide à l'agent IA." : "Désactivé — l'agent IA n'est pas disponible et aucune nouvelle demande ne lui est envoyée."}</span>
          <input type="checkbox" name="enabled" defaultChecked={enabled} />
        </label>
        <p className="fine">Vous pouvez modifier ce réglage à tout moment. Le reste de Ringlink reste accessible.</p>
        <h3>Ce que fait l&apos;agent</h3>
        <p>
          L&apos;agent IA vous aide à rédiger un message, un devis ou une réponse, et vous propose des suggestions. Lorsqu&apos;il prépare un
          contenu marketing, il ne propose que des photos de mariages dont l&apos;autorisation couvre l&apos;usage choisi.
        </p>
        <h3>Données utilisées</h3>
        <p>
          L&apos;agent reçoit uniquement les informations nécessaires à votre demande : votre texte et les contenus que vous lui transmettez. À
          votre demande, il peut aussi utiliser les données de vos dossiers, y compris celles de vos couples, si elles sont nécessaires pour
          vous répondre.
        </p>
        <p>Nous vous conseillons de ne pas lui transmettre d&apos;informations sensibles, par exemple sur la santé ou les convictions religieuses, sauf nécessité absolue.</p>
        <h3>Fournisseur et protection des données</h3>
        <p>
          L&apos;agent utilise <strong>Google Gemini 2.5 Flash</strong>, par l&apos;intermédiaire de <strong>Vercel AI Gateway</strong>. Les
          demandes sont acheminées uniquement vers Google.
        </p>
        <p>
          Ringlink envoie ses demandes avec une option de non-conservation des données. Selon les conditions applicables à l&apos;utilisation
          payante de Gemini, les données transmises ne servent pas à entraîner les modèles de Google. Ringlink n&apos;utilise pas non plus vos
          données pour entraîner des modèles d&apos;intelligence artificielle.
        </p>
        <p>Ce traitement peut entraîner des transferts vers les États-Unis ou d&apos;autres pays, encadrés dans les conditions décrites dans notre politique de confidentialité.</p>
        <p>
          Les demandes et les réponses conservées dans Ringlink le restent pendant l&apos;activité de votre compte, puis sont supprimées avec
          vos autres données. Désactiver l&apos;agent ne supprime pas les contenus déjà enregistrés. Pour demander leur suppression anticipée,
          écrivez à contact@ringlink.fr.
        </p>
        <h3>Vous gardez la main</h3>
        <p>
          L&apos;agent propose ; vous décidez. Ses réponses peuvent être inexactes ou incomplètes. Relisez et vérifiez chaque contenu avant de
          l&apos;utiliser ou de l&apos;envoyer. Aucune décision ayant des effets juridiques, ou affectant une personne de manière significative,
          n&apos;est prise uniquement par l&apos;agent.
        </p>
        <p>L&apos;agent propose, vous validez toujours avant tout envoi.</p>
        <h3>Transparence</h3>
        <p>
          Conformément à l&apos;article 50 du règlement européen sur l&apos;intelligence artificielle (règlement (UE) 2024/1689), Ringlink vous
          indique clairement lorsque vous échangez avec une intelligence artificielle et signale les contenus qu&apos;elle a générés.
        </p>
        <p>
          <strong>Généré par IA</strong> · après modification : <strong>Généré par IA, puis modifié</strong>
        </p>
        <p className="fine">Vérifiez le contenu avant de l&apos;envoyer. Si vous utilisez un contenu généré par IA, respectez les obligations de transparence qui s&apos;appliquent à sa diffusion.</p>
        <p>
          <a href="/confidentialite">Politique de confidentialité</a>
          {" · "}
          <a href="/sous-traitance">Contrat de sous-traitance</a>
        </p>
        <p>Une question ? Écrivez à contact@ringlink.fr.</p>
        <button className="btn primary" type="submit" disabled={pending}>
          Enregistrer
        </button>
        {state.error ? <p role="alert">{state.error}</p> : null}
        {state.success ? <p role="status">{state.success}</p> : null}
      </form>
      {toast ? (
        <div role="status" className="fixed inset-x-4 bottom-6 z-40 rounded-3xl bg-ink px-4 py-4 text-sm leading-6 text-ivory shadow-lg md:bottom-auto md:left-6 md:right-auto md:top-24 md:max-w-sm">
          {toast}
        </div>
      ) : null}
    </>
  );
}
