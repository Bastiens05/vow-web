export const WITHDRAWAL_FORM = `Formulaire de rétractation
(Veuillez compléter et renvoyer le présent formulaire uniquement si vous souhaitez vous rétracter du contrat.)

À l'attention de [nom du prestataire], [adresse], [e-mail] :

Je/nous (*) vous notifie/notifions (*) par la présente ma/notre (*) rétractation du contrat portant sur la prestation de services / la vente (*) ci-dessous :

Commandé le (*) / reçu le (*) :
Nom du (des) consommateur(s) :
Adresse du (des) consommateur(s) :
Signature du (des) consommateur(s) (uniquement en cas de notification du présent formulaire sur papier) :
Date :

(*) Rayez la mention inutile.`;

export const CGV_TEXT = `Conditions générales de vente — Ringlink

1. Objet. Les présentes conditions s'appliquent à la prestation photographique et, le cas échéant, à la fourniture d'un album ou d'autres biens.
2. Prix. Les prix sont indiqués en euros TTC. L'acompte, distinct des arrhes, engage les deux parties.
3. Rétractation. Pour un contrat conclu à distance, le client particulier dispose de 14 jours pour se rétracter, sauf exception légale. Le formulaire type est joint.
4. Droit à l'image. L'autorisation de diffusion est distincte des droits d'auteur et se donne par cases séparées, non précochées.
5. Données. Les données du mariage servent à exécuter la prestation. Export et suppression sont proposés dans les réglages.
6. Médiation. En cas de litige, le client peut recourir au médiateur de la consommation indiqué sur le devis.`;

export function downloadTextFile(filename: string, content: string) {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
