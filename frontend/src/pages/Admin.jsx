import { useEffect, useState } from "react";
import api, { formatApiErrorDetail } from "@/lib/api";
import { mediaUrl } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Plus, Pencil, Trash2, Package, ShoppingCart, Users, Euro, Upload } from "lucide-react";
import { toast } from "sonner";
import { subcatValues } from "@/lib/categories";

const CATS = ["hommes", "femmes", "enfants", "accessoires"];
const STATUSES = ["en_attente_paiement", "payee", "expediee", "livree", "annulee"];
const STATUS_LABEL = { en_attente_paiement: "Paiement en attente", payee: "Payée", expediee: "Expédiée", livree: "Livrée", annulee: "Annulée" };

const empty = { name: "", description: "", price: "", category: "femmes", subcategory: "", image_url: "", sizes: "", colors: "", stock: "", featured: false };

export default function Admin() {
  const [stats, setStats] = useState(null);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);
  const [uploading, setUploading] = useState(false);

  const uploadImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const { data } = await api.post("/upload", fd, { headers: { "Content-Type": "multipart/form-data" } });
      const absolute = data.url; // store relative /api/files/... path
      setForm((f) => ({ ...f, image_url: absolute }));
      toast.success("Image téléversée");
    } catch (err) {
      toast.error(formatApiErrorDetail(err.response?.data?.detail));
    } finally {
      setUploading(false);
    }
  };

  const load = () => {
    api.get("/admin/stats").then((r) => setStats(r.data));
    api.get("/products").then((r) => setProducts(r.data));
    api.get("/admin/orders").then((r) => setOrders(r.data));
  };
  useEffect(load, []);

  const openNew = () => { setEditing(null); setForm(empty); setDialogOpen(true); };
  const openEdit = (p) => {
    setEditing(p);
    setForm({ ...p, subcategory: p.subcategory || "", price: String(p.price), stock: String(p.stock), sizes: (p.sizes || []).join(", "), colors: (p.colors || []).join(", ") });
    setDialogOpen(true);
  };

  const save = async (e) => {
    e.preventDefault();
    const payload = {
      name: form.name, description: form.description, price: parseFloat(String(form.price).replace(",", ".")) || 0,
      category: form.category, subcategory: form.subcategory || "", image_url: form.image_url,
      sizes: form.sizes ? form.sizes.split(",").map((s) => s.trim()).filter(Boolean) : [],
      colors: form.colors ? form.colors.split(",").map((s) => s.trim()).filter(Boolean) : [],
      stock: parseInt(String(form.stock).replace(/[^0-9-]/g, "")) || 0, featured: form.featured, images: [],
    };
    try {
      if (editing) await api.put(`/products/${editing.id}`, payload);
      else await api.post("/products", payload);
      toast.success(editing ? "Produit mis à jour" : "Produit créé");
      setDialogOpen(false);
      load();
    } catch (err) {
      toast.error(formatApiErrorDetail(err.response?.data?.detail));
    }
  };

  const remove = async (id) => {
    if (!window.confirm("Supprimer ce produit ?")) return;
    await api.delete(`/products/${id}`);
    toast.success("Produit supprimé");
    load();
  };

  const changeStatus = async (id, status) => {
    await api.put(`/admin/orders/${id}`, { status });
    toast.success("Statut mis à jour");
    load();
  };

  const statCards = stats ? [
    { icon: Euro, label: "Chiffre d'affaires", value: `${stats.revenue.toFixed(2)} €` },
    { icon: ShoppingCart, label: "Commandes", value: stats.orders },
    { icon: Package, label: "Produits", value: stats.products },
    { icon: Users, label: "Clients", value: stats.customers },
  ] : [];

  return (
    <div className="max-w-[1400px] mx-auto px-5 md:px-8 py-10">
      <h1 className="font-display text-4xl font-semibold tracking-tight mb-8">Administration</h1>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
        {statCards.map((s, i) => (
          <div key={i} className="border border-border rounded-xl p-5" data-testid={`stat-${i}`}>
            <s.icon className="h-5 w-5 text-primary mb-3" />
            <p className="text-2xl font-display font-semibold">{s.value}</p>
            <p className="text-sm text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </div>

      <Tabs defaultValue="products">
        <TabsList className="mb-6">
          <TabsTrigger value="products" data-testid="tab-products">Produits</TabsTrigger>
          <TabsTrigger value="orders" data-testid="tab-orders">Commandes</TabsTrigger>
        </TabsList>

        <TabsContent value="products">
          <div className="flex justify-end mb-4">
            <Button onClick={openNew} data-testid="add-product-btn" className="rounded-full"><Plus className="h-4 w-4 mr-1" /> Nouveau produit</Button>
          </div>
          <div className="border border-border rounded-xl overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Produit</TableHead>
                  <TableHead>Catégorie</TableHead>
                  <TableHead>Prix</TableHead>
                  <TableHead>Stock</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {products.map((p) => (
                  <TableRow key={p.id} data-testid={`product-row-${p.id}`}>
                    <TableCell className="flex items-center gap-3">
                      <img src={mediaUrl(p.image_url)} alt={p.name} className="h-10 w-9 object-cover rounded" />
                      <span className="font-medium">{p.name}</span>
                    </TableCell>
                    <TableCell className="capitalize">{p.category}</TableCell>
                    <TableCell>{p.price.toFixed(2)} €</TableCell>
                    <TableCell>{p.stock}</TableCell>
                    <TableCell className="text-right">
                      <button onClick={() => openEdit(p)} data-testid={`edit-${p.id}`} className="p-2 hover:text-primary"><Pencil className="h-4 w-4" /></button>
                      <button onClick={() => remove(p.id)} data-testid={`delete-${p.id}`} className="p-2 hover:text-destructive"><Trash2 className="h-4 w-4" /></button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        <TabsContent value="orders">
          <div className="space-y-4">
            {orders.length === 0 && <p className="text-muted-foreground">Aucune commande.</p>}
            {orders.map((o) => (
              <div key={o.id} className="border border-border rounded-xl p-5" data-testid={`admin-order-${o.id}`}>
                <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                  <div>
                    <p className="font-mono text-sm">#{o.id.slice(-8)}</p>
                    <p className="text-sm text-muted-foreground">{o.user_email} · {o.shipping?.full_name}, {o.shipping?.city}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-display font-semibold">{o.total.toFixed(2)} €</span>
                    <Select value={o.status} onValueChange={(v) => changeStatus(o.id, v)}>
                      <SelectTrigger className="w-40" data-testid={`order-status-${o.id}`}><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {STATUSES.map((s) => <SelectItem key={s} value={s}>{STATUS_LABEL[s]}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="text-sm text-muted-foreground">
                  {o.items.map((i, idx) => <span key={idx}>{i.name} ×{i.qty}{idx < o.items.length - 1 ? ", " : ""}</span>)}
                </div>
              </div>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing ? "Modifier le produit" : "Nouveau produit"}</DialogTitle></DialogHeader>
          <form onSubmit={save} className="space-y-4">
            <div><Label>Nom</Label><Input required data-testid="pf-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1.5" /></div>
            <div><Label>Description</Label><Textarea data-testid="pf-desc" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="mt-1.5" /></div>
            <div className="grid grid-cols-2 gap-4">
              <div><Label>Prix (€)</Label><Input required inputMode="decimal" data-testid="pf-price" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="mt-1.5" placeholder="ex : 20 ou 20,00" /></div>
              <div><Label>Stock</Label><Input type="number" data-testid="pf-stock" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} className="mt-1.5" /></div>
            </div>
            <div>
              <Label>Catégorie</Label>
              <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v, subcategory: "" })}>
                <SelectTrigger className="mt-1.5" data-testid="pf-category"><SelectValue /></SelectTrigger>
                <SelectContent>{CATS.map((c) => <SelectItem key={c} value={c} className="capitalize">{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label>Sous-catégorie</Label>
              <Select value={form.subcategory || "__none__"} onValueChange={(v) => setForm({ ...form, subcategory: v === "__none__" ? "" : v })}>
                <SelectTrigger className="mt-1.5" data-testid="pf-subcategory"><SelectValue placeholder="Aucune" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">Aucune</SelectItem>
                  {(subcatValues(form.category) || []).map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Image du produit</Label>
              <div className="mt-1.5 flex items-center gap-4">
                {form.image_url ? (
                  <img src={mediaUrl(form.image_url)} alt="aperçu" className="h-20 w-16 object-cover rounded-lg border border-border" data-testid="pf-image-preview" />
                ) : (
                  <div className="h-20 w-16 rounded-lg border border-dashed border-border flex items-center justify-center text-muted-foreground">
                    <Upload className="h-5 w-5" />
                  </div>
                )}
                <div className="flex-1">
                  <input id="pf-file" type="file" accept="image/*" onChange={uploadImage} data-testid="pf-file" className="block w-full text-sm text-muted-foreground file:mr-3 file:py-2 file:px-4 file:rounded-full file:border-0 file:bg-primary file:text-primary-foreground file:font-medium file:cursor-pointer" />
                  {uploading && <p className="text-xs text-primary mt-1">Téléversement…</p>}
                </div>
              </div>
              <Input data-testid="pf-image" value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} className="mt-2 text-xs" placeholder="…ou coller une URL d'image" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div><Label>Tailles (séparées par ,)</Label><Input data-testid="pf-sizes" value={form.sizes} onChange={(e) => setForm({ ...form, sizes: e.target.value })} className="mt-1.5" placeholder="S, M, L" /></div>
              <div><Label>Couleurs (séparées par ,)</Label><Input data-testid="pf-colors" value={form.colors} onChange={(e) => setForm({ ...form, colors: e.target.value })} className="mt-1.5" placeholder="Bleu, Noir" /></div>
            </div>
            <div className="flex items-center gap-3">
              <Switch checked={form.featured} onCheckedChange={(v) => setForm({ ...form, featured: v })} data-testid="pf-featured" />
              <Label>Coup de cœur (mis en avant)</Label>
            </div>
            <DialogFooter>
              <Button type="submit" data-testid="pf-save" className="rounded-full">{editing ? "Enregistrer" : "Créer"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
