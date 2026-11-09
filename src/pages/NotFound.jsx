import { Link } from 'react-router-dom'
import { GiveButton } from '../components/Layout.jsx'
import { useDocumentTitle } from '../lib/hooks.jsx'

export default function NotFound() {
  useDocumentTitle('Page not found')
  return (
    <section className="section">
      <div className="wrap measure-center notfound">
        <h1>We couldn’t find that page.</h1>
        <p className="lead">It may have moved when we rebuilt the website. Try one of these instead.</p>
        <div className="btn-row center">
          <Link className="btn" to="/">Go to the homepage</Link>
          <GiveButton>Donate</GiveButton>
        </div>
      </div>
    </section>
  )
}
