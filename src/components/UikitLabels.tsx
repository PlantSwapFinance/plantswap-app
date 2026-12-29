import React from 'react'
import { LabelsProvider } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'

/** Gives the UI kit its screen reader labels in the language of the app. */
const UikitLabels: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const { t } = useTranslation()

  // Not memoised on `t`: it stays the same function when the texts of the language finish loading.
  const labels = {
    openSettingsMenu: t('Open settings menu'),
    toggleMenu: t('Toggle menu'),
    homePage: t('Plant home page'),
    closeDialog: t('Close the dialog'),
    goBack: t('Go back'),
    toggleExpandableContent: t('Hide or show expandable content'),
    loading: t('Loading'),
  }

  return <LabelsProvider labels={labels}>{children}</LabelsProvider>
}

export default UikitLabels
