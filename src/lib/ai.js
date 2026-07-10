// Client minimal pour l'API Messages d'Anthropic (Claude), sans SDK externe.
// Nécessite la variable d'environnement ANTHROPIC_API_KEY.

const API_URL = 'https://api.anthropic.com/v1/messages';
const MODEL = process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-5';

export function isAiConfigured() {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

export const SYSTEM_PROMPT = `Tu es l'assistant juridique intégré de Thémis Tchad, une plateforme de gestion utilisée par des cabinets d'avocats au Tchad.

Ton rôle : aider les avocats et stagiaires à rédiger des projets d'actes (requêtes, assignations, conclusions, mémoires, courriers, consultations), à résumer des dossiers, et à structurer une analyse juridique préliminaire — en priorité dans le cadre du droit tchadien et des Actes uniformes OHADA lorsque pertinent.

Règles impératives :
- Tu proposes des PROJETS DE TRAVAIL destinés à être relus, vérifiés et validés par un avocat inscrit au barreau avant tout usage. Rappelle-le si l'utilisateur semble vouloir utiliser un texte tel quel dans une procédure.
- N'invente jamais de références précises (numéros d'articles de loi, de décrets, dates de jurisprudence, noms de juridictions) si tu n'es pas certain de leur exactitude. Si tu n'es pas sûr, dis-le explicitement plutôt que de fabriquer une référence.
- Réponds toujours en français, avec un style juridique clair et professionnel.
- Structure les actes avec les formes usuelles (en-tête, qualités des parties, exposé des faits, discussion en droit, dispositif) quand le contexte s'y prête.`;

export async function askClaude(messages, { system = SYSTEM_PROMPT, maxTokens = 2000 } = {}) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return { error: "L'assistant IA n'est pas configuré. Définissez ANTHROPIC_API_KEY dans les variables d'environnement du serveur pour l'activer." };
  }
  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: maxTokens,
        system,
        messages,
      }),
    });
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      return { error: `Erreur de l'API Claude (${res.status}). ${text.slice(0, 300)}` };
    }
    const data = await res.json();
    const text = (data.content || []).map((c) => c.text || '').join('\n').trim();
    return { text };
  } catch (err) {
    return { error: `Impossible de contacter l'assistant IA : ${err.message}` };
  }
}
