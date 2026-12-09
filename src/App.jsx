import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight, ArrowUpRight, Bookmark, Brain, Check, ChevronRight,
  CircleHelp, Command, Compass, Copy, Download, History as HistoryIcon,
  Layers3, Lightbulb, Menu, Plus, RotateCcw, Search, Sparkles,
  Target, Trash2, X, Zap
} from "lucide-react";

const STORAGE = { saved: "unthink_saved", history: "unthink_history" };

const modes = [
  { name: "Balanced", description: "Explore all angles", icon: Brain },
  { name: "Crazy Mode", description: "Break the usual rules", icon: Zap },
  { name: "Reverse Reality", description: "Turn the premise around", icon: RotateCcw },
  { name: "Assumption Breaker", description: "Question what feels fixed", icon: Target },
  { name: "Combine Worlds", description: "Connect unlikely things", icon: Layers3 },
  { name: "Future Thinking", description: "Work back from tomorrow", icon: Compass }
];

const prompts = [
  "What if education followed curiosity, not a timetable?",
  "How might a city make traffic feel optional?",
  "Invent a social network that makes people feel closer.",
  "Why do good intentions disappear when habits get hard?"
];

function readStorage(key) {
  try {
    const value = JSON.parse(window.localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function makeId() {
  return globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function dateLabel(date) {
  if (!date) return "Recently";
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "Recently";
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(parsed);
}

function Score({ label, value }) {
  const safeValue = Math.max(1, Math.min(10, Number(value) || 1));
  return (
    <div className="score-item">
      <span>{label}</span>
      <div className="score-track" aria-label={label + " " + safeValue + " out of 10"}>
        <span style={{ width: (safeValue * 10) + "%" }} />
      </div>
      <b>{safeValue}<small>/10</small></b>
    </div>
  );
}

function IdeaCard({ idea, index, featured, isSaved, onSave, onCopy, onExport, onRemove, context }) {
  return (
    <article className={"idea-card" + (featured ? " idea-card-featured" : "")}>
      <div className="idea-card-top">
        <div className="idea-number">{String(index + 1).padStart(2, "0")}</div>
        {featured && <span className="best-tag"><Sparkles size={12} /> STRONGEST SIGNAL</span>}
        <div className="idea-actions">
          {onSave && <button className={"icon-button" + (isSaved ? " is-saved" : "")} onClick={() => onSave(idea)} aria-label={isSaved ? "Idea saved" : "Save idea"} title={isSaved ? "Saved" : "Save idea"}>{isSaved ? <Check size={16} /> : <Bookmark size={16} />}</button>}
          {onCopy && <button className="icon-button" onClick={() => onCopy(idea)} aria-label="Copy idea" title="Copy idea"><Copy size={16} /></button>}
          {onExport && <button className="icon-button" onClick={() => onExport(idea)} aria-label="Export idea blueprint" title="Export blueprint"><Download size={16} /></button>}
          {onRemove && <button className="icon-button danger-icon" onClick={() => onRemove(idea.id)} aria-label="Remove saved idea" title="Remove"><Trash2 size={16} /></button>}
        </div>
      </div>
      <h3>{idea.title}</h3>
      <p className="idea-concept">{idea.concept}</p>
      {idea.twist && <div className="idea-twist"><span>THE TWIST</span><p>{idea.twist}</p></div>}
      <div className="idea-scores">
        <Score label="Originality" value={idea.originality} />
        <Score label="Usefulness" value={idea.usefulness} />
        <Score label="Feasibility" value={idea.feasibility} />
      </div>
      {idea.firstStep && <div className="first-step"><span>FIRST MOVE</span><p>{idea.firstStep}</p></div>}
      {context && <div className="saved-context"><span>FROM YOUR SESSION</span><p>{context}</p></div>}
    </article>
  );
}

function EmptyState({ icon: Icon, title, description, action, onAction }) {
  return (
    <div className="empty-state">
      <div className="empty-icon"><Icon size={22} /></div>
      <h2>{title}</h2>
      <p>{description}</p>
      {action && <button className="text-action" onClick={onAction}>{action}<ArrowRight size={15} /></button>}
    </div>
  );
}

export default function App() {
  const [question, setQuestion] = useState("");
  const [mode, setMode] = useState("Balanced");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState([]);
  const [history, setHistory] = useState([]);
  const [activeView, setActiveView] = useState("think");
  const [resultTab, setResultTab] = useState("ideas");
  const [toast, setToast] = useState("");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => {
    setSaved(readStorage(STORAGE.saved));
    setHistory(readStorage(STORAGE.history));
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(""), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const currentMode = modes.find(item => item.name === mode) || modes[0];
  const filteredSaved = useMemo(() => saved.filter(item => {
    const needle = search.trim().toLowerCase();
    return !needle || (item.title + " " + item.concept + " " + (item.sourceQuestion || "")).toLowerCase().includes(needle);
  }), [saved, search]);
  const filteredHistory = useMemo(() => history.filter(item => {
    const needle = search.trim().toLowerCase();
    return !needle || (item.question + " " + item.mode).toLowerCase().includes(needle);
  }), [history, search]);

  function persistSaved(next) {
    setSaved(next);
    try { window.localStorage.setItem(STORAGE.saved, JSON.stringify(next)); } catch { setToast("Browser storage is full. Remove an old saved idea first."); }
  }

  function persistHistory(next) {
    setHistory(next);
    try { window.localStorage.setItem(STORAGE.history, JSON.stringify(next)); } catch { setToast("This session could not be saved in browser storage."); }
  }

  async function think(event, requestedMode = mode) {
    event?.preventDefault?.();
    const cleanQuestion = question.trim();
    const selectedMode = modes.some(item => item.name === requestedMode) ? requestedMode : mode;
    if (!cleanQuestion || loading) return;
    if (cleanQuestion.length > 5000) {
      setError("Keep your question under 5,000 characters.");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);
    setActiveView("think");
    setMobileNavOpen(false);

    try {
      const response = await fetch("/api/think", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: cleanQuestion,
          mode: selectedMode,
          history: history.filter(item => item.question?.trim().toLowerCase() !== cleanQuestion.toLowerCase()).slice(0, 6).map(item => ({ question: item.question, understanding: item.result?.understanding }))
        })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "The thinking engine could not complete that request.");
      setResult(data);
      setResultTab("ideas");
      const entry = { id: makeId(), question: cleanQuestion, mode: selectedMode, result: data, date: new Date().toISOString() };
      persistHistory([entry, ...history].slice(0, 30));
      window.setTimeout(() => document.getElementById("results")?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
    } catch (err) {
      setError(err.message || "Unable to connect to UNTHINK. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function saveIdea(idea) {
    const exists = saved.some(item => item.title === idea.title && item.sourceQuestion === question.trim());
    if (exists) {
      setToast("This idea is already in your saved collection.");
      return;
    }
    persistSaved([{ ...idea, id: makeId(), sourceQuestion: question.trim(), savedAt: new Date().toISOString() }, ...saved]);
    setToast("Idea saved to your collection.");
  }

  function removeIdea(id) {
    persistSaved(saved.filter(item => item.id !== id));
    setToast("Idea removed.");
  }

  async function copyIdea(idea) {
    const text = [idea.title, idea.concept, idea.twist ? "The twist: " + idea.twist : "", idea.firstStep ? "First move: " + idea.firstStep : ""].filter(Boolean).join("\n\n");
    try {
      await navigator.clipboard.writeText(text);
      setToast("Copied to clipboard.");
    } catch {
      setToast("Clipboard access is unavailable in this browser.");
    }
  }

  async function copyResult() {
    const text = [result.understanding, result.reframedQuestion, ...(result.ideas || []).map(item => item.title + ": " + item.concept)].filter(Boolean).join("\n\n");
    try {
      await navigator.clipboard.writeText(text);
      setToast("Thinking notes copied.");
    } catch {
      setToast("Clipboard access is unavailable in this browser.");
    }
  }

  function exportIdea(idea) {
    const content = [
      "UNTHINK — IDEA BLUEPRINT",
      "",
      idea.title,
      "",
      "CONCEPT",
      idea.concept,
      "",
      "THE TWIST",
      idea.twist || "—",
      "",
      "ORIGINALITY: " + idea.originality + "/10",
      "USEFULNESS: " + idea.usefulness + "/10",
      "FEASIBILITY: " + idea.feasibility + "/10",
      "",
      "FIRST MOVE",
      idea.firstStep || "—"
    ].join("\n");
    const url = URL.createObjectURL(new Blob([content], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "unthink-idea-blueprint.txt";
    link.click();
    URL.revokeObjectURL(url);
    setToast("Blueprint exported.");
  }

  function openHistory(item) {
    setQuestion(item.question);
    setMode(item.mode || "Balanced");
    setResult(item.result || null);
    setResultTab("ideas");
    setActiveView("think");
    setMobileNavOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function startFresh() {
    setQuestion("");
    setResult(null);
    setError("");
    setActiveView("think");
    setMobileNavOpen(false);
  }

  function deleteHistory(id) {
    persistHistory(history.filter(item => item.id !== id));
    setToast("Session removed from history.");
  }

  function navigate(view) {
    setActiveView(view);
    setSearch("");
    setMobileNavOpen(false);
  }

  function chooseMode(nextMode) {
    if (loading) {
      setToast("Let this thought finish before switching lenses.");
      return;
    }
    if (nextMode === mode) {
      if (activeView !== "think") navigate("think");
      return;
    }
    setMode(nextMode);
    if (activeView !== "think") {
      navigate("think");
      return;
    }
    if (result && question.trim()) think(undefined, nextMode);
  }

  const viewTitle = activeView === "saved" ? "Saved ideas" : "Recent sessions";
  const viewEyebrow = activeView === "saved" ? "YOUR COLLECTION" : "YOUR TRAIL OF THOUGHT";

  return (
    <div className="app-shell">
      {mobileNavOpen && <button className="mobile-backdrop" aria-label="Close navigation" onClick={() => setMobileNavOpen(false)} />}
      <aside className={"sidebar" + (mobileNavOpen ? " sidebar-open" : "")}>
        <div className="brand-row">
          <div className="brand-mark"><span>U</span><i /></div>
          <span className="brand-word">UNTHINK<span className="brand-dot">.</span></span>
          <button className="mobile-close icon-button" onClick={() => setMobileNavOpen(false)} aria-label="Close navigation"><X size={18} /></button>
        </div>

        <div className="workspace-label"><span>WORKSPACE</span><span className="live-dot" /> PERSONAL LAB</div>
        <nav className="primary-nav" aria-label="Main navigation">
          <button className={"nav-item" + (activeView === "think" ? " active" : "")} onClick={startFresh}>
            <Plus size={17} /><span>New thought</span><kbd><Command size={11} /> K</kbd>
          </button>
          <button className={"nav-item" + (activeView === "saved" ? " active" : "")} onClick={() => navigate("saved")}>
            <Bookmark size={17} /><span>Saved ideas</span><span className="nav-count">{saved.length}</span>
          </button>
          <button className={"nav-item" + (activeView === "history" ? " active" : "")} onClick={() => navigate("history")}>
            <HistoryIcon size={17} /><span>History</span><span className="nav-count">{history.length}</span>
          </button>
        </nav>

        <div className="sidebar-divider" />
        <div className="sidebar-section-heading"><span>THINKING MODES</span><CircleHelp size={13} title="Choose a lens to shape the response" /></div>
        <div className="mode-list">
          {modes.map(item => {
            const Icon = item.icon;
            return <button key={item.name} className={"sidebar-mode" + (mode === item.name ? " selected" : "")} onClick={() => chooseMode(item.name)}>
              <Icon size={15} /><span>{item.name}</span>{mode === item.name && <span className="mode-selected-dot" />}
            </button>;
          })}
        </div>

        <div className="sidebar-spacer" />
        <div className="sidebar-note"><Sparkles size={14} /><span>Curiosity is a technology.</span></div>
        <div className="profile-row">
          <div className="profile-avatar">U</div>
          <div className="profile-copy"><b>Personal workspace</b><span>Local and private</span></div>
          <span className="privacy-dot" title="Your ideas stay in this browser" />
        </div>
      </aside>

      <main className="main-panel">
        <header className="topbar">
          <div className="topbar-left">
            <button className="mobile-menu icon-button" onClick={() => setMobileNavOpen(true)} aria-label="Open navigation"><Menu size={20} /></button>
            <div className="breadcrumb"><span>PLAYGROUND</span><ChevronRight size={14} /><b>{activeView === "think" ? "OPEN THINKING" : viewTitle.toUpperCase()}</b></div>
          </div>
          <div className="topbar-right">
            <div className="engine-status"><span className="status-orb"><Sparkles size={12} /></span><span>SIX REASONING LENSES</span></div>
            <span className="topbar-divider" />
            <button className="help-button" onClick={() => setToast("Choose a mode, enter any question, and follow the ideas wherever they lead.")}><CircleHelp size={16} /><span>How it works</span></button>
          </div>
        </header>

        {activeView === "think" ? <div className="content-wrap">
          {!result && !loading && <section className="hero-block">
            <div className="eyebrow"><span className="eyebrow-line" /> AN OPEN-ENDED THINKING ENGINE <span className="eyebrow-index">01 / ∞</span></div>
            <h1>Think beyond<br />the <span>obvious.</span></h1>
            <p className="hero-subtitle">Bring the question you can’t stop thinking about.<br className="desktop-only" /> We’ll look at it from somewhere unexpected.</p>
            <div className="hero-meta"><span><b>01</b> Start with anything</span><i /><span><b>02</b> Choose your lens</span><i /><span><b>03</b> Find a new angle</span></div>
          </section>}

          {loading && <section className="thinking-state" aria-live="polite">
            <div className="thinking-orbit"><span /><span /><span /><Brain size={27} /></div>
            <div className="eyebrow"><span className="eyebrow-line" /> THOUGHT IN MOTION</div>
            <h1>Turning it<br /><span>inside out.</span></h1>
            <p>Looking for the hidden assumptions and the unexpected connections.</p>
            <div className="loading-steps"><span className="step-active">01 <i /> Reading between the lines</span><span>02 <i /> Exploring different worlds</span><span>03 <i /> Finding the useful surprise</span></div>
          </section>}

          {!result && !loading && <section className="composer-section" aria-label="Ask a question">
            <div className="section-overline"><span>YOUR QUESTION</span><span className="input-hint">ANYTHING GOES <span className="hint-spark">✳</span></span></div>
            <form className="prompt-box" onSubmit={think}>
              <textarea value={question} onChange={event => { setQuestion(event.target.value); if (error) setError(""); }} maxLength={5000} placeholder="What are you curious about?" aria-label="Your question" onKeyDown={event => { if ((event.ctrlKey || event.metaKey) && event.key === "Enter") think(event); }} />
              <div className="prompt-footer"><span className="prompt-footnote"><Sparkles size={14} /> No topic is too strange. No question is too small.</span><span className="prompt-counter">{question.length}<span> / 5000</span></span></div>
              <div className="prompt-submit-row"><span className="submit-shortcut"><kbd>CTRL</kbd><span>+</span><kbd>↵</kbd> TO THINK</span><button className="think-button" type="submit" disabled={!question.trim() || loading}><span>Think it through</span><span className="send-icon"><ArrowUpRight size={17} /></span></button></div>
            </form>

            {error && <div className="error-message" role="alert"><span>!</span>{error}</div>}

            <div className="mode-picker-heading"><div><span className="section-overline">PICK YOUR LENS</span><p>One question. Six ways in.</p></div><span className="mode-count">{String(modes.length).padStart(2, "0")} MODES</span></div>
            <div className="mode-picker">
              {modes.map((item, index) => {
                const Icon = item.icon;
                return <button key={item.name} type="button" className={"mode-card" + (mode === item.name ? " selected" : "")} onClick={() => chooseMode(item.name)}>
                  <div className="mode-card-top"><Icon size={17} /><span>0{index + 1}</span></div>
                  <b>{item.name}</b><small>{item.description}</small>
                </button>;
              })}
            </div>

            <div className="example-prompts"><div className="examples-label"><Lightbulb size={14} /><span>NEED A SPARK?</span></div>{prompts.map((prompt, index) => <button key={prompt} className="example-chip" onClick={() => setQuestion(prompt)}><span>0{index + 1}</span>{prompt}<ArrowUpRight size={13} /></button>)}</div>
          </section>}

          {result && <section className="results-section" id="results">
            <div className="results-header">
              <div><div className="eyebrow"><span className="eyebrow-line" /> THE QUESTION, REWIRED</div><h1 className="result-question">{question}</h1></div>
              <div className="result-head-actions"><label className="mode-switch"><span>RUN THIS THROUGH</span><select value={mode} onChange={event => chooseMode(event.target.value)}><option value="Balanced">Balanced</option><option value="Crazy Mode">Crazy Mode</option><option value="Reverse Reality">Reverse Reality</option><option value="Assumption Breaker">Assumption Breaker</option><option value="Combine Worlds">Combine Worlds</option><option value="Future Thinking">Future Thinking</option></select><ChevronRight size={13} /></label><button className="secondary-button" onClick={startFresh}><Plus size={15} /> New thought</button></div>
            </div>
            {result.understanding && <div className="understanding-card"><div className="understanding-icon"><Sparkles size={17} /></div><div><span>WHAT WE HEARD <i>·</i> {mode.toUpperCase()}</span><p>{result.understanding}</p>{result.reframedQuestion && <div className="reframed-question"><b>A BETTER QUESTION</b><p>{result.reframedQuestion}</p></div>}{result.modeApproach && <div className="mode-approach"><b>THIS LENS</b><p>{result.modeApproach}</p></div>}</div></div>}
            <div className="results-tabs" role="tablist" aria-label="Thinking results">
              <button role="tab" aria-selected={resultTab === "ideas"} className={resultTab === "ideas" ? "active" : ""} onClick={() => setResultTab("ideas")}><Lightbulb size={15} /> Ideas <span>{result.ideas?.length || 0}</span></button>
              <button role="tab" aria-selected={resultTab === "assumptions"} className={resultTab === "assumptions" ? "active" : ""} onClick={() => setResultTab("assumptions")}><Target size={15} /> Assumptions <span>{result.assumptions?.length || 0}</span></button>
              <button role="tab" aria-selected={resultTab === "reality"} className={resultTab === "reality" ? "active" : ""} onClick={() => setResultTab("reality")}><Compass size={15} /> Reality check</button>
              <div className="results-toolbar"><span><span className="result-live-dot" /> SESSION SAVED</span><button className="icon-button" onClick={copyResult} aria-label="Copy full response" title="Copy response"><Copy size={15} /></button></div>
            </div>

            {resultTab === "ideas" && <div className="ideas-pane">
              <div className="ideas-intro"><h2>Unexpected directions<span>.</span></h2><p>Not answers carved in stone. Starting points worth testing.</p></div>
              <div className="idea-grid">{(result.ideas || []).map((idea, index) => <IdeaCard key={idea.title + index} idea={idea} index={index} featured={idea.title === result.bestIdea || index === 0} isSaved={saved.some(item => item.title === idea.title && item.sourceQuestion === question.trim())} onSave={saveIdea} onCopy={copyIdea} onExport={exportIdea} />)}</div>
              {result.finalChallenge && <div className="final-challenge"><div><span>TAKE IT ONE STEP FURTHER</span><p>{result.finalChallenge}</p></div><Sparkles size={19} /></div>}
              <div className="result-bottom-action"><span>Curiosity compounds. Keep going.</span><button onClick={startFresh}>Ask another question <ArrowRight size={15} /></button></div>
            </div>}

            {resultTab === "assumptions" && <div className="assumptions-pane">
              <div className="ideas-intro"><h2>What are we taking for granted<span>?</span></h2><p>Unexamined assumptions are often where the most interesting doors hide.</p></div>
              {(result.assumptions || []).length ? <div className="assumption-grid">{result.assumptions.map((item, index) => <article className="assumption-card" key={item.belief + index}><span className="assumption-index">ASSUMPTION 0{index + 1}</span><h3>{item.belief}</h3><div className="assumption-row"><b>Challenge it</b><p>{item.challenge}</p></div><div className="assumption-row"><b>If we let go</b><p>{item.possibility}</p></div></article>)}</div> : <EmptyState icon={Target} title="No assumptions surfaced" description="Try another thinking mode to look for hidden premises." />}
            </div>}

            {resultTab === "reality" && <div className="reality-pane">
              <div className="ideas-intro"><h2>Imagination, meet the ground<span>.</span></h2><p>Keep the wild ideas. Make the next step real.</p></div>
              <div className="reality-grid"><article className="reality-card"><span className="reality-label"><Compass size={14} /> REALITY CHECK</span><p>{result.realityCheck || "Keep testing the assumptions behind each direction."}</p></article><article className="reality-card experiment-card"><span className="reality-label"><Zap size={14} /> RUN A SMALL EXPERIMENT</span><p>{result.experiment || "Choose one idea and test its smallest useful version with a real person."}</p></article></div>
              <div className="reality-footer"><span>Progress starts with evidence, not certainty.</span><button onClick={() => setResultTab("ideas")}>Back to ideas <ArrowRight size={15} /></button></div>
            </div>}
          </section>}

          <footer className="page-footer"><span>UNTHINK <i>·</i> A SPACE FOR BETTER QUESTIONS</span><span>MADE FOR THE CURIOUS <Sparkles size={12} /></span></footer>
        </div> : <div className="content-wrap collection-wrap">
          <section className="collection-header"><div><div className="eyebrow"><span className="eyebrow-line" /> {viewEyebrow}</div><h1>{activeView === "saved" ? <>Ideas worth<br /><span>keeping.</span></> : <>A trail of<br /><span>thought.</span></>}</h1><p>{activeView === "saved" ? "Your collection of sparks, ready when you are." : "Pick up a question exactly where you left it."}</p></div><div className="collection-art"><div className="art-ring ring-one" /><div className="art-ring ring-two" /><Sparkles size={22} /></div></section>
          <div className="collection-toolbar"><div className="collection-count"><b>{activeView === "saved" ? filteredSaved.length : filteredHistory.length}</b> {activeView === "saved" ? "SAVED IDEAS" : "SESSIONS"}</div><label className="collection-search"><Search size={15} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Find something..." /><kbd>/</kbd></label></div>

          {activeView === "saved" && (filteredSaved.length ? <div className="saved-grid">{filteredSaved.map((idea, index) => <IdeaCard key={idea.id} idea={idea} index={index} featured={false} onCopy={copyIdea} onExport={exportIdea} onRemove={removeIdea} context={idea.sourceQuestion} />)}</div> : <EmptyState icon={Bookmark} title={search ? "Nothing matches that search" : "Keep the ideas that stay with you"} description={search ? "Try a different phrase." : "When a thought feels worth exploring, save it here. Your collection stays in this browser."} action={search ? "Clear search" : "Start thinking"} onAction={() => search ? setSearch("") : startFresh()} />)}

          {activeView === "history" && (filteredHistory.length ? <div className="history-list">{filteredHistory.map((item, index) => <article className="history-row" key={item.id}><div className="history-index">{String(index + 1).padStart(2, "0")}</div><div className="history-main"><span className="history-mode"><span /> {item.mode} <i>·</i> {dateLabel(item.date)}</span><h3>{item.question}</h3><p>{item.result?.understanding || "A question waiting for another look."}</p></div><button className="history-open" onClick={() => openHistory(item)}>Reopen <ArrowUpRight size={15} /></button><button className="icon-button danger-icon" onClick={() => deleteHistory(item.id)} aria-label="Delete session"><Trash2 size={15} /></button></article>)}</div> : <EmptyState icon={HistoryIcon} title={search ? "Nothing matches that search" : "Every big idea starts somewhere"} description={search ? "Try a different phrase." : "Your recent thinking sessions will appear here, ready to pick up again."} action={search ? "Clear search" : "Start a new thought"} onAction={() => search ? setSearch("") : startFresh()} />)}

          <footer className="page-footer"><span>UNTHINK <i>·</i> A SPACE FOR BETTER QUESTIONS</span><span>MADE FOR THE CURIOUS <Sparkles size={12} /></span></footer>
        </div>}
      </main>
      {toast && <div className="toast" role="status"><span className="toast-check"><Check size={14} /></span>{toast}<button onClick={() => setToast("")} aria-label="Dismiss"><X size={14} /></button></div>}
    </div>
  );
}
