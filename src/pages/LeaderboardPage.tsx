import { useState, useMemo } from 'react';
import { useGuild } from '../context/GuildContext';
import type { Hero } from '../types';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import './LeaderboardPage.css';

type SortKey = 'level' | 'hp' | 'classe' | 'quests';

const CLASS_EMOJIS: Record<string, string> = {
  'Archère':        '🏹',
  'Paladin':        '🛡️',
  'Nécromancienne': '💀',
  'Guerrier':       '⚔️',
  'Druide':         '🌿',
};

const PAGE_SIZE = 10;

function sortHeroes(list: Hero[], key: SortKey, questCount: Record<number, number>): Hero[] {
  return [...list].sort((a, b) => {
    if (key === 'level')  return b.level - a.level  || b.hp - a.hp;
    if (key === 'hp')     return b.hp    - a.hp     || b.level - a.level;
    if (key === 'classe') return a.classe.localeCompare(b.classe, 'fr');
    if (key === 'quests') return (questCount[b.id] ?? 0) - (questCount[a.id] ?? 0);
    return 0;
  });
}

function LeaderboardPage() {
  const { heroes, heroQuestCount } = useGuild();

  const [sortBy,        setSortBy]        = useState<SortKey>('level');
  const [filterClasse,  setFilterClasse]  = useState('Tous');
  const [search,        setSearch]        = useState('');
  const [page,          setPage]          = useState(1);
  const [animating,     setAnimating]     = useState(false);

  const allClasses = useMemo(
    () => ['Tous', ...Array.from(new Set(heroes.map(h => h.classe))).sort()],
    [heroes],
  );

  const filtered = useMemo(() => {
    let list = heroes;
    if (filterClasse !== 'Tous') list = list.filter(h => h.classe === filterClasse);
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(h => h.name.toLowerCase().includes(q));
    }
    return sortHeroes(list, sortBy, heroQuestCount);
  }, [heroes, sortBy, filterClasse, search, heroQuestCount]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const displayed = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const hasFilters = filterClasse !== 'Tous' || search.trim() !== '';

  function changeSort(key: SortKey) {
    if (key === sortBy) return;
    setAnimating(true);
    setTimeout(() => setAnimating(false), 300);
    setSortBy(key);
    setPage(1);
  }

  function resetFilters() {
    setFilterClasse('Tous');
    setSearch('');
    setSortBy('level');
    setPage(1);
  }

  // Data for the chart — mirrors the current filter/search
  const chartData = filtered.map(h => ({
    name:   h.name,
    Niveau: h.level,
    PV:     h.hp,
    Quêtes: heroQuestCount[h.id] ?? 0,
  }));

  return (
    <div className="page leaderboard-page">
      <h2 className="page-title">🏆 Classement de la Guilde</h2>
      <p className="page-subtitle">{filtered.length} héros affichés</p>

      {/* ── Controls ──────────────────────────────────────── */}
      <div className="leaderboard-controls">

        <div className="leaderboard-search">
          <input
            type="text"
            placeholder="🔍 Rechercher un héros..."
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }}
            className="search-input"
          />
        </div>

        <div className="sort-buttons">
          <span className="controls-label">Trier par :</span>
          {([
            ['level',  'Niveau ↓'],
            ['hp',     'PV ↓'],
            ['classe', 'Classe A-Z'],
            ['quests', 'Quêtes ↓'],
          ] as [SortKey, string][]).map(([key, label]) => (
            <button
              key={key}
              className={`btn-sort ${sortBy === key ? 'active' : ''}`}
              onClick={() => changeSort(key)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="class-filters">
          <span className="controls-label">Classe :</span>
          {allClasses.map(c => (
            <button
              key={c}
              className={`btn-filter ${filterClasse === c ? 'active' : ''}`}
              onClick={() => { setFilterClasse(c); setPage(1); }}
            >
              {c !== 'Tous' ? CLASS_EMOJIS[c] + ' ' : ''}{c}
            </button>
          ))}
        </div>

        {hasFilters && (
          <button className="btn-reset" onClick={resetFilters}>
            ✖ Réinitialiser les filtres
          </button>
        )}
      </div>

      {/* ── Table ─────────────────────────────────────────── */}
      {displayed.length === 0 ? (
        <p className="leaderboard-empty">Aucun héros ne correspond à votre recherche.</p>
      ) : (
        <>
          <table className="leaderboard-table">
            <thead>
              <tr>
                <th>Rang</th>
                <th>Héros</th>
                <th>Classe</th>
                <th>Niveau</th>
                <th>PV</th>
                <th>Quêtes</th>
                <th>Statut</th>
              </tr>
            </thead>
            <tbody className={animating ? 'sorting' : ''}>
              {displayed.map((hero, index) => {
                const rank = (currentPage - 1) * PAGE_SIZE + index + 1;
                return (
                  <tr
                    key={hero.id}
                    className={`hero-row ${rank === 1 ? 'first-place' : ''}`}
                    style={{ '--row-index': index } as React.CSSProperties}
                  >
                    <td className="rank-cell">{rank === 1 ? '👑 1' : rank}</td>
                    <td className="name-cell">{hero.name}</td>
                    <td className="classe-cell">{CLASS_EMOJIS[hero.classe] ?? ''} {hero.classe}</td>
                    <td className="level-cell">{hero.level}</td>
                    <td className="hp-cell">{hero.hp}</td>
                    <td className="quests-cell">{heroQuestCount[hero.id] ?? 0}</td>
                    <td className="status-cell">
                      {hero.isAlive
                        ? <span className="badge-alive">✅ En vie</span>
                        : <span className="badge-dead">💀 Mort</span>
                      }
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* ── Pagination ──────────────────────────────────── */}
          {totalPages > 1 && (
            <div className="pagination">
              <button
                className="btn-page"
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
              >
                ← Préc.
              </button>
              <span className="page-info">
                Page {currentPage} / {totalPages}
              </span>
              <button
                className="btn-page"
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
              >
                Suiv. →
              </button>
            </div>
          )}
        </>
      )}

      {/* ── Chart ─────────────────────────────────────────── */}
      <div className="leaderboard-chart">
        <h3 className="chart-title">📊 Statistiques des héros</h3>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
            <XAxis dataKey="name" tick={{ fill: '#555', fontSize: 13 }} />
            <YAxis tick={{ fill: '#555', fontSize: 12 }} />
            <Tooltip
              contentStyle={{ background: '#fff', border: '1px solid #ddd', borderRadius: 6 }}
            />
            <Legend />
            <Bar dataKey="Niveau" fill="#333"    radius={[4, 4, 0, 0]} />
            <Bar dataKey="PV"     fill="#c0922a" radius={[4, 4, 0, 0]} />
            <Bar dataKey="Quêtes" fill="#27ae60" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default LeaderboardPage;
