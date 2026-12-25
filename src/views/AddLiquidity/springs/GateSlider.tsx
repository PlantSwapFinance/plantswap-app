import React from 'react'
import styled, { css } from 'styled-components'
import { GATE_STEP } from './springsModel'
import {
  GATE_HEIGHT,
  GATE_LIFT,
  GATE_REACH,
  SCENE_Y,
  STAGE_ASPECT,
  getSpringPlace,
  projectToStage,
} from './springsLayout'

const KNOB = 26

/** Arrows along the slider, which is turned: they point up and down on the page. */
const getArrows = (color: string): string => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="none" stroke="${color}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M7.5 5.5 3 10l4.5 4.5M12.5 5.5 17 10l-4.5 4.5"/></svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
}

const knobStyles = css`
  width: ${KNOB}px;
  height: ${KNOB}px;
  border-radius: 50%;
  border: 3px solid ${({ theme }) => theme.colors.primary};
  background: ${({ theme }) => theme.colors.backgroundAlt} ${({ theme }) => getArrows(theme.colors.primary)} center /
    16px no-repeat;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.3);
  cursor: grab;
`

/** A horizontal slider turned upright: that works the same in every browser, for the mouse, fingers and keys. */
const Range = styled.input`
  -webkit-appearance: none;
  appearance: none;
  position: absolute;
  height: ${KNOB}px;
  margin: 0;
  padding: 0;
  background: transparent;
  transform: translate(-50%, -50%) rotate(-90deg);
  cursor: pointer;
  touch-action: none;
  transition: opacity 0.2s;

  &::-webkit-slider-runnable-track {
    height: ${KNOB}px;
    background: transparent;
  }

  &::-webkit-slider-thumb {
    -webkit-appearance: none;
    ${knobStyles}
  }

  &::-moz-range-track {
    background: transparent;
  }

  &::-moz-range-thumb {
    box-sizing: border-box;
    ${knobStyles}
  }

  &:active::-webkit-slider-thumb {
    cursor: grabbing;
  }

  &:focus {
    outline: none;
  }

  &:focus-visible::-webkit-slider-thumb {
    box-shadow: 0 0 0 4px ${({ theme }) => theme.colors.primary}88;
  }

  &:focus-visible::-moz-range-thumb {
    box-shadow: 0 0 0 4px ${({ theme }) => theme.colors.primary}88;
  }

  &:disabled {
    display: none;
  }
`

const placeOnStage = (index: 0 | 1, height: number) => {
  const [x, z] = getSpringPlace(index, GATE_REACH)
  return projectToStage([x, SCENE_Y + height, z])
}

interface GateSliderProps {
  index: 0 | 1
  /** Width of the stage in pixels. */
  width: number
  /** How far the gate is up, 0 to 1. */
  opening: number
  onMove: (opening: number) => void
  disabled: boolean
  /** While the test shows the gate shut, its handle would hang in the air. */
  hidden: boolean
  label: string
  valueText: string
}

/** The handle of a gate, right over it in the scene. */
const GateSlider: React.FC<GateSliderProps> = ({
  index,
  width,
  opening,
  onMove,
  disabled,
  hidden,
  label,
  valueText,
}) => {
  const shut = placeOnStage(index, GATE_HEIGHT)
  const open = placeOnStage(index, GATE_HEIGHT + GATE_LIFT)
  const travel = ((shut.top - open.top) * width) / STAGE_ASPECT
  return (
    <Range
      type="range"
      min={0}
      max={1}
      step={GATE_STEP}
      value={opening}
      disabled={disabled}
      aria-label={label}
      aria-valuetext={valueText}
      aria-orientation="vertical"
      onChange={(event) => onMove(Number(event.target.value))}
      style={{
        left: `${((shut.left + open.left) / 2) * 100}%`,
        top: `${((shut.top + open.top) / 2) * 100}%`,
        width: travel + KNOB,
        opacity: hidden ? 0 : 1,
      }}
    />
  )
}

export default GateSlider
