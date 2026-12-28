import { Heading } from '@astryxdesign/core/Heading'
import { Text } from '@astryxdesign/core/Text'
import { ProductArt } from './products/ProductArt'

/** A friendly empty state: a few products and one line on what will appear here. */
export function PictureNote({ skus, title, text }: { skus: string[]; title: string; text?: string }) {
  return (
    <div className="picture-note">
      <span aria-hidden>{skus.map((sku) => <ProductArt key={sku} sku={sku} size={72} />)}</span>
      <div>
        <Heading level={3}>{title}</Heading>
        {text && <Text color="secondary">{text}</Text>}
      </div>
    </div>
  )
}
