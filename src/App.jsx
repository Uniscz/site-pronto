import { useEffect, useState } from 'react'
import LandingPremium from './LandingPremium.jsx'
import './App.css'

function ObrigadoPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [url, setUrl] = useState('')
  const [msg, setMsg] = useState('Após o pagamento, digite o e-mail usado na compra para liberar o download.')

  async function check() {
    if (!email) return
    setLoading(true)
    setMsg('Conferindo pagamento...')
    try {
      const res = await fetch(`/api/status?email=${encodeURIComponent(email)}`)
      const data = await res.json()
      if (data.ready) {
        setUrl(data.url)
        setMsg('Pagamento confirmado! Seu download está pronto:')
      } else {
        setMsg('Ainda não confirmou. Tente novamente em alguns segundos.')
      }
    } catch {
      setMsg('Erro ao consultar. Tente de novo.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{maxWidth:640, margin:'64px auto', padding:'0 16px'}}>
      <h1 style={{fontSize:32, fontWeight:800}}>Obrigado pela compra!</h1>
      <p style={{marginTop:12}}>{msg}</p>
      <div style={{display:'flex', gap:8, marginTop:16}}>
        <input
          type="email"
          placeholder="Seu e-mail da compra"
          value={email}
          onChange={e=>setEmail(e.target.value)}
          style={{flex:1, padding:12, border:'1px solid #ccc', borderRadius:12}}
        />
        <button onClick={check} disabled={loading} style={{padding:'12px 18px', borderRadius:12}}>
          {loading ? 'Verificando...' : 'Liberar download'}
        </button>
      </div>
      {url && (
        <div style={{marginTop:24}}>
          <a href={url} target="_blank" rel="noopener" style={{fontWeight:700, textDecoration:'underline'}}>
            Baixar PDF
          </a>
          <p style={{opacity:0.7, marginTop:8}}>O link expira em 48 horas. Salve o arquivo.</p>
        </div>
      )}
    </div>
  )
}

function RouterView() {
  const [hash, setHash] = useState(window.location.hash || '#/')
  useEffect(()=>{
    const onHash = () => setHash(window.location.hash || '#/')
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  },[])

  switch (hash) {
    case '#/obrigado':
      return <ObrigadoPage />
    case '#/':
    default:
      return <LandingPremium />
  }
}

export default function App() {
  return <RouterView />
}
