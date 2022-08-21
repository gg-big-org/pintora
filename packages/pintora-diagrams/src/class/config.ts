import { MarkAttrs } from '@pintora/core'
import { EdgeType, getParamRulesFromConfig, interpreteConfigs, makeConfigurator } from '../util/config'
import { DEFAULT_FONT_FAMILY } from '../util/text'

export type ClassConf = {
  diagramPadding: number

  layoutDirection: string
  ranksep: number
  nodesep: number
  edgesep: number
  edgeType: EdgeType

  fontSize: number
  fontWeight: MarkAttrs['fontWeight']
  fontFamily: string
}

export const defaultConfig: ClassConf = {
  diagramPadding: 15,

  layoutDirection: 'TB',
  ranksep: 20,
  nodesep: 20,
  edgesep: 10,
  edgeType: 'polyline',

  fontSize: 14,
  fontWeight: 'normal',
  fontFamily: DEFAULT_FONT_FAMILY,
} as const

export const CLASS_PARAM_DIRECTIVE_RULES = {
  ...getParamRulesFromConfig(defaultConfig),
} as const

export const configKey = 'class'

const configurator = makeConfigurator<ClassConf>({
  defaultConfig,
  configKey,
  getConfigFromParamDirectives(configParams) {
    return interpreteConfigs(CLASS_PARAM_DIRECTIVE_RULES, configParams)
  },
  getConfigFromTheme(t) {
    return {}
  },
})

export const getConf = configurator.getConfig
