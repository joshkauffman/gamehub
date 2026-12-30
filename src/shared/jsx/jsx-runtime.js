// GameHub's JSX runtime: React's, with emojis swapped for drawn icons (see swap.js)
import { jsx as rjsx, jsxs as rjsxs, Fragment } from 'react/jsx-runtime'
import { swapProps } from './swap.js'
export { Fragment }
export const jsx = (type, props, key) => rjsx(type, swapProps(type, props), key)
export const jsxs = (type, props, key) => rjsxs(type, swapProps(type, props), key)
