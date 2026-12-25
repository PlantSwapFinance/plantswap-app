import React from 'react'
import styled, { css } from 'styled-components'

const TRACK_HEIGHT = 8
const THUMB_SIZE = 24

const thumbStyles = css`
  width: ${THUMB_SIZE}px;
  height: ${THUMB_SIZE}px;
  border-radius: 50%;
  border: 3px solid ${({ theme }) => theme.colors.primary};
  background: ${({ theme }) => theme.colors.backgroundAlt};
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.2);
  cursor: grab;
  transition:
    transform 150ms ease,
    box-shadow 150ms ease;
`

const StyledRange = styled.input`
  --fill: 0%;
  -webkit-appearance: none;
  appearance: none;
  display: block;
  width: 100%;
  height: ${THUMB_SIZE}px;
  margin: 0;
  padding: 0;
  background: transparent;
  cursor: pointer;

  &::-webkit-slider-runnable-track {
    height: ${TRACK_HEIGHT}px;
    border-radius: ${TRACK_HEIGHT}px;
    background: linear-gradient(
      to right,
      ${({ theme }) => theme.colors.primary} 0%,
      ${({ theme }) => theme.colors.primary} var(--fill),
      ${({ theme }) => theme.colors.primary}26 var(--fill),
      ${({ theme }) => theme.colors.primary}26 100%
    );
  }

  &::-webkit-slider-thumb {
    -webkit-appearance: none;
    margin-top: ${(TRACK_HEIGHT - THUMB_SIZE) / 2}px;
    ${thumbStyles}
  }

  &::-moz-range-track {
    height: ${TRACK_HEIGHT}px;
    border-radius: ${TRACK_HEIGHT}px;
    background: ${({ theme }) => theme.colors.primary}26;
  }

  &::-moz-range-progress {
    height: ${TRACK_HEIGHT}px;
    border-radius: ${TRACK_HEIGHT}px;
    background: ${({ theme }) => theme.colors.primary};
  }

  &::-moz-range-thumb {
    ${thumbStyles}
  }

  &:hover::-webkit-slider-thumb {
    transform: scale(1.1);
  }

  &:hover::-moz-range-thumb {
    transform: scale(1.1);
  }

  &:active::-webkit-slider-thumb {
    cursor: grabbing;
  }

  &:active::-moz-range-thumb {
    cursor: grabbing;
  }

  &:focus {
    outline: none;
  }

  &:focus-visible::-webkit-slider-thumb {
    box-shadow: 0 0 0 4px ${({ theme }) => theme.colors.primary}55;
  }

  &:focus-visible::-moz-range-thumb {
    box-shadow: 0 0 0 4px ${({ theme }) => theme.colors.primary}55;
  }

  &:disabled {
    cursor: not-allowed;
    filter: grayscale(100%);
    opacity: 0.6;
  }

  @media (prefers-reduced-motion: reduce) {
    &::-webkit-slider-thumb {
      transition: none;
    }

    &::-moz-range-thumb {
      transition: none;
    }
  }
`

interface PercentSliderProps {
  name: string
  value: number
  onValueChanged: (value: number) => void
  min?: number
  max?: number
  step?: number
  disabled?: boolean
  'aria-label'?: string
  'aria-valuetext'?: string
  mb?: string
}

const PercentSlider: React.FC<PercentSliderProps> = ({
  name,
  value,
  onValueChanged,
  min = 0,
  max = 100,
  step = 1,
  disabled = false,
  'aria-label': ariaLabel,
  'aria-valuetext': ariaValueText,
  mb,
}) => {
  const fill = max > min ? ((Math.min(Math.max(value, min), max) - min) / (max - min)) * 100 : 0
  return (
    <div style={{ marginBottom: mb }}>
      <StyledRange
        type="range"
        name={name}
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        aria-label={ariaLabel}
        aria-valuetext={ariaValueText}
        onChange={(e) => onValueChanged(parseFloat(e.target.value))}
        style={{ '--fill': `${fill}%` } as React.CSSProperties}
      />
    </div>
  )
}

export default PercentSlider
