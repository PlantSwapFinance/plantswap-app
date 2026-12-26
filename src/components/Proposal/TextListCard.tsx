import React from 'react'
import { Button, Card, CardBody, CardHeader, Heading, Text } from '@plantswap/uikit'
import RemovableInput from './RemovableInput'
import { TextItem, hasFilledItems, makeTextItem, removeItem, setItemValue } from './textItems'

interface TextListCardProps {
  title: string
  description?: string
  /** Help shown above the inputs. */
  children?: React.ReactNode
  items: TextItem[]
  onChange: (items: TextItem[]) => void
  /** The list keeps this many lines, and they are filled in before another one can be added. */
  minimum: number
  placeholder: string
  addLabel: string
}

const TextListCard: React.FC<TextListCardProps> = ({
  title,
  description,
  children,
  items,
  onChange,
  minimum,
  placeholder,
  addLabel,
}) => (
  <Card>
    <CardHeader>
      <Heading as="h3" scale="md">
        {title}
      </Heading>
      {description && <Text>{description}</Text>}
    </CardHeader>
    <CardBody>
      {children}
      {items.map(({ id, value }, index) => (
        <RemovableInput
          key={id}
          placeholder={placeholder}
          value={value}
          onTextInput={(newValue) => onChange(setItemValue(items, id, newValue))}
          onRemove={index >= minimum ? () => onChange(removeItem(items, id)) : undefined}
        />
      ))}
      <Button
        type="button"
        onClick={() => onChange([...items, makeTextItem()])}
        disabled={!hasFilledItems(items, minimum)}
      >
        {addLabel}
      </Button>
    </CardBody>
  </Card>
)

export default TextListCard
