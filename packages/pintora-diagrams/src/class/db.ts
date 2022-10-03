/* eslint-disable @typescript-eslint/no-empty-function */
import { BaseDiagramIR } from '../util/ir'
import { ActionHandler, BaseDb, MakeAction } from '../util/base-db'

/** type to represent one class  */
export type TClass = {
  name: string
  fullName: string
  namespace?: string
  members: TClassMember[]
  annotation?: string
}

export type ClassRelation = {
  left: string
  right: string
  relation: Relation
}

type Access = 'public' | 'private' | 'protected'

type Modifier = 'abstract' | 'static' | null

export type TClassMember = {
  name: string
  typeName: string
  raw: string
  access?: Access
  isMethod?: boolean
  modifier?: Modifier
}

export enum Relation {
  INHERITANCE = 'INHERITANCE',
  COMPOSITION = 'COMPOSITION',
  AGGREGATION = 'AGGREGATION',
  ASSOCIATION = 'ASSOCIATION',
}

type ClassActionPayloads = {
  addClass: Pick<TClass, 'name'> & {
    members: Array<RawMember | RawAnnotation>
  }
  addClassMember: { className: string; member: RawMember }
  addRelation: { left: string; right: string; relation: Relation }
  addAnnotation: { className: string; annotation: string }
  // overrideConfig: OverrideConfigAction
  // addParam: ConfigParam
}

type RawMember = {
  raw: string
  modifier: Modifier
}

type RawAnnotation = {
  annotation: string
}

export type Action = MakeAction<ClassActionPayloads>

export type ClassIR = BaseDiagramIR & {
  classes: Record<string, TClass>
  relations: ClassRelation[]
}

const NAMESPACE_SEP = '.'
const FIELD_SEP = ':'

export class ClassDb extends BaseDb {
  protected classes: Record<string, TClass> = {}
  protected relations: ClassRelation[] = []

  ACTION_HANDLERS: { [K in keyof ClassActionPayloads]: ActionHandler<ClassActionPayloads, ClassDb, K> } = {
    addClass(action) {
      let classObj = this.classes[action.name]
      if (!classObj) {
        const { type, ...restData } = action
        const data = this.parseClassAction(restData)
        classObj = data
        this.classes[action.name] = classObj
      }
    },
    addClassMember(action) {
      const member = this.parseMemberLabel(action.member.raw)
      let classObj = this.classes[action.className]
      if (!classObj) {
        classObj = this.parseClassAction({ name: action.className, members: [] })
        this.classes[action.className] = classObj
      }
      classObj.members.push(member)
    },
    addRelation(action) {
      let leftClass = this.classes[action.left]
      if (!leftClass) {
        leftClass = this.parseClassAction({ name: action.left, members: [] })
        this.classes[action.left] = leftClass
      }

      let rightClass = this.classes[action.right]
      if (!rightClass) {
        rightClass = this.parseClassAction({ name: action.right, members: [] })
        this.classes[action.right] = rightClass
      }
      this.relations.push(action)
    },
    addAnnotation(action) {
      let classObj = this.classes[action.className]
      if (!classObj) {
        classObj = this.parseClassAction({ name: action.className, members: [] })
        this.classes[action.className] = classObj
      }
      classObj.annotation = action.annotation
    },
  }

  protected parseClassAction(payload: ClassActionPayloads['addClass']): TClass {
    const fullName = payload.name
    let name = payload.name
    let namespace = ''
    let annotation = ''
    const members: TClassMember[] = []
    if (payload.name.includes(NAMESPACE_SEP)) {
      const segs = payload.name.split(NAMESPACE_SEP)
      name = segs[segs.length - 1]
      namespace = segs.slice(0, segs.length - 1).join(NAMESPACE_SEP)
    }
    if (payload.members) {
      for (const m of payload.members) {
        if ('annotation' in m) {
          annotation = m.annotation
        } else {
          const parsedMember = this.parseMemberLabel(m.raw)
          parsedMember.modifier = m.modifier
          members.push(parsedMember)
        }
      }
    }
    return {
      ...payload,
      name,
      namespace,
      fullName,
      members,
      annotation,
    }
  }

  protected parseMemberLabel(raw: string) {
    let name = raw
    let typeName = ''
    let temp = raw
    const firstChar = temp[0]
    let access: Access = 'public'
    const isPrivate = firstChar === '-'
    const isProtected = firstChar === '#'
    const isPublic = firstChar === '+'

    if (isPrivate) access = 'private'
    else if (isProtected) access = 'protected'

    if (isPrivate || isProtected || isPublic) temp = temp.slice(1)

    if (temp.includes(FIELD_SEP)) {
      const pos = temp.indexOf(FIELD_SEP)
      name = temp.slice(0, pos)
      typeName = temp.slice(pos + 1, temp.length).trim()
    } else {
      const spacePos = temp.indexOf(' ')
      if (spacePos === -1) {
        name = temp.trim()
      } else {
        typeName = temp.slice(0, spacePos)
        name = temp.slice(spacePos + 1, temp.length).trim()
      }
    }

    const isMethod = /\(.*\)/.test(name)

    const member: TClassMember = {
      name,
      typeName,
      access,
      raw,
      isMethod,
    }
    return member
  }

  getDiagramIR(): ClassIR {
    return {
      ...super.getBaseDiagramIR(),
      classes: this.classes,
      relations: this.relations,
    }
  }

  apply(action: Action | Action[]) {
    if (!action) return
    if (Array.isArray(action)) {
      action.forEach(a => this.apply(a))
      return
    }
    if (action.type in this.ACTION_HANDLERS) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      this.ACTION_HANDLERS[action.type].call(this, action as any)
    }
  }

  override clear() {
    super.clear()
    this.classes = {}
    this.relations = []
  }
}

const db = new ClassDb()

export default db
