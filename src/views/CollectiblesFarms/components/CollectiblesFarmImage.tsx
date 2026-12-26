import React from 'react'
import { Image } from '@plantswap/uikit'
import { CollectiblesFarm } from 'state/types'

const FALLBACK_IMAGE = '0xA7C25c199BC8Dd06c4Edd2Ea8aEbCeC40A404c03.svg'

const CollectiblesFarmImage: React.FC<{ collectiblesFarm: CollectiblesFarm }> = ({
  collectiblesFarm: { label, labelSvg },
}) => <Image src={`/images/nfts/${labelSvg || FALLBACK_IMAGE}`} alt={label} width={72} height={72} />

export default CollectiblesFarmImage
