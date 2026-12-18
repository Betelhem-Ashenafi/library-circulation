import { useState } from 'react'

export default function InspectorPage() {
  const [method, setMethod] = useState('GET')
  const [path, setPath] = useState('/api/books')
  const [response, setResponse] = useState('{\n  "status": 200,\n  "message": "API ready"\n}')

  async function runRequest() {
    try {
      const result = await fetch(`/api${path.replace(/^\/api/, '')}`, { method })
      const body = await result.text()
      setResponse(JSON.stringify({ status: result.status, body: body ? JSON.parse(body) : null }, null, 2))
    } catch (error) {
      setResponse(JSON.stringify({ status: 'error', message: String(error) }, null, 2))
    }
  }

  return (
    <div className="page reference-page">
      <div className="page-heading reference-heading"><div><h1>API Inspector</h1></div><time>{new Date().toISOString().slice(0, 10)}</time></div>
      <section className="reference-panel inspector-panel">
        <div className="reference-panel-header"><h2>Request</h2></div>
        <div className="inspector-controls"><select value={method} onChange={(event) => setMethod(event.target.value)}><option>GET</option><option>POST</option><option>PATCH</option><option>DELETE</option></select><input value={path} onChange={(event) => setPath(event.target.value)} /><button className="primary" onClick={runRequest}>Send Request</button></div>
        <pre className="response-box">{response}</pre>
      </section>
    </div>
  )
}
