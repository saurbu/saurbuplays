import React, { useEffect, useMemo, useState } from "react";
import { supabase, isSupabaseConfigured } from "./supabase.js";
import {
  Gamepad2, Users, Compass, Search, Menu, X, Play, Sparkles, Globe2,
  MessageCircle, ArrowUpRight, Zap, Layers3, Filter, ChevronRight,
  Link2, Send, Info, Instagram, Plus, Check, Eye, MousePointerClick, LogOut
} from "lucide-react";

const starterGames = [
  { id: 1, name: "Retro Drift", category: "Racing", url: "https://poki.com", description: "Slide through neon streets and chase the perfect score.", tag: "Popular", colors: ["#ff6b5f", "#6e3cff"], art: "🏎️", plays: "2.4k" },
  { id: 2, name: "Cosmic Dash", category: "Arcade", url: "https://www.crazygames.com", description: "Dodge obstacles in a fast-paced space adventure.", tag: "New", colors: ["#2368db", "#8c4cff"], art: "🚀", plays: "1.8k" },
  { id: 3, name: "Block Quest", category: "Puzzle", url: "https://poki.com", description: "A clever little challenge for your next break.", tag: "Chill", colors: ["#16a085", "#8bd450"], art: "🧩", plays: "980" },
  { id: 4, name: "Shadow Arena", category: "Action", url: "https://www.crazygames.com", description: "Jump into an action-packed arena and test your skills.", tag: "Hot", colors: ["#ed6a25", "#a52d69"], art: "⚔️", plays: "3.1k" },
  { id: 5, name: "Pixel Golf", category: "Sports", url: "https://poki.com", description: "Aim, swing and find the perfect shot.", tag: "Featured", colors: ["#148a67", "#b6d94b"], art: "⛳", plays: "760" },
  { id: 6, name: "Mystic Tiles", category: "Puzzle", url: "https://www.crazygames.com", description: "Match the tiles and unwind with a satisfying puzzle.", tag: "Chill", colors: ["#a13fc2", "#e77a9a"], art: "🔮", plays: "1.2k" }
];

const starterGroups = [
  { id: 1, name: "SaurbuPlays Community", platform: "Discord", url: "https://discord.com", description: "Meet other players, share discoveries and squad up.", members: "Join the community", icon: "🎮", color: "#5865f2" },
  { id: 2, name: "Game Updates & Drops", platform: "WhatsApp", url: "https://whatsapp.com", description: "Get new browser game links and quick updates.", members: "Get updates", icon: "💬", color: "#20b978" },
  { id: 3, name: "SaurbuPlays Hangout", platform: "Telegram", url: "https://telegram.org", description: "A place for recommendations, links and conversations.", members: "Join the chat", icon: "✈️", color: "#299bd7" }
];

const categories = ["All", "Arcade", "Action", "Racing", "Puzzle", "Sports"];

function EyeIcon() { return <Eye size={13}/>; }
function MouseIcon() { return <MousePointerClick size={13}/>; }

function App() {
  const getPage = () => {
    const path = window.location.pathname.replace(/\/+$/, "") || "/";
    if (path === "/groups") return "groups";
    if (path === "/instagamelinks") return "insta";
    if (path === "/about") return "about";
    if (path === "/insertgamelink") return "insert";
    return "games";
  };
  const [page, setPage] = useState(getPage);
  const [games, setGames] = useState(starterGames);
  const [groups, setGroups] = useState(starterGroups);
  const [instaLinks, setInstaLinks] = useState([]);
  const [stats, setStats] = useState({ visits: 0, taps: 0 });
  const [loadingData, setLoadingData] = useState(true);
  const [session, setSession] = useState(null);
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [form, setForm] = useState({ name: "", url: "", category: "Arcade", description: "", platform: "Discord", art: "🎮" });
  const [insertType, setInsertType] = useState("game");

  useEffect(() => {
    const onPop = () => { setPage(getPage()); setMobileOpen(false); };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) { setLoadingData(false); return; }
    let alive = true;
    const load = async () => {
      const [{ data: gameRows }, { data: groupRows }, { data: instaRows }, { data: statRows }] = await Promise.all([
        supabase.from("games").select("*").eq("is_published", true).order("created_at", { ascending: false }),
        supabase.from("groups").select("*").eq("is_published", true).order("created_at", { ascending: false }),
        supabase.from("games").select("*").eq("is_published", true).eq("show_on_instagram", true).order("created_at", { ascending: false }),
        supabase.from("site_stats").select("visits,taps").eq("id", 1).maybeSingle()
      ]);
      if (!alive) return;
      if (gameRows) setGames(gameRows.map(row => ({ ...row, id: row.id, colors: row.colors || ["#6c5ce7", "#13b8a6"], art: row.art || "🎮", tag: row.tag || "Community pick" })));
      if (groupRows) setGroups(groupRows.map(row => ({ ...row, id: row.id, icon: row.icon || "🎮", color: row.color || "#8b5cf6", members: "Join the group" })));
      if (instaRows) setInstaLinks(instaRows.map(row => ({ ...row, id: row.id, art: row.art || "🎮" })));
      if (statRows) setStats({ visits: Number(statRows.visits || 0), taps: Number(statRows.taps || 0) });
      setLoadingData(false);
    };
    load();
    supabase.auth.getSession().then(({ data }) => alive && setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession));
    if (!sessionStorage.getItem("sp-visit-counted")) {
      sessionStorage.setItem("sp-visit-counted", "1");
      supabase.rpc("record_site_visit").then(({ data }) => { if (typeof data === "number") setStats(old => ({ ...old, visits: data })); });
    }
    return () => { alive = false; listener.subscription.unsubscribe(); };
  }, []);

  const navigate = (next) => {
    const paths = { games: "/", groups: "/groups", insta: "/instagamelinks", about: "/about", insert: "/insertgamelink" };
    window.history.pushState({}, "", paths[next]);
    setPage(next);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const notify = (message) => {
    setToast(message);
    window.clearTimeout(window.__spToast);
    window.__spToast = window.setTimeout(() => setToast(""), 2400);
  };

  const visibleGames = useMemo(() => games.filter(g =>
    (category === "All" || g.category === category) &&
    `${g.name} ${g.description} ${g.category}`.toLowerCase().includes(query.toLowerCase())
  ), [games, category, query]);

  const trackTap = async (kind, id) => {
    if (!isSupabaseConfigured) return;
    const { data } = await supabase.rpc("record_link_tap", { p_kind: kind, p_link_id: id });
    if (typeof data === "number") setStats(old => ({ ...old, taps: data }));
  };

  const submitLink = async e => {
    e.preventDefault();
    if (!session) { notify("Please sign in as admin first."); return; }
    if (!form.name.trim() || !form.url.trim()) return;
    setAuthBusy(true);
    const url = /^https?:\/\//i.test(form.url) ? form.url : `https://${form.url}`;
    let error;
    if (insertType === "game") {
      const payload = { name: form.name.trim(), url, category: form.category, description: form.description || "A new game shared with the community.", tag: "Community pick", colors: ["#6c5ce7", "#13b8a6"], art: form.art || "🎮", show_on_instagram: form.platform === "Instagram", is_published: true };
      ({ error } = await supabase.from("games").insert(payload));
    } else {
      const colors = { Discord: "#5865f2", WhatsApp: "#20b978", Telegram: "#299bd7", Instagram: "#e64c86", Other: "#8b5cf6" };
      const icons = { Discord: "🎮", WhatsApp: "💬", Telegram: "✈️", Instagram: "📸", Other: "🌐" };
      ({ error } = await supabase.from("groups").insert({ name: form.name.trim(), url, platform: form.platform, description: form.description || "A community shared with SaurbuPlays.", icon: icons[form.platform], color: colors[form.platform], is_published: true }));
    }
    setAuthBusy(false);
    if (error) { notify(error.message); return; }
    const [{ data: gameRows }, { data: groupRows }, { data: instaRows }] = await Promise.all([
      supabase.from("games").select("*").eq("is_published", true).order("created_at", { ascending: false }),
      supabase.from("groups").select("*").eq("is_published", true).order("created_at", { ascending: false }),
      supabase.from("games").select("*").eq("is_published", true).eq("show_on_instagram", true).order("created_at", { ascending: false })
    ]);
    setGames((gameRows || []).map(row => ({ ...row, colors: row.colors || ["#6c5ce7", "#13b8a6"] })));
    setGroups((groupRows || []).map(row => ({ ...row, icon: row.icon || "🎮", color: row.color || "#8b5cf6" })));
    setInstaLinks(instaRows || []);
    setForm({ name: "", url: "", category: "Arcade", description: "", platform: "Discord", art: "🎮" });
    notify(insertType === "game" ? "Game link published!" : "Group link published!");
  };

  const signInAdmin = async e => {
    e.preventDefault();
    setAuthBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: adminEmail, password: adminPassword });
    setAuthBusy(false);
    if (error) notify(error.message);
  };

  const nav = [
    { id: "games", label: "Discover games", icon: Gamepad2 },
    { id: "groups", label: "Gaming groups", icon: Users },
    { id: "insta", label: "Insta game links", icon: Instagram },
    { id: "about", label: "About", icon: Compass }
  ];

  return <div className="app-shell">
    <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
      <div className="brand"><div className="brand-mark"><Gamepad2 size={22}/></div><span>saurbu<span className="brand-accent">plays</span><i>.</i></span></div>
      <div className="side-label">MENU</div>
      <nav className="side-nav">{nav.map(item => <button key={item.id} className={`nav-item ${page === item.id ? "active" : ""}`} onClick={() => navigate(item.id)}><item.icon size={18}/><span>{item.label}</span>{page === item.id && <span className="nav-indicator"/>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="side-promo"><div className="promo-icon"><Zap size={17}/></div><strong>Find your next play</strong><p>Discover browser games and communities picked for players.</p><button onClick={() => navigate("games")}>Explore games <ArrowUpRight size={14}/></button></div><div className="side-foot"><span className="online-dot"/> Made for players, by players.</div></div>
    </aside>
    {mobileOpen && <button className="mobile-scrim" onClick={() => setMobileOpen(false)} aria-label="Close menu"/>}
    <main className="main-area">
      <header className="topbar">
        <button className="mobile-menu" onClick={() => setMobileOpen(!mobileOpen)} aria-label="Toggle menu">{mobileOpen ? <X/> : <Menu/>}</button>
        <div className="breadcrumb"><span>SAURBUPLAYS</span><ChevronRight size={14}/><b>{page === "games" ? "DISCOVER" : page === "insta" ? "INSTA GAME LINKS" : page.toUpperCase()}</b></div>
        <div className="top-actions"><div className="nav-metric"><span><EyeIcon/> <b>{stats.visits.toLocaleString()}</b></span><small>VISITS</small></div><div className="nav-metric"><span><MouseIcon/> <b>{stats.taps.toLocaleString()}</b></span><small>LINK TAPS</small></div><span className="top-status"><span className="online-dot"/> Community hub</span></div>
      </header>
      <div className="content">{!isSupabaseConfigured && <div className="setup-warning">Database is not connected yet. Add the Supabase environment variables to enable shared links and analytics.</div>}{loadingData && isSupabaseConfigured && <div className="setup-warning">Loading community links…</div>}
        {page === "games" && <>
          <section className="hero">
            <div className="hero-copy"><div className="eyebrow"><Sparkles size={13}/> YOUR NEXT PLAY STARTS HERE</div><h1>Less scrolling.<br/><span>More playing.</span></h1><p>Find your next favourite browser game, share the fun and jump straight into the action.</p><div className="hero-buttons"><button className="primary-btn" onClick={() => document.getElementById("game-library")?.scrollIntoView({ behavior: "smooth" })}><Play size={16} fill="currentColor"/> Explore games</button><button className="ghost-btn" onClick={() => navigate("groups")}>Find your people <ArrowUpRight size={15}/></button></div><div className="hero-proof"><div className="proof-avatars"><span>🎮</span><span>👾</span><span>🕹️</span></div><span><b>{games.length} games</b> ready to discover</span></div></div>
            <div className="hero-art"><div className="hero-orbit orbit-one"/><div className="hero-orbit orbit-two"/><div className="float-chip chip-top"><span>✦</span> PLAY SOMETHING NEW</div><div className="hero-console"><div className="console-screen"><div className="screen-stars">✦　·　✧　·　✦</div><div className="screen-game">👾</div><div className="screen-caption">PRESS START</div></div><div className="console-controls"><div className="dpad"><i/><i/><i/><i/><b/></div><div className="console-buttons"><i/><i/></div></div></div><div className="float-chip chip-bottom"><span className="live-pulse"/> GOOD VIBES ONLY</div><div className="hero-spark spark-a">✳</div><div className="hero-spark spark-b">✦</div></div>
          </section>
          <section className="stats-row"><div><span className="stat-icon purple"><Gamepad2 size={17}/></span><b>{games.length.toString().padStart(2, "0")}</b><small>Games shared</small></div><div><span className="stat-icon green"><Users size={17}/></span><b>{groups.length.toString().padStart(2, "0")}</b><small>Communities</small></div><div><span className="stat-icon orange"><Globe2 size={17}/></span><b>100%</b><small>Browser friendly</small></div><div className="stat-note"><Sparkles size={15}/> New games added by the community</div></section>
          <section className="library-section" id="game-library"><div className="section-heading"><div><div className="eyebrow muted">THE GAME LIBRARY</div><h2>Pick your <span>next game.</span></h2><p>Hand-picked links for your next quick break or long session.</p></div><div className="game-count"><Layers3 size={15}/>{visibleGames.length} RESULTS</div></div>
            <div className="library-tools"><div className="search-box"><Search size={17}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search games..." aria-label="Search games"/>{query && <button onClick={() => setQuery("")}><X size={14}/></button>}</div><div className="category-list"><Filter size={15}/>{categories.map(c => <button key={c} className={category === c ? "selected" : ""} onClick={() => setCategory(c)}>{c}</button>)}</div></div>
            <div className="game-grid">{visibleGames.map(game => <article className="game-card" key={game.id}><div className="game-cover" style={{ "--cover-a": game.colors?.[0] || "#6554d9", "--cover-b": game.colors?.[1] || "#18a999" }}><div className="cover-grid"/><span className="game-tag">{game.tag}</span><span className="game-art">{game.art || "🎮"}</span><span className="cover-brand">SAURBUPLAYS / GAME DROP</span><a className="cover-play" href={game.url} target="_blank" rel="noreferrer" onClick={() => trackTap("game", game.id)} aria-label={`Play ${game.name}`}><Play size={17} fill="currentColor"/></a></div><div className="game-info"><div className="game-meta"><span>{game.category}</span><span>↗ {(game.tap_count || 0).toLocaleString()} taps</span></div><h3>{game.name}</h3><p>{game.description}</p><a className="play-link" href={game.url} target="_blank" rel="noreferrer" onClick={() => trackTap("game", game.id)}>Play game <ArrowUpRight size={15}/></a></div></article>)}</div>
            {visibleGames.length === 0 && <div className="empty-state"><span>🕹️</span><h3>No games found</h3><p>Try another search or category.</p><button onClick={() => { setQuery(""); setCategory("All"); }}>Clear filters</button></div>}
          </section>
        </>}

        {page === "groups" && <section className="page-section"><div className="page-hero"><div className="eyebrow"><Users size={13}/> FIND YOUR SQUAD</div><h1>Good games.<br/><span>Better company.</span></h1><p>Join the communities, meet fellow players and stay in the loop when new games drop.</p><div className="page-hero-art">🤝</div></div><div className="section-heading group-heading"><div><div className="eyebrow muted">COMMUNITY DIRECTORY</div><h2>Find your <span>people.</span></h2><p>Choose a community and jump into the conversation.</p></div><div className="game-count"><Users size={15}/>{groups.length} GROUPS</div></div><div className="group-list">{groups.map(group => <div className="group-row" key={group.id}><div className="group-platform" style={{ background: `${group.color}20`, color: group.color }}>{group.icon}</div><div className="group-details"><div className="group-title-line"><h3>{group.name}</h3><span className="platform-label">{group.platform}</span></div><p>{group.description}</p></div><a href={group.url} target="_blank" rel="noreferrer" onClick={() => trackTap("group", group.id)} className="group-join">Join <ArrowUpRight size={15}/></a></div>)}</div></section>}

        {page === "insta" && <section className="page-section"><div className="page-hero insta-hero"><div className="eyebrow"><Instagram size={13}/> FROM OUR INSTAGRAM</div><h1>Game links.<br/><span>Ready to play.</span></h1><p>Games featured on SaurbuPlays Instagram. Tap a link and start playing.</p><div className="page-hero-art">📱</div></div><div className="section-heading group-heading"><div><div className="eyebrow muted">INSTAGRAM GAME DROPS</div><h2>Featured <span>links.</span></h2><p>Quick access to games shared through Instagram.</p></div><div className="game-count"><Instagram size={15}/>{instaLinks.length} LINKS</div></div>{instaLinks.length ? <div className="insta-list">{instaLinks.map(item => <div className="insta-row" key={item.id}><div className="insta-thumb">{item.art || "🎮"}</div><div className="group-details"><h3>{item.name}</h3><p>{item.description}</p></div><a href={item.url} target="_blank" rel="noreferrer" onClick={() => trackTap("game", item.id)} className="group-join">Play <ArrowUpRight size={15}/></a></div>)}</div> : <div className="empty-state"><span>📸</span><h3>No Instagram game links yet</h3><p>Instagram-featured games will appear here when added.</p></div>}</section>}

        {page === "about" && <section className="page-section about-page"><div className="eyebrow"><Sparkles size={13}/> THE STORY</div><h1>Play is better<br/><span>when it's shared.</span></h1><p className="about-lead">SaurbuPlays is a simple corner of the internet to discover fun browser games and find communities to enjoy them with.</p><div className="about-cards"><div><Gamepad2/><h3>Discover</h3><p>Find interesting games without the endless search.</p></div><div><Link2/><h3>Share</h3><p>Drop a game or community link for everyone to explore.</p></div><div><Users/><h3>Connect</h3><p>Find your people and make every game more fun.</p></div></div><button className="primary-btn" onClick={() => navigate("games")}>Explore the games <ArrowUpRight size={16}/></button></section>}

        {page === "insert" && <section className="insert-page"><div className="eyebrow"><Zap size={13}/> PRIVATE LINK MANAGER</div>{!isSupabaseConfigured ? <div className="empty-state"><h3>Database setup required</h3><p>Add your Supabase URL and anon key to the environment variables before using the admin area.</p></div> : !session ? <><h1>Admin <span>sign in.</span></h1><p className="insert-intro">Sign in with the admin account created in Supabase.</p><form className="insert-form" onSubmit={signInAdmin}><label>ADMIN EMAIL<input required type="email" value={adminEmail} onChange={e => setAdminEmail(e.target.value)} placeholder="admin@example.com"/></label><label>PASSWORD<input required type="password" value={adminPassword} onChange={e => setAdminPassword(e.target.value)} placeholder="Your admin password"/></label><button className="primary-btn modal-submit" disabled={authBusy} type="submit">Sign in</button></form></> : <><div className="admin-session"><span>Signed in as {session.user.email}</span><button type="button" onClick={() => supabase.auth.signOut()}><LogOut size={14}/> Sign out</button></div><h1>Add something <span>new.</span></h1><p className="insert-intro">Choose what you want to publish on SaurbuPlays.</p><div className="insert-switch"><button className={insertType === "game" ? "active" : ""} onClick={() => setInsertType("game")}><Gamepad2 size={19}/> Add game link</button><button className={insertType === "group" ? "active" : ""} onClick={() => setInsertType("group")}><Users size={19}/> Add group link</button></div><form className="insert-form" onSubmit={submitLink}><label>{insertType === "game" ? "GAME NAME" : "GROUP NAME"}<input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder={insertType === "game" ? "e.g. Drift Hunters" : "e.g. SaurbuPlays Discord"}/></label><label>LINK URL<input required type="url" value={form.url} onChange={e => setForm({ ...form, url: e.target.value })} placeholder="https://..."/></label>{insertType === "game" ? <><label>CATEGORY<select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>{categories.filter(c => c !== "All").map(c => <option key={c}>{c}</option>)}</select></label><label>GAME EMOJI<input value={form.art} onChange={e => setForm({ ...form, art: e.target.value })} placeholder="🎮"/></label><label>ADD TO INSTAGRAM GAME LINKS<select value={form.platform} onChange={e => setForm({ ...form, platform: e.target.value })}><option value="Discord">No</option><option value="Instagram">Yes — show on Insta Game Links</option></select></label></> : <label>PLATFORM<select value={form.platform} onChange={e => setForm({ ...form, platform: e.target.value })}>{["Discord", "WhatsApp", "Telegram", "Instagram", "Other"].map(c => <option key={c}>{c}</option>)}</select></label>}<label>DESCRIPTION <span className="optional">OPTIONAL</span><textarea rows="3" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Add a short description..."/></label><button className="primary-btn modal-submit" disabled={authBusy} type="submit"><Send size={15}/> Publish {insertType === "game" ? "game" : "group"} link</button></form><div className="modal-note"><Info size={14}/> Links and analytics are stored in your Supabase database.</div></>}</section>}
      </div>
      <footer className="footer"><div className="footer-brand"><Gamepad2 size={17}/> saurbu<span>plays.</span></div><span>Play. Share. Connect. © {new Date().getFullYear()} SaurbuPlays</span><a href="/" onClick={e => { e.preventDefault(); navigate("games"); }}>Back to top ↑</a></footer>
    </main>
    {toast && <div className="toast"><Check size={16}/>{toast}</div>}
  </div>;
}

export default App;
