// Small shared pieces for the maker games (Music Maker, Level Maker, …)
import { Link } from 'react-router-dom'
import styles from './kit.module.css'
export { styles as kit }
export function Page({ title, about, theme = {}, children }) {
  return <div className={styles.page} style={theme}>
    <header className={styles.head}><h1>{title}</h1>{about && <p>{about}</p>}</header>
    {children}
    <Link className={styles.back} to="/">← Back to GameHub</Link>
  </div>
}
// localStorage helpers that never crash
export const load = (key, fallback) => { try { const v = JSON.parse(localStorage.getItem(key)); return v ?? fallback } catch { return fallback } }
export const store = (key, v) => { try { localStorage.setItem(key, JSON.stringify(v)); return true } catch { return false } }
// one shared WebAudio context
let ctx = null
export function audio() { try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume() } catch { ctx = null } return ctx }
