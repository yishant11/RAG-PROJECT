import { useEffect, useRef, useState } from "react";

const MAX_UPLOAD_BYTES = 1_000_000;
const API_BASE_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");
const apiUrl = (path) => `${API_BASE_URL}${path}`;

async function postJson(path, body) {
    const response = await fetch(apiUrl(path), {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || `Request failed (${response.status}).`);
    return result;
}

function BrandMark() {
    return (
        <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 32 32" fill="none">
                <path d="M7 9.5A3.5 3.5 0 0 1 10.5 6H24v4H10.5a.5.5 0 0 0-.5.5v11a.5.5 0 0 0 .5.5H24v4H10.5A3.5 3.5 0 0 1 7 22.5v-13Z" fill="currentColor" />
                <path d="M13 13h12M13 18h9" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
            </svg>
        </span>
    );
}

function ThemeIcon({ dark }) {
    return dark ? (
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.2 15.3A8.7 8.7 0 0 1 8.7 3.8 8.8 8.8 0 1 0 20.2 15.3Z" /></svg>
    ) : (
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.9 4.9l1.5 1.5m11.2 11.2 1.5 1.5M2 12h2m16 0h2M4.9 19.1l1.5-1.5M17.6 6.4l1.5-1.5" /></svg>
    );
}

function getInitialTheme() {
    try {
        const stored = localStorage.getItem("context-theme");
        if (stored === "light" || stored === "dark") return stored;
    } catch {
        // Fall through to the system preference.
    }
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function SourceCard({ source, index }) {
    const score = Math.round(Math.max(0, Math.min(1, source.score || 0)) * 100);
    return (
        <details className="source-card">
            <summary className="source-summary">
                <span className="source-main">
                    <span className="source-file-icon" aria-hidden="true">TXT</span>
                    <span className="source-labels">
                        <span className="source-name">{source.fileName || "Document source"}</span>
                        <span className="source-meta">Chunk {source.chunkIndex ?? index + 1}</span>
                    </span>
                </span>
                <span className="source-trailing">
                    <span className="score-pill">{score}% match</span>
                    <svg className="chevron" viewBox="0 0 20 20" aria-hidden="true"><path d="m5 7.5 5 5 5-5" /></svg>
                </span>
            </summary>
            <p className="source-preview">{source.text || "No preview available for this source."}</p>
            {source.documentId && (
                <a className="source-link" href={apiUrl(`/api/documents/${encodeURIComponent(source.documentId)}`)} target="_blank" rel="noopener noreferrer">
                    Open original document ↗
                </a>
            )}
        </details>
    );
}

export default function App() {
    const [theme, setTheme] = useState(getInitialTheme);
    const [connection, setConnection] = useState("checking");
    const [files, setFiles] = useState([]);
    const [uploading, setUploading] = useState(false);
    const [uploadMessage, setUploadMessage] = useState("");
    const [uploadError, setUploadError] = useState(false);
    const [dragging, setDragging] = useState(false);
    const [question, setQuestion] = useState("");
    const [queryState, setQueryState] = useState("empty");
    const [answer, setAnswer] = useState("");
    const [sources, setSources] = useState([]);
    const [queryError, setQueryError] = useState("");
    const fileInput = useRef(null);

    useEffect(() => {
        document.documentElement.dataset.theme = theme;
        try {
            localStorage.setItem("context-theme", theme);
        } catch {
            // Theme remains active for this session.
        }
    }, [theme]);

    async function refreshConnection() {
        try {
            const response = await fetch(apiUrl("/api/status"), { cache: "no-store" });
            const status = await response.json();
            setConnection(status.qdrantConnected && status.geminiConfigured ? "ready" : "disconnected");
        } catch {
            setConnection("disconnected");
        }
    }

    useEffect(() => {
        refreshConnection();
    }, []);

    function chooseFiles(incoming) {
        const list = Array.from(incoming || []);
        const valid = list.filter((file) => file.name.toLowerCase().endsWith(".txt") && file.size <= MAX_UPLOAD_BYTES);
        setFiles(valid);
        setUploadError(list.length !== valid.length);
        setUploadMessage(
            list.length !== valid.length
                ? "Choose .txt files smaller than 1 MB each."
                : valid.length
                    ? `${valid.length} file${valid.length === 1 ? "" : "s"} ready to index.`
                    : "",
        );
    }

    async function handleUpload(event) {
        event.preventDefault();
        if (!files.length) return;
        setUploading(true);
        setUploadError(false);
        try {
            let totalChunks = 0;
            for (const [index, file] of files.entries()) {
                setUploadMessage(`Indexing ${index + 1} of ${files.length}: ${file.name}`);
                const result = await postJson("/api/documents", { name: file.name, content: await file.text() });
                totalChunks += result.chunks;
            }
            setFiles([]);
            if (fileInput.current) fileInput.current.value = "";
            setUploadMessage(`Indexed successfully · ${totalChunks} chunks added to your library.`);
            await refreshConnection();
        } catch (error) {
            setUploadError(true);
            setUploadMessage(error.message);
        } finally {
            setUploading(false);
        }
    }

    async function handleAsk(event) {
        event.preventDefault();
        const prompt = question.trim();
        if (!prompt) return;
        setQueryState("loading");
        setQueryError("");
        try {
            const result = await postJson("/api/query", { question: prompt });
            setAnswer(result.answer || "No answer was returned.");
            setSources(Array.isArray(result.sources) ? result.sources : []);
            setQueryState("answer");
        } catch (error) {
            setQueryError(error.message);
            setQueryState("error");
        }
    }

    function handleQuestionKey(event) {
        if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            event.currentTarget.form?.requestSubmit();
        }
    }

    const isConnected = connection === "ready";

    return (
        <div className="app-shell">
            <header className="topbar">
                <a className="brand" href="#top" aria-label="Context home">
                    <BrandMark /><span className="brand-name">context<span className="brand-period">.</span></span>
                </a>
                <div className="topbar-actions">
                    <div className={`connection-pill ${isConnected ? "is-connected" : connection === "disconnected" ? "is-disconnected" : ""}`} role="status" aria-live="polite">
                        <span className="status-dot" aria-hidden="true" />
                        <span>{connection === "checking" ? "Connecting" : isConnected ? "Your library is ready" : "Check your connection"}</span>
                    </div>
                    <button className="theme-toggle" type="button" aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`} title="Toggle color theme" onClick={() => setTheme((current) => current === "dark" ? "light" : "dark")}>
                        <ThemeIcon dark={theme === "dark"} />
                    </button>
                </div>
            </header>

            <main id="top">
                <section className="hero" aria-labelledby="pageTitle">
                    <div className="hero-copy">
                        <div className="eyebrow"><span className="eyebrow-line" /> YOUR KNOWLEDGE, IN CONTEXT</div>
                        <h1 id="pageTitle">Your docs,<br /><span>ready to answer.</span></h1>
                        <p>Bring your notes and documents together. Ask a question and get a clear answer grounded in your sources.</p>
                    </div>
                    <div className="hero-decoration" aria-hidden="true">
                        <div className="orbit orbit-one" /><div className="orbit orbit-two" />
                        <div className="orbit-core"><span /><span /><span /></div>
                        <div className="orbit-label label-top">SEARCH</div><div className="orbit-label label-bottom">UNDERSTAND</div>
                    </div>
                </section>

                <section className="workspace" aria-label="Document search workspace">
                    <aside className="library-column">
                        <section className="panel upload-panel" aria-labelledby="uploadHeading">
                            <div className="panel-heading">
                                <div><div className="section-kicker">YOUR LIBRARY</div><h2 id="uploadHeading">Add documents</h2></div>
                                <span className="step-number">01</span>
                            </div>
                            <form onSubmit={handleUpload}>
                                <label className={`dropzone ${dragging ? "is-dragging" : ""}`} htmlFor="fileInput" onDragOver={(event) => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={(event) => { event.preventDefault(); setDragging(false); chooseFiles(event.dataTransfer.files); }}>
                                    <span className="upload-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5M5 14.5v3A2.5 2.5 0 0 0 7.5 20h9a2.5 2.5 0 0 0 2.5-2.5v-3" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
                                    <span className="dropzone-title">Drop your .txt files here</span>
                                    <span className="dropzone-subtitle">or <span className="browse-link">browse files</span></span>
                                    <span className="file-limit">TEXT FILES · UP TO 1 MB EACH</span>
                                    <input ref={fileInput} id="fileInput" type="file" accept=".txt,text/plain" multiple onChange={(event) => chooseFiles(event.target.files)} />
                                </label>
                                {files.length > 0 && <div className="selected-files" aria-live="polite">{files.map((file) => <div className="selected-file" key={`${file.name}-${file.size}`}><span className="file-badge">TXT</span><span>{file.name} · {(file.size / 1024).toFixed(1)} KB</span></div>)}</div>}
                                <button className="button button-primary upload-button" type="submit" disabled={uploading || files.length === 0}>
                                    <span>{uploading ? "Indexing…" : "Upload & index"}</span><ArrowIcon />
                                </button>
                                <p className={`form-message ${uploadError ? "is-error" : uploadMessage.includes("successfully") ? "is-success" : ""}`} role="status" aria-live="polite">{uploadMessage}</p>
                            </form>
                            <div className="privacy-note"><ShieldIcon /><span>Files stay local; text is sent to Gemini and Qdrant for indexing.</span></div>
                        </section>
                        <div className="library-tip"><span className="tip-icon" aria-hidden="true">✳</span><p><strong>Small tip</strong><br />Clear, focused documents make it easier to find the right passage.</p></div>
                    </aside>

                    <section className="panel ask-panel" aria-labelledby="askHeading">
                        <div className="panel-heading ask-heading">
                            <div><div className="section-kicker">ASK YOUR KNOWLEDGE BASE</div><h2 id="askHeading">What would you like to know?</h2></div>
                            <span className="step-number">02</span>
                        </div>
                        <form className="query-form" onSubmit={handleAsk}>
                            <label className="visually-hidden" htmlFor="questionInput">Your question</label>
                            <textarea id="questionInput" rows="2" maxLength="1000" placeholder="Ask a question about your documents…" value={question} onChange={(event) => setQuestion(event.target.value)} onKeyDown={handleQuestionKey} required />
                            <div className="query-toolbar"><span className="query-hint"><kbd>Enter</kbd> to ask <span className="hint-separator">·</span> <kbd>Shift</kbd> + <kbd>Enter</kbd> for a new line</span><button className="button button-dark" type="submit" disabled={queryState === "loading" || !question.trim()}><span>{queryState === "loading" ? "Searching…" : "Ask Context"}</span><ArrowIcon /></button></div>
                        </form>
                        <div className="response-area" aria-live="polite" aria-busy={queryState === "loading"}>
                            {queryState === "empty" && <div className="empty-state"><span className="empty-orb" aria-hidden="true"><span /><span /><span /></span><h3>Your answer will appear here</h3><p>Ask a question to search your indexed documents. Relevant sources will appear below the answer.</p></div>}
                            {queryState === "loading" && <div className="loading-state"><span className="loading-spinner" aria-hidden="true" /><div><strong>Thinking through your sources</strong><span>Searching your library and drafting an answer…</span></div></div>}
                            {queryState === "error" && <div className="error-state" role="alert"><span className="error-icon" aria-hidden="true">!</span><div><strong>We couldn't complete that request</strong><p>{queryError}</p></div></div>}
                            {queryState === "answer" && <>
                                <article className="answer-card"><div className="answer-label"><span className="answer-spark" aria-hidden="true">✳</span> ANSWER</div><p className="answer-text">{answer}</p></article>
                                <section className="sources-section" aria-labelledby="sourcesHeading">
                                    <div className="sources-heading"><div><div className="section-kicker">GROUNDED IN YOUR FILES</div><h3 id="sourcesHeading">Sources <span>{sources.length}</span></h3></div><span className="sources-caption">Select a source to preview</span></div>
                                    {sources.length ? <div className="source-list">{sources.map((source, index) => <SourceCard key={source.id ?? `${source.source}-${source.chunkIndex}`} source={source} index={index} />)}</div> : <div className="no-sources">No matching passages were found in the indexed documents.</div>}
                                </section>
                            </>}
                        </div>
                    </section>
                </section>
            </main>
            <footer className="footer"><span>Built for curious minds.</span><span className="footer-stack">GEMINI <i /> QDRANT <i /> YOUR DOCUMENTS</span></footer>
        </div>
    );
}

function ArrowIcon() {
    return <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h11m-4-4 4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

function ShieldIcon() {
    return <svg className="shield-icon" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2.5 4 5v4.2c0 3.7 2.5 6.8 6 8.3 3.5-1.5 6-4.6 6-8.3V5l-6-2.5Z" fill="none" stroke="currentColor" strokeWidth="1.4" /><path d="m7.5 9.8 1.7 1.7 3.5-3.7" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
