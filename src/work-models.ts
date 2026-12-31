import { warehouseMiniature } from './work-parcels'
import { dataMiniature } from './work-data'
import { applicationMiniature } from './work-application'

export function createWorkModels() {
  return [warehouseMiniature(), dataMiniature(), applicationMiniature()]
}
