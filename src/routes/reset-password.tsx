import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { validateRecoveryPassword } from "@/lib/password-recovery";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [
    { title: "Redefinir senha — Censo de Animais" },
    { name: "description", content: "Defina uma nova senha para sua conta da equipe do Censo de Animais." },
    { property: "og:title", content: "Redefinir senha — Censo de Animais" },
    { property: "og:description", content: "Recuperação segura de acesso à equipe." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex,nofollow" },
  ] }),
  component: ResetPassword,
});

function ResetPassword() {
  const [ready, setReady] = useState(false);
  const [valid, setValid] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    let alive = true;
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const recoveryLink = hash.get("type") === "recovery";
    const linkError = hash.has("error") || new URLSearchParams(window.location.search).has("error");
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!alive) return;
      if (event === "PASSWORD_RECOVERY" && session) { setValid(true); setReady(true); }
    });
    supabase.auth.getSession().then(({ data, error }) => {
      if (!alive) return;
      setValid(!linkError && !error && !!data.session);
      setReady(true);
      if (recoveryLink && !data.session) setMessage("O link não pôde ser validado. Solicite um novo link de recuperação.");
    }).catch(() => { if (alive) { setValid(false); setReady(true); } });
    return () => { alive = false; subscription.unsubscribe(); };
  }, []);

  async function save(event: FormEvent) {
    event.preventDefault();
    const validation = validateRecoveryPassword(password, confirmation);
    if (validation) { setMessage(validation); return; }
    if (!valid) return;
    setBusy(true); setMessage("");
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setPassword(""); setConfirmation(""); setSaved(true);
      await supabase.auth.signOut();
    } catch {
      setMessage("Não foi possível salvar a senha. Use um novo link de recuperação e uma senha forte que você ainda não tenha utilizado.");
    } finally { setBusy(false); }
  }

  return <main className="grid min-h-screen place-items-center bg-[#f6f4ec] p-5">
    <section className="w-full max-w-md rounded-3xl border bg-white p-8 shadow-xl">
      <h1 className="text-2xl font-bold">Redefinir senha</h1>
      {!ready ? <p role="status" className="mt-4">Validando link de recuperação...</p> : saved ? <>
        <p role="status" className="mt-4">Senha atualizada com sucesso. Entre com sua nova senha.</p>
        <Link to="/admin" className="mt-6 block font-semibold underline">Voltar ao acesso da equipe</Link>
      </> : !valid ? <>
        <p role="alert" className="mt-4">Este link é inválido ou expirou. Solicite um novo link em Esqueci minha senha.</p>
        <Link to="/admin" className="mt-6 block font-semibold underline">Solicitar novo link</Link>
      </> : <form onSubmit={save}>
        <p className="mt-3 text-sm">Escolha uma senha com pelo menos 8 caracteres.</p>
        {message && <p role="alert" className="mt-4 text-sm">{message}</p>}
        <label className="mt-6 block text-sm font-medium">Nova senha<input type="password" required minLength={8} autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} className="mt-1 w-full rounded-xl border p-3" /></label>
        <label className="mt-4 block text-sm font-medium">Confirme a nova senha<input type="password" required minLength={8} autoComplete="new-password" value={confirmation} onChange={e => setConfirmation(e.target.value)} className="mt-1 w-full rounded-xl border p-3" /></label>
        <button disabled={busy} className="mt-6 w-full rounded-xl bg-[#28523a] p-3 font-bold text-white">{busy ? "Salvando..." : "Salvar nova senha"}</button>
      </form>}
    </section>
  </main>;
}
