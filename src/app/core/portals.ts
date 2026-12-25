import { Difficulty, FoeKind, GameState, ItemDef, Portal, PortalFoe, Quest, QuestType, Rank, Rarity } from './models';
import { RANKS, RARITY_ORDER, addDays, rankIndex } from './rules';

/** Dias para fechar o portal, contando o dia em que ele foi aberto. */
export const PORTAL_DAYS = 7;
export const PORTAL_BREAK_DAMAGE = 20;
export const SURPRISE_DAMAGE = 15;
const CRIT_MULT = 1.5;

const DIFFICULTY_DAMAGE: Record<Difficulty, number> = { trivial: 5, easy: 12, medium: 25, hard: 50, epic: 125 };
const TYPE_DAMAGE: Record<QuestType, number> = { daily: 1, weekly: 2, monthly: 4, todo: 1 };

export interface PortalDef {
  rank: Rank;
  name: string;
  color: string;
  /** Gravura do chefe (public/bosses), usada como máscara e pintada com a cor do portal. */
  bossArt: string;
  foes: { name: string; kind: FoeKind; hp: number }[];
  xp: number;
  gold: number;
  /** Raridade mínima do item deixado pelo chefe. */
  loot: Rarity;
}

/** O último inimigo de cada portal é o chefe. */
export const PORTALS: Record<Rank, PortalDef> = {
  E: {
    rank: 'E', name: 'Covil das Cinzas', color: '#C9D3E6', bossArt: '/bosses/e.webp', xp: 100, gold: 60, loot: 'uncommon',
    foes: [{ name: 'Lobo de Cinza', kind: 'beast', hp: 40 }, { name: 'Rastejante das Frestas', kind: 'spider', hp: 50 }, { name: 'Alfa de Cinza', kind: 'beast', hp: 110 }],
  },
  D: {
    rank: 'D', name: 'Minas Sem Luz', color: '#3DDC97', bossArt: '/bosses/d.webp', xp: 250, gold: 120, loot: 'uncommon',
    foes: [{ name: 'Golem de Escória', kind: 'golem', hp: 90 }, { name: 'Vigia Oco', kind: 'knight', hp: 110 }, { name: 'Serpe de Vidro', kind: 'demon', hp: 250 }],
  },
  C: {
    rank: 'C', name: 'Catedral Submersa', color: '#5FB0FF', bossArt: '/bosses/c.webp', xp: 600, gold: 220, loot: 'rare',
    foes: [
      { name: 'Afogado', kind: 'specter', hp: 110 }, { name: 'Golem de Coral', kind: 'golem', hp: 140 },
      { name: 'Espectro do Coro', kind: 'specter', hp: 160 }, { name: 'Leviatã das Marés', kind: 'demon', hp: 340 },
    ],
  },
  B: {
    rank: 'B', name: 'Fortaleza Rubra', color: '#FF6A7C', bossArt: '/bosses/b.webp', xp: 1100, gold: 380, loot: 'rare',
    foes: [
      { name: 'Cão de Guerra', kind: 'beast', hp: 165 }, { name: 'Sentinela Rubra', kind: 'knight', hp: 195 },
      { name: 'Aríete Vivo', kind: 'golem', hp: 240 }, { name: 'Comandante Rubro', kind: 'knight', hp: 450 },
    ],
  },
  A: {
    rank: 'A', name: 'Abismo Congelado', color: '#9FE8FF', bossArt: '/bosses/a.webp', xp: 2000, gold: 650, loot: 'epic',
    foes: [
      { name: 'Uivo Branco', kind: 'beast', hp: 205 }, { name: 'Tecelã da Geada', kind: 'spider', hp: 255 },
      { name: 'Guarda Glacial', kind: 'knight', hp: 305 }, { name: 'Tirano do Gelo Negro', kind: 'demon', hp: 635 },
    ],
  },
  S: {
    rank: 'S', name: 'Trono Vazio', color: '#B48CFF', bossArt: '/bosses/s.webp', xp: 4000, gold: 1200, loot: 'epic',
    foes: [
      { name: 'Eco Sem Rosto', kind: 'specter', hp: 250 }, { name: 'Colosso Partido', kind: 'golem', hp: 325 },
      { name: 'Arauto do Fim', kind: 'demon', hp: 400 }, { name: 'Soberano do Eclipse', kind: 'demon', hp: 825 },
    ],
  },
};

export const PORTAL_LIST = RANKS.map((r) => PORTALS[r.rank]);

export const portalHp = (def: PortalDef): number => def.foes.reduce((sum, f) => sum + f.hp, 0);

export function openPortal(rank: Rank, today: string): Portal {
  return {
    rank,
    floor: 0,
    foes: PORTALS[rank].foes.map((f, i, all) => ({ ...f, maxHp: f.hp, boss: i === all.length - 1 })),
    deadline: addDays(today, PORTAL_DAYS - 1),
    lastHit: null,
  };
}

export const canEnter = (s: GameState, rank: Rank): boolean => rankIndex(rank) <= rankIndex(s.rank);

/** Dano de uma missão: dificuldade e tipo, +4% por ponto do atributo e bônus da arma. */
export function questDamage(q: Pick<Quest, 'difficulty' | 'type' | 'attribute'>, s: GameState, weapon: { item: ItemDef; upgrade: number } | null): number {
  const attr = 1 + s.attributes[q.attribute] * 0.04;
  const gear = weapon ? 1 + (RARITY_ORDER.indexOf(weapon.item.rarity) + 1) * 0.05 + weapon.upgrade * 0.02 : 1;
  return Math.round(DIFFICULTY_DAMAGE[q.difficulty] * TYPE_DAMAGE[q.type] * attr * gear);
}

export function critChance(s: GameState): number {
  return Math.min(0.35, 0.05 + s.attributes.PER * 0.002);
}

/** Aplica um golpe; o dano que sobra passa para o próximo inimigo. */
export function strike(p: Portal, base: number, crit: boolean): { felled: PortalFoe[]; cleared: boolean } {
  const damage = crit ? Math.round(base * CRIT_MULT) : base;
  const felled: PortalFoe[] = [];
  p.lastHit = { damage, crit, foe: p.foes[p.floor].name };
  let left = damage;
  while (left > 0 && p.floor < p.foes.length) {
    const foe = p.foes[p.floor];
    const dealt = Math.min(foe.hp, left);
    foe.hp -= dealt;
    left -= dealt;
    if (foe.hp > 0) break;
    felled.push(foe);
    p.floor++;
  }
  return { felled, cleared: p.floor >= p.foes.length };
}
