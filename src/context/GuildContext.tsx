

import { createContext, use, useReducer } from 'react';
import type { Hero, Quest, ActiveQuest }  from '../types';
import { heroes as initialHeroes, quests as initialQuests } from '../data';


type GuildState = {
  gold:            number;
  xp:              number;
  heroes:          Hero[];
  heroQuestCount:  Record<number, number>;
  currentHeroId:   number | null;
  activeQuest:     ActiveQuest | null;
  quests:          Quest[];
};

const initialState: GuildState = {
  gold:            0,
  xp:              0,
  heroes:          initialHeroes,
  heroQuestCount:  {},
  currentHeroId:   null,
  activeQuest:     null,
  quests:          initialQuests,
};

type GuildAction =
  | { type: 'SELECT_HERO';      payload: number  }
  | { type: 'TAKE_QUEST';       payload: Quest   }
  | { type: 'COMPLETE_QUEST';   payload: { xpGained: number; goldGained: number } }
  | { type: 'ABANDON_QUEST'                       }
  | { type: 'UPDATE_HERO_HP';   payload: { heroId: number; hp: number } };

function guildReducer(state: GuildState, action: GuildAction): GuildState {
  switch (action.type) {

    case 'SELECT_HERO':
      return {
        ...state,
        currentHeroId: state.currentHeroId === action.payload ? null : action.payload,
      };

    case 'TAKE_QUEST': {
      const hero = state.heroes.find(h => h.id === state.currentHeroId);
      if (!hero || state.activeQuest) return state;

      return {
        ...state,
        activeQuest: {
          ...action.payload,
          heroId:    hero.id,
          heroName:  hero.name,
          heroEmoji: ({'Archère':'🏹','Paladin':'🛡️','Nécromancienne':'💀','Guerrier':'⚔️','Druide':'🌿'} as Record<string,string>)[hero.classe] ?? '🧙',
        },
        quests: state.quests.map(q =>
          q.id === action.payload.id ? { ...q } : q
        ),
      };
    }

    case 'COMPLETE_QUEST': {
      const heroId = state.activeQuest?.heroId;
      return {
        ...state,
        gold:           state.gold + action.payload.goldGained,
        xp:             state.xp  + action.payload.xpGained,
        activeQuest:    null,
        quests:         state.quests.filter(q => q.id !== state.activeQuest?.id),
        heroes:         state.heroes.map(h =>
          h.id === heroId ? { ...h, level: h.level + 1 } : h
        ),
        heroQuestCount: heroId !== undefined
          ? { ...state.heroQuestCount, [heroId]: (state.heroQuestCount[heroId] ?? 0) + 1 }
          : state.heroQuestCount,
      };
    }

    case 'ABANDON_QUEST':
      return { ...state, activeQuest: null };

    case 'UPDATE_HERO_HP': {
      const { heroId, hp } = action.payload;
      return {
        ...state,
        heroes: state.heroes.map(h =>
          h.id === heroId ? { ...h, hp: Math.max(0, hp), isAlive: hp > 0 } : h
        ),
      };
    }

    default:
      return state;
  }
}


type GuildContextValue = GuildState & {
  selectHero:    (id: number)  => void;
  takeQuest:     (quest: Quest) => void;
  completeQuest: (xpGained: number, goldGained: number) => void;
  abandonQuest:  () => void;
  updateHeroHp:  (heroId: number, hp: number) => void;
};

const GuildContext = createContext<GuildContextValue | null>(null);


export function GuildProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(guildReducer, initialState);

  const selectHero = (id: number) =>
    dispatch({ type: 'SELECT_HERO', payload: id });

  const takeQuest = (quest: Quest) =>
    dispatch({ type: 'TAKE_QUEST', payload: quest });

  const completeQuest = (xpGained: number, goldGained: number) =>
    dispatch({ type: 'COMPLETE_QUEST', payload: { xpGained, goldGained } });

  const abandonQuest = () =>
    dispatch({ type: 'ABANDON_QUEST' });

  const updateHeroHp = (heroId: number, hp: number) =>
    dispatch({ type: 'UPDATE_HERO_HP', payload: { heroId, hp } });

  return (
    <GuildContext value={{ ...state, selectHero, takeQuest, completeQuest, abandonQuest, updateHeroHp }}>
      {children}
    </GuildContext>
  );
}


export function useGuild(): GuildContextValue {
  const ctx = use(GuildContext);
  if (!ctx) throw new Error('useGuild doit être utilisé dans un GuildProvider');
  return ctx;
}