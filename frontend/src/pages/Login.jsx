import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function Login() {
  const { login, formatApiErrorDetail } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const u = await login(email, password);
      navigate(u.role === "admin" ? "/admin" : "/");
    } catch (err) {
      setError(formatApiErrorDetail(err.response?.data?.detail) || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-5 py-20">
      <h1 className="font-display text-4xl font-semibold tracking-tight mb-2">Connexion</h1>
      <p className="text-muted-foreground mb-8">Content de vous revoir chez DH Collection.</p>
      <form onSubmit={submit} className="space-y-5">
        <div>
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" data-testid="login-email" value={email} onChange={(e) => setEmail(e.target.value)} required className="mt-1.5 rounded-xl" />
        </div>
        <div>
          <Label htmlFor="password">Mot de passe</Label>
          <Input id="password" type="password" data-testid="login-password" value={password} onChange={(e) => setPassword(e.target.value)} required className="mt-1.5 rounded-xl" />
        </div>
        {error && <p data-testid="login-error" className="text-sm text-destructive">{error}</p>}
        <Button type="submit" data-testid="login-submit" disabled={loading} className="w-full rounded-full py-6 text-base">
          {loading ? "Connexion…" : "Se connecter"}
        </Button>
      </form>
      <p className="text-sm text-muted-foreground mt-6 text-center">
        Pas encore de compte ? <Link to="/register" className="text-primary font-medium">Créer un compte</Link>
      </p>
    </div>
  );
}
