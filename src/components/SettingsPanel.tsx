import { useRef, useState } from 'react'
import { Download, Upload, Monitor, Sun, Moon, Check, AlertCircle } from 'lucide-react'
import { Modal } from './Modal'
import { initialState, parseState } from '../lib/learning'
import type { LearningState, Settings } from '../lib/learning'

export function SettingsPanel({ state, onUpdate, onReplace, onClose, onAbout }: {
  state: LearningState; onUpdate: (patch: Partial<Settings>) => void
  onReplace: (next: LearningState) => void; onClose: () => void; onAbout: () => void
}) {
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [confirmReset, setConfirmReset] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const exportProgress = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'bidayah-progress.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    setMessage('Your backup has been downloaded. Keep it somewhere safe.')
    setError('')
  }
  return (
    <Modal title="Settings" onClose={onClose} sheet>
      <div className="space-y-7">
        <fieldset><legend className="setting-label">Appearance</legend><div className="grid grid-cols-3 gap-2">
          {([{ id: 'light', name: 'Light', Icon: Sun }, { id: 'dark', name: 'Dark', Icon: Moon }, { id: 'system', name: 'Device', Icon: Monitor }] as const).map(({ id, name, Icon }) =>
            <button key={id} className={`choice ${state.settings.theme === id ? 'choice-selected' : ''}`} onClick={() => onUpdate({ theme: id })} aria-pressed={state.settings.theme === id}><Icon size={17} />{name}</button>)}
        </div></fieldset>
        <fieldset><legend className="setting-label">Arabic text size</legend><div className="grid grid-cols-3 gap-2">
          {[{ size: 64, label: 'Comfortable' }, { size: 84, label: 'Large' }, { size: 104, label: 'Extra large' }].map(({ size, label }) =>
            <button key={size} className={`choice ${state.settings.fontSize === size ? 'choice-selected' : ''}`} onClick={() => onUpdate({ fontSize: size })} aria-pressed={state.settings.fontSize === size}>{label}</button>)}
        </div></fieldset>
        <div className="grid grid-cols-2 gap-4">
          <label className="setting-label">Listening speed<select value={state.settings.speed} onChange={e => onUpdate({ speed: Number(e.target.value) })} className="select mt-2"><option value={0.65}>Extra slow · 0.65×</option><option value={0.85}>Gentle · 0.85×</option><option value={1}>Original · 1×</option></select></label>
          <label className="setting-label">Repeat recording<select value={state.settings.repeat} onChange={e => onUpdate({ repeat: Number(e.target.value) })} className="select mt-2"><option value={1}>Once</option><option value={2}>Twice</option><option value={3}>Three times</option></select></label>
        </div>
        <div className="space-y-4">
          {[{ key: 'autoTransliteration', title: 'Always show transliteration' },
            { key: 'showMeaning', title: 'Show the word meaning' },
            { key: 'reducedMotion', title: 'Reduce motion' }].map(({ key, title }) => {
              const setting = key as 'autoTransliteration' | 'showMeaning' | 'reducedMotion'
              return <label key={key} className="flex min-h-11 cursor-pointer items-center justify-between gap-4">
                <span className="text-base font-medium">{title}</span>
                <input type="checkbox" className="h-5 w-5 shrink-0 accent-emerald-700" checked={state.settings[setting]} onChange={e => onUpdate({ [setting]: e.target.checked })} />
              </label>
            })}
        </div>
        <div className="border-t border-[var(--line)] pt-6">
          <h3 className="setting-label">Keep your progress</h3>
          <p className="mb-3 text-xs leading-relaxed text-[var(--muted)]">No sign-in. Export a backup before switching devices or clearing browser data. Importing replaces progress on this browser.</p>
          <div className="flex flex-wrap gap-2"><button className="secondary-button" onClick={exportProgress}><Download size={16} />Export backup</button><button className="secondary-button" onClick={() => fileRef.current?.click()}><Upload size={16} />Import backup</button></div>
          <input ref={fileRef} type="file" accept=".json,application/json" className="sr-only" aria-label="Progress backup file" onChange={async event => {
            const file = event.target.files?.[0]
            if (!file) return
            try {
              if (file.size > 200_000) throw new Error('This file is too large to be a Bidayah backup.')
              const restored = parseState(JSON.parse(await file.text()))
              onReplace(restored)
              setMessage('Your progress and settings have been restored.')
              setError('')
            } catch (reason) {
              setError(`Backup not imported. ${reason instanceof Error ? reason.message : 'The file could not be read.'}`)
              setMessage('')
            }
            event.target.value = ''
          }} />
          {message && <p role="status" className="mt-3 flex gap-2 text-sm text-emerald-700 dark:text-emerald-400"><Check size={17} className="shrink-0" />{message}</p>}
          {error && <p role="alert" className="mt-3 flex gap-2 text-sm text-red-700 dark:text-red-300"><AlertCircle size={17} className="shrink-0" />{error}</p>}
        </div>
        <div className="border-t border-[var(--line)] pt-5">
          <button className="secondary-button mb-5 w-full justify-center" onClick={onAbout}>For parents & teachers</button>
          {!confirmReset ? <button className="min-h-11 text-sm text-[var(--muted)] underline underline-offset-4" onClick={() => setConfirmReset(true)}>Start over on this browser</button>
            : <div className="rounded-xl border border-red-200 p-4"><p className="mb-3 text-sm">This clears all lesson progress and saved practice words. Export a backup first if you want to keep them.</p><div className="flex gap-2"><button className="secondary-button" onClick={() => setConfirmReset(false)}>Keep my progress</button><button className="secondary-button text-red-700!" onClick={() => { onReplace({ ...initialState, settings: state.settings }); setConfirmReset(false); setMessage('Progress cleared. You can begin again at your own pace.') }}>Clear progress</button></div></div>}
        </div>
      </div>
    </Modal>
  )
}
