// Safe to import from first-load code: nothing here pulls in three.js.
// `Scene3D` itself is intentionally not re-exported. Import it from
// 'components/Scene3D/Scene3D' inside a module loaded with React.lazy.
export { default as Scene3DBoundary } from './Scene3DBoundary'
export type { Scene3DBoundaryProps } from './Scene3DBoundary'
export { useScene3D } from './context'
export type { Scene3DQuality, Scene3DState } from './context'
