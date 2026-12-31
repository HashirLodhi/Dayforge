import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { ArrowDownLeft, Award, Gift, History, LockKeyhole, Plus, Sparkles, Wallet } from 'lucide-react'
import { Modal } from '../../components/Modal'
import { useAsyncAction } from '../../hooks/useAsyncAction'
import { getBalances, listAchievements, listRedemptions, listRewards, redeemReward, saveReward } from '../../services/repository'
import type { Redemption, Reward } from '../../types/domain'

const emptyReward = { name: '', description: '', category: 'Leisure', coinCost: 25 }

export function RewardsPage() {
  const [rewards, setRewards] = useState<Reward[]>([])
  const [redemptions, setRedemptions] = useState<Redemption[]>([])
  const [achievements, setAchievements] = useState<Awaited<ReturnType<typeof listAchievements>>>([])
  const [coins, setCoins] = useState(0)
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState(emptyReward)
  const [showHistory, setShowHistory] = useState(false)
  const action = useAsyncAction()
  const refresh = useCallback(async () => {
    const [items, redeemed, balances, badges] = await Promise.all([listRewards(), listRedemptions(), getBalances(), listAchievements()])
    setRewards(items)
    setRedemptions(redeemed)
    setCoins(balances.coins)
    setAchievements(badges)
    setLoading(false)
  }, [])
  useEffect(() => { void refresh().catch(() => setLoading(false)) }, [refresh])
  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    await action.run(async () => { await saveReward(form); await refresh(); setCreating(false); setForm(emptyReward) })
  }
  async function redeem(reward: Reward) {
    if (!window.confirm(`Redeem “${reward.name}” for ${reward.coinCost} Forge Coins?`)) return
    await action.run(async () => { await redeemReward(reward.id, crypto.randomUUID()); await refresh() })
  }
  return <section className="page-wrap feature-page"><header className="page-heading feature-heading"><div><p className="eyebrow">REWARDS, EARNED</p><h1>Forge shop</h1><p className="page-subtitle">Make the things you look forward to part of the plan.</p></div><button className="button-primary" onClick={() => setCreating(true)}><Plus size={15} /> Add reward</button></header><div className="wallet-card"><div className="wallet-symbol"><Wallet size={18} /></div><div><p className="eyebrow">YOUR FORGE COINS</p><strong>{coins.toLocaleString()}</strong><small>Earn coins by keeping promises to yourself.</small></div><button className="wallet-history" onClick={() => setShowHistory(value => !value)}><History size={14} /> {showHistory ? 'Shop' : 'History'}</button></div>{action.error && <div className="inline-error" role="alert">{action.error}</div>}{loading ? <div className="loading-skeleton" /> : showHistory ? redemptions.length ? <div className="history-list">{redemptions.map(item => <article className="history-row" key={item.id}><span className="history-check coin"><ArrowDownLeft size={14} /></span><div><b>{item.rewardName}</b><small>{new Date(item.createdAt).toLocaleString()}</small></div><strong>−{item.coinCost} coins</strong></article>)}</div> : <div className="empty-panel feature-empty"><span className="empty-icon"><History size={17} /></span><h2>No redemptions yet.</h2><p>When you claim a reward, it will be recorded here.</p></div> : rewards.length ? <div className="reward-grid">{rewards.map(reward => <article className="reward-card" key={reward.id}><span className="reward-icon"><Gift size={17} /></span><span className="reward-category">{reward.category}</span><h2>{reward.name}</h2><p>{reward.description || 'A treat you chose for yourself.'}</p><div className="reward-bottom"><b><Sparkles size={14} /> {reward.coinCost}</b><button className="button-primary" disabled={action.busy || coins < reward.coinCost} onClick={() => void redeem(reward)}>{coins < reward.coinCost ? 'Need more coins' : 'Redeem'}</button></div></article>)}</div> : <div className="empty-panel feature-empty"><span className="empty-icon"><Gift size={17} /></span><h2>Make a reward worth showing up for.</h2><p>Choose a small, real-life treat and set a coin cost you can earn.</p><button className="button-primary" onClick={() => setCreating(true)}><Plus size={15} /> Create a reward</button></div>}<section className="achievement-section"><header><div><p className="eyebrow">PROOF OF PROGRESS</p><h2>Achievements</h2></div><span>{achievements.filter(item => item.unlockedAt).length}/{achievements.length} unlocked</span></header>{achievements.length ? <div className="achievement-grid">{achievements.map(item => <article className={`achievement-card${item.unlockedAt ? ' unlocked' : ''}`} key={item.id}><span>{item.unlockedAt ? <Award size={17} /> : <LockKeyhole size={16} />}</span><div><b>{item.name}</b><small>{item.description}</small>{item.unlockedAt && <i>Unlocked {new Date(item.unlockedAt).toLocaleDateString()}</i>}</div></article>)}</div> : <p className="settings-footnote">Complete habits and goals to begin unlocking badges.</p>}</section>{creating && <Modal title="Add a reward" onClose={() => setCreating(false)} onSubmit={create} submitLabel={action.busy ? 'Saving…' : 'Save reward'}><label className="form-field">Reward<input autoFocus required maxLength={80} placeholder="A slow Saturday morning" value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} /></label><label className="form-field">Description<textarea maxLength={500} placeholder="What are you treating yourself to?" value={form.description} onChange={event => setForm({ ...form, description: event.target.value })} /></label><div className="form-grid"><label className="form-field">Category<input required maxLength={40} value={form.category} onChange={event => setForm({ ...form, category: event.target.value })} /></label><label className="form-field">Coin cost<input required type="number" min="1" max="100000" value={form.coinCost} onChange={event => setForm({ ...form, coinCost: Number(event.target.value) })} /></label></div></Modal>}</section>
}
