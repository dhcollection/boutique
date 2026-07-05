export const SUBCATEGORIES = {
  femmes: ["Robes", "T-shirts", "Pantalons", "Chemises", "Jupes", "Vestes"],
  hommes: ["T-shirts", "Chemises", "Pantalons", "Vestes", "Pulls"],
  enfants: {
    Fille: ["T-shirts", "Pantalons", "Chemises", "Shorts", "Culottes"],
    "Garçon": ["T-shirts", "Pantalons", "Chemises", "Shorts", "Culottes"],
  },
  accessoires: ["Sacs", "Chaussures", "Lunettes", "Ceintures", "Bijoux", "Chapeaux"],
};

export const isGrouped = (cat) => !!SUBCATEGORIES[cat] && !Array.isArray(SUBCATEGORIES[cat]);

// Flattened subcategory values for filter chips / admin select.
export function subcatValues(cat) {
  const s = SUBCATEGORIES[cat];
  if (!s) return [];
  if (Array.isArray(s)) return s;
  const out = [];
  Object.entries(s).forEach(([group, items]) => {
    out.push(group);
    items.forEach((it) => out.push(`${group} - ${it}`));
  });
  return out;
}
