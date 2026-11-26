import { Link } from 'react-router-dom'
import { Compass } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="not-found">
      <span className="empty-icon"><Compass size={26} /></span>
      <h1>404</h1>
      <p>We couldn’t find that page.</p>
      <Link to="/" className="btn btn-primary">Back to dashboard</Link>
    </div>
  )
}
