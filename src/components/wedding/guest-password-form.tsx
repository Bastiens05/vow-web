export function GuestPasswordForm({ token, error }: { token: string; error: string | null }) {
  return (
    <div className="mq-livraisons">
      <div className="wrap galerie-wrap">
        <p className="fine">Galerie privée</p>
        <h1>Mot de passe</h1>
        <form className="galerie-share" action={`/api/galerie/invite-acces`} method="post">
          <input type="hidden" name="token" value={token} />
          <label>
            Mot de passe de la galerie
            <input name="password" type="password" autoComplete="current-password" required />
          </label>
          {error ? <p>{error}</p> : null}
          <button type="submit">Ouvrir la galerie</button>
        </form>
      </div>
    </div>
  );
}
