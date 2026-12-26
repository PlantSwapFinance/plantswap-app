import React, { useCallback, useRef, useState } from 'react'
import use3DCapability from 'hooks/use3DCapability'
import { Beside } from './panel'
import useRoomBeside from './useRoomBeside'

interface PanelRoom {
  width: number
  /** Takes the panel away once its scene cannot be drawn. */
  onFail: () => void
}

type RenderPanel = (room: PanelRoom) => React.ReactNode

/** Without 3D the page is what it was before the scene, and reads nothing for it. */
const With3D: React.FC<{ width: number; renderPanel: RenderPanel }> = ({ width, renderPanel }) => {
  const capability = use3DCapability()
  const [failed, setFailed] = useState(false)
  const onFail = useCallback(() => setFailed(true), [])

  return capability === 'off' || failed ? null : renderPanel({ width, onFail })
}

/**
 * A form or a list, with a panel on its right where the window has room for both.
 * Everywhere else, without 3D, and with no panel to render, only the children.
 */
const SceneBeside: React.FC<{ renderPanel: RenderPanel | null | false; children: React.ReactNode }> = ({
  renderPanel,
  children,
}) => {
  const box = useRef<HTMLDivElement>(null)
  const room = useRoomBeside(box)

  return (
    <Beside ref={box}>
      {children}
      {renderPanel && room !== null && <With3D width={room} renderPanel={renderPanel} />}
    </Beside>
  )
}

export default SceneBeside
