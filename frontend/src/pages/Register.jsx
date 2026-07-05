import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function Register() {
  const { register, formatApiErrorDetail } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await register(name, email, password);
      navigate("/");
    } catch (err) {
      setError(formatApiErrorDetail(err.response?.data?.detail) || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-5 py-20">
      <h1 className="font-display text-4xl font-semibold tracking-tight mb-2">Créer un compte</h1>
      <p className="text-muted-foreground mb-8">Rejoignez DH Collection en quelques secondes.</p>
      <form onSubmit={submit} className="space-y-5">
        <div>
          <Label htmlFor="name">Nom complet</Label>
          <Input id="name" data-testid="register-name" value={name} onChange={(e) => setName(e.target.value)} required className="mt-1.5 rounded-xl" />
        </div>
        <div>
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" data-testid="register-email" value={email} onChange={(e) => setEmail(e.target.value)} required className="mt-1.5 rounded-xl" />
        </div>
        <div>
          <Label htmlFor="password">Mot de passe</Label>
          <Input id="password" type="password" data-testid="register-password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} className="mt-1.5 rounded-xl" />
        </div>
        {error && <p data-testid="register-error" className="text-sm text-destructive">{error}</p>}
        <Button type="submit" data-testid="register-submit" disabled={loading} className="w-full rounded-full py-6 text-base">
          {loading ? "Création…" : "Créer mon compte"}
        </Button>
      </form>
      <p className="text-sm text-muted-foreground mt-6 text-center">
        Déjà un compte ? <Link to="/login" className="text-primary font-medium">Se connecter</Link>
      </p>
    </div>
  );
}
