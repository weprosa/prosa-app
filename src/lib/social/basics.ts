import type { Basic, BasicType } from './types';

/** Subconjunto estrutural do contrato real; não depende da feature de onboarding. */
export type BasicPreferences = {
  relationship_intention?: 'serious_relationship' | 'casual' | 'open_to_exploring' | null;
  target_child_situation?:
    'has_children' | 'wants_children' | 'does_not_want_children' | 'open_to_children' | null;
  alcohol_frequency?: 'never' | 'social' | 'frequent' | null;
  smoking_frequency?: 'never' | 'social' | 'frequent' | null;
  religion_importance?: 'low' | 'medium' | 'high' | null;
};

const labels = {
  relationship_intention: {
    serious_relationship: 'Relacionamento sério',
    casual: 'Algo casual',
    open_to_exploring: 'Em aberto sobre relacionamento',
  },
  target_child_situation: {
    has_children: 'Tem filhos',
    wants_children: 'Quer ter filhos',
    does_not_want_children: 'Não quer ter filhos',
    open_to_children: 'Em aberto sobre filhos',
  },
  alcohol_frequency: {
    never: 'Não bebe',
    social: 'Bebe socialmente',
    frequent: 'Bebe com frequência',
  },
  smoking_frequency: {
    never: 'Não fuma',
    social: 'Fuma socialmente',
    frequent: 'Fuma com frequência',
  },
  religion_importance: {
    low: 'Religião: importa pouco',
    medium: 'Religião: importa um pouco',
    high: 'Religião: importa muito',
  },
} as const;

const icons: Record<BasicType, Basic['icon']> = {
  relationship_intention: 'heart-outline',
  target_child_situation: 'accessibility-outline',
  alcohol_frequency: 'wine-outline',
  // Ionicons não possui cigarro riscado; o símbolo de proibição comunica a restrição.
  smoking_frequency: 'ban-outline',
  religion_importance: 'star-outline',
};

export function basicsFromPreferences(prefs: BasicPreferences | null | undefined): Basic[] {
  if (!prefs) return [];
  const result: Basic[] = [];
  function add<K extends BasicType>(type: K, value: BasicPreferences[K]) {
    if (!value) return;
    const options: Readonly<Record<string, string>> = labels[type];
    const label = options[value];
    if (label) result.push({ type, label, icon: icons[type] });
  }
  add('relationship_intention', prefs.relationship_intention);
  add('target_child_situation', prefs.target_child_situation);
  add('alcohol_frequency', prefs.alcohol_frequency);
  add('smoking_frequency', prefs.smoking_frequency);
  add('religion_importance', prefs.religion_importance);
  return result;
}
