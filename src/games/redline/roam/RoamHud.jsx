// ── The Free Roam HUD: where you are, what to do next, and the map ──
import styles from '../Redline.module.css'

const MEDALS = ['🥇', '🥈', '🥉']

export default function RoamHud({ hud, mini, bigMap, toast, onCloseMap }) {
  const h = hud
  return (
    <div className={styles.hud}>
      <div className={styles.roamTopLeft}>
        <div className={styles.region}>{h.region}{h.height > 60 ? <small> {h.height} m up</small> : null}</div>
        <div className={styles.roamStars}>⭐ {h.stars.found}/{h.stars.total}</div>
        {h.wanted > 0 && <div className={styles.wanted}>🚨 {'★'.repeat(h.wanted)}<span>{'★'.repeat(5 - h.wanted)}</span></div>}
        {h.busted > 0.05 && <div className={styles.bustBar}><span style={{ width: `${Math.min(1, h.busted) * 100}%` }} /><b>🚔 Getting busted! Drive away!</b></div>}
        {h.objective && (
          <div className={styles.objective}>
            <small>QUEST · {h.objective.title}</small>
            <div>{h.objective.text}</div>
            <div className={styles.objMeta}>{h.objective.dist != null && <span>📍 {h.objective.dist} m</span>}{h.objective.timer != null && <span className={h.objective.timer < 20 ? styles.hurry : ''}>⏱ {Math.floor(h.objective.timer / 60)}:{String(h.objective.timer % 60).padStart(2, '0')}</span>}</div>
          </div>
        )}
      </div>
      {h.challenge && (
        <div className={styles.challengeBox}>
          <div className={styles.chName}>{h.challenge.name}</div>
          <div className={styles.chTime}>{h.challenge.limit != null ? `⏱ ${h.challenge.limit}s` : h.challenge.time}</div>
          {h.challenge.cp && <div>Checkpoint {h.challenge.cp}</div>}
          {h.challenge.medals && <div className={styles.chMedals}>{h.challenge.medals.map((m, k) => <span key={k}>{MEDALS[k]} {m}</span>)}</div>}
          <small>X = give up</small>
        </div>
      )}
      {h.challenge?.count > 0 && <div className={styles.countdown}>{h.challenge.count}</div>}
      {h.banner && <div className={styles.banner}>{h.banner}</div>}
      <div className={styles.popups}>{h.popups.map((p, k) => <div key={k + p.text} style={{ color: p.color, opacity: Math.max(0, 1 - p.t / 2.6), transform: `translateY(${-p.t * 26}px)` }}>{p.text}</div>)}</div>
      {toast && <div className={styles.toast}>{toast}</div>}
      {h.prompt && !h.dialog && <div className={styles.prompt}>{h.prompt}</div>}
      {h.dialog && (
        <div className={styles.dialog}>
          <b>{h.dialog.name}</b>
          <p>{h.dialog.text}</p>
          <div className={styles.dialogOk}>Press <kbd>G</kbd> — {h.dialog.ok}</div>
        </div>
      )}
      <canvas ref={mini} className={styles.roamMini} width={200} height={200} />
      {h.onFoot ? (
        <div className={styles.dash}>
          <div className={styles.footTag}>🚶 On foot{h.underwater ? ' · swimming 🫧' : ''}</div>
          <div className={styles.aids}><span><kbd>Shift</kbd> run</span><span><kbd>Space</kbd> {h.underwater ? 'swim up' : 'jump'}</span><span><kbd>F</kbd> get in a car</span></div>
        </div>
      ) : (
        <div className={styles.dash}>
          <div className={styles.carTag}>{h.carName}{h.underwater ? ' · underwater 🫧' : ''}</div>
          <div className={styles.revBar}><span style={{ width: `${Math.min(1, h.rpm) * 100}%`, background: h.rpm > h.redline - 0.04 ? '#ff3b30' : h.rpm > 0.62 ? '#ffb020' : '#36d36a' }} /><i style={{ left: `${h.redline * 100}%` }} /></div>
          <div className={styles.speedRow}><div className={styles.speed}>{h.speed}<small>km/h</small></div><div className={styles.gear}>{h.gear}</div></div>
          <div className={`${styles.nitroBar} ${h.boosting ? styles.nitroOn : ''}`}><span style={{ width: `${h.nitro * 100}%` }} /><b>NITRO</b></div>
        </div>
      )}
      <div className={styles.roamKeys}><kbd>F</kbd> in/out · <kbd>G</kbd> talk/start · <kbd>M</kbd> map · <kbd>J</kbd> quests · <kbd>C</kbd> camera · <kbd>R</kbd> flip · <kbd>H</kbd> horn</div>
      {h.mapOpen && (
        <div className={styles.mapOverlay} onPointerDown={onCloseMap}>
          <canvas ref={bigMap} width={720} height={720} className={styles.bigMap} />
          <div className={styles.mapLegend}>❗ quest · 🏁 race · 📸 speed camera · 🛫 jump · 📦 delivery · <span style={{ color: '#29c4ff' }}>●</span> parked car · <span style={{ color: '#7dff9a' }}>●</span> where to go · M to close</div>
        </div>
      )}
      {h.logOpen && (
        <div className={styles.mapOverlay} onPointerDown={onCloseMap}>
          <div className={styles.logPanel}>
            <h2>Quests</h2>
            {h.log.map(q => <div key={q.title} className={q.active ? styles.logActive : q.done ? styles.logDone : ''}>{q.done ? '✔' : q.active ? '▶' : '❗'} <b>{q.title}</b> <small>({q.giver})</small></div>)}
            <h2>Challenges</h2>
            <div className={styles.logGrid}>{h.records.map(r => <div key={r.name}>{r.icon} {r.name}: {r.medal != null && r.medal < 3 ? MEDALS[r.medal] : ''} <small>{r.best || '—'}</small></div>)}</div>
            <p><small>Find the ❗ people on the map (M) to start quests. Drive into a glowing ring and press G to start a challenge.</small></p>
          </div>
        </div>
      )}
    </div>
  )
}
