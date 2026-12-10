import { ProductStage } from '@/components/stage/ProductStage'

export default function ProductLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <ProductStage />
      {children}
    </>
  )
}
