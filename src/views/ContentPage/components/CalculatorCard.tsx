import React from 'react'
import styled from 'styled-components'
import { Card, CardBody, Text } from '@plantswap/uikit'

const Fields = styled.div`
  display: grid;
  gap: 16px;
  grid-template-columns: 1fr;
  margin-bottom: 24px;

  ${({ theme }) => theme.mediaQueries.md} {
    grid-template-columns: repeat(3, 1fr);
  }
`

const Results = styled.dl`
  display: grid;
  gap: 8px 24px;
  grid-template-columns: 1fr auto;
  margin: 0;
  padding: 16px;
  border-radius: 16px;
  background: ${({ theme }) => theme.colors.input};
  color: ${({ theme }) => theme.colors.text};

  dd {
    margin: 0;
    font-weight: 600;
    text-align: right;
  }
`

interface CalculatorCardProps {
  children: React.ReactNode
  /** Label and value of each result; empty when the input cannot be calculated */
  results: [string, string][]
  invalidMessage: string
}

const CalculatorCard: React.FC<CalculatorCardProps> = ({ children, results, invalidMessage }) => (
  <Card mb="40px">
    <CardBody>
      <Fields>{children}</Fields>
      <div aria-live="polite">
        {results.length > 0 ? (
          <Results>
            {results.map(([label, value]) => (
              <React.Fragment key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </React.Fragment>
            ))}
          </Results>
        ) : (
          <Text color="failure">{invalidMessage}</Text>
        )}
      </div>
    </CardBody>
  </Card>
)

export default CalculatorCard
