// esbuild entry point. Only these exports form the public API.
export { version } from '../package.json'
export {
  studies,
  studyInfo,
  collections,
  collectionInfo,
  placardFor,
  mountStudy,
} from '../stray-signals.js'
