import { useState } from 'react'
import { Laptop, Code, Headphones, Armchair, Watch, Package } from 'lucide-react'
import { CATEGORY_COLORS } from '../data/catalog'

const ICONS = { Electronics: Laptop, Software: Code, Accessories: Headphones, 'Home Office': Armchair, Wearables: Watch }

export default function ProductThumb({ product, size = 44 }) {
  const [failed, setFailed] = useState(false)
  const style = { width: size, height: size }
  if (product.image && !failed) {
    return <img className="product-thumb" src={product.image} alt={product.name} style={style} onError={() => setFailed(true)} />
  }
  const Icon = ICONS[product.category] || Package
  const color = CATEGORY_COLORS[product.category] || '#4f6bff'
  return (
    <span className="product-thumb" style={{ ...style, background: `linear-gradient(135deg, ${color}26, ${color}0d)`, color }} aria-hidden="true">
      <Icon size={size * 0.45} />
    </span>
  )
}
