import { GoldButton } from '../../ui/GoldButton'
import { Panel } from '../../ui/Panel'
import { MorningScene } from '../../ui/scenes/MorningScene'

export function EndScreen({ onHome }: { onHome: () => void }) {
  return (
    <>
      <MorningScene />
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Panel style={{ width: 600, padding: '36px 40px 40px', gap: 20, alignItems: 'center', textAlign: 'center' }}>
          <div className="label" style={{ color: 'var(--navy)' }}>SEASON 2027 · READY</div>
          <h1 style={{ margin: 0, fontWeight: 400, fontSize: 48, lineHeight: 1.25 }}>오늘의 다이브는<br />여기까지!</h1>
          <p className="panel-text">다들 수고했어요. 2027 시즌에도 같이 잠수해요.</p>
          <GoldButton onClick={onHome}>처음으로</GoldButton>
        </Panel>
      </div>
    </>
  )
}
