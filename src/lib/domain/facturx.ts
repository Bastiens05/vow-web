export type FacturxInvoice = {
  numberLabel: string;
  issuedOn: string;
  sellerName: string;
  sellerSiret: string;
  clientName: string;
  title: string;
  amountCents: number;
  vatExempt: boolean;
  kind: "facture" | "acompte" | "avoir";
  linkedInvoice?: string | null;
  assignmentNote?: string | null;
};

function xml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function amount(cents: number): string {
  return (cents / 100).toFixed(2);
}

/** CII XML Factur-X, profil minimum, pour un envoi ultérieur vers une plateforme agréée. */
export function facturxXml(invoice: FacturxInvoice): string {
  const typeCode = invoice.kind === "avoir" ? "381" : "380";
  const tax = invoice.vatExempt ? "E" : "S";
  return `<?xml version="1.0" encoding="UTF-8"?>
<rsm:CrossIndustryInvoice xmlns:rsm="urn:un:unece:uncefact:data:standard:CrossIndustryInvoice:100" xmlns:ram="urn:un:unece:uncefact:data:standard:ReusableAggregateBusinessInformationEntity:100" xmlns:udt="urn:un:unece:uncefact:data:standard:UnqualifiedDataType:100">
  <rsm:ExchangedDocumentContext>
    <ram:GuidelineSpecifiedDocumentContextParameter>
      <ram:ID>urn:factur-x.eu:1p0:minimum</ram:ID>
    </ram:GuidelineSpecifiedDocumentContextParameter>
  </rsm:ExchangedDocumentContext>
  <rsm:ExchangedDocument>
    <ram:ID>${xml(invoice.numberLabel)}</ram:ID>
    <ram:TypeCode>${typeCode}</ram:TypeCode>
    ${invoice.assignmentNote ? `<ram:IncludedNote><ram:Content>${xml(invoice.assignmentNote)}</ram:Content></ram:IncludedNote>` : ""}
    <ram:IssueDateTime><udt:DateTimeString format="102">${xml(invoice.issuedOn.replace(/-/g, ""))}</udt:DateTimeString></ram:IssueDateTime>
  </rsm:ExchangedDocument>
  <rsm:SupplyChainTradeTransaction>
    <ram:ApplicableHeaderTradeAgreement>
      <ram:SellerTradeParty>
        <ram:Name>${xml(invoice.sellerName)}</ram:Name>
        <ram:SpecifiedLegalOrganization><ram:ID>${xml(invoice.sellerSiret)}</ram:ID></ram:SpecifiedLegalOrganization>
      </ram:SellerTradeParty>
      <ram:BuyerTradeParty><ram:Name>${xml(invoice.clientName)}</ram:Name></ram:BuyerTradeParty>
    </ram:ApplicableHeaderTradeAgreement>
    <ram:ApplicableHeaderTradeSettlement>
      <ram:InvoiceCurrencyCode>EUR</ram:InvoiceCurrencyCode>
      <ram:ApplicableTradeTax>
        <ram:CalculatedAmount>${invoice.vatExempt ? "0.00" : amount(Math.round(invoice.amountCents * 0.2))}</ram:CalculatedAmount>
        <ram:TypeCode>VAT</ram:TypeCode>
        <ram:CategoryCode>${tax}</ram:CategoryCode>
        <ram:RateApplicablePercent>${invoice.vatExempt ? "0.00" : "20.00"}</ram:RateApplicablePercent>
      </ram:ApplicableTradeTax>
      <ram:SpecifiedTradeSettlementHeaderMonetarySummation>
        <ram:TaxBasisTotalAmount>${amount(invoice.amountCents)}</ram:TaxBasisTotalAmount>
        <ram:GrandTotalAmount>${amount(invoice.amountCents)}</ram:GrandTotalAmount>
        <ram:DuePayableAmount>${amount(invoice.amountCents)}</ram:DuePayableAmount>
      </ram:SpecifiedTradeSettlementHeaderMonetarySummation>
    </ram:ApplicableHeaderTradeSettlement>
  </rsm:SupplyChainTradeTransaction>
</rsm:CrossIndustryInvoice>
`;
}
