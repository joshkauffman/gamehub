// GameHub's JSX runtime (dev build): React's, with emojis swapped for drawn icons (see swap.js)
import { jsxDEV as rjsxDEV, Fragment } from 'react/jsx-dev-runtime'
import { swapProps } from './swap.js'
export { Fragment }
export const jsxDEV = (type, props, key, isStatic, source, self) => rjsxDEV(type, swapProps(type, props), key, isStatic, source, self)
