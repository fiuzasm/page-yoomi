import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import './landing.css'

// ── Logo SVG ────────────────────────────────────────────────────
function LogoSVG() {
  return (
    <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M14 10 L32 32 L50 10" stroke="white" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
      <line x1="32" y1="32" x2="32" y2="54" stroke="white" strokeWidth="7" strokeLinecap="round"/>
      <circle cx="50" cy="50" r="5" fill="#FEB732"/>
      <circle cx="50" cy="40" r="3" fill="#FEB732" opacity="0.7"/>
      <circle cx="50" cy="30" r="2" fill="#FEB732" opacity="0.45"/>
    </svg>
  )
}

function LogoIcon({ size = 44 }: { size?: number }) {
  return (
    <div className="lp-logo-icon" style={{ width: size, height: size }}>
      <LogoSVG />
    </div>
  )
}

function Wordmark({ fontSize = '1.5rem' }: { fontSize?: string }) {
  return (
    <span className="lp-wordmark" style={{ fontSize }}>
      Yum<span className="wm-dim">oo</span><span className="wm-gold">ai</span>
    </span>
  )
}

// ── Modal de Login ────────────────────────────────────────────
interface LoginModalProps {
  open: boolean
  onClose: () => void
}

function LoginModal({ open, onClose }: LoginModalProps) {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const emailRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) setTimeout(() => emailRef.current?.focus(), 200)
    else { setEmail(''); setPassword(''); setError(''); setLoading(false) }
  }, [open])

  useEffect(() => {
    function handleKey(e: KeyboardEvent) { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [onClose])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true); setError('')
    const { error: authError } = await supabase.auth.signInWithPassword({ email, password })
    setLoading(false)
    if (authError) { setError('E-mail ou senha incorretos. Tente novamente.'); return }
    onClose()
    navigate('/admin')
  }

  return (
    <div className={`lp-modal-overlay${open ? ' open' : ''}`} onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="lp-modal-box">
        <button className="lp-modal-close" onClick={onClose}>✕</button>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 24 }}>
          <LogoIcon size={36} />
          <Wordmark fontSize="1.2rem" />
        </div>
        <h2 className="lp-modal-title">Acessar painel</h2>
        <p className="lp-modal-sub">Entre com suas credenciais para acessar a área administrativa.</p>
        {error && <div className="lp-modal-error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="lp-modal-field">
            <label htmlFor="lp-email">E-mail</label>
            <input ref={emailRef} id="lp-email" type="email" placeholder="seu@email.com" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="email" />
          </div>
          <div className="lp-modal-field">
            <label htmlFor="lp-pass">Senha</label>
            <input id="lp-pass" type="password" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} required autoComplete="current-password" />
          </div>
          <button type="submit" className="lp-modal-btn" disabled={loading}>
            {loading ? 'Verificando...' : 'Entrar no painel →'}
          </button>
        </form>
        <p className="lp-modal-footer">
          Novo cliente?{' '}
          <a onClick={() => { onClose(); document.getElementById('lp-cta-final')?.scrollIntoView({ behavior: 'smooth' }) }}>
            Começar grátis
          </a>
        </p>
      </div>
    </div>
  )
}

// ── Landing Page ─────────────────────────────────────────────
export function LandingPage() {
  const [modalOpen, setModalOpen] = useState(false)
  const [faqOpen, setFaqOpen] = useState<number | null>(null)
  const navRef = useRef<HTMLDivElement>(null)
  const floatCtaRef = useRef<HTMLDivElement>(null)
  const tickerRef = useRef<HTMLDivElement>(null)
  const tickerTextRef = useRef<HTMLSpanElement>(null)

  // Inject fonts + scroll behavior
  useEffect(() => {
    document.documentElement.style.scrollBehavior = 'smooth'
    const link = document.createElement('link')
    link.id = 'lp-fonts'
    link.rel = 'stylesheet'
    link.href = 'https://fonts.googleapis.com/css2?family=Fredoka+One&family=Nunito:wght@400;500;600;700;800;900&family=Poppins:wght@400;500;600;700&display=swap'
    document.head.appendChild(link)
    return () => { link.remove(); document.documentElement.style.scrollBehavior = '' }
  }, [])

  // Scroll effects
  useEffect(() => {
    function onScroll() {
      const scrolled = window.scrollY > 60
      navRef.current?.classList.toggle('scrolled', scrolled)
      floatCtaRef.current?.classList.toggle('visible', window.scrollY > 700)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Reveal on scroll
  useEffect(() => {
    const els = document.querySelectorAll('.lp .reveal')
    const obs = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visible'); obs.unobserve(e.target) } })
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' })
    els.forEach(el => obs.observe(el))
    return () => obs.disconnect()
  }, [])

  // Stat counters
  useEffect(() => {
    function animateCounter(el: Element) {
      const target = parseFloat((el as HTMLElement).dataset.target ?? '0')
      const prefix = (el as HTMLElement).dataset.prefix ?? ''
      const suffix = (el as HTMLElement).dataset.suffix ?? ''
      const isDecimal = target % 1 !== 0
      const duration = 1800
      const start = performance.now()
      function step(now: number) {
        const progress = Math.min((now - start) / duration, 1)
        const eased = 1 - Math.pow(1 - progress, 3)
        el.textContent = prefix + (isDecimal ? (target * eased).toFixed(1) : Math.floor(target * eased)) + suffix
        if (progress < 1) requestAnimationFrame(step)
      }
      requestAnimationFrame(step)
    }
    const nums = document.querySelectorAll('.lp [data-target]')
    const obs = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) { animateCounter(e.target); obs.unobserve(e.target) } })
    }, { threshold: 0.5 })
    nums.forEach(n => obs.observe(n))
    return () => obs.disconnect()
  }, [])

  // Live ticker
  useEffect(() => {
    const restaurants = [
      { name: 'Pizzaria Roma', item: '🍕 pizza margherita' },
      { name: 'Burger House', item: '🍔 combo smash' },
      { name: 'Sushi Zen', item: '🍣 temaki combo' },
      { name: 'Açaí do Norte', item: '🫐 açaí 500ml' },
      { name: 'La Pasta', item: '🍝 nhoque ao sugo' },
      { name: 'Frango Assado', item: '🍗 frango + arroz' },
    ]
    let timeout: ReturnType<typeof setTimeout>
    function show() {
      const r = restaurants[Math.floor(Math.random() * restaurants.length)]
      if (tickerTextRef.current) tickerTextRef.current.innerHTML = `<strong style="color:#FF6B2C">${r.name}</strong> recebeu um pedido de ${r.item}`
      tickerRef.current?.classList.add('visible')
      timeout = setTimeout(() => {
        tickerRef.current?.classList.remove('visible')
        timeout = setTimeout(show, Math.random() * 8000 + 12000)
      }, 5000)
    }
    timeout = setTimeout(show, 4000)
    return () => clearTimeout(timeout)
  }, [])

  function scrollTo(id: string) {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
  }

  const faqs = [
    { q: 'Preciso cancelar contratos com iFood para usar o Yumooai?', a: 'Não. O Yumooai funciona em paralelo com iFood e Rappi — inclusive integra os pedidos deles na sua central. Você pode ir reduzindo a dependência de forma gradual enquanto cresce seu canal próprio.' },
    { q: 'Quanto tempo leva para configurar?', a: 'A maioria dos restaurantes fica operacional em menos de 1 hora. Você cadastra o cardápio, configura as zonas de entrega e já está recebendo pedidos. Nossa equipe também oferece migração gratuita.' },
    { q: 'O Yumooai funciona sem internet?', a: 'O sistema é baseado em nuvem e precisa de conexão para funcionar em tempo real. Recomendamos uma conexão de backup (4G). O Yum Chef pode funcionar em modo offline básico.' },
    { q: 'Posso usar em mais de uma unidade?', a: 'Sim! O plano Yum Max suporta múltiplas unidades com painel centralizado. Gerencie todas as lojas em um único login com relatórios consolidados e individuais.' },
    { q: 'A Yumi IA substitui funcionários?', a: 'Não. A Yumi é uma assistente que amplifica a capacidade da sua equipe — ela analisa dados, faz previsões e envia alertas, mas as decisões são sempre suas.' },
    { q: 'Posso mudar de plano depois?', a: 'Sim, a qualquer momento. O upgrade é imediato e o downgrade acontece no próximo ciclo de cobrança. Não há taxas de mudança de plano.' },
  ]

  return (
    <div className="lp">
      <div className="lp-noise" />
      <LoginModal open={modalOpen} onClose={() => setModalOpen(false)} />

      {/* ── NAV ── */}
      <nav className="lp-nav" ref={navRef}>
        <div className="lp-container">
          <div className="lp-nav-inner">
            <button className="lp-nav-logo" onClick={() => scrollTo('lp-hero')} style={{ background: 'none', border: 'none' }}>
              <LogoIcon />
              <Wordmark />
            </button>
            <div className="lp-nav-links">
              {[['lp-solucao','Solução'],['lp-como-funciona','Como funciona'],['lp-yumi','Yumi IA'],['lp-precos','Preços'],['lp-faq','FAQ']].map(([id, label]) => (
                <a key={id} href={`#${id}`} onClick={e => { e.preventDefault(); scrollTo(id) }}>{label}</a>
              ))}
            </div>
            <div className="lp-nav-cta">
              <a className="lp-btn-entrar" href="https://yumooai.com/admin">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/></svg>
                Entrar
              </a>
              <button className="lp-btn lp-btn-primary lp-btn-sm" onClick={() => scrollTo('lp-cta-final')}>Começar grátis →</button>
            </div>
          </div>
        </div>
      </nav>

      {/* ── HERO ── */}
      <section id="lp-hero" className="lp-hero lp-section">
        <div className="lp-orb lp-orb-purple" style={{ width:700,height:700,top:-200,left:-200 }} />
        <div className="lp-orb lp-orb-orange" style={{ width:400,height:400,bottom:-100,right:-100 }} />
        <div className="lp-container">
          <div className="lp-hero-inner">
            <div className="lp-hero-text">
              <div className="lp-tag lp-tag-gold reveal"><span className="dot" />✦ Powered by Inteligência Artificial</div>
              <h1 className="lp-h-hero reveal reveal-delay-1">
                Seu restaurante,<br />
                <span className="lp-shimmer">mais inteligente.</span>
              </h1>
              <p className="reveal reveal-delay-2">
                O único sistema de gestão para restaurantes com IA integrada.
                Pedidos, cozinha, entregas, financeiro e marketing — tudo em um lugar.{' '}
                <strong style={{ color: 'var(--orange)' }}>Sem comissão. Sem limite.</strong>
              </p>
              <div className="lp-hero-btns reveal reveal-delay-3">
                <button className="lp-btn lp-btn-primary lp-btn-lg" onClick={() => scrollTo('lp-cta-final')}>Começar 30 dias grátis →</button>
                <button className="lp-btn lp-btn-ghost lp-btn-lg" onClick={() => scrollTo('lp-solucao')}>Ver módulos ↓</button>
              </div>
              <div className="lp-hero-social reveal reveal-delay-4">
                <div className="lp-hero-avatars">
                  {['🍕','🍔','🍣','🥗','🍜'].map(e => <span key={e}>{e}</span>)}
                </div>
                <p>+1.200 restaurantes já usam o Yumooai</p>
              </div>
            </div>
            <div className="lp-hero-visual">
              <div className="lp-float-card lp-float-1">
                <div className="fc-icon">🔥</div>
                <div className="fc-val lp-text-orange">47</div>
                <div className="fc-lbl">Pedidos hoje</div>
              </div>
              <div className="lp-dashboard">
                <div className="lp-dash-header">
                  <div className="lp-dash-dot" style={{ background:'#ff5f5f' }} />
                  <div className="lp-dash-dot" style={{ background:'#febc2e' }} />
                  <div className="lp-dash-dot" style={{ background:'#28c840' }} />
                  <div className="lp-dash-title">Yum Boss · Dashboard</div>
                </div>
                <div className="lp-dash-stats">
                  {[
                    { val: 'R$4.872', lbl: 'Faturamento', color: 'var(--orange)' },
                    { val: '47', lbl: 'Pedidos ativos', color: 'var(--purple2)' },
                    { val: 'R$103', lbl: 'Ticket médio', color: 'var(--gold)' },
                  ].map(s => (
                    <div key={s.lbl} className="lp-dash-stat">
                      <div className="val" style={{ color: s.color }}>{s.val}</div>
                      <div className="lbl">{s.lbl}</div>
                    </div>
                  ))}
                </div>
                {[
                  { num:'#1043', name:'X-Burguer + Fritas', badge:'badge-prep', label:'Em preparo' },
                  { num:'#1044', name:'Pizza Margherita G', badge:'badge-ready', label:'Pronto ✓' },
                  { num:'#1041', name:'Temaki Salmão x2', badge:'badge-del', label:'Saiu p/ entrega' },
                  { num:'#1039', name:'Açaí 500ml + Granola', badge:'badge-done', label:'Entregue ✓' },
                ].map(o => (
                  <div key={o.num} className="lp-dash-order">
                    <div className="lp-order-num">{o.num}</div>
                    <div className="lp-order-name">{o.name}</div>
                    <div className={`lp-order-badge ${o.badge}`}>{o.label}</div>
                  </div>
                ))}
              </div>
              <div className="lp-float-card lp-float-2">
                <div className="fc-icon">✦</div>
                <div className="fc-val lp-text-gold">+38%</div>
                <div className="fc-lbl">vs. mês passado</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── LOGOS ── */}
      <div className="lp-logos">
        <div className="lp-container"><p className="lp-logos-label">Integra com as principais plataformas</p></div>
        <div className="lp-logos-wrap">
          <div className="lp-logos-track">
            {['🛵 iFood','🟡 Rappi','🔵 Mercado Pago','💚 WhatsApp Business','🟢 Pix / Banco Central','📊 Google Analytics','📦 Stone / Cielo','🔷 Stripe','🧾 NFCe / SEFAZ','📸 Instagram Ads'].flatMap((item, i, arr) => [...arr, ...arr].slice(0, arr.length * 2)).map((item, i) => (
              <span key={i} className="lp-logo-item">{item}</span>
            ))}
          </div>
        </div>
      </div>

      {/* ── STATS ── */}
      <div className="lp-stats">
        <div className="lp-container">
          <div className="lp-stats-grid">
            {[
              { cls:'sc-purple', target:'1200', suffix:'+', lbl:'Restaurantes ativos' },
              { cls:'sc-orange', target:'380', suffix:'k+', lbl:'Pedidos processados/mês' },
              { cls:'sc-gold',   target:'12', prefix:'R$', suffix:'M+', lbl:'Em vendas geradas' },
              { cls:'sc-blue',   target:'4.9', suffix:'★', lbl:'Avaliação média dos usuários' },
            ].map((s, i) => (
              <div key={i} className={`lp-stat-card ${s.cls} reveal`} style={{ transitionDelay: `${i*0.1}s` }}>
                <div className="lp-stat-num" data-target={s.target} data-prefix={s.prefix ?? ''} data-suffix={s.suffix}>0</div>
                <div className="lp-stat-lbl">{s.lbl}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── PROBLEMA ── */}
      <section id="lp-problema" className="lp-problem lp-section">
        <div className="lp-container">
          <div className="lp-section-header reveal">
            <div className="lp-tag lp-tag-orange"><span className="dot" />O problema</div>
            <h2 className="lp-h-section">Gerenciar restaurante é <span className="lp-text-orange">caos</span></h2>
            <p>Sem integração, sem visibilidade, sem controle. Você perde dinheiro todo dia sem saber onde.</p>
          </div>
          <div className="lp-problem-grid">
            {[
              { emoji:'💸', title:'Comissões sugam sua margem', desc:'iFood e Rappi cobram até 30% por pedido. Você trabalha para eles, não para você.' },
              { emoji:'🌪️', title:'Sistemas fragmentados', desc:'PDV num app, cozinha no papel, financeiro no Excel. O caos te consome.' },
              { emoji:'🙈', title:'Zero visibilidade real', desc:'Você não sabe o que mais vende, qual promoção funcionou. Decide no escuro.' },
            ].map((p, i) => (
              <div key={i} className={`lp-problem-card reveal reveal-delay-${i}`}>
                <div className="emoji">{p.emoji}</div>
                <h3>{p.title}</h3>
                <p>{p.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── SOLUÇÃO / MÓDULOS ── */}
      <section id="lp-solucao" className="lp-section" style={{ position:'relative' }}>
        <div className="lp-orb lp-orb-purple" style={{ width:500,height:500,top:'50%',left:'50%',transform:'translate(-50%,-50%)' }} />
        <div className="lp-container">
          <div className="lp-section-header reveal">
            <div className="lp-tag"><span className="dot" />A solução</div>
            <h2 className="lp-h-section">Tudo que seu restaurante<br /><span className="lp-gradient-text">precisa, em um lugar</span></h2>
            <p>8 módulos integrados com IA para centralizar, automatizar e escalar sua operação.</p>
          </div>
          <div className="lp-modules-grid">
            {[
              { emoji:'🗂️', name:'Yum Menu', desc:'Cardápio digital próprio com pedidos diretos, sem comissão. QR Code, customizações ilimitadas.', color:'#FF6B2C', glow:'rgba(255,107,44,0.12)', bg:'rgba(255,107,44,0.1)', border:'rgba(255,107,44,0.2)' },
              { emoji:'📊', name:'Yum Boss', desc:'Painel administrativo completo. Pedidos, produtos, clientes, cupons, metas e relatórios.', color:'#9B5DE5', glow:'rgba(155,93,229,0.12)', bg:'rgba(123,47,190,0.1)', border:'rgba(123,47,190,0.2)' },
              { emoji:'👨‍🍳', name:'Yum Chef', desc:'KDS para a cozinha. Fila de pedidos, temporizador, alertas de atraso e prioridades.', color:'#FEB732', glow:'rgba(254,183,50,0.12)', bg:'rgba(254,183,50,0.08)', border:'rgba(254,183,50,0.2)' },
              { emoji:'🛵', name:'Yum Moto', desc:'Gestão de entregadores com rastreamento em tempo real, roteiro inteligente e controle de desempenho.', color:'#FF6B2C', glow:'rgba(255,107,44,0.12)', bg:'rgba(255,107,44,0.08)', border:'rgba(255,107,44,0.15)' },
              { emoji:'💰', name:'Yum Pay', desc:'Financeiro integrado. Fluxo de caixa, comissões, fechamento do dia e relatórios gerenciais.', color:'#4ade80', glow:'rgba(74,222,128,0.1)', bg:'rgba(74,222,128,0.08)', border:'rgba(74,222,128,0.15)' },
              { emoji:'⏰', name:'Yum Clock', desc:'Ponto eletrônico digital para funcionários. Registros com foto, histórico e integração com folha.', color:'#C084FC', glow:'rgba(192,132,252,0.12)', bg:'rgba(192,132,252,0.08)', border:'rgba(192,132,252,0.15)' },
              { emoji:'🏪', name:'Yum Hub', desc:'Hub central para integrar pedidos de iFood, Rappi e canais próprios. Uma tela, todas as fontes.', color:'#00D4FF', glow:'rgba(0,212,255,0.1)', bg:'rgba(0,212,255,0.07)', border:'rgba(0,212,255,0.15)' },
              { emoji:'✦', name:'Yumi IA', desc:'Assistente de IA para previsão de demanda, sugestões de cardápio e alertas automáticos.', color:'#FEB732', glow:'rgba(254,183,50,0.15)', bg:'rgba(254,183,50,0.08)', border:'rgba(254,183,50,0.25)' },
            ].map((m, i) => (
              <div key={m.name} className={`lp-module-card reveal reveal-delay-${i % 4}`}
                style={{ '--mod-color':m.color, '--mod-glow':m.glow, '--mod-bg':m.bg, '--mod-border':m.border } as React.CSSProperties}>
                <div className="lp-module-icon">{m.emoji}</div>
                <div className="lp-module-name">{m.name}</div>
                <div className="lp-module-desc">{m.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="lp-divider" />

      {/* ── FEATURES ── */}
      <section id="lp-recursos" className="lp-section">
        <div className="lp-container">
          <div className="lp-section-header reveal">
            <div className="lp-tag"><span className="dot" />Recursos</div>
            <h2 className="lp-h-section">Projetado para quem<br /><span className="lp-gradient-text-purple">vive o restaurante</span></h2>
            <p>Cada funcionalidade foi construída com feedback real de donos e gerentes de restaurante.</p>
          </div>
          <div className="lp-features-grid">
            {[
              { emoji:'🛒', title:'Pedidos em tempo real', desc:'Receba pedidos de todos os canais em uma tela. Sem perder nada, sem confusão. Alertas sonoros e visuais.', bg:'rgba(255,107,44,0.1)', border:'rgba(255,107,44,0.2)' },
              { emoji:'🖥️', title:'KDS para a cozinha', desc:'Tela dedicada para os chefs com fila priorizada, temporizador e status automático. Adeus papel e caneta.', bg:'rgba(123,47,190,0.1)', border:'rgba(123,47,190,0.2)' },
              { emoji:'🗺️', title:'Rastreamento de entregadores', desc:'Acompanhe cada entregador em tempo real. Gerencie zonas, taxas por bairro e performance da equipe.', bg:'rgba(254,183,50,0.1)', border:'rgba(254,183,50,0.2)' },
              { emoji:'📈', title:'Relatórios inteligentes', desc:'Dashboards com métricas reais: faturamento, ticket médio, mais vendidos, horário de pico e comparativos.', bg:'rgba(0,212,255,0.08)', border:'rgba(0,212,255,0.15)' },
              { emoji:'🎁', title:'Fidelidade e cupons', desc:'Programa de pontos, cashback e cupons personalizados. Traga clientes de volta sem depender de plataformas.', bg:'rgba(74,222,128,0.08)', border:'rgba(74,222,128,0.15)' },
              { emoji:'📱', title:'WhatsApp integrado', desc:'Campanhas automáticas no WhatsApp, confirmação de pedidos e atendimento via IA. O canal mais poderoso do Brasil.', bg:'rgba(192,132,252,0.08)', border:'rgba(192,132,252,0.15)' },
            ].map((f, i) => (
              <div key={f.title} className={`lp-card reveal reveal-delay-${i % 3}`} style={{ padding: 30 }}>
                <div className="lp-feature-icon" style={{ background: f.bg, border: `1px solid ${f.border}` }}>{f.emoji}</div>
                <h3 className="lp-h-card" style={{ marginBottom: 10 }}>{f.title}</h3>
                <p style={{ fontSize: 14, color: 'var(--text-muted)' }}>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── COMO FUNCIONA ── */}
      <section id="lp-como-funciona" className="lp-section" style={{ background:'linear-gradient(180deg,transparent,rgba(26,10,46,0.4),transparent)', position:'relative' }}>
        <div className="lp-orb lp-orb-gold" style={{ width:400,height:400,bottom:0,right:0 }} />
        <div className="lp-container">
          <div className="lp-section-header reveal">
            <div className="lp-tag"><span className="dot" />Como funciona</div>
            <h2 className="lp-h-section">Em <span className="lp-text-orange">3 passos</span><br />você está operando</h2>
            <p>Setup rápido, sem precisar de técnico. Em minutos você tem tudo configurado e recebendo pedidos.</p>
          </div>
          <div className="lp-steps">
            {[
              { n:'1', title:'Cadastre sua loja', desc:'Crie sua conta, configure o cardápio, zonas de entrega e equipe. Interface simples, sem treinamento.' },
              { n:'2', title:'Conecte seus canais', desc:'Integre iFood, Rappi, WhatsApp e seu link próprio. Todos os pedidos chegam em uma única tela.' },
              { n:'3', title:'Cresça com dados', desc:'Yumi IA analisa sua operação e sugere melhorias, prevê demanda e envia alertas proativos.' },
            ].map((s, i) => (
              <div key={s.n} className={`lp-step reveal reveal-delay-${i}`}>
                <div className="lp-step-num">{s.n}</div>
                <h3>{s.title}</h3>
                <p>{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── BENEFÍCIOS ── */}
      <section id="lp-beneficios" className="lp-section" style={{ background:'linear-gradient(180deg,transparent,rgba(26,10,46,0.3),transparent)' }}>
        <div className="lp-container">
          <div className="lp-section-header reveal">
            <div className="lp-tag lp-tag-orange"><span className="dot" />Resultados</div>
            <h2 className="lp-h-section">Números que falam<br />por si mesmos</h2>
            <p>Resultados reais dos restaurantes que migraram para o Yumooai nos primeiros 90 dias.</p>
          </div>
          <div className="lp-benefits-grid">
            {[
              { emoji:'💸', val:'-28%', lbl:'Redução nos custos operacionais', desc:'Menos retrabalho, menos desperdício, menos comissão para plataformas de terceiros.' },
              { emoji:'📦', val:'+41%', lbl:'Aumento em pedidos diretos', desc:'Canal próprio com QR Code e link do cardápio converte mais e sem comissão.' },
              { emoji:'⚡', val:'-35%', lbl:'Redução no tempo de preparo', desc:'O Yum Chef organiza a fila da cozinha e elimina erros de comunicação.' },
              { emoji:'🔄', val:'+67%', lbl:'Taxa de recompra dos clientes', desc:'Fidelidade, WhatsApp automático e cupons personalizados trazem o cliente de volta.' },
            ].map((b, i) => (
              <div key={b.lbl} className={`lp-benefit-card reveal reveal-delay-${i % 2}`}>
                <div className="lp-benefit-icon">{b.emoji}</div>
                <div>
                  <div className="lp-benefit-val">{b.val}</div>
                  <div className="lp-benefit-lbl">{b.lbl}</div>
                  <div className="lp-benefit-desc">{b.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── YUMI IA ── */}
      <section id="lp-yumi" className="lp-yumi lp-section">
        <div className="lp-container">
          <div className="lp-yumi-inner">
            <div className="reveal">
              <div className="lp-ai-badge" style={{ marginBottom: 20 }}>Inteligência Artificial integrada</div>
              <h2 className="lp-h-section" style={{ marginBottom: 18 }}>
                Conheça a<br /><span style={{ color:'var(--gold)' }}>Yumi</span> <span style={{ color:'var(--blue)' }}>IA</span>
              </h2>
              <p style={{ color:'var(--text-muted)', marginBottom: 28 }}>
                Sua assistente de IA treinada especificamente para restaurantes. Ela analisa seus dados em tempo real e entrega insights, previsões e alertas proativos.
              </p>
              <ul style={{ listStyle:'none', display:'flex', flexDirection:'column', gap: 14 }}>
                {[
                  { icon:'✦', color:'var(--gold)', title:'Previsão de demanda', desc:'Saiba quanto você vai vender amanhã com base no histórico e clima local.' },
                  { icon:'◆', color:'var(--blue)', title:'Alertas inteligentes', desc:'Receba avisos antes de ficar sem estoque, antes do horário de pico, antes de problemas.' },
                  { icon:'●', color:'var(--orange)', title:'Sugestões de cardápio', desc:'Yumi analisa o que funciona e sugere o que adicionar, mudar ou remover do menu.' },
                ].map(i => (
                  <li key={i.title} style={{ display:'flex', gap:12, alignItems:'flex-start' }}>
                    <span style={{ color:i.color, fontSize:18, flexShrink:0 }}>{i.icon}</span>
                    <div>
                      <strong style={{ fontFamily:"'Poppins',sans-serif", fontSize:14 }}>{i.title}</strong>
                      <p style={{ fontSize:13, color:'var(--text-muted)', marginTop:2 }}>{i.desc}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            <div className="reveal reveal-delay-1">
              <div className="lp-yumi-chat">
                <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:20, paddingBottom:16, borderBottom:'1px solid rgba(0,212,255,0.1)' }}>
                  <div style={{ width:36, height:36, background:'linear-gradient(135deg,rgba(0,212,255,0.2),rgba(123,47,190,0.2))', border:'1px solid rgba(0,212,255,0.3)', borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', fontSize:16 }}>✦</div>
                  <div>
                    <div style={{ fontFamily:"'Poppins',sans-serif", fontSize:13, fontWeight:600, color:'var(--blue)' }}>Yumi IA</div>
                    <div style={{ fontSize:11, color:'var(--text-muted)' }}>Assistente do restaurante · Online</div>
                  </div>
                  <span style={{ marginLeft:'auto', fontSize:10, background:'rgba(74,222,128,0.1)', color:'#4ade80', border:'1px solid rgba(74,222,128,0.2)', borderRadius:6, padding:'3px 8px', fontFamily:"'Poppins',sans-serif", fontWeight:600 }}>LIVE</span>
                </div>
                <div className="lp-yumi-msg">
                  <div className="lp-msg-avatar ai-av">✦</div>
                  <div className="lp-msg-bubble ai-bbl">Detectei que amanhã é sexta e o clima indica chuva. Você deve receber <strong style={{ color:'var(--blue)' }}>+34% de pedidos</strong>. Recomendo preparar mais massa de pizza e acionar 2 entregadores extras às 18h. 🍕</div>
                </div>
                <div className="lp-yumi-msg user-msg">
                  <div className="lp-msg-avatar user-av">👤</div>
                  <div className="lp-msg-bubble user-bbl">Qual foi meu produto mais rentável esse mês?</div>
                </div>
                <div className="lp-yumi-msg">
                  <div className="lp-msg-avatar ai-av">✦</div>
                  <div className="lp-msg-bubble ai-bbl">Seu item mais rentável foi o <strong style={{ color:'var(--gold)' }}>X-Burguer Especial</strong> — 127 unidades, margem de 68%. Representa 23% do faturamento. Sugiro criar uma versão combo. 📊</div>
                </div>
                <div style={{ display:'flex', alignItems:'center', gap:8, padding:'10px 14px', background:'rgba(255,255,255,0.02)', borderRadius:12, marginTop:8 }}>
                  <span style={{ fontSize:12, color:'var(--text-muted)', flex:1, fontFamily:"'Poppins',sans-serif" }}>Pergunte algo para a Yumi...</span>
                  <span style={{ color:'var(--blue)' }}>⬆</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── COMPARAÇÃO ── */}
      <section id="lp-comparacao" className="lp-section">
        <div className="lp-container">
          <div className="lp-section-header reveal">
            <div className="lp-tag"><span className="dot" />Comparação</div>
            <h2 className="lp-h-section">Yumooai vs <span className="lp-text-orange">o resto</span></h2>
            <p>Veja por que donos de restaurante estão migrando para o Yumooai.</p>
          </div>
          <div className="lp-comp-wrap reveal">
            <table className="lp-comp-table">
              <thead>
                <tr>
                  <th>Recurso</th>
                  <th className="yumooai">✦ Yumooai</th>
                  <th>Sistemas tradicionais</th>
                  <th>iFood / Rappi</th>
                </tr>
              </thead>
              <tbody>
                {[
                  { feat:'Sem comissão por pedido', yum:'✓', trad:'✓', ifood:'✗ até 30%', hl:true },
                  { feat:'IA integrada (Yumi)', yum:'✓', trad:'✗', ifood:'✗' },
                  { feat:'KDS para cozinha', yum:'✓', trad:'≈ pago extra', ifood:'✗', hl:true },
                  { feat:'Gestão de entregadores', yum:'✓', trad:'✗', ifood:'✓' },
                  { feat:'Cardápio próprio (QR Code)', yum:'✓', trad:'≈', ifood:'✗', hl:true },
                  { feat:'WhatsApp automático', yum:'✓', trad:'✗', ifood:'✗' },
                  { feat:'Programa de fidelidade', yum:'✓', trad:'≈', ifood:'✗', hl:true },
                  { feat:'Ponto eletrônico', yum:'✓', trad:'✗', ifood:'✗' },
                ].map(row => (
                  <tr key={row.feat} className={row.hl ? 'lp-comp-hl' : ''}>
                    <td className="feat">{row.feat}</td>
                    <td><span className={row.yum === '✓' ? 'lp-check-yes' : 'lp-check-partial'}>{row.yum}</span></td>
                    <td><span className={row.trad === '✓' ? 'lp-check-yes' : row.trad.startsWith('≈') ? 'lp-check-partial' : 'lp-check-no'}>{row.trad}</span></td>
                    <td><span className={row.ifood === '✓' ? 'lp-check-yes' : row.ifood.startsWith('≈') ? 'lp-check-partial' : 'lp-check-no'}>{row.ifood}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ── DEPOIMENTOS ── */}
      <section id="lp-depoimentos" className="lp-section" style={{ background:'linear-gradient(180deg,transparent,rgba(26,10,46,0.4),transparent)' }}>
        <div className="lp-container">
          <div className="lp-section-header reveal">
            <div className="lp-tag"><span className="dot" />Depoimentos</div>
            <h2 className="lp-h-section">O que donos de restaurante<br /><span className="lp-gradient-text">estão dizendo</span></h2>
          </div>
          <div className="lp-testi-grid">
            {[
              { emoji:'🍕', stars:'★★★★★', text:'"Em 3 meses com o Yumooai, reduzi minha dependência do iFood de 80% para 45%. Meu canal próprio cresce todo mês e a margem dobrou."', name:'Carlos Mendes', role:'Pizzaria Don Carlos · São Paulo, SP' },
              { emoji:'🍔', stars:'★★★★★', text:'"O Yum Chef mudou a dinâmica da minha cozinha completamente. Em 2 semanas o time se adaptou e o tempo de preparo caiu 32%."', name:'Fernanda Rocha', role:'Burger House · Belo Horizonte, MG' },
              { emoji:'🍣', stars:'★★★★★', text:'"Finalmente um sistema que integra tudo. Antes eu tinha 4 apps abertos ao mesmo tempo. Hoje é só o Yumooai."', name:'Rodrigo Tanaka', role:'Temaki Zen · Curitiba, PR' },
            ].map((t, i) => (
              <div key={t.name} className={`lp-card reveal reveal-delay-${i}`} style={{ padding: 28 }}>
                <div className="lp-testi-stars">{t.stars}</div>
                <p className="lp-testi-text">{t.text}</p>
                <div className="lp-testi-author">
                  <div className="lp-testi-avatar">{t.emoji}</div>
                  <div>
                    <div className="lp-testi-name">{t.name}</div>
                    <div className="lp-testi-role">{t.role}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── PREÇOS ── */}
      <section id="lp-precos" className="lp-section" style={{ position:'relative' }}>
        <div className="lp-orb lp-orb-purple" style={{ width:600,height:600,top:'50%',left:'50%',transform:'translate(-50%,-50%)' }} />
        <div className="lp-container">
          <div className="lp-section-header reveal">
            <div className="lp-tag"><span className="dot" />Planos</div>
            <h2 className="lp-h-section">Comece grátis.<br /><span className="lp-text-orange">Cresça sem limite.</span></h2>
            <p>Sem taxa de setup. Sem contrato. Cancele quando quiser. 30 dias grátis em qualquer plano.</p>
          </div>
          <div className="lp-pricing-grid">
            {[
              {
                plan:'Starter', name:'Yum Basic', price:'149', period:'Para começar com o pé direito', featured:false,
                features:[['✦','Yum Menu (cardápio digital)'],['✦','Yum Boss (painel admin)'],['✦','Até 500 pedidos/mês'],['✦','2 usuários'],['✦','Relatórios básicos'],['✦','Suporte por chat']],
                cta:'Começar grátis →', ctaClass:'lp-btn lp-btn-ghost',
              },
              {
                plan:'Profissional', name:'Yum Pro', price:'349', period:'Para operações em crescimento', featured:true, badge:'✦ Mais popular',
                features:[['✦','Tudo do Basic'],['✦','Yum Chef (KDS)'],['✦','Yum Moto (entregadores)'],['✦','Yum Pay (financeiro)'],['✦','Pedidos ilimitados'],['✦','Até 10 usuários'],['✦ gold','Yumi IA (básico)'],['✦','WhatsApp automático'],['✦','Programa de fidelidade']],
                cta:'Começar grátis →', ctaClass:'lp-btn lp-btn-purple',
              },
              {
                plan:'Enterprise', name:'Yum Max', price:'699', period:'Para redes e franquias', featured:false,
                features:[['✦','Tudo do Pro'],['✦','Yum Clock (ponto)'],['✦','Yum Hub (multi-canal)'],['✦','Usuários ilimitados'],['✦ gold','Yumi IA (avançado)'],['✦ gold','Previsão de demanda IA'],['✦','Multi-unidades'],['✦','API e integrações custom'],['✦','Gerente de conta dedicado']],
                cta:'Falar com vendas →', ctaClass:'lp-btn lp-btn-ghost',
              },
            ].map((p, i) => (
              <div key={p.name} className={`lp-price-card${p.featured ? ' featured' : ''} reveal reveal-delay-${i}`}>
                {p.badge && <div className="lp-price-badge">{p.badge}</div>}
                <div className="lp-price-plan">{p.plan}</div>
                <div className="lp-price-name" style={p.featured ? { color:'var(--purple2)' } : {}}>{p.name}</div>
                <div className="lp-price-val" style={p.featured ? { color:'var(--purple2)' } : {}}><small>R$</small> {p.price}<small>/mês</small></div>
                <div className="lp-price-period">{p.period}</div>
                <ul className="lp-price-features">
                  {p.features.map(([icon, label]) => (
                    <li key={label}><span className={`icon${icon.includes('gold') ? ' gold' : ''}`}>✦</span> {label}</li>
                  ))}
                </ul>
                <button className={`${p.ctaClass} w-full`} style={{ justifyContent:'center', width:'100%' }} onClick={() => scrollTo('lp-cta-final')}>
                  {p.cta}
                </button>
              </div>
            ))}
          </div>
          <p style={{ textAlign:'center', fontSize:13, color:'var(--text-muted)', marginTop:28, fontFamily:"'Poppins',sans-serif" }}>
            ✓ 30 dias grátis &nbsp;·&nbsp; ✓ Sem cartão de crédito &nbsp;·&nbsp; ✓ Cancele quando quiser &nbsp;·&nbsp; ✓ Migração gratuita
          </p>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section id="lp-faq" className="lp-section" style={{ background:'linear-gradient(180deg,transparent,rgba(26,10,46,0.3),transparent)' }}>
        <div className="lp-container">
          <div className="lp-section-header reveal">
            <div className="lp-tag"><span className="dot" />FAQ</div>
            <h2 className="lp-h-section">Dúvidas <span className="lp-text-purple">frequentes</span></h2>
          </div>
          <div className="lp-faq-list reveal">
            {faqs.map((f, i) => (
              <div key={i} className={`lp-faq-item${faqOpen === i ? ' open' : ''}`}>
                <div className="lp-faq-q" onClick={() => setFaqOpen(faqOpen === i ? null : i)}>
                  {f.q}<span className="lp-faq-icon">+</span>
                </div>
                <div className="lp-faq-a"><p>{f.a}</p></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA FINAL ── */}
      <section id="lp-cta-final" className="lp-cta-final">
        <div className="lp-cta-glow" />
        <div className="lp-orb lp-orb-orange" style={{ width:300,height:300,bottom:-100,right:'10%' }} />
        <div className="lp-container">
          <div className="reveal">
            <div className="lp-tag" style={{ justifyContent:'center' }}><span className="dot" />Comece hoje</div>
            <h2 className="lp-h-section" style={{ marginBottom:20, maxWidth:700, marginLeft:'auto', marginRight:'auto' }}>
              Seu restaurante merece <span className="lp-shimmer">mais inteligência</span>
            </h2>
            <p style={{ fontSize:'1.1rem', color:'var(--text-muted)', maxWidth:520, margin:'0 auto 40px' }}>
              30 dias grátis, sem cartão de crédito. Configure em minutos e veja a diferença nos primeiros dias.
            </p>
            <div style={{ display:'flex', justifyContent:'center', gap:14, flexWrap:'wrap', marginBottom:40 }}>
              <button className="lp-btn lp-btn-primary lp-btn-lg">Começar 30 dias grátis →</button>
              <a className="lp-btn lp-btn-ghost lp-btn-lg" href="https://yumooai.com/admin">Já tenho conta</a>
            </div>
            <div style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:30, flexWrap:'wrap' }}>
              {['Sem cartão de crédito','Setup em minutos','Cancele quando quiser','Migração gratuita'].map(t => (
                <span key={t} style={{ fontSize:13, color:'var(--text-muted)', fontFamily:"'Poppins',sans-serif", display:'flex', alignItems:'center', gap:6 }}>
                  <span style={{ color:'var(--purple2)' }}>✓</span> {t}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="lp-footer">
        <div className="lp-container">
          <div className="lp-footer-grid">
            <div className="lp-footer-brand">
              <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:16 }}>
                <LogoIcon size={36} />
                <Wordmark />
              </div>
              <p>Plataforma de gestão inteligente para restaurantes. Centralize, automatize e cresça com IA.</p>
            </div>
            <div className="lp-footer-col">
              <h4>Módulos</h4>
              {['Yum Menu','Yum Boss','Yum Chef','Yum Moto','Yum Pay','Yum Clock','Yum Hub','Yumi IA'].map(m => <a key={m} href="#">{m}</a>)}
            </div>
            <div className="lp-footer-col">
              <h4>Empresa</h4>
              {['Sobre nós','Blog','Carreiras','Parceiros','Imprensa'].map(l => <a key={l} href="#">{l}</a>)}
            </div>
            <div className="lp-footer-col">
              <h4>Suporte</h4>
              {['Central de ajuda','Documentação','Status do sistema','Contato','Privacidade','Termos de uso'].map(l => <a key={l} href="#">{l}</a>)}
            </div>
          </div>
          <div className="lp-footer-bottom">
            <p>© 2025 Yumooai. Feito com ✦ para restaurantes brasileiros.</p>
            <div className="lp-footer-badges">
              {['🔒 SSL','☁️ Cloud','🇧🇷 BR'].map(b => <span key={b} className="lp-footer-badge">{b}</span>)}
            </div>
          </div>
        </div>
      </footer>

      {/* ── FLOAT CTA ── */}
      <div ref={floatCtaRef} className="lp-float-cta">
        <button className="lp-btn lp-btn-primary" onClick={() => scrollTo('lp-cta-final')}>✦ Começar grátis →</button>
      </div>

      {/* ── LIVE TICKER ── */}
      <div ref={tickerRef} className="lp-ticker">
        <div className="pulse" />
        <span ref={tickerTextRef}>🍕 <strong>Pizzaria Roma</strong> recebeu um pedido</span>
      </div>
    </div>
  )
}
