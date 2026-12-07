import { create } from 'zustand'
import { devtools } from 'zustand/middleware'
import { produce } from 'immer'
import { featureCollection, Feature, Point } from '@turf/helpers'

import { RadiusRange, CountByGradeBandType, AreaType, ClimbDisciplineRecord, AggregateType } from '../types'
import { getCragDetailsNear, getAreaByUUID } from '../graphql/api'
import { calculatePagination, NextPaginationProps, geojsonifyCrag } from './util'
import { BOULDER_DEFS, YDS_DEFS } from '../grades/rangeDefs'
import { vScoreToBandIndex, freeScoreToBandIndex, BAND_BY_INDEX } from '../grades/bandUtil'
import { useUserMediaStore } from './media'

/**
 * App main data store
 */

export const ITEMS_PER_PAGE = 20

export interface IAppState {
  placeId: string
  searchText: string
  crags: AreaType[]
  allGeoJson: any
  total: number
  lnglat: number[]
  isLoading: boolean
  trad: boolean
  sport: boolean
  boulder: boolean
  tr: boolean
  freeRange: number[]
  boulderRange: number[]
  boulderingRange: {
    scores: number[]
    labels: string[]
  }
  radius: {
    rangeMeters: number[]
    rangeIndices: number[]
  }
  pagination: NextPaginationProps
  map: {
    hover: {
      areaId: string | null
      lnglat: number[] | null
    }
    active: {
      areaId: string | null
      lnglat: number[] | null
    }
  }
}

interface CragFiltersStore extends IAppState {
  displayFreeRange: () => string[]
  displayBoulderRange: () => string[]
  scoreFreeRange: () => number[]
  scoreBoulderRange: () => number[]
  freeBandRange: () => [number, number]
  boulderBandRange: () => [number, number]
  withinSportRangeCount: (gradeBands: CountByGradeBandType | undefined) => number
  withinTradRangeCount: (gradeBands: CountByGradeBandType | undefined) => number
  withinBoulderRangeCount: (gradeBands: CountByGradeBandType | undefined) => number
  withinTrRangeCount: (gradeBands: CountByGradeBandType | undefined) => number
  withinFreeRange: (gradeBands: CountByGradeBandType | undefined) => boolean
  withinBoulderRange: (gradeBands: CountByGradeBandType | undefined) => boolean
  inMyRange: (crag: AreaType) => boolean
  inMyRangeCount: (aggregate: AggregateType) => number
  areaById: (searchId: string) => AreaType | null
  updatePagination: (shouldResetToPage0?: boolean) => void
  setActiveMarker: (areaId: string, lnglat: number[]) => void
  deactivateActiveMarker: () => void
  fetchData: () => Promise<void>
  updateRadius: (range: RadiusRange) => Promise<void>
  validLnglat: (text: string, placeId: string, lnglat: [number, number]) => Promise<void>
  toPage: (pageNumber: number) => void
  updateFreeRange: (newRange: number[]) => Promise<void>
  updateBoulderRange: (newRange: number[]) => Promise<void>
  updateClimbTypes: (climbTypes: Partial<ClimbDisciplineRecord>) => Promise<void>
}

const INITIAL_STATE: IAppState = {
  placeId: '',
  searchText: '',
  crags: [],
  allGeoJson: undefined,
  total: 0,
  lnglat: [0, 0],
  isLoading: false,
  trad: true,
  sport: true,
  boulder: true,
  tr: true,
  freeRange: [4, 8],
  boulderRange: [0, 4],
  boulderingRange: {
    scores: [0, 0],
    labels: ['V-easy', 'V3']
  },
  radius: {
    rangeMeters: [0, 48000],
    rangeIndices: [0, 1]
  },
  pagination: {
    currentItems: [],
    pageCount: 0,
    itemOffset: 0,
    currentPage: 0
  },
  map: {
    hover: {
      areaId: null,
      lnglat: [0, 0]
    },
    active: {
      areaId: null,
      lnglat: [0, 0]
    }
  }
}

const OPTIONS = {
  name: 'filters',
  enabled: process?.env?.NEXT_PUBLIC_DEVTOOLS_ENABLED === 'true'
}

export const useCragFiltersStore = create<CragFiltersStore>()(devtools((set, get) => ({
  ...INITIAL_STATE,

  displayFreeRange: () => {
    const [min, max] = get().freeRange
    return [
      YDS_DEFS[min].label,
      YDS_DEFS[max].label
    ]
  },

  displayBoulderRange: () => {
    const [min, max] = get().boulderRange
    return [
      BOULDER_DEFS[min].label,
      BOULDER_DEFS[max].label
    ]
  },

  scoreFreeRange: () => {
    const [min, max] = get().freeRange
    return [
      YDS_DEFS[min].score,
      YDS_DEFS[max].score
    ]
  },

  scoreBoulderRange: () => {
    const [min, max] = get().boulderRange
    return [
      BOULDER_DEFS[min].score,
      BOULDER_DEFS[max].score
    ]
  },

  freeBandRange: () => {
    const [min, max] = get().scoreFreeRange()
    const minBand = freeScoreToBandIndex(min)
    const maxBand = freeScoreToBandIndex(max)
    return [minBand, maxBand]
  },

  boulderBandRange: () => {
    const [min, max] = get().scoreBoulderRange()
    const minBand = vScoreToBandIndex(min)
    const maxBand = vScoreToBandIndex(max)
    return [minBand, maxBand]
  },

  withinSportRangeCount: (gradeBands: CountByGradeBandType | undefined): number => {
    let total: number = 0
    if (gradeBands === undefined) return total

    const [min, max] = get().freeBandRange()

    for (let i: number = min; i <= max; i++) {
      // @ts-expect-error
      if (gradeBands[BAND_BY_INDEX[i]] > 0) {
        // @ts-expect-error
        total += parseInt(gradeBands[BAND_BY_INDEX[i]])
      }
    }
    return total
  },

  withinTradRangeCount: (gradeBands: CountByGradeBandType | undefined) => {
    let total: number = 0
    if (gradeBands === undefined) return total

    const [min, max] = get().freeBandRange()

    for (let i: number = min; i <= max; i++) {
      // @ts-expect-error
      if (gradeBands[BAND_BY_INDEX[i]] > 0) {
        // @ts-expect-error
        total += parseInt(gradeBands[BAND_BY_INDEX[i]])
      }
    }
    return total
  },

  withinBoulderRangeCount: (gradeBands: CountByGradeBandType | undefined) => {
    let total: number = 0
    if (gradeBands === undefined) return total

    const [min, max] = get().boulderBandRange()

    for (let i: number = min; i <= max; i++) {
      // @ts-expect-error
      if (gradeBands[BAND_BY_INDEX[i]] > 0) {
        // @ts-expect-error
        total += parseInt(gradeBands[BAND_BY_INDEX[i]])
      }
    }
    return total
  },

  withinTrRangeCount: (gradeBands: CountByGradeBandType | undefined) => {
    let total: number = 0
    if (gradeBands === undefined) return total

    const [min, max] = get().freeBandRange()

    for (let i: number = min; i <= max; i++) {
      // @ts-expect-error
      if (gradeBands[BAND_BY_INDEX[i]] > 0) {
        // @ts-expect-error
        total += parseInt(gradeBands[BAND_BY_INDEX[i]])
      }
    }
    return total
  },

  withinFreeRange: (gradeBands: CountByGradeBandType | undefined) => {
    if (gradeBands === undefined) return false

    const [min, max] = get().freeBandRange()

    for (let i: number = min; i <= max; i++) {
      // @ts-expect-error
      if (gradeBands[BAND_BY_INDEX[i]] > 0) {
        return true
      }
    }
    return false
  },

  withinBoulderRange: (gradeBands: CountByGradeBandType | undefined) => {
    if (gradeBands === undefined) return false

    const [min, max] = get().boulderBandRange()

    for (let i: number = min; i <= max; i++) {
      // @ts-expect-error
      if (gradeBands[BAND_BY_INDEX[i]] > 0) {
        return true
      }
    }
    return false
  },

  inMyRange: (crag: AreaType): boolean => {
    const { byDiscipline } = crag.aggregate
    const state = get()

    if (state.trad && (byDiscipline?.trad?.total ?? 0) > 0 &&
      get().withinFreeRange(byDiscipline?.trad?.bands)) return true

    if (state.sport && (byDiscipline?.sport?.total ?? 0) > 0 &&
      get().withinFreeRange(byDiscipline?.sport?.bands)) return true

    if (state.boulder && (byDiscipline?.boulder?.total ?? 0) > 0 &&
      get().withinBoulderRange(byDiscipline?.boulder?.bands)) return true

    if (state.tr && (byDiscipline?.tr?.total ?? 0) > 0 &&
      get().withinFreeRange(byDiscipline?.tr?.bands)) return true

    return false
  },

  inMyRangeCount: (aggregate: AggregateType): number => {
    const { byDiscipline } = aggregate
    let total = 0
    const state = get()

    if (state.trad && (byDiscipline?.trad?.total ?? 0) > 0 &&
      get().withinFreeRange(byDiscipline?.trad?.bands)) {
      total += get().withinTradRangeCount(byDiscipline?.trad?.bands)
    }

    if (state.sport && (byDiscipline?.sport?.total ?? 0) > 0 &&
      get().withinFreeRange(byDiscipline?.sport?.bands)) {
      total += get().withinSportRangeCount(byDiscipline?.sport?.bands)
    }

    if (state.boulder && (byDiscipline?.boulder?.total ?? 0) > 0 &&
      get().withinBoulderRange(byDiscipline?.boulder?.bands)) {
      total += get().withinBoulderRangeCount(byDiscipline?.boulder?.bands)
    }

    if (state.tr && (byDiscipline?.tr?.total ?? 0) > 0 &&
      get().withinFreeRange(byDiscipline?.tr?.bands)) {
      total += get().withinTrRangeCount(byDiscipline?.tr?.bands)
    }

    return total
  },

  areaById: (searchId: string): AreaType | null => {
    return getAreaByUUID(searchId)
  },

  updatePagination: (shouldResetToPage0: boolean = false) => {
    const state = get()
    const itemOffset = shouldResetToPage0 ? 0 : state.pagination.itemOffset
    const newState = calculatePagination({
      whole: state.crags,
      itemOffset,
      itemsPerPage: ITEMS_PER_PAGE
    })
    set({ pagination: newState }, false, 'updatePagination')
  },

  setActiveMarker: (areaId: string, lnglat: number[]) => {
    set(produce((draft: IAppState) => {
      draft.map.active = {
        areaId,
        lnglat
      }
    }), false, 'setActiveMarker')
  },

  deactivateActiveMarker: () => {
    set(produce((draft: IAppState) => {
      draft.map.active = {
        areaId: null,
        lnglat: null
      }
    }), false, 'deactivateActiveMarker')
  },

  fetchData: async () => {
    const state = get()
    if (state.lnglat === undefined) {
      return await Promise.resolve()
    }
    set({ isLoading: true }, false, 'fetchData:start')
    const { data } = await getCragDetailsNear(
      state.placeId, state.lnglat, state.radius.rangeMeters, true)

    const allCragsGeoJson: Array<Feature<Point>> = []

    const filteredCrags = data.reduce<AreaType[]>((acc, currentCrag) => {
      const isMyCrag = get().inMyRange(currentCrag)
      if (isMyCrag) {
        acc.push(currentCrag)
      }
      allCragsGeoJson.push(geojsonifyCrag(currentCrag, isMyCrag))
      return acc
    }, [])

    set({
      isLoading: false,
      allGeoJson: featureCollection(allCragsGeoJson),
      crags: filteredCrags,
      total: filteredCrags.length
    }, false, 'fetchData:complete')

    get().deactivateActiveMarker()
    get().updatePagination(true)
  },

  updateRadius: async (range: RadiusRange) => {
    set({ radius: range }, false, 'updateRadius')
    await get().fetchData()
  },

  validLnglat: async (text: string, placeId: string, lnglat: [number, number]) => {
    set({
      lnglat,
      placeId,
      searchText: text
    }, false, 'validLnglat')
    await get().fetchData()
  },

  toPage: (pageNumber: number) => {
    const state = get()
    const newOffset = (pageNumber * ITEMS_PER_PAGE) % state.crags.length
    set({
      pagination: {
        ...state.pagination,
        itemOffset: newOffset
      }
    }, false, 'toPage')
    get().updatePagination()
  },

  updateFreeRange: async (newRange: number[]) => {
    set({ freeRange: newRange }, false, 'updateFreeRange')
    await get().fetchData()
  },

  updateBoulderRange: async (newRange: number[]) => {
    set({ boulderRange: newRange }, false, 'updateBoulderRange')
    await get().fetchData()
  },

  updateClimbTypes: async (climbTypes: Partial<ClimbDisciplineRecord>): Promise<void> => {
    const { sport, trad, tr, bouldering } = climbTypes
    set({
      sport: sport ?? false,
      trad: trad ?? false,
      tr: tr ?? false,
      boulder: bouldering ?? false
    }, false, 'updateClimbTypes')
    await get().fetchData()
  }
}), OPTIONS))

// Legacy compatibility exports
export const rootStore = {
  filters: useCragFiltersStore,
  media: useUserMediaStore
}

export const useStore = (): { filters: typeof useCragFiltersStore, media: typeof useUserMediaStore } => ({
  filters: useCragFiltersStore,
  media: useUserMediaStore
})

export const store = {
  filters: useCragFiltersStore.getState,
  media: useUserMediaStore.getState
}

export const actions = {
  filters: useCragFiltersStore.getState,
  media: useUserMediaStore.getState
}

export type { NextPaginationProps }
