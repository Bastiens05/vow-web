export default function WeddingLoading() {
  return (
    <div className="mqv-overview" aria-busy="true" aria-label="Chargement">
      <section className="mqv-block">
        <h2>Paiements</h2>
        <span className="mqv-skel" style={{ width: "70%", marginTop: 12 }} />
      </section>
      <section className="mqv-block">
        <h2>Prochaines étapes</h2>
        <span className="mqv-skel" style={{ width: "80%", marginTop: 12 }} />
      </section>
    </div>
  );
}
