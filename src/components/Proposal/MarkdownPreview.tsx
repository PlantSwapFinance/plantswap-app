import React from 'react'
import { Box, Card, CardBody, CardHeader, Heading } from '@plantswap/uikit'
import ReactMarkdown from 'components/ReactMarkdown'
import { useTranslation } from 'contexts/Localization'

const MarkdownPreview: React.FC<{ children: string }> = ({ children }) => {
  const { t } = useTranslation()

  return (
    <Box mb="24px">
      <Card>
        <CardHeader>
          <Heading as="h3" scale="md">
            {t('Preview')}
          </Heading>
        </CardHeader>
        <CardBody p="0" px="24px">
          <ReactMarkdown>{children}</ReactMarkdown>
        </CardBody>
      </Card>
    </Box>
  )
}

export default MarkdownPreview
