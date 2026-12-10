import { ProductStage } from '@/components/stage/ProductStage'

export default function ClothingLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <ProductStage kind="clothing" />
      {children}
    </>
  )
}
