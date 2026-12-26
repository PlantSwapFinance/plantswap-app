import React from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { Link, LinkProps } from '@plantswap/uikit'

type TextLinkProps = Omit<LinkProps, 'href' | 'external'> & { to: string }

/** The link of the UIkit, to a page of the app. */
const TextLink: React.FC<TextLinkProps> = (props) => {
  // The UIkit passes `as` on to its styled anchor, but leaves it out of the props of Link.
  const linkProps = { ...props, as: RouterLink }
  return <Link {...linkProps} />
}

export default TextLink
