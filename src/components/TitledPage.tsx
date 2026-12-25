import React from 'react'
import Page from 'components/Layout/Page'
import PageHeader from 'components/PageHeader'
import { useWorldAvailable } from 'components/World'

interface TitledPageProps {
  title: React.ReactNode
  /** What the page puts its title in while there is no valley. */
  frame: React.ElementType
  children: React.ReactNode
}

/** A page whose header is only a title. In the valley the title gets a header as wide as the page to show it. */
const TitledPage: React.FC<TitledPageProps> = ({ title, frame: Frame, children }) => {
  if (useWorldAvailable()) {
    return (
      <>
        <PageHeader>{title}</PageHeader>
        <Page>{children}</Page>
      </>
    )
  }
  return (
    <Page>
      <Frame>{title}</Frame>
      {children}
    </Page>
  )
}

export default TitledPage
