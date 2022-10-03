import { Group, makeArtist, makeMark, Text } from '@pintora/core'
import { makeEmptyGroup } from '../util/artist-util'
import { DagreWrapper } from '../util/dagre-wrapper'
import { createLayoutGraph, getGraphSplinesOption, LayoutGraph } from '../util/graph'
import { getTextDimensionsInPresicion } from '../util/text'
import { ClassConf, getConf } from './config'
import { ClassIR, TClass } from './db'

const artist = makeArtist<ClassIR, ClassConf>({
  draw(ir, config, opts) {
    const rootMark = makeEmptyGroup()
    const conf = getConf({
      configParams: [],
      overrideConfig: {},
    })

    const draw = new ClassDiagramDraw(ir, conf)

    draw.drawTo(rootMark)

    return {
      mark: rootMark,
      width: 500,
      height: 500,
    }
  },
})

class ClassDiagramDraw {
  dagreWrapper: DagreWrapper
  rootMark: Group
  constructor(public ir: ClassIR, public conf: ClassConf) {
    const g = createLayoutGraph({
      multigraph: true,
      directed: true,
      compound: true,
    }).setGraph({
      nodesep: 20,
      edgesep: conf.edgesep,
      ranksep: conf.ranksep,
      splines: getGraphSplinesOption(conf.edgeType),
      avoid_label_on_border: true,
    })
    this.dagreWrapper = new DagreWrapper(g)
  }

  drawTo(rootMark: Group) {
    this.rootMark = rootMark
    for (const classObj of Object.values(this.ir.classes)) {
      this.drawClass(classObj)
    }

    this.dagreWrapper.doLayout()
    this.dagreWrapper.callNodeOnLayout()
  }

  protected drawClass(classObj: TClass) {
    const markBuilder = new EntityMarkBuilder(this.dagreWrapper.g)
    const nameRow = markBuilder.addRow(classObj.fullName)

    for (const member of classObj.members) {
      const memberRow = markBuilder.addRow(member.raw)
    }

    this.rootMark.children.push(markBuilder.group)

    const g = this.dagreWrapper.g

    const entitySize = markBuilder.getSize()
    g.setNode(classObj.fullName, {
      ...entitySize,
      onLayout(data) {
        console.log('onLayout', data)
      },
    })
  }
}

type EntityMarkRow = {
  label: string
  labelMark: Text
}

/**
 * Handles common logic of drawing an entity/class
 */
class EntityMarkBuilder {
  group: Group = makeEmptyGroup()
  rows: EntityMarkRow[] = []
  curY = 0

  constructor(public g: LayoutGraph) {}

  addRow(label: string) {
    const labelMark = makeMark('text', {
      text: label,
      fill: 'black',
      x: 20,
      y: this.curY,
    })
    const row: EntityMarkRow = { label, labelMark }
    this.rows.push(row)
    this.group.children.push(labelMark)

    const yDiff = getTextDimensionsInPresicion(label).height
    this.curY += yDiff
    return row
  }

  getSize() {
    return {
      width: 200,
      height: 300,
    }
  }
}

export default artist
