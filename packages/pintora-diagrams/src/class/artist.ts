import { makeArtist } from '@pintora/core'
import { makeEmptyGroup } from '../util/artist-util'
import { ClassConf, getConf } from './config'
import { ClassIR } from './db'

const artist = makeArtist<ClassIR, ClassConf>({
  draw(ir, config, opts) {
    const rootMark = makeEmptyGroup()
    return {
      mark: rootMark,
      width: 500,
      height: 500,
    }
  },
})

export default artist
