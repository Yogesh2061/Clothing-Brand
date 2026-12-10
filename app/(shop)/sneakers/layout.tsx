import { ProductStage } from '@/components/stage/ProductStage'

export default function SneakersLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <ProductStage kind="sneakers" />
      {children}
    </>
  )
}
