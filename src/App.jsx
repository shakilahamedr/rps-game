import React, { useState, useEffect, useRef } from "react";
import RockSVG from "./assets/rock.svg";
import PaperSVG from "./assets/paper.svg";
import ScissorsSVG from "./assets/scissors.svg";
import "./styles.css";

const CHOICES = ["Rock", "Paper", "Scissors"];
const ASSETS = { Rock: RockSVG, Paper: PaperSVG, Scissors: ScissorsSVG };

const resultFor = (player, comp) => {
  if (player === comp) return "Tie";
  if (
    (player === "Rock" && comp === "Scissors") ||
    (player === "Paper" && comp === "Rock") ||
    (player === "Scissors" && comp === "Paper")
  )
    return "You win";
  return "You lose";
};

export default function App() {
  const [playerChoice, setPlayerChoice] = useState(null);
  const [compChoice, setCompChoice] = useState(null);
  const [result, setResult] = useState("");
  const [score, setScore] = useState({ wins: 0, losses: 0, ties: 0 });
  const [active, setActive] = useState(null);
  const [theme, setTheme] = useState("light");
  const [victory, setVictory] = useState(false);
  const audioWin = useRef(null);
  const audioLose = useRef(null);
  const audioTie = useRef(null);
  const audioCtxRef = useRef(null);
  const audioBuffers = useRef({ win: null, lose: null, tie: null });

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  // trigger victory state when player reaches 3 wins (updated)
  useEffect(() => {
    if (score.wins >= 3) {
      setVictory(true);
      const t = setTimeout(() => setVictory(false), 4200);
      return () => clearTimeout(t);
    }
  }, [score.wins]);

  useEffect(() => {
    // Initialize AudioContext lazily
    audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();

    // Try to fetch audio files from /sounds/*.mp3 and decode; if any fail, we'll fallback to synthesized tones
    const load = async (name, path) => {
      try {
        const res = await fetch(path);
        if (!res.ok) throw new Error('not found');
        const ab = await res.arrayBuffer();
        const buf = await audioCtxRef.current.decodeAudioData(ab);
        audioBuffers.current[name] = buf;
      } catch (err) {
        // leave buffer null -> fallback to synth
        audioBuffers.current[name] = null;
      }
    };

    load('win', '/sounds/win.mp3');
    load('lose', '/sounds/lose.mp3');
    load('tie', '/sounds/tie.mp3');

    // cleanup not needed
  }, []);

  const playBuffer = (buffer) => {
    if (!buffer || !audioCtxRef.current) return false;
    const src = audioCtxRef.current.createBufferSource();
    src.buffer = buffer;
    src.connect(audioCtxRef.current.destination);
    src.start();
    return true;
  };

  const playTone = (freq = 440, duration = 0.36, type = 'sine') => {
    const ctx = audioCtxRef.current;
    if (!ctx) return;
    const now = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.18, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    o.connect(g);
    g.connect(ctx.destination);
    o.start(now);
    o.stop(now + duration + 0.02);
  };

  const playSound = (resName) => {
    // try buffer first, otherwise synth fallback
    const bufName = resName === 'You win' ? 'win' : resName === 'You lose' ? 'lose' : 'tie';
    const buf = audioBuffers.current[bufName];
    const played = playBuffer(buf);
    if (!played) {
      // fallback tones
      if (bufName === 'win') playTone(880, 0.36, 'sine');
      else if (bufName === 'lose') playTone(220, 0.44, 'sawtooth');
      else playTone(440, 0.28, 'triangle');
    }
  };

  const play = (choice) => {
    const comp = CHOICES[Math.floor(Math.random() * CHOICES.length)];
    const res = resultFor(choice, comp);
    setPlayerChoice(choice);
    setCompChoice(comp);
    setResult(res);
    setScore((s) => ({
      wins: s.wins + (res === "You win" ? 1 : 0),
      losses: s.losses + (res === "You lose" ? 1 : 0),
      ties: s.ties + (res === "Tie" ? 1 : 0),
    }));

    setActive(choice);
    setTimeout(() => setActive(null), 520);

    // play sound using audio buffers or synth fallback
    setTimeout(() => playSound(res), 220);
  };

  const reset = () => {
    setPlayerChoice(null);
    setCompChoice(null);
    setResult("");
    setScore({ wins: 0, losses: 0, ties: 0 });
  };

  return (
    <div className="rps-app enhanced">
      <header className="rps-header">
        <div>
          <h1>Stone • Paper • Scissor</h1>
          <p className="subtitle">
            A polished UI — beautiful visuals, sounds, and animations
          </p>
        </div>

        <div className="controls">
          <div className="theme-toggle">
            <label className="switch" aria-label="Toggle theme">
              <input
                type="checkbox"
                checked={theme === "light"}
                onChange={(e) => setTheme(e.target.checked ? "light" : "dark")}
              />
              <span className="slider">
                <span className="icon sun">☀️</span>
                <span className="icon moon">🌙</span>
              </span>
            </label>
            <small className="theme-label">{theme === "dark" ? "Dark" : "Light"}</small>
          </div>
        </div>
      </header>

      <main className="rps-card enhanced">
        <section className="top-row">
          <div className="score-card">
            <div className="score-title">Score</div>
            <div className="score-values">
              <div className="score-item wins">
                Wins <span>{score.wins}</span>
              </div>
              <div className="score-item ties">
                Ties <span>{score.ties}</span>
              </div>
              <div className="score-item losses">
                Losses <span>{score.losses}</span>
              </div>
            </div>
          </div>

          <div className="result-panel">
            <div
              className={`result ${
                result === "You win"
                  ? "win"
                  : result === "You lose"
                  ? "lose"
                  : result === "Tie"
                  ? "tie"
                  : ""
              }`}
            >
              <div className="result-visual">
                {playerChoice ? (
                  <img
                    src={ASSETS[playerChoice]}
                    alt={playerChoice}
                    className="large-asset player"
                  />
                ) : (
                  <div className="placeholder">YOU</div>
                )}

                <div className="vs">VS</div>

                {compChoice ? (
                  <img
                    src={ASSETS[compChoice]}
                    alt={compChoice}
                    className="large-asset comp"
                  />
                ) : (
                  <div className="placeholder">CPU</div>
                )}
              </div>

              <div className="result-text">{result || "Make your move"}</div>
            </div>
          </div>
        </section>

        <section className="choices-row enhanced">
          {CHOICES.map((c) => (
            <button
              key={c}
              className={`choice-btn ${
                active === c ? "active" : ""
              } ${playerChoice === c ? "selected" : ""}`}
              onClick={() => play(c)}
              aria-label={c}
            >
              <div className="asset-wrap">
                <img src={ASSETS[c]} alt={c} />
              </div>
              <div className="choice-label">{c}</div>
            </button>
          ))}
        </section>

        <section className="status-row">
          <div className="status-item">
            <div className="label">Your choice</div>
            <div className="value">
              {playerChoice ? playerChoice : "-"}
            </div>
          </div>
          <div className="status-item">
            <div className="label">Computer</div>
            <div className="value">
              {compChoice ? compChoice : "-"}
            </div>
          </div>
          <div className="status-item actions">
            <button className="btn-reset" onClick={reset}>
              Reset
            </button>
          </div>
        </section>
      </main>

      {victory && (
        <div className="victory-wrap">
          <div className="victory-banner">Streak: 3 Wins! 🎉</div>
          <div className="confetti">
            {Array.from({ length: 18 }).map((_, i) => (
              <span key={i} className={`c piece-${i % 6}`}></span>
            ))}
          </div>
        </div>
      )}

      <footer className="rps-footer">
        Local preview — http://localhost:5173/
      </footer>
    </div>
  );
}
