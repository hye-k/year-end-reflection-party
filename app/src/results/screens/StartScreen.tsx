import { GoldButton } from '../../ui/GoldButton'
import { Panel } from '../../ui/Panel'
import { SunsetScene } from '../../ui/scenes/SunsetScene'

interface StartScreenProps {
  warnings: string[]
  onStart: () => void
}

export function StartScreen({ warnings, onStart }: StartScreenProps) {
  return (
    <>
      <SunsetScene />
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Panel style={{ width: 640, padding: '36px 40px 40px', gap: 20, alignItems: 'center', textAlign: 'center' }}>
          <div className="label" style={{ color: 'var(--navy)' }}>RESULTS SHOW</div>
          <h1 style={{ margin: 0, fontWeight: 400, fontSize: 48, lineHeight: 1.25 }}>2026 다이브 로그<br />결과 발표</h1>
          <p className="panel-text">친구들이 남긴 한 해의 기록을 같이 열어봐요.</p>
          <GoldButton onClick={onStart}>START</GoldButton>
        </Panel>
      </div>
      {warnings.length > 0 && (
        <details style={{ position: 'absolute', right: 12, bottom: 8, maxWidth: 520, fontSize: 12, color: '#ebede9', opacity: 0.6 }}>
          <summary style={{ cursor: 'pointer' }}>데이터 경고 {warnings.length}건</summary>
          <ul style={{ margin: '4px 0 0', paddingLeft: 18 }}>
            {warnings.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </details>
      )}
    </>
  )
}
