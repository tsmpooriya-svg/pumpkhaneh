import { useState } from 'react'
import type { Product } from './data'
import { Footer, Header, InquirySheet, ProductSheet } from './components'
import { Home } from './Home'
import { Catalog } from './Catalog'
import { useInquiry, useRoute } from './store'

export default function App() {
  const route = useRoute()
  const inquiry = useInquiry()
  const [product, setProduct] = useState<Product | null>(null)
  const [inquiryOpen, setInquiryOpen] = useState(false)

  return (
    <>
      <a
        href="#main"
        onClick={(e) => {
          e.preventDefault()
          document.getElementById('main')?.focus()
        }}
        className="sr-only focus:not-sr-only focus:absolute focus:right-4 focus:top-4 focus:z-[60] focus:rounded focus:bg-steel focus:px-4 focus:py-2 focus:text-white">
        رفتن به محتوا
      </a>
      <Header inquiry={inquiry} onOpenInquiry={() => setInquiryOpen(true)} query={route.page === 'catalog' ? route.q : undefined} />
      <div id="main" tabIndex={-1} className="outline-none">
        {route.page === 'catalog' ? (
          <Catalog cat={route.cat} q={route.q} inquiry={inquiry} onOpen={setProduct} />
        ) : (
          <Home />
        )}
      </div>
      <Footer />
      {product && <ProductSheet product={product} inquiry={inquiry} onClose={() => setProduct(null)} />}
      {inquiryOpen && <InquirySheet inquiry={inquiry} onClose={() => setInquiryOpen(false)} />}
    </>
  )
}
